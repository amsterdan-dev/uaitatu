using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

internal sealed class BackupSlot : IDisposable
{
    public SemaphoreSlim Gate { get; } = new(1, 1);
    public void Dispose() => Gate.Dispose();
}

internal static partial class AccessEndpoints
{
    internal sealed record BackupRequest(string Binding, string Revision);

    private static async Task<IResult> BackupAsync(GitHubUser user, long installation, long repository, BackupRequest request)
    {
        var opened = CheckBinding(WorkspaceProtector(user, installation, repository), request.Binding, request.Revision);
        if (opened == null) return Results.StatusCode(403);
        var services = user.Context.RequestServices;
        var store = services.GetRequiredService<AdmissionStore>();
        var ct = user.Cancellation;

        async Task<RepositoryTarget?> AuthorizeAsync()
        {
            var target = await user.Github.CheckAsync(user.Token, user.Id, user.Login, installation, repository, ct);
            if (target == null) return null;
            var admission = await store.RunAsync(q => Task.FromResult(q.Status(target)), ct);
            return WorkspaceAccess.MayExport(target, admission) ? target : null;
        }

        var source = await AuthorizeAsync();
        if (source == null) return Results.StatusCode(403);
        var slot = services.GetRequiredService<BackupSlot>().Gate;
        if (!await slot.WaitAsync(0, ct)) return Results.StatusCode(429);
        try
        {
            var branch = await user.Github.BranchAsync(user.Token, source, ct);
            if (branch.Name != opened.Branch || branch.Revision != opened.Revision) return Results.Conflict();
            var bytes = await services.GetRequiredService<IWorkspaceBackup>().CreateAsync(source, branch, user.Token, ct);
            if (bytes == null) return Results.Conflict();

            // Recheck after the expensive work, including the identity, activation and current admin role.
            if (await AuthorizeAsync() != source) return Results.StatusCode(403);
            var current = await user.Github.BranchAsync(user.Token, source, ct);
            if (current.Name != branch.Name || current.Revision != branch.Revision) return Results.Conflict();
            ct.ThrowIfCancellationRequested();
            user.Context.Response.Headers["X-Content-Type-Options"] = "nosniff";
            return Results.File(bytes, "application/octet-stream", $"uaitatu-{opened.Revision}.bundle");
        }
        finally { slot.Release(); }
    }
}
