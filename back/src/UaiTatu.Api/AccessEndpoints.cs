using System.Net;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Options;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

internal static partial class AccessEndpoints
{
    private const string Credential = "UaiTatu.UserAccess.v1";

    public static void KeepUserToken(OAuthCreatingTicketContext context)
    {
        if (string.IsNullOrWhiteSpace(context.AccessToken)) throw new InvalidDataException();
        var lifetime = TimeSpan.FromHours(8);
        if (context.ExpiresIn is { } shorter && shorter < lifetime) lifetime = shorter;
        if (lifetime <= TimeSpan.Zero) throw new InvalidDataException();
        context.Properties.ExpiresUtc = context.Options.TimeProvider!.GetUtcNow() + lifetime;
        // Only the protected access token is kept in the server-side ticket. Never keep the refresh token.
        context.Properties.Items[Credential] = Protector(context.HttpContext).Protect(context.AccessToken);
    }

    private static IDataProtector Protector(HttpContext context) =>
        context.RequestServices.GetRequiredService<IDataProtectionProvider>().CreateProtector(Credential);

    private sealed record WaitlistRequest(string Login, string Action);

    private static async Task<IResult> WaitlistAsync(GitHubUser user, WaitlistRequest request)
    {
        var (context, github, id, login, token, _, ct) = user;
        if (request.Login != login) return Results.Conflict();
        if (request.Action is not ("status" or "join")) return Results.BadRequest();
        if (!await github.CurrentUserAsync(token, id, login, ct)) return Results.StatusCode(403);
        var store = context.RequestServices.GetRequiredService<AdmissionStore>();
        var admission = await store.RunAsync(q => Task.FromResult(q.Personal(id, request.Action == "join")), ct);
        return Results.Ok(new { login, admission });
    }

    public static void MapAccess(this WebApplication app)
    {
        app.MapPost("/api/github/waitlist", (HttpContext context, WaitlistRequest request) =>
            WithUserAsync(context, user => WaitlistAsync(user, request))).RequireAuthorization();
        app.MapPost("/api/github/links", (HttpContext context, LinkRequest request) =>
            WithUserAsync(context, user => LinksAsync(user, request))).RequireAuthorization();
        var group = app.MapGroup("/api/github/installations").RequireAuthorization();
        group.MapGet("", Task<IResult> (HttpContext context) => QueryAsync(context, null, null));
        const string repository = "/{installationId:long:min(1)}/repositories/{repositoryId:long:min(1)}";
        group.MapGet(repository + "/workspace", (HttpContext context, long installationId, long repositoryId) =>
            WithUserAsync(context, user => WorkspaceAsync(user, installationId, repositoryId, null), reading: true));
        group.MapPost(repository + "/workspace/commands", (HttpContext context, long installationId, long repositoryId,
            IndividualChange change) => WithUserAsync(context, user => WorkspaceAsync(user, installationId, repositoryId, change)));
        group.MapPost(repository + "/workspace/migration", (HttpContext context, long installationId, long repositoryId,
            MigrationRequest input) => WithUserAsync(context, user => MigrateAsync(user, installationId, repositoryId, input)));
        group.MapPost(repository + "/workspace/backup", (HttpContext context, long installationId, long repositoryId,
            BackupRequest request) => WithUserAsync(context, user => BackupAsync(user, installationId, repositoryId, request)));
        group.MapPost(repository + "/activation", (HttpContext context, long installationId, long repositoryId,
            ActivationRequest request) => QueryAsync(context, installationId, repositoryId, request));
        group.MapGet(repository,
            (HttpContext context, long installationId, long repositoryId) => QueryAsync(context, installationId, repositoryId));
    }

    private sealed record GitHubUser(HttpContext Context, GitHubAccess Github, long Id, string Login,
        string Token, string Encrypted, CancellationToken Cancellation);

    private static Task<IResult> QueryAsync(HttpContext context, long? installationId, long? repositoryId, ActivationRequest? request = null)
        => WithUserAsync(context, async user =>
        {
            var (_, github, id, login, token, encrypted, ct) = user;
            if (installationId == null || repositoryId == null)
                return Results.Ok(new { login, installations = await github.ListAsync(token, ct) });

            if (request != null && request.Login != login) return Results.Conflict();
            var store = context.RequestServices.GetRequiredService<AdmissionStore>();
            var target = await github.CheckAsync(token, id, login, installationId.Value, repositoryId.Value, ct);
            if (target == null) return Results.NotFound();
            if (request?.Action is "disconnect" or "reconnect")
            {
                if (!target.Access.Admin) return Results.StatusCode(403);
                return await store.RunAsync<IResult>(async queue =>
                {
                    var fresh = await github.CheckAsync(token, id, login, target.Installation, target.Repository, ct);
                    if (fresh != target || !queue.SetConnection(target, request.Action == "reconnect")) return Results.Conflict();
                    context.RequestServices.GetRequiredService<WorkspaceReadCache>().ForgetRepository(target.Repository);
                    return Report(login, target, queue.Status(target));
                }, ct);
            }
            if (request != null && request.Action is not ("register" or "preview" or "confirm"))
                return Results.BadRequest();
            if (request != null && target.Visibility == "internal")
                throw new WorkspaceException("Selecione um repositório privado ou público para o beta.");
            var status = await store.RunAsync(queue => Task.FromResult(request?.Action == "register"
                ? queue.Register(target, id) : queue.Status(target)), ct);
            if (request == null || request.Action == "register" || status.State == "active")
                return Report(login, target, status);
            if (!target.Access.Admin || status.State != "released") return Results.StatusCode(403);

            return await ActivateAsync(context, github, store, id, token, encrypted, target, request, ct);
        });

