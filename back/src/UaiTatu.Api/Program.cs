using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.Extensions.Options;
using Microsoft.AspNetCore.DataProtection;
using UaiTatu.Api;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

var railwayEntry = args is ["--railway"];
var builder = WebApplication.CreateBuilder(railwayEntry ? Array.Empty<string>() : args);
var config = builder.Configuration;
var hosted = Deployment.Configure(builder, railwayEntry);
var railway = config["UAITATU_PROFILE"] == "railway";
var github = config["TRAMA_GITHUB_REPO"]?.Trim();
var key = config["TRAMA_ACCESS_KEY"]?.Trim();
var login = GitHubLogin.Read(config, github, key);
if (login != null)
{
    // OAuth callbacks carry short-lived codes. Do not log URLs or provider failures.
    builder.Logging.AddFilter("Microsoft.AspNetCore.Hosting.Diagnostics", LogLevel.None);
    builder.Logging.AddFilter("Microsoft.AspNetCore.Authentication", LogLevel.None);
}
var localDirectory = config["TRAMA_DATA_DIR"] is { Length: > 0 } dir ? dir :
    Path.Combine(builder.Environment.ContentRootPath, ".kanban-data");
var storage = builder.Services;
storage.AddSingleton<IWorkspaceCodec, WorkspaceFiles>();
storage.AddScoped<WorkspaceService>();

if (string.IsNullOrEmpty(github))
{
    storage.AddSingleton(sp => new LocalGitRepository(login is null ? localDirectory :
        sp.GetRequiredService<LoginDemo>().DirectoryPath, sp.GetRequiredService<IWorkspaceCodec>()));
    if (login != null)
    {
        storage.AddSingleton<LoginDemo>();
        if (config["UAITATU_CODE_CLIENT_ID"] is { Length: > 0 } code &&
            config[railway ? "UAITATU_DATA_PEM" : "UAITATU_DATA_KEY"] is { Length: > 0 } dataKey &&
            config[railway ? "UAITATU_CODE_PEM" : "UAITATU_CODE_KEY"] is { Length: > 0 } codeKey)
        {
            LinkApp Credentials(string id, string keySource) =>
                railway ? LinkApp.FromPem(id, keySource) : new(id, keySource);
            var apps = new LinkApps(Credentials(config["UAITATU_GITHUB_CLIENT_ID"]!.Trim(), dataKey),
                Credentials(code.Trim(), codeKey));
            storage.AddSingleton<LinkGitHub>(sp =>
            {
                var oauth = sp.GetRequiredService<IOptionsMonitor<OAuthOptions>>().Get(GitHubLogin.Scheme);
                return new LinkGitHub(oauth.Backchannel, apps, TimeProvider.System, config["UAITATU_ORIGIN"]);
            });
            storage.AddSingleton<ILinkGitHub>(sp => sp.GetRequiredService<LinkGitHub>());
            if (railway || config["UAITATU_WEBHOOK_SECRET_FILE"] is { Length: > 0 })
            {
                storage.AddSingleton(sp => new DeliveryStore(Path.Combine(localDirectory, "beta"),
                    sp.GetRequiredService<AdmissionStore>(), sp.GetRequiredService<LinkGitHub>(), sp.GetService<PostgresState>()));
                storage.AddSingleton<DeliveryHealth>();
                storage.AddHostedService<DeliveryWorker>();
            }
        }
        storage.AddSingleton(TimeProvider.System);
        storage.AddSingleton<WorkspaceReadCache>();
        storage.AddSingleton<IWorkspaceBackup>(_ => new GitBundleBackup());
        storage.AddSingleton(_ => new BackupSlot());
        var capacity = config.GetValue<int>("UAITATU_BETA_CAPACITY");
        if (capacity < 0) throw new InvalidOperationException("Confira o limite de vagas.");
        storage.AddSingleton(sp => new AdmissionStore(Path.Combine(localDirectory, "beta"), capacity, sp.GetService<PostgresState>()));
    }
    storage.AddSingleton<IWorkspaceRepository>(sp => sp.GetRequiredService<LocalGitRepository>());
    storage.AddTransient<Migration>();
}
else
{
    if (key is not { Length: >= 16 } || !long.TryParse(config["TRAMA_GITHUB_APP_ID"], out var appId)
        || string.IsNullOrWhiteSpace(config["TRAMA_GITHUB_APP_PRIVATE_KEY_FILE"])
        || !System.Text.RegularExpressions.Regex.IsMatch(github, @"\A[A-Za-z0-9-]+/[A-Za-z0-9_][A-Za-z0-9_.-]*\z"))
        throw new InvalidOperationException("Confira o repositório, a chave de acesso e a configuração da GitHub App.");
    var parts = github.Split('/');
    storage.AddSingleton(new GitHubSettings(parts[0], parts[1], config["TRAMA_GITHUB_BRANCH"]?.Trim() is { Length: > 0 } branch ? branch : "main",
        appId.ToString(System.Globalization.CultureInfo.InvariantCulture), config["TRAMA_GITHUB_APP_PRIVATE_KEY_FILE"]!));
    storage.AddSingleton(TimeProvider.System);
    storage.AddSingleton<InstallationSession>();
    storage.AddHttpClient<IWorkspaceRepository, GitHubRepository>(client => client.Timeout = TimeSpan.FromSeconds(25));
}

