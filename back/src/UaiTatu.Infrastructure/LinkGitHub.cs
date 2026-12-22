using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.IdentityModel.Tokens;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed class LinkApp(string client, string keyFile)
{
    private readonly string key = keyFile;
    private bool InMemory { get; init; }
    public string Client { get; } = client;
    public static LinkApp FromPem(string client, string pem) => new(client, pem) { InMemory = true };
    internal bool SharesKey(LinkApp other) => key == other.key;
    internal Task<string> ReadKeyAsync(CancellationToken ct) =>
        InMemory ? Task.FromResult(key) : File.ReadAllTextAsync(key, ct);
}
public sealed record LinkApps(LinkApp Data, LinkApp Code);
public sealed record LinkRepo(LinkSide Side, string Account, string Name,
    [property: System.Text.Json.Serialization.JsonIgnore] string Token, bool Archived)
{
    public override string ToString() => $"Repository {Side.Repository}";
    public string FullName => Account + "/" + Name;
    public RepositoryTarget Target => new(Side.Installation, Side.Repository, Side.Owner, Account, Name,
        Side.Visibility, new(true, false, false));
}

public sealed record LinkFiles(string Prefix, BranchState Branch, HashSet<long> Projects, long Bytes = 0);

public interface ILinkGitHub
{
    Task<bool> IdentityAsync(string token, Approver actor, CancellationToken ct);
    Task<LinkRepo> ResolveAsync(bool project, string? fullName, LinkSide? known, CancellationToken ct);
    Task<RepositoryAccess?> PermissionAsync(LinkRepo repo, Approver actor, CancellationToken ct);
    Task<LinkFiles> FilesAsync(LinkRepo workspace, CancellationToken ct);
    Task<bool> ConfigureAsync(LinkRepo workspace, long project, LinkFiles files, string token, Approver actor, CancellationToken ct);
}

// Installation credentials are used only on the server. No installation can speak for the other App.
public sealed partial class LinkGitHub(HttpClient client, LinkApps apps, TimeProvider clock, string? origin = null) : ILinkGitHub
{
    private readonly GitHubAccess github = new(client);
    private const string Root = ".uaitatu/projetos/";

