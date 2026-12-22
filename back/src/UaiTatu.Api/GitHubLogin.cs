using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.Extensions.Caching.Memory;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

internal sealed class GitHubLogin(Uri origin, string clientId, string secret)
{
    public const string Scheme = "GitHub";
    public const string Start = "/auth/github/start";
    public const string Callback = "/auth/github/callback";
    public const string Failure = "/?login=erro";
    private bool Secure => origin.Scheme == Uri.UriSchemeHttps;

    public static GitHubLogin? Read(IConfiguration config, string? repository, string? key)
    {
        var clientId = config["UAITATU_GITHUB_CLIENT_ID"]?.Trim();
        var railway = config["UAITATU_PROFILE"] == "railway";
        var secretSource = config[railway ? "UAITATU_GITHUB_CLIENT_SECRET" : "UAITATU_GITHUB_CLIENT_SECRET_FILE"];
        var origin = config["UAITATU_ORIGIN"];
        if (clientId is null && secretSource is null && origin is null) return null;
        if (!string.IsNullOrEmpty(repository) || !string.IsNullOrEmpty(key))
            throw new InvalidOperationException("O login individual exige uma demonstração separada do protótipo protegido.");
        if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri) ||
            uri.GetLeftPart(UriPartial.Authority) != origin || uri.UserInfo != "" ||
            !(uri.Scheme == "https" || uri.Scheme == "http" && uri.IsLoopback) ||
            string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(secretSource))
            throw new InvalidOperationException("Confira a origem do front e as credenciais de login do GitHub.");
        string secret;
        try { secret = (railway ? secretSource : File.ReadAllText(secretSource)).Trim(); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            throw new InvalidOperationException("Confira a leitura do arquivo de segredo do login.");
        }
        if (secret.Length == 0) throw new InvalidOperationException("Segredo de login vazio.");
        return new(uri, clientId, secret);
    }

    public void Configure(AuthenticationBuilder auth)
    {
        auth.Services.AddSingleton<SessionStore>();
        auth.Services.AddOptions<CookieAuthenticationOptions>(CookieAuthenticationDefaults.AuthenticationScheme)
            .Configure<SessionStore>((options, store) =>
            {
                options.SessionStore = store;
                options.Cookie.Name = "uaitatu.identity";
                options.Cookie.SameSite = SameSiteMode.Lax;
                options.Cookie.SecurePolicy = Secure ? CookieSecurePolicy.Always : CookieSecurePolicy.None;
                options.ExpireTimeSpan = TimeSpan.FromHours(8);
            });
        auth.AddOAuth(Scheme, options =>
        {
            options.ClientId = clientId;
            options.ClientSecret = secret;
            options.CallbackPath = Callback;
            options.AuthorizationEndpoint = "https://github.com/login/oauth/authorize";
            options.TokenEndpoint = "https://github.com/login/oauth/access_token";
            options.UserInformationEndpoint = "https://api.github.com/user";
            options.UsePkce = true;
            options.SaveTokens = false;
            options.RemoteAuthenticationTimeout = TimeSpan.FromMinutes(5);
            options.CorrelationCookie.Name = "uaitatu.oauth.";
            options.CorrelationCookie.Path = Callback;
            options.CorrelationCookie.SameSite = SameSiteMode.Lax;
            options.CorrelationCookie.SecurePolicy = Secure ? CookieSecurePolicy.Always : CookieSecurePolicy.None;
            options.BackchannelHttpHandler = new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false };
            options.BackchannelTimeout = TimeSpan.FromSeconds(15);
            options.Events.OnCreatingTicket = IdentifyAsync;
            options.Events.OnRemoteFailure = context =>
            {
                context.HandleResponse();
                context.Response.Redirect(Failure);
                return Task.CompletedTask;
            };
        });
    }

    private static async Task IdentifyAsync(OAuthCreatingTicketContext context)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, context.Options.UserInformationEndpoint);
        request.Headers.Authorization = new("Bearer", context.AccessToken);
        request.Headers.UserAgent.ParseAdd("UaiTatu");
        request.Headers.Accept.ParseAdd("application/vnd.github+json");
        var ct = context.HttpContext.RequestAborted;
        using var response = await context.Backchannel.SendAsync(request, ct);
        response.EnsureSuccessStatusCode();
        var user = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        var id = user.GetProperty("id").GetInt64();
        var login = user.GetProperty("login").GetString();
        if (id <= 0 || string.IsNullOrWhiteSpace(login)) throw new InvalidDataException();
        context.Identity!.AddClaim(new(ClaimTypes.NameIdentifier, id.ToString(System.Globalization.CultureInfo.InvariantCulture)));
        context.Identity.AddClaim(new(ClaimTypes.Name, login));
        AccessEndpoints.KeepUserToken(context);
    }

    public void Map(WebApplication app)
    {
        app.MapAccess();
        app.MapPost(Start, (HttpContext context) =>
        {
            if (context.Request.Headers.Origin.ToString() != origin.GetLeftPart(UriPartial.Authority))
                return Results.StatusCode(403);
            return Results.Challenge(new AuthenticationProperties { RedirectUri = "/" }, [Scheme]);
        }).RequireRateLimiting("login");

        // The public callback is fixed by configuration, never by forwarded or Host headers.
        app.Use(async (context, next) =>
        {
            var request = context.Request;
            if (request.Path == Start || request.Path == Callback)
            {
                request.Scheme = origin.Scheme;
                request.Host = new HostString(origin.Authority);
                context.Response.Headers["Referrer-Policy"] = "no-referrer";
                if (request.Path == Callback && (!HttpMethods.IsGet(request.Method) ||
                    request.Query["state"].Count != 1 || request.Query["code"].Count > 1))
                {
                    context.Response.Redirect(Failure);
                    return;
                }
            }
            await next();
        });
    }
}

