using System.Net;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed partial class GitHubAccess
{
    internal async Task<string> HistoricalAsync(string token, RepositoryTarget target, string head, string revision,
        string file, CancellationToken ct)
    {
        var path = Repo(target);
        var compare = await GetAsync(token, $"{path}/compare/{revision}...{head}?per_page=1", ct);
        if (Sha(compare.GetProperty("merge_base_commit")) != revision) throw new WorkspaceException("Confira o histórico Git.");
        var data = await GetAsync(token, $"{path}/contents/{file}?ref={revision}", ct);
        if (data.GetProperty("path").GetString() != file || data.GetProperty("type").GetString() != "file" ||
            data.GetProperty("encoding").GetString() != "base64") throw new InvalidDataException();
        var bytes = Convert.FromBase64String(data.GetProperty("content").GetString()!);
        CheckSize(1, bytes.Length, bytes.Length);
        return WorkspaceFiles.Utf8.GetString(bytes);
    }

    internal async Task<Commit[]> HistoryAsync(string token, RepositoryTarget target, string revision, CancellationToken ct)
    {
        var history = await GetAsync(token, $"{Repo(target)}/commits?sha={revision}&path=quadros&per_page=20", ct);
        return history.EnumerateArray().Select(item =>
        {
            var commit = item.GetProperty("commit");
            return new Commit(Sha(item), commit.GetProperty("author").GetProperty("date").GetDateTimeOffset(),
                commit.GetProperty("message").GetString()!.Split('\n', 2)[0].TrimEnd('\r'));
        }).ToArray();
    }

    internal async Task<string> RefIdAsync(string token, RepositoryTarget target, string branch, CancellationToken ct)
    {
        var reference = await GetAsync(token, $"{Repo(target)}/git/ref/heads/{Uri.EscapeDataString(branch)}", ct);
        if (reference.GetProperty("ref").GetString() != $"refs/heads/{branch}" ||
            reference.GetProperty("node_id").GetString() is not { Length: > 0 } id) throw new InvalidDataException();
        return id;
    }

    internal Task<bool> CommitToRefAsync(string token, string id, string revision, string subject, string? body,
        FileChanges changes, CancellationToken ct) =>
        GitHubRepository.CommitAsync(client, token, new { id }, revision, subject, body, changes, ct);
}

// One instance per HTTP operation. Only GET can reuse files after fresh authorization.
public sealed class IndividualRepository(GitHubAccess github, AdmissionStore store, string token, long userId,
    string login, long installation, long repository, Command? command, string? expectedBranch) : IWorkspaceRepository, IRevisionReader
{
    private RepositoryTarget? selected;
    private Dictionary<string, int>? fileSizes;
    private string? branchName = expectedBranch;
    private Guid? connection;
    private WorkspaceReadCache.Entry? pending;
    private IReadOnlyDictionary<string, string>? candidate;
    private string? readRevision;
    public WorkspaceAccess? Access { get; private set; }

    private static HttpRequestException Denied() => new(null, null, HttpStatusCode.Forbidden);

    private async Task<(RepositoryTarget Target, BranchState Head)> AuthorizeAsync(bool write, CancellationToken ct)
    {
        var target = await github.CheckAsync(token, userId, login, installation, repository, ct) ?? throw Denied();
        if (selected != null && selected with { Access = target.Access } != target) throw Denied();
        var (admission, current) = await store.RunAsync(q =>
        {
            var status = q.Status(target);
            return Task.FromResult((status, status.State == "active" ? q.Connection(repository) : Guid.Empty));
        }, ct);
        if (admission.State != "active" || write && !target.Access.Write || connection != null && connection != current)
            throw Denied();
        connection = current;
        var head = await github.BranchAsync(token, target, ct);
        if (branchName != null && branchName != head.Name) throw Denied();
        Access = WorkspaceAccess.Evaluate(target, admission, head) ?? throw Denied();
        if (command?.Type == "migration" && !target.Access.Admin) throw Denied();
        if (write && !Access.CanWrite) throw Denied();
        selected = target;
        branchName = head.Name;
        return (target, head);
    }

    public async Task<string> MarkdownAsync(ClosedCard closed, string board, CancellationToken ct)
    {
        var file = $"quadros/{Rules.Id(board)}/{Rules.Id(closed.Column)}/{Rules.Id(closed.Id)}.md";
        var (target, head) = await AuthorizeAsync(true, ct);
        return await github.HistoricalAsync(token, target, head.Revision!, closed.Revision, file, ct);
    }

    public async Task<RepositoryState> ReadAsync(CancellationToken ct)
    {
        var (target, head) = await AuthorizeAsync(command != null, ct);
        IReadOnlyDictionary<string, string>? files = null;
        if (command == null && github.Cache is { } cache)
        {
            readRevision = head.Revision!;
            var key = new WorkspaceReadCache.Key(github.Session, userId, installation, repository, target.Owner,
                target.Account, target.Name, target.Visibility, connection!.Value, head.Name, readRevision);
            var (slot, hit) = cache.Begin(key, ct);
            files = hit;
            if (hit == null) pending = slot;
        }
        files ??= (await github.ReadFilesAsync(token, target, head, ct)).Files;
        if (pending != null) candidate = files;
        if (command != null) fileSizes = files.ToDictionary(f => f.Key, f => WorkspaceFiles.Utf8.GetByteCount(f.Value));
        var history = await github.HistoryAsync(token, target, head.Revision!, ct);
        var name = $"{target.Account}/{target.Name}";
        return new(head.Revision!, new("github", name, head.Name, $"https://github.com/{name}"), history, files);
    }

    // Do not return a snapshot (including a 409) on a grant lost during the read.
    public async Task VerifyDeliveryAsync(CancellationToken ct)
    {
        var (_, head) = await AuthorizeAsync(false, ct);
        if (readRevision != null && readRevision != head.Revision)
        {
            github.Cache?.ForgetRepository(repository);
            throw new InvalidDataException();
        }
        // The service has successfully parsed the complete workspace. Publish only after the final check.
        if (pending != null && candidate != null) github.Cache!.Publish(pending, candidate, ct);
    }

    public async Task<bool> TryCommitAsync(string revision, string subject, FileChanges changes, CancellationToken ct)
    {
        if (selected == null || command == null || branchName == null || fileSizes == null) throw Denied();
        // Never publish a revision that the individual reader would reject for exceeding its limits.
        foreach (var path in changes.Deletes) fileSizes.Remove(path);
        foreach (var (path, text) in changes.Writes) fileSizes[path] = WorkspaceFiles.Utf8.GetByteCount(text);
        GitHubAccess.CheckSize(fileSizes.Count, fileSizes.Values.DefaultIfEmpty().Max(), fileSizes.Values.Sum(n => (long)n));
        var refId = await github.RefIdAsync(token, selected, branchName, ct);
        var (target, head) = await AuthorizeAsync(true, ct);
        if (head.Revision != revision) return false;
        try
        {
            return await github.CommitToRefAsync(token, refId, revision, subject,
                command.Type == "migration" && target.Visibility == "private" ? $"Aprovação de @{login}" :
                WorkspaceAccess.Attribution(target, command, login), changes, ct);
        }
        finally
        {
            // A lost response can also mean a successful commit.
            github.Cache?.ForgetRepository(repository);
        }
    }
}
