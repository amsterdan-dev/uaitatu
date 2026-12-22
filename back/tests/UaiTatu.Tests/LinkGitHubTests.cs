using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    private sealed class InstallationHandler(Provider provider) : HttpMessageHandler
    {
        public string? Fault;
        public int Issued;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            var path = request.RequestUri!.PathAndQuery;
            Assert.Equal("api.github.com", request.RequestUri.Host);
            var token = request.Headers.Authorization!.Parameter!;
            var owner = new { id = 321, type = "Organization", login = "equipe" };
            static HttpResponseMessage Ok(object body) => new(HttpStatusCode.OK) { Content = JsonContent.Create(body) };
            if (token.StartsWith("ey", StringComparison.Ordinal))
            {
                var code = path.Contains("backend") || path.StartsWith("/app/installations/9", StringComparison.Ordinal);
                var id = code ? 9 : 7;
                var client = code ? "code" : "data";
                Assert.Equal(client, new JwtSecurityTokenHandler().ReadJwtToken(token).Issuer);
                if (path == $"/app/installations/{id}/access_tokens")
                {
                    var scope = await request.Content!.ReadFromJsonAsync<JsonElement>(ct);
                    var permission = Assert.Single(scope.GetProperty("permissions").EnumerateObject());
                    Assert.Equal(code ? "metadata" : "contents", permission.Name);
                    Assert.Equal("read", permission.Value.GetString());
                    if (scope.TryGetProperty("repository_ids", out var ids))
                        Assert.Equal(code ? 81 : 42, Assert.Single(ids.EnumerateArray()).GetInt32());
                    else Assert.Equal(code ? "backend" : "dados", Assert.Single(scope.GetProperty("repositories").EnumerateArray()).GetString());
                    Issued++;
                    return Ok(new { token = client, permissions = code ? (object)new { metadata = "read" } :
                        new { contents = "read", metadata = "read" } });
                }
                return Ok(new { id, account = owner, client_id = Fault == "client" ? "other" : client,
                    repository_selection = Fault == "all" ? "all" : "selected", suspended_at = (string?)null,
                    permissions = code ? (object)new { contents = Fault == "write" ? "write" : "read",
                        metadata = "read", pull_requests = "write" } : new { contents = "write", metadata = "read" } });
            }
            Assert.Equal(HttpMethod.Get, request.Method);
            if (path == "/installation/repositories?per_page=2")
            {
                var code = token == "code";
                return Ok(new { total_count = Fault == "wide" ? 2 : 1, repositories = new[] {
                    new { id = code ? 81 : 42, name = code ? "backend" : "dados", owner,
                        visibility = "private", archived = false, disabled = false } } });
            }
            if (path == "/repos/equipe/backend/collaborators/pessoa-teste/permission")
            {
                Assert.Equal("code", token);
                return Ok(new { permission = "admin", user = new { id = 123, login = "pessoa-teste" } });
            }
            Assert.Equal("data", token);
            Assert.StartsWith("/repos/equipe/dados", path);
            return provider.ActivationResponse(request);
        }
    }

    private LinkApps TestApps(bool memory = false)
    {
        LinkApp App(string name)
        {
            using var rsa = RSA.Create(2048);
            if (memory) return LinkApp.FromPem(name, rsa.ExportPkcs8PrivateKeyPem());
            var path = Path.Combine(temp.FullName, name + ".pem");
            File.WriteAllText(path, rsa.ExportPkcs8PrivateKeyPem());
            return new(name, path);
        }
        return new(App("data"), App("code"));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task LinkAppsLimitTokensToOneRepositoryAndOnlyCommitWithUser(bool memory)
    {
        provider.Layout = "current";
        using var handler = new InstallationHandler(provider);
        using var http = new HttpClient(handler);
        var apps = TestApps(memory);
        var links = new LinkGitHub(http, apps, TimeProvider.System);
        var code = await links.ResolveAsync(true, "equipe/backend", null, default);
        Assert.Equal(code, await links.ResolveAsync(true, null, code.Side, default));
        var actor = new Approver(123, "pessoa-teste");
        Assert.True((await links.PermissionAsync(code, actor, default))?.Admin);
        Assert.Null(await links.PermissionAsync(code, actor with { Id = 456 }, default));
        var data = await links.ResolveAsync(false, "equipe/dados", null, default);
        var files = await links.FilesAsync(data, default);
        Assert.Equal("FIN", files.Prefix);
        Assert.Empty(files.Projects);
        using var user = new HttpClient(provider, false);
        var writer = new LinkGitHub(user, apps, TimeProvider.System);
        provider.Protected = true;
        Assert.False(await writer.ConfigureAsync(data, 81, files, "token-ficticio", actor, default));
        provider.Protected = false;
        Assert.True(await writer.ConfigureAsync(data, 81, files, "token-ficticio", actor, default));
        var input = JsonSerializer.Deserialize<JsonElement>(Assert.Single(provider.Writes))
            .GetProperty("variables").GetProperty("input");
        Assert.Equal(provider.Head, input.GetProperty("expectedHeadOid").GetString());
        var changes = input.GetProperty("fileChanges");
        Assert.Empty(changes.GetProperty("deletions").EnumerateArray());
        var addition = Assert.Single(changes.GetProperty("additions").EnumerateArray());
        Assert.Equal(".uaitatu/projetos/81.json", addition.GetProperty("path").GetString());
        Assert.Equal("{\"schema\":1,\"repository\":81}\n",
            Encoding.UTF8.GetString(addition.GetProperty("contents").GetBytesFromBase64()));
    }

    [Fact]
    public async Task LinkAppsRejectOverbroadOrMismatchedInstallations()
    {
        using var handler = new InstallationHandler(provider);
        using var http = new HttpClient(handler);
        var links = new LinkGitHub(http, TestApps(), TimeProvider.System);
        foreach (var fault in new[] { "write", "client", "all", "wide" })
        {
            handler.Fault = fault;
            await Assert.ThrowsAsync<InvalidDataException>(() => links.ResolveAsync(true, "equipe/backend", null, default));
        }
        Assert.Equal(1, handler.Issued);
    }
}
