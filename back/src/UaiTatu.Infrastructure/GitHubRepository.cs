using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.IdentityModel.Tokens;
using Octokit;
using UaiTatu.Core;
using Commit = UaiTatu.Core.Commit;

namespace UaiTatu.Infrastructure;

public sealed record GitHubSettings(string Owner, string Repository, string Branch, string AppId, string KeyFile);

public sealed class InstallationSession(GitHubSettings settings, TimeProvider time) : IDisposable
{
    private readonly SemaphoreSlim gate = new(1);
    private AccessToken? token;
    private static readonly Octokit.ProductHeaderValue Product = new("UaiTatu");

    public async Task<string> TokenAsync(CancellationToken ct)
    {
        await gate.WaitAsync(ct);
        try
        {
            var now = time.GetUtcNow();
            if (token is not null && token.ExpiresAt > now.AddMinutes(2)) return token.Token;
            using var rsa = RSA.Create();
            rsa.ImportFromPem(await File.ReadAllTextAsync(settings.KeyFile, ct));
            var credentials = new SigningCredentials(new RsaSecurityKey(rsa) { CryptoProviderFactory =
                new CryptoProviderFactory { CacheSignatureProviders = false } }, SecurityAlgorithms.RsaSha256);
            var jwt = new JwtSecurityToken(issuer: settings.AppId, expires: now.AddMinutes(8).UtcDateTime,
                signingCredentials: credentials, claims: [
                    new("iat", now.AddMinutes(-1).ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture),
                        System.Security.Claims.ClaimValueTypes.Integer64)
                ]);
            var app = new GitHubClient(Product)
            {
                Credentials = new Credentials(new JwtSecurityTokenHandler().WriteToken(jwt), AuthenticationType.Bearer)
            };
            var installation = await app.GitHubApps.GetRepositoryInstallationForCurrent(settings.Owner, settings.Repository).WaitAsync(ct);
            if (installation.SuspendedAt is not null ||
                !string.Equals(installation.Permissions?.Contents.ToString(), "write", StringComparison.OrdinalIgnoreCase))
                throw new WorkspaceException("Confira a instalação da GitHub App e o acesso de escrita ao conteúdo.");
            token = await app.GitHubApps.CreateInstallationToken(installation.Id).WaitAsync(ct);
            return token.Token;
        }
        finally { gate.Release(); }
    }

    public void Dispose() => gate.Dispose();
}

public sealed class GitHubRepository(GitHubSettings settings, InstallationSession auth, HttpClient http) : IWorkspaceRepository, IRevisionReader
{
    // The typed client lives for one workspace operation. Reuse immutable blobs only
    // while re-reading the branch after a write or retry, never across sessions.
    private readonly Dictionary<string, string> blobsBySha = new(StringComparer.Ordinal);

    public async Task<string> MarkdownAsync(ClosedCard closed, string board, CancellationToken ct)
    {
        var file = $"quadros/{Rules.Id(board)}/{Rules.Id(closed.Column)}/{Rules.Id(closed.Id)}.md";
        var token = await auth.TokenAsync(ct);
        var head = (await ReadAsync(ct)).Revision;
        var target = new RepositoryTarget(0, 0, 0, settings.Owner, settings.Repository, "", new(true, true, false));
        return await new GitHubAccess(http).HistoricalAsync(token, target, head, closed.Revision, file, ct);
    }