    private static async Task<string> Sign(LinkApp app, DateTimeOffset now, CancellationToken ct)
    {
        using var rsa = RSA.Create();
        rsa.ImportFromPem(await app.ReadKeyAsync(ct));
        var key = new RsaSecurityKey(rsa) { CryptoProviderFactory = new CryptoProviderFactory { CacheSignatureProviders = false } };
        var jwt = new JwtSecurityToken(issuer: app.Client, expires: now.AddMinutes(8).UtcDateTime,
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.RsaSha256), claims: [
                new("iat", now.AddMinutes(-1).ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture),
                    System.Security.Claims.ClaimValueTypes.Integer64)
            ]);
        return new JwtSecurityTokenHandler().WriteToken(jwt);
    }

    private async Task<JsonElement> Request(string token, string path, CancellationToken ct, object? payload = null, bool patch = false,
        Action<System.Net.Http.Headers.HttpResponseHeaders>? headers = null)
    {
        using var request = new HttpRequestMessage(patch ? HttpMethod.Patch : payload == null ? HttpMethod.Get : HttpMethod.Post,
            "https://api.github.com/" + path);
        request.Headers.Authorization = new("Bearer", token);
        request.Headers.UserAgent.ParseAdd("UaiTatu");
        request.Headers.Accept.ParseAdd("application/vnd.github+json");
        request.Headers.Add("X-GitHub-Api-Version", "2026-03-10");
        if (payload != null) request.Content = JsonContent.Create(payload);
        using var response = await client.SendAsync(request, ct);
        if (response.StatusCode == HttpStatusCode.Unauthorized && path != "user") throw new InvalidDataException();
        GitHubRateLimitException.Check(response);
        headers?.Invoke(response.Headers);
        return await response.Content.ReadFromJsonAsync<JsonElement>(ct);
    }

    public static bool ValidName(string? name) => name != null &&
        Regex.IsMatch(name, @"\A[A-Za-z0-9-]{1,39}/[A-Za-z0-9_.-]{1,100}\z") && name.Split('/')[1] is not ("." or "..");

    private static bool Matches(JsonElement user, Approver actor) => user.GetProperty("id").GetInt64() == actor.Id &&
        user.GetProperty("login").GetString() == actor.Login;

    public async Task<bool> IdentityAsync(string token, Approver actor, CancellationToken ct) =>
        Matches(await Request(token, "user", ct), actor);

    public async Task<LinkRepo> ResolveAsync(bool project, string? fullName, LinkSide? known, CancellationToken ct)
    {
        if (apps.Code.Client == apps.Data.Client || apps.Data.SharesKey(apps.Code) ||
            known == null && !ValidName(fullName)) throw new InvalidDataException();
        var app = project ? apps.Code : apps.Data;
        var jwt = await Sign(app, clock.GetUtcNow(), ct);
        var installation = await Request(jwt, known == null ? $"repos/{fullName}/installation" :
            $"app/installations/{known.Installation}", ct);
        var id = installation.GetProperty("id").GetInt64();
        var grants = installation.GetProperty("permissions");
        if (id <= 0 || known != null && id != known.Installation ||
            installation.GetProperty("client_id").GetString() != app.Client ||
            installation.GetProperty("repository_selection").GetString() != "selected" ||
            installation.GetProperty("suspended_at").ValueKind != JsonValueKind.Null ||
            grants.GetProperty("contents").GetString() != (project ? "read" : "write") ||
            grants.GetProperty("metadata").GetString() != "read" ||
            project && grants.GetProperty("pull_requests").GetString() != "write" ||
            grants.EnumerateObject().Any(p => p.Name is not ("contents" or "metadata") &&
                !(project && p.Name == "pull_requests") && p.Value.GetString() != "none"))
            throw new InvalidDataException();

        // The link workflow never writes with an installation token or reads source code.
        var scope = new Dictionary<string, object> {
            ["permissions"] = project ? new { metadata = "read" } : new { contents = "read" }
        };
        if (known == null) scope["repositories"] = new[] { fullName!.Split('/')[1] };
        else scope["repository_ids"] = new[] { known.Repository };
        var issued = await Request(jwt, $"app/installations/{id}/access_tokens", ct, scope);
        var effective = issued.GetProperty("permissions");
        if (effective.GetProperty("metadata").GetString() != "read" ||
            !project && effective.GetProperty("contents").GetString() != "read" ||
            effective.EnumerateObject().Any(p => p.Name != "metadata" && (project || p.Name != "contents") &&
                p.Value.GetString() != "none")) throw new InvalidDataException();
        var token = issued.GetProperty("token").GetString();
        if (string.IsNullOrWhiteSpace(token)) throw new InvalidDataException();
        var list = await Request(token, "installation/repositories?per_page=2", ct);
        if (list.GetProperty("total_count").GetInt32() != 1) throw new InvalidDataException();
        var repo = list.GetProperty("repositories").EnumerateArray().Single();
        var owner = repo.GetProperty("owner");
        var side = new LinkSide(repo.GetProperty("id").GetInt64(), id, owner.GetProperty("id").GetInt64(),
            owner.GetProperty("type").GetString()!, repo.GetProperty("visibility").GetString()!);
        var result = new LinkRepo(side, owner.GetProperty("login").GetString()!, repo.GetProperty("name").GetString()!,
            token, repo.GetProperty("archived").GetBoolean());
        if (side.Repository <= 0 || side.Owner <= 0 || side.OwnerType is not ("User" or "Organization") ||
            side.Owner != installation.GetProperty("account").GetProperty("id").GetInt64() ||
            known != null && side.Repository != known.Repository || !ValidName(result.FullName) ||
            fullName != null && !string.Equals(result.FullName, fullName, StringComparison.OrdinalIgnoreCase) ||
            repo.GetProperty("disabled").GetBoolean()) throw new InvalidDataException();
        return result;
    }

    public Task<RepositoryAccess?> PermissionAsync(LinkRepo repo, Approver actor, CancellationToken ct) =>
        RoleAsync(repo, actor, "read", ct);

    private async Task<RepositoryAccess?> RoleAsync(LinkRepo repo, Approver actor, string grant, CancellationToken ct)
    {
        if (!Regex.IsMatch(actor.Login, @"\A[A-Za-z0-9-]{1,100}\z")) return null;
        try
        {
            var info = await Request(repo.Token, $"repos/{repo.FullName}/collaborators/{actor.Login}/permission", ct);
            var role = info.GetProperty("permission").GetString();
            if (role == "none" || !Matches(info.GetProperty("user"), actor)) return null;
            return RepositoryAccess.Evaluate(actor.Id, repo.Side.Owner, repo.Side.OwnerType, grant, repo.Archived, role);
        }
        catch (HttpRequestException e) when (e.StatusCode == HttpStatusCode.NotFound) { return null; }
    }

    public async Task<LinkFiles> FilesAsync(LinkRepo workspace, CancellationToken ct)
    {
        BranchState branch;
        try { branch = await github.BranchAsync(workspace.Token, workspace.Target, ct); }
        catch (HttpRequestException e) when (e.StatusCode == HttpStatusCode.Unauthorized) { throw new InvalidDataException(); }
        if (branch.Revision == null) throw new InvalidDataException();
        var path = $"repos/{workspace.FullName}/git/";
        var tree = await Request(workspace.Token, path + $"trees/{branch.Revision}?recursive=1", ct);
        if (tree.GetProperty("truncated").GetBoolean()) throw new InvalidDataException();
        var projects = new HashSet<long>();
        string? prefix = null;
        long total = 0;
        var count = 0;
        foreach (var item in tree.GetProperty("tree").EnumerateArray())
        {
            var name = item.GetProperty("path").GetString()!;
            if (name != WorkspaceFiles.Registry && !name.StartsWith(Root, StringComparison.Ordinal)) continue;
            if (item.GetProperty("mode").GetString() != "100644" || item.GetProperty("type").GetString() != "blob")
                throw new InvalidDataException();
            var size = item.GetProperty("size").GetInt32();
            GitHubAccess.CheckSize(++count, size, total += size);
            var sha = item.GetProperty("sha").GetString()!;
            if (!Rules.Revision().IsMatch(sha)) throw new InvalidDataException();
            var blob = await Request(workspace.Token, path + "blobs/" + sha, ct);
            if (blob.GetProperty("sha").GetString() != sha || blob.GetProperty("encoding").GetString() != "base64")
                throw new InvalidDataException();
            var bytes = Convert.FromBase64String(blob.GetProperty("content").GetString()!);
            if (bytes.Length != size) throw new InvalidDataException();
            var content = WorkspaceFiles.Utf8.GetString(bytes);
            if (name == WorkspaceFiles.Registry)
                prefix = new WorkspaceFiles().Read(new Dictionary<string, string> { [name] = content }).Numbering!.Prefix;
            else
            {
                using var doc = JsonDocument.Parse(content, new JsonDocumentOptions { AllowDuplicateProperties = false });
                var project = doc.RootElement.GetProperty("repository").GetInt64();
                if (project <= 0 || name != $"{Root}{project}.json" || doc.RootElement.GetProperty("schema").GetInt32() != 1 ||
                    !projects.Add(project)) throw new InvalidDataException();
            }
        }
        return new(prefix ?? "", branch, projects, total);
    }

    public async Task<bool> ConfigureAsync(LinkRepo workspace, long project, LinkFiles files, string token,
        Approver actor, CancellationToken ct)
    {
        var target = workspace.Target;
        var refId = await github.RefIdAsync(token, target, files.Branch.Name, ct);
        var current = await github.CheckAsync(token, actor.Id, actor.Login, target.Installation, target.Repository, ct);
        if (current == null || !current.Access.Admin || !current.Access.Write ||
            (current with { Access = target.Access }) != target || files.Branch.Protected ||
            await github.BranchAsync(token, current, ct) != files.Branch) return false;
        var text = JsonSerializer.Serialize(new { schema = 1, repository = project }) + "\n";
        GitHubAccess.CheckSize(files.Projects.Count + 2, text.Length, files.Bytes + text.Length);
        return await github.CommitToRefAsync(token, refId, files.Branch.Revision!, "Configurar projeto do workspace",
            null, new(new() { [$"{Root}{project}.json"] = text }, []), ct);
    }
}
