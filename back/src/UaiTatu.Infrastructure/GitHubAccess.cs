using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed record AvailableRepository(string Id, string Name, string Visibility, bool Archived);
public sealed record AvailableInstallation(string Id, string Account, string? Contents,
    IReadOnlyList<AvailableRepository> Repositories);

// The user token scopes both lists to this App and the signed-in account. Never use the installation PEM here.
public sealed partial class GitHubAccess(HttpClient client, WorkspaceReadCache? cache = null, Guid session = default,
    GitHubReadMetrics? metrics = null)
{
    internal WorkspaceReadCache? Cache { get; } = session == Guid.Empty ? null : cache;
    internal Guid Session { get; } = session;
    private sealed record Account(long Id, string Login, string Type);
    private sealed record Grants(string? Contents = null);
    private sealed record Installation(long Id, Account Account, Grants Permissions,
        [property: JsonPropertyName("suspended_at")] DateTimeOffset? SuspendedAt);
    private sealed record Repository(long Id, string Name, Account Owner, string Visibility, bool Archived, bool Disabled);

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        RespectRequiredConstructorParameters = true
    };

    private static string Id(long id) => id.ToString(System.Globalization.CultureInfo.InvariantCulture);

    private async Task<JsonElement> GetAsync(string token, string path, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "https://api.github.com/" + path);
        request.Headers.Authorization = new("Bearer", token);
        request.Headers.UserAgent.ParseAdd("UaiTatu");
        request.Headers.Accept.ParseAdd("application/vnd.github+json");
        request.Headers.Add("X-GitHub-Api-Version", "2026-03-10");
        using var response = await client.SendAsync(request, ct);
        metrics?.Observe(response, path);
        GitHubRateLimitException.Check(response);
        return await response.Content.ReadFromJsonAsync<JsonElement>(ct);
    }

    private async Task<List<T>> PagesAsync<T>(string token, string path, string field, CancellationToken ct)
    {
        var items = new List<T>();
        int? expected = null;
        for (var page = 1; ; page++)
        {
            var body = await GetAsync(token, $"{path}?per_page=100&page={page}", ct);
            var total = body.GetProperty("total_count").GetInt32();
            var batch = body.GetProperty(field).Deserialize<List<T>>(Json) ?? throw new InvalidDataException();
            expected ??= total;
            if (total != expected || items.Count + batch.Count > total || (batch.Count == 0 && items.Count < total))
                throw new InvalidDataException();
            items.AddRange(batch);
            if (items.Count == total) return items;
        }
    }

    private async Task<IEnumerable<Installation>> InstallationsAsync(string token, CancellationToken ct)
    {
        var all = await PagesAsync<Installation>(token, "user/installations", "installations", ct);
        if (all.DistinctBy(i => i.Id).Count() != all.Count) throw new InvalidDataException();
        var visible = all.Where(i => i.Id > 0 && i.SuspendedAt == null && i.Account is { Id: > 0, Type: "User" or "Organization" }
            && !string.IsNullOrWhiteSpace(i.Account.Login)).ToArray();
        Cache?.KeepInstallations(Session, visible.Select(i => i.Id).ToHashSet());
        return visible;
    }

    private async Task<IEnumerable<Repository>> RepositoriesAsync(string token, Installation installation, CancellationToken ct)
    {
        var all = await PagesAsync<Repository>(token, $"user/installations/{installation.Id}/repositories", "repositories", ct);
        if (all.DistinctBy(r => r.Id).Count() != all.Count) throw new InvalidDataException();
        var visible = all.Where(r => r.Id > 0 && r.Owner == installation.Account && !r.Disabled &&
            r.Visibility is "private" or "public" or "internal" && !string.IsNullOrWhiteSpace(r.Name)).ToArray();
        Cache?.KeepRepositories(Session, installation.Id, visible.Select(r => r.Id).ToHashSet());
        return visible;
    }

    public async Task<bool> CurrentUserAsync(string token, long id, string login, CancellationToken ct)
    {
        var viewer = await GetAsync(token, "user", ct);
        return id > 0 && viewer.GetProperty("id").GetInt64() == id && viewer.GetProperty("login").GetString() == login;
    }

    public async Task<List<AvailableInstallation>> ListAsync(string token, CancellationToken ct)
    {
        var result = new List<AvailableInstallation>();
        foreach (var installation in await InstallationsAsync(token, ct))
        {
            var repos = await RepositoriesAsync(token, installation, ct);
            result.Add(new(Id(installation.Id), installation.Account.Login, installation.Permissions.Contents,
                repos.Select(r => new AvailableRepository(Id(r.Id), r.Name, r.Visibility, r.Archived)).ToList()));
        }
        return result;
    }

    public async Task<RepositoryTarget?> CheckAsync(string token, long userId, string login,
        long installationId, long repositoryId, CancellationToken ct)
    {
        // Resolve both IDs again. Names and permission flags supplied by a browser are never authoritative.
        var installation = (await InstallationsAsync(token, ct)).SingleOrDefault(i => i.Id == installationId);
        if (installation == null) return null;
        var repo = (await RepositoriesAsync(token, installation, ct)).SingleOrDefault(r => r.Id == repositoryId);
        if (repo == null) return null;

        // Ask for the viewer's own role, without requiring access to the collaborator directory.
        const string query = """
            query WorkspaceAccess($owner: String!, $name: String!) {
              viewer { databaseId login }
              repository(owner: $owner, name: $name) {
                databaseId nameWithOwner viewerPermission isArchived isDisabled visibility
              }
            }
            """;
        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.github.com/graphql")
        {
            Content = JsonContent.Create(new { query, variables = new { owner = repo.Owner.Login, name = repo.Name } })
        };
        request.Headers.Authorization = new("Bearer", token);
        request.Headers.UserAgent.ParseAdd("UaiTatu");
        using var response = await client.SendAsync(request, ct);
        metrics?.Observe(response);
        GitHubRateLimitException.Check(response);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        if (body.TryGetProperty("errors", out var errors))
        {
            GitHubRateLimitException.Check(response, errors);
            throw new InvalidDataException();
        }
        var data = body.GetProperty("data");
        var viewer = data.GetProperty("viewer");
        var current = data.GetProperty("repository");
        if (viewer.ValueKind != JsonValueKind.Object || current.ValueKind != JsonValueKind.Object ||
            viewer.GetProperty("databaseId").GetInt64() != userId ||
            viewer.GetProperty("login").GetString() != login ||
            current.GetProperty("databaseId").GetInt64() != repositoryId ||
            current.GetProperty("nameWithOwner").GetString() != $"{repo.Owner.Login}/{repo.Name}" ||
            current.GetProperty("visibility").GetString() != repo.Visibility.ToUpperInvariant() ||
            current.GetProperty("isDisabled").GetBoolean() ||
            current.GetProperty("isArchived").GetBoolean() != repo.Archived) return null;
        var role = current.GetProperty("viewerPermission").GetString() switch
        {
            "ADMIN" => "admin",
            "WRITE" or "MAINTAIN" => "write",
            "READ" or "TRIAGE" => "read",
            _ => null
        };
        var access = RepositoryAccess.Evaluate(userId, repo.Owner.Id, repo.Owner.Type, installation.Permissions.Contents,
            repo.Archived, role);
        return access == null ? null : new(installationId, repositoryId, repo.Owner.Id, repo.Owner.Login,
            repo.Name, repo.Visibility, access);
    }
}