    public async Task<RepositoryState> ReadAsync(CancellationToken cancellationToken)
    {
        var ct = cancellationToken;
        var owner = settings.Owner;
        var repo = settings.Repository;
        var client = new GitHubClient(new Octokit.ProductHeaderValue("UaiTatu"))
        {
            Credentials = new Credentials(await auth.TokenAsync(ct))
        };
        var head = await client.Git.Reference.Get(owner, repo, $"heads/{settings.Branch}").WaitAsync(ct);
        var revision = head.Object.Sha;
        var root = await client.Git.Commit.Get(owner, repo, revision).WaitAsync(ct);
        var tree = await client.Git.Tree.Get(owner, repo, root.Tree.Sha).WaitAsync(ct);
        if (tree.Truncated) throw Incomplete();
        var folder = tree.Tree.SingleOrDefault(entry => entry.Path == "quadros");
        var files = new Dictionary<string, string>();
        if (folder != null)
        {
            if (folder.Mode != "040000") throw Incomplete();
            var data = await client.Git.Tree.GetRecursive(owner, repo, folder.Sha).WaitAsync(ct);
            if (data.Truncated || data.Tree.Any(e => e.Mode is "120000" or "160000")) throw Incomplete();
            var items = data.Tree.Where(e => e.Mode != "040000" && WorkspaceFiles.Managed("quadros/" + e.Path));
            foreach (var group in items.Chunk(6))
            {
                var blobs = await Task.WhenAll(group.Select(async item =>
                {
                    if (blobsBySha.TryGetValue(item.Sha, out var cached)) return (item.Path, item.Sha, Text: cached);
                    var blob = await client.Git.Blob.Get(owner, repo, item.Sha).WaitAsync(ct);
                    var bytes = Convert.FromBase64String(blob.Content);
                    if (bytes.Length != blob.Size) throw Incomplete();
                    return (item.Path, item.Sha, Text: WorkspaceFiles.Utf8.GetString(bytes));
                }));
                foreach (var file in blobs)
                {
                    files.Add("quadros/" + file.Path, file.Text);
                    blobsBySha[file.Sha] = file.Text;
                }
            }
        }
        var commits = await client.Repository.Commit.GetAll(owner, repo, new CommitRequest { Sha = revision, Path = "quadros" },
            new ApiOptions { StartPage = 1, PageCount = 1, PageSize = 20 }).WaitAsync(ct);
        var name = $"{owner}/{repo}";
        return new(revision, new("github", name, settings.Branch, $"https://github.com/{name}"),
            commits.Select(c => new Commit(c.Sha, c.Commit.Author.Date, c.Commit.Message.Split('\n')[0])).ToArray(), files);
    }

    private static WorkspaceException Incomplete() => new("Confira a árvore Git. Use apenas arquivos e pastas comuns em quadros.");

    public async Task<bool> TryCommitAsync(string revision, string subject, FileChanges changes, CancellationToken cancellationToken)
    {
        var token = await auth.TokenAsync(cancellationToken);
        return await CommitAsync(http, token, settings, revision, subject, changes, cancellationToken);
    }

    internal static Task<bool> CommitAsync(HttpClient client, string token, GitHubSettings settings,
        string revision, string subject, FileChanges changes, CancellationToken ct)
        => CommitAsync(client, token, settings.Owner, settings.Repository, settings.Branch,
            revision, subject, changes, ct);

    internal static async Task<bool> CommitAsync(HttpClient client, string token, string owner, string repository,
        string branchName, string revision, string subject, FileChanges changes, CancellationToken ct)
        => await CommitAsync(client, token, new { repositoryNameWithOwner = $"{owner}/{repository}", branchName },
            revision, subject, null, changes, ct);

    internal static async Task<bool> CommitAsync(HttpClient client, string token, object branch,
        string revision, string subject, string? body, FileChanges changes, CancellationToken ct)
    {
        const string query = """
            mutation SaveWorkspace($input: CreateCommitOnBranchInput!) {
              createCommitOnBranch(input: $input) { commit { oid } }
            }
            """;
        var input = new {
            branch,
            expectedHeadOid = revision,
            message = new { headline = subject, body },
            fileChanges = new {
                additions = changes.Writes.Select(p => new { path = p.Key, contents = Convert.ToBase64String(WorkspaceFiles.Utf8.GetBytes(p.Value)) }),
                deletions = changes.Deletes.Select(path => new { path })
            }
        };
        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.github.com/graphql")
        {
            Content = JsonContent.Create(new { query, variables = new { input } })
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Headers.UserAgent.ParseAdd("UaiTatu");
        using var response = await client.SendAsync(request, ct);
        GitHubRateLimitException.Check(response);
        var json = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        if (json.TryGetProperty("errors", out var errors))
        {
            GitHubRateLimitException.Check(response, errors);
            // A permission or branch-rule failure must never be retried as a revision race.
            if (errors.GetArrayLength() > 0 && errors.EnumerateArray().All(e =>
                e.TryGetProperty("type", out var type) && type.GetString() == "STALE_DATA"))
                return false;
            throw new WorkspaceException("Gravação não confirmada. Atualize o quadro e confira as permissões da branch.");
        }
        return json.GetProperty("data").GetProperty("createCommitOnBranch").GetProperty("commit").GetProperty("oid").GetString() is { Length: 40 }
            ? true : throw new WorkspaceException("O GitHub não confirmou o commit. Atualize o quadro.");
    }
}
