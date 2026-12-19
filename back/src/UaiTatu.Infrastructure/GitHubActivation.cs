using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed partial class GitHubAccess
{
    private static string Repo(RepositoryTarget target) =>
        $"repos/{Uri.EscapeDataString(target.Account)}/{Uri.EscapeDataString(target.Name)}";

    public async Task<BranchState> BranchAsync(string token, RepositoryTarget target, CancellationToken ct)
    {
        var path = Repo(target);
        var details = await GetAsync(token, path, ct);
        if (details.GetProperty("id").GetInt64() != target.Repository ||
            details.GetProperty("owner").GetProperty("id").GetInt64() != target.Owner ||
            details.GetProperty("visibility").GetString() != target.Visibility)
            throw new InvalidDataException();
        var branch = details.GetProperty("default_branch").GetString();
        if (string.IsNullOrWhiteSpace(branch)) throw new InvalidDataException();
        try
        {
            var head = await GetAsync(token, $"{path}/branches/{Uri.EscapeDataString(branch)}", ct);
            if (head.GetProperty("name").GetString() != branch) throw new InvalidDataException();
            return new(branch, Sha(head.GetProperty("commit")), head.GetProperty("protected").GetBoolean());
        }
        catch (HttpRequestException e) when (e.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Conflict)
        {
            // A missing branch alone is never evidence that the repository is empty.
            var branches = await GetAsync(token, $"{path}/branches?per_page=1", ct);
            if (branches.GetArrayLength() != 0) throw;
            return new(branch, null, false);
        }
    }

    private static string Sha(JsonElement item) =>
        item.GetProperty("sha").GetString() is { } sha && Rules.Revision().IsMatch(sha) ? sha : throw new InvalidDataException();

    private static WorkspaceException Incompatible() =>
        new("Não foi possível validar o workspace completo. Confira o formato no Git ou escolha outro repositório.");

    public async Task<ActivationPlan> InspectAsync(string token, RepositoryTarget target, BranchState branch,
        IWorkspaceCodec codec, CancellationToken ct)
    {
        var (files, starter) = await ReadFilesAsync(token, target, branch, ct);
        Workspace workspace;
        try { workspace = codec.Read(files); }
        catch (WorkspaceException) { throw Incompatible(); }
        return ActivationPlan.Inspect(target, branch, workspace, starter);
    }

    internal static void CheckSize(int count, int size, long total)
    {
        if (size is < 0 or > 262144 || total > 4194304 || count > 500)
            throw new WorkspaceException("A validação local aceita até 500 arquivos, 256 KiB por arquivo e 4 MiB no total.");
    }

    internal async Task<(Dictionary<string, string> Files, bool Starter)> ReadFilesAsync(
        string token, RepositoryTarget target, BranchState branch, CancellationToken ct)
    {
        var files = new Dictionary<string, string>();
        var starter = true;
        if (branch.Revision != null)
        {
            var path = Repo(target);
            var tree = await GetAsync(token, $"{path}/git/trees/{branch.Revision}?recursive=1", ct);
            if (tree.GetProperty("truncated").GetBoolean()) throw Incompatible();
            var items = new List<(string Path, string Sha, int Size)>();
            long total = 0;
            foreach (var entry in tree.GetProperty("tree").EnumerateArray())
            {
                var name = entry.GetProperty("path").GetString() ?? throw new InvalidDataException();
                var mode = entry.GetProperty("mode").GetString();
                if (mode == "040000") continue;
                if (mode is not ("100644" or "100755") || entry.GetProperty("type").GetString() != "blob")
                    throw Incompatible();
                if (name is "README.md" or "LICENSE" or ".gitignore") continue;
                starter = false;
                if (!WorkspaceFiles.Managed(name))
                {
                    if (name.StartsWith("quadros/", StringComparison.Ordinal)) throw Incompatible();
                    continue;
                }
                var size = entry.GetProperty("size").GetInt32();
                total += size;
                CheckSize(items.Count + 1, size, total);
                items.Add((name, Sha(entry), size));
            }
            foreach (var batch in items.GroupBy(x => x.Sha).Chunk(6))
            {
                var contents = await Task.WhenAll(batch.Select(async group =>
                {
                    var blob = await GetAsync(token, $"{path}/git/blobs/{group.Key}", ct);
                    if (Sha(blob) != group.Key || blob.GetProperty("encoding").GetString() != "base64")
                        throw Incompatible();
                    var bytes = Convert.FromBase64String(blob.GetProperty("content").GetString()!);
                    if (group.Any(x => x.Size != bytes.Length)) throw Incompatible();
                    try { return (Group: group, Text: WorkspaceFiles.Utf8.GetString(bytes)); }
                    catch (DecoderFallbackException) { throw Incompatible(); }
                }));
                foreach (var (group, text) in contents)
                    foreach (var item in group) files.Add(item.Path, text);
            }
        }
        return (files, starter);
    }

    public async Task<bool> InitializeAsync(string token, ActivationPlan plan, string prefix, CancellationToken ct)
    {
        var target = plan.Target;
        var text = WorkspaceFiles.IndexText(Numbering.Create(prefix, []));
        const string message = "Iniciar workspace do UaiTatu";
        if (plan.Branch.Revision is { } revision)
            return await GitHubRepository.CommitAsync(client, token, target.Account, target.Name, plan.Branch.Name,
                revision, message, new(new() { [WorkspaceFiles.Registry] = text }, []), ct);

        // No head to compare. Create exactly one new path, never supply an overwrite SHA.
        using var request = new HttpRequestMessage(HttpMethod.Put,
            $"https://api.github.com/{Repo(target)}/contents/{WorkspaceFiles.Registry}")
        {
            Content = JsonContent.Create(new { message, branch = plan.Branch.Name,
                content = Convert.ToBase64String(WorkspaceFiles.Utf8.GetBytes(text)) })
        };
        request.Headers.Authorization = new("Bearer", token);
        request.Headers.UserAgent.ParseAdd("UaiTatu");
        request.Headers.Add("X-GitHub-Api-Version", "2026-03-10");
        using var response = await client.SendAsync(request, ct);
        if (response.StatusCode is HttpStatusCode.Conflict or HttpStatusCode.UnprocessableEntity) return false;
        GitHubRateLimitException.Check(response);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        return response.StatusCode == HttpStatusCode.Created &&
            body.GetProperty("commit").GetProperty("parents").GetArrayLength() == 0;
    }
}