    private static async Task<IResult> WithUserAsync(HttpContext context, Func<GitHubUser, Task<IResult>> operation, bool reading = false)
    {
        var session = await context.AuthenticateAsync();
        if (session.Properties?.Items[Credential] is not { } encrypted ||
            !long.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ||
            context.User.Identity?.Name is not { } login)
            return Results.Unauthorized();

        var token = Protector(context).Unprotect(encrypted);
        var oauth = context.RequestServices.GetRequiredService<IOptionsMonitor<OAuthOptions>>().Get(GitHubLogin.Scheme);
        var (scope, revoked) = context.RequestServices.GetRequiredService<SessionStore>().Session(session.Properties);
        if (revoked.IsCancellationRequested) return Results.Unauthorized();
        var cache = context.RequestServices.GetRequiredService<WorkspaceReadCache>();
        var lab = context.RequestServices.GetRequiredService<IConfiguration>()["UAITATU_MEASURE_READS"] == "1";
        if (lab && !HttpMethods.IsGet(context.Request.Method)) return Results.StatusCode(403);
        var metrics = lab && reading ? new GitHubReadMetrics() : null;
        var github = new GitHubAccess(oauth.Backchannel, cache, scope, metrics);
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(context.RequestAborted, revoked);
        var remaining = session.Properties.ExpiresUtc - oauth.TimeProvider!.GetUtcNow();
        if (remaining is not { } lifetime || lifetime <= TimeSpan.Zero) return Results.Unauthorized();
        deadline.CancelAfter(lifetime < TimeSpan.FromSeconds(45) ? lifetime : TimeSpan.FromSeconds(45));
        try
        {
            var response = await operation(new(context, github, id, login, token, encrypted, deadline.Token));
            deadline.Token.ThrowIfCancellationRequested();
            if (response is IStatusCodeHttpResult { StatusCode: 403 or 404 }) cache.ForgetSession(scope);
            if (metrics != null && response is IStatusCodeHttpResult { StatusCode: 200 })
                Console.WriteLine("UAITATU_READ " + metrics.Summary());
            return response;
        }
        catch (OperationCanceledException) when (revoked.IsCancellationRequested) { return Results.Unauthorized(); }
        catch (WorkspaceException) { throw; }
        catch (HttpRequestException e) when (e.StatusCode == HttpStatusCode.Unauthorized)
        {
            await context.SignOutAsync();
            return Results.Unauthorized();
        }
        catch (HttpRequestException e) when (e.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Forbidden)
        {
            cache.ForgetSession(scope);
            return Results.StatusCode(403);
        }
        catch (HttpRequestException e) when (e.StatusCode == HttpStatusCode.TooManyRequests)
        {
            if (e is GitHubRateLimitException limit)
                context.Response.Headers.RetryAfter = limit.RetryAfterSeconds.ToString(System.Globalization.CultureInfo.InvariantCulture);
            return Results.StatusCode(429);
        }
        catch (Exception) when (!context.RequestAborted.IsCancellationRequested)
        {
            return Results.StatusCode(503);
        }
    }

    private static async Task<IResult> ActivateAsync(HttpContext context, GitHubAccess github, AdmissionStore store,
        long id, string token, string encrypted, RepositoryTarget target, ActivationRequest request, CancellationToken ct)
    {
        var login = request.Login;
        var protector = context.RequestServices.GetRequiredService<IDataProtectionProvider>()
            .CreateProtector("UaiTatu.Activation.v1", encrypted).ToTimeLimitedDataProtector();
        if (request.Action == "preview")
        {
            var branch = await github.BranchAsync(token, target, ct);
            var plan = await github.InspectAsync(token, target, branch,
                context.RequestServices.GetRequiredService<IWorkspaceCodec>(), ct);
            var receipt = protector.Protect(JsonSerializer.Serialize(plan), TimeSpan.FromMinutes(10));
            return Report(login, target, new("released"), new { branch = branch.Name, branch.Protected,
                plan.Format, plan.Boards, receipt });
        }
        if (string.IsNullOrEmpty(request.Receipt)) return Results.BadRequest();
        ActivationPlan? reviewed;
        try { reviewed = JsonSerializer.Deserialize<ActivationPlan>(protector.Unprotect(request.Receipt)); }
        catch (Exception e) when (e is CryptographicException or FormatException) { return Results.Conflict(); }
        if (reviewed?.Target != target) return Results.Conflict();
        if (!reviewed.CanConfirm(request.AcceptsPublic, request.Prefix)) return Results.BadRequest();

        return await store.RunAsync<IResult>(async queue =>
        {
            var current = queue.Status(target);
            if (current.State == "active") return Report(login, target, current);
            if (current.State != "released") return Results.Conflict();
            // Validate again after waiting for any concurrent initialization. Git objects are immutable by SHA.
            var fresh = await github.CheckAsync(token, id, login, target.Installation, target.Repository, ct);
            if (fresh != target || await github.BranchAsync(token, target, ct) != reviewed.Branch)
                return Results.Conflict();
            ct.ThrowIfCancellationRequested();
            if (reviewed.Format == "new" &&
                !await github.InitializeAsync(token, reviewed, request.Prefix!, ct))
                return Results.Conflict();
            if (!queue.Activate(target)) return Results.Conflict();
            return Report(login, target, queue.Status(target));
        }, ct);
    }

    private static IResult Report(string login, RepositoryTarget target, AdmissionStatus admission, object? preview = null) =>
        Results.Ok(new { login, target.Access, target.Account, target.Name, target.Visibility, admission, preview });

    internal sealed record ActivationRequest(string Action, string Login, string? Receipt = null,
        bool AcceptsPublic = false, string? Prefix = null);
}