if (args is ["migrate", ..])
{
    if (login != null || !string.IsNullOrEmpty(github) || args is not (["migrate", _] or ["migrate", _, "--approve", _]))
    {
        Console.Error.WriteLine("Uso local: migrate SIGLA [--approve HASH]");
        return 2;
    }
    await using var host = builder.Build();
    return await MigrationCommand.RunAsync(host.Services.GetRequiredService<Migration>(), args);
}

storage.AddDataProtection()
    .UseEphemeralDataProtectionProvider()
    .AddKeyManagementOptions(options => options.XmlRepository = new MemoryKeyRepository());
var auth = storage.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
{
    options.Cookie.Name = "uaitatu.session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = railway || config.GetValue<bool>("TRAMA_SECURE_COOKIE") ? CookieSecurePolicy.Always : CookieSecurePolicy.SameAsRequest;
    options.ExpireTimeSpan = TimeSpan.FromHours(12);
    options.SlidingExpiration = false;
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
});
login?.Configure(auth);
storage.AddAuthorization();
storage.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "local",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});
storage.AddHealthChecks();
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 256 * 1024);
var app = builder.Build();
if (hosted)
    await app.Services.GetRequiredService<PostgresState>().CheckAsync(app.Lifetime.ApplicationStopping);
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers.CacheControl = "no-store";
    ctx.Response.OnStarting(() =>
    {
        if (SupportCode.For(ctx.Response.StatusCode) is { } code) ctx.Response.Headers["X-UaiTatu-Code"] = code;
        return Task.CompletedTask;
    });
    try { await next(); }
    catch (OperationCanceledException) when (ctx.RequestAborted.IsCancellationRequested) { }
    catch (BadHttpRequestException) when (!ctx.Response.HasStarted)
    {
        await Results.BadRequest().ExecuteAsync(ctx);
    }
    catch (WorkspaceException e) when (!ctx.Response.HasStarted)
    {
        await Results.Problem(statusCode: 422, title: e.Message).ExecuteAsync(ctx);
    }
    catch (Exception e) when (!ctx.Response.HasStarted)
    {
        app.Logger.LogError("Falha de armazenamento {Category} · {Trace}", e.GetType().Name, ctx.TraceIdentifier);
        await Results.Problem(statusCode: 503, title: "Não foi possível confirmar a operação. Confira o repositório e atualize o quadro.").ExecuteAsync(ctx);
    }
});
app.UseRateLimiter();
login?.Map(app);
app.UseAuthentication();
app.UseAuthorization();
if (railway)
    app.MapGet("/health", async (PostgresState db, CancellationToken ct) =>
    {
        await db.CheckAsync(ct);
        return Results.Text("ok");
    });
else
    app.MapHealthChecks("/health");
if (config[railway ? "UAITATU_WEBHOOK_SECRET" : "UAITATU_WEBHOOK_SECRET_FILE"] is { Length: > 0 } hookSource)
{
    var hookSecret = (railway ? hookSource : await File.ReadAllTextAsync(hookSource)).TrimEnd('\r','\n');
    if (Encoding.UTF8.GetByteCount(hookSecret) < 32 || string.IsNullOrWhiteSpace(hookSecret))
        throw new InvalidOperationException("Configure um segredo de webhook forte.");
    if (app.Services.GetService<DeliveryStore>() == null) throw new InvalidOperationException("Configure as duas Apps.");
    var secret = Encoding.UTF8.GetBytes(hookSecret);
    app.MapPost("/api/github/events", (HttpRequest request, CancellationToken ct) =>
        railway ? DeliveryWorker.Ack(request, secret, ct) : DeliveryWorker.Ack(request, hookSource, ct));
}
app.MapWorkspaceApi(string.IsNullOrEmpty(key) ? null : SHA256.HashData(Encoding.UTF8.GetBytes(key)), login != null);
await app.RunAsync();
return 0;

public partial class Program;

// The anonymous demo must never serve an existing workspace volume in individual login mode.
internal sealed class LoginDemo : IDisposable
{
    private readonly DirectoryInfo directory = Directory.CreateTempSubdirectory("uaitatu-demo-");
    public string DirectoryPath => directory.FullName;
    public void Dispose() => directory.Delete(true);
}