// Only a protected random session key leaves the API. Sign-out invalidates its server-side ticket.
internal sealed class SessionStore(WorkspaceReadCache cache) : ITicketStore, IDisposable
{
    private sealed record Lifetime(Guid Scope, CancellationTokenSource End);
    private const string SessionKey = "UaiTatu.Ticket.v1";
    private readonly MemoryCache tickets = new(new MemoryCacheOptions { SizeLimit = 4096 });

    public async Task<string> StoreAsync(AuthenticationTicket ticket)
    {
        var key = Guid.NewGuid().ToString("N");
        await RenewAsync(key, ticket);
        return key;
    }

    public Task RenewAsync(string key, AuthenticationTicket ticket)
    {
        ticket.Properties.Items[SessionKey] = key;
        var lifetime = new Lifetime(Guid.NewGuid(), new());
        ticket.Properties.SetParameter(SessionKey, lifetime);
        var options = new MemoryCacheEntryOptions { AbsoluteExpiration = ticket.Properties.ExpiresUtc, Size = 1 };
        options.RegisterPostEvictionCallback((_, _, _, _) => cache.ForgetSession(lifetime.Scope));
        tickets.Set(key, ticket, options);
        return Task.CompletedTask;
    }

    public (Guid Scope, CancellationToken Revoked) Session(AuthenticationProperties properties)
    {
        if (properties.Items[SessionKey] is not { } key || tickets.Get<AuthenticationTicket>(key) is not { } ticket ||
            ticket.Properties.GetParameter<Lifetime>(SessionKey) is not { } lifetime)
            return (Guid.Empty, new CancellationToken(true));
        return (lifetime.Scope, lifetime.End.Token);
    }

    public Task<AuthenticationTicket?> RetrieveAsync(string key) => Task.FromResult(tickets.Get<AuthenticationTicket>(key));

    public Task RemoveAsync(string key)
    {
        if (tickets.Get<AuthenticationTicket>(key)?.Properties.GetParameter<Lifetime>(SessionKey) is { } lifetime)
        {
            lifetime.End.Cancel();
            cache.ForgetSession(lifetime.Scope);
        }
        tickets.Remove(key);
        return Task.CompletedTask;
    }

    public void Dispose() => tickets.Dispose();
}
