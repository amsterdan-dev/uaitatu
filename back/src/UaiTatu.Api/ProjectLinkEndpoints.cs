using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

internal static partial class AccessEndpoints
{
    internal sealed record LinkRequest(string Login, string Side, string Repository, string Action,
        string? Peer = null, string? ProjectId = null, Guid? Key = null, string? Receipt = null, string[]? Targets = null, PullDetails? Details = null);

    private static async Task<IResult> LinksAsync(GitHubUser user, LinkRequest request)
    {
        var (_, _, id, login, token, encrypted, ct) = user;
        if (request.Login != login) return Results.Conflict();
        if (request.Side is not ("workspace" or "project") || !LinkGitHub.ValidName(request.Repository) ||
            request.Action is not ("list" or "configuration" or "review" or "workspace" or "project" or "both" or "reject" or "revoke" or "targets" or "details"))
            return Results.BadRequest();
        var services = user.Context.RequestServices;
        var github = services.GetService<ILinkGitHub>();
        IResult Panel(object links) => Results.Ok(new { login, links });
        if (github == null) return Panel(new { state = "disabled" });
        var actor = new Approver(id, login);
        if (!await github.IdentityAsync(token, actor, ct)) return Results.StatusCode(403);
        var project = request.Side == "project";
        var own = await github.ResolveAsync(project, request.Repository, null, ct);
        if ((await github.PermissionAsync(own, actor, ct))?.Admin != true) return Results.StatusCode(403);
        var store = services.GetRequiredService<AdmissionStore>();
        var protector = services.GetRequiredService<IDataProtectionProvider>()
            .CreateProtector("UaiTatu.Link.v1", encrypted, request.Side).ToTimeLimitedDataProtector();
        string Seal(object proof) => protector.Protect(JsonSerializer.Serialize(proof), TimeSpan.FromMinutes(10));
        bool Matches(object proof)
        {
            if (request.Receipt is not { Length: > 0 and < 8192 }) return false;
            try { return protector.Unprotect(request.Receipt) == JsonSerializer.Serialize(proof); }
            catch (Exception e) when (e is CryptographicException or FormatException) { return false; }
        }
        object EndProof(ProjectLink link) => new { own.Side, link.Key, link.Version };
        var repository = own.Side.Repository;
        var rows = await store.RunAsync(queue => Task.FromResult(queue.Links.For(repository, project).ToArray()), ct);
        if (request.Action == "list")
        {
            // Allow unilateral revocation even if the other App or the Git index is unavailable.
            DeliveryStatus? processing = null;
            if (!project && await store.RunAsync(q => Task.FromResult(q.Status(own.Target).State == "active"), ct))
            {
                if (services.GetService<PostgresState>() is { } db)
                {
                    var status = await db.HealthAsync(ct);
                    processing = DeliveryHealth.CheckAge(new(status.State, status.At));
                }
                else processing = services.GetService<DeliveryHealth>()?.Snapshot() ?? new("disabled", null);
            }
            return Panel(new { state = "list", processing, repositoryId = repository.ToString(),
                items = rows.Select(x => new { x.Key, x.State, receipt = Seal(EndProof(x)) }).ToArray() });
        }
        if (request.Action == "configuration")
        {
            if (project || !await store.RunAsync(queue => Task.FromResult(queue.Status(own.Target).State == "active"), ct))
                return Results.StatusCode(403);
            var config = await github.FilesAsync(own, ct);
            if ((await github.PermissionAsync(own, actor, ct))?.Admin != true ||
                !await store.RunAsync(queue => Task.FromResult(queue.Status(own.Target).State == "active"), ct))
                return Results.StatusCode(403);
            return Panel(new { state = "configuration", projects = config.Projects.Order().Select(x => x.ToString()).ToArray() });
        }
        var selected = rows.SingleOrDefault(x => x.Key == request.Key);
        if (request.Key != null && selected == null) return Results.NotFound();
        if (request.Action is "reject" or "revoke")
        {
            if (selected == null || !Matches(EndProof(selected))) return Results.Conflict();
            return await store.RunAsync<IResult>(async queue =>
            {
                if (queue.Links.Find(selected.Pair.Workspace.Repository, selected.Pair.Project.Repository) != selected)
                    return Results.Conflict();
                if ((await github.PermissionAsync(own, actor, ct))?.Admin != true) return Results.StatusCode(403);
                var ended = queue.Links.Decide(selected.Pair, selected, request.Action, actor,
                    !project, project, false, false, false, DateTimeOffset.UtcNow);
                queue.Links.Replace(selected, ended);
                return Panel(new { ended.State, ended.Key });
            }, ct);
        }

        if (selected == null && (project || !LinkGitHub.ValidName(request.Peer))) return Results.BadRequest();
        var other = await github.ResolveAsync(!project, selected == null ? request.Peer : null,
            project ? selected?.Pair.Workspace : selected?.Pair.Project, ct);
        var access = await github.PermissionAsync(other, actor, ct);
        // Without read access, a new request needs the numeric ID supplied by the project administrator.
        if (selected == null && access?.Read != true && request.ProjectId != other.Side.Repository.ToString())
            return Results.StatusCode(403);
        var data = project ? other : own;
        var code = project ? own : other;
        var workspaceAdmin = !project || access?.Admin == true;
        var projectAdmin = project || access?.Admin == true;
        IResult Blocked(string reason) => request.Action == "review"
            ? Panel(new { state = "blocked", reason }) : Results.Conflict();
        if (ProjectLinks.Block(data.Side, code.Side) is { } reason) return Blocked(reason);
        if (data.Archived || code.Archived) return Blocked("archived");
        var ready = await store.RunAsync(queue => Task.FromResult(queue.Status(data.Target).State == "active" &&
            !queue.IsWorkspace(code.Side.Repository)), ct);
        if (!ready) return Blocked("workspace");
        var files = await github.FilesAsync(data, ct);
        var pair = new LinkPair(data.Side, code.Side, files.Prefix);
        var configured = files.Projects.Contains(code.Side.Repository);
        return await store.RunAsync<IResult>(async queue =>
        {
            if (queue.Status(data.Target).State != "active" || queue.IsWorkspace(code.Side.Repository))
                return Results.Conflict();
            var links = queue.Links;
            var prior = links.Find(pair.Workspace.Repository, pair.Project.Repository);
            // A concurrent confirmation may have committed after we read the Git tree.
            if (selected != prior && (selected != null || request.Action != "review")) return Results.Conflict();
            if (ProjectLinks.Block(pair) is { } issue) return Blocked(issue);
            if (links.Collision(pair)) return Blocked("collision");
            if (prior?.State == "active" && (prior.Pair != pair || !configured)) return Blocked("changed");
            var proof = new { connection = queue.Connection(pair.Workspace.Repository), pair, files.Branch,
                configured, prior?.Version, prior?.TargetsChangedAt, prior?.DetailsChangedAt, workspaceAdmin, projectAdmin };
            var actions = new List<string>();
            if (prior?.State != "active" && (configured || !files.Branch.Protected))
            {
                if (workspaceAdmin && !project) actions.Add("workspace");
                if (projectAdmin && project && prior?.State == "pending" && configured && prior.Pair == pair)
                    actions.Add("project");
                if (workspaceAdmin && projectAdmin && (!project || prior?.State == "pending" && prior.Pair == pair))
                    actions.Add("both");
            }
            if (request.Action == "review")
                return Panel(new { state = "review", status = prior?.State ?? "new", key = prior?.Key,
                    peer = access?.Read == true ? other.FullName : null, configured, files.Branch.Protected,
                    details = !project && prior?.State == "active" ? prior.Details ?? new(false, false) : null,
                    targets = !project && prior?.State == "active" ? prior.Targets?.Split('\n') ?? [] : null,
                    data.Side.Visibility, actions, receipt = Seal(proof) });
            if (!Matches(proof)) return Results.Conflict();
            if (request.Action is "targets" or "details" && !project && prior?.State == "active")
            {
                if ((await github.PermissionAsync(data, actor, ct))?.Admin != true) return Results.StatusCode(403);
                var updated = request.Action == "details"
                    ? prior.SelectDetails(request.Details, DateTimeOffset.UtcNow)
                    : prior.SelectTargets(request.Targets, DateTimeOffset.UtcNow);
                links.Replace(prior, updated);
                return Panel(new { updated.State, updated.Key });
            }
            if (!actions.Contains(request.Action)) return Results.StatusCode(403);
            async Task<bool> Valid(LinkRepo repo, Approver? person) =>
                person != null && (await github.PermissionAsync(repo, person, ct))?.Admin == true;
            var dataOk = await Valid(data, request.Action == "project" ? prior?.WorkspaceApproval : actor);
            var codeOk = await Valid(code, request.Action == "workspace" ? prior?.ProjectApproval : actor);
            var next = links.Decide(pair, prior, request.Action, actor,
                workspaceAdmin: request.Action != "project" && dataOk,
                projectAdmin: request.Action != "workspace" && codeOk,
                previousWorkspaceValid: request.Action == "project" && dataOk,
                previousProjectValid: request.Action == "workspace" && codeOk,
                configured: configured || request.Action != "project", DateTimeOffset.UtcNow);
            if (!configured && !await github.ConfigureAsync(data, code.Side.Repository, files, token, actor, ct))
                return Results.Conflict();
            ct.ThrowIfCancellationRequested();
            if (next.State == "active") next = next with { ActivatedAt = DateTimeOffset.UtcNow };
            links.Replace(prior, next);
            return Panel(new { next.State, next.Key });
        }, ct);
    }
}
