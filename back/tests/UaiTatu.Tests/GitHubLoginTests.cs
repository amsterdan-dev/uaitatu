using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.DependencyInjection;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests : IDisposable
{
    private const string Origin = "https://teste.example";
    private const string Callback = "/auth/github/callback";
    private readonly DirectoryInfo temp = Directory.CreateTempSubdirectory("uaitatu-login-");
    private readonly Clock clock = new();
    private readonly Provider provider = new();
    private readonly WebApplicationFactory<Program> app;

    public GitHubLoginTests()
    {
        var secret = Path.Combine(temp.FullName, "client");
        File.WriteAllText(secret, "segredo-ficticio\n");
        app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
        {
            builder.UseSetting("TRAMA_DATA_DIR", temp.FullName)
                .UseSetting("TRAMA_GITHUB_REPO", "")
                .UseSetting("TRAMA_ACCESS_KEY", "")
                .UseSetting("UAITATU_ORIGIN", Origin)
                .UseSetting("UAITATU_BETA_CAPACITY", "1")
                .UseSetting("UAITATU_GITHUB_CLIENT_ID", "app-ficticia")
                .UseSetting("UAITATU_GITHUB_CLIENT_SECRET_FILE", secret);
            builder.ConfigureServices(s =>
            {
                s.AddSingleton<TimeProvider>(clock);
                s.AddSingleton<UaiTatu.Core.IWorkspaceBackup>(provider);
                s.AddSingleton<UaiTatu.Infrastructure.ILinkGitHub>(provider);
                s.Configure<OAuthOptions>("GitHub", o => o.BackchannelHttpHandler = provider);
                s.Configure<CookieAuthenticationOptions>("Cookies", o => o.TimeProvider = clock);
            });
        });
    }

    public void Dispose()
    {
        app.Dispose();
        temp.Delete(true);
    }

    private HttpClient Browser(bool cookies = true) => app.CreateClient(new()
    {
        BaseAddress = new(Origin), AllowAutoRedirect = false, HandleCookies = cookies
    });

    private async Task<string> StartAsync(HttpClient client)
    {
        using var start = new HttpRequestMessage(HttpMethod.Post, "/auth/github/start");
        start.Headers.Add("Origin", Origin);
        start.Headers.Add("X-Forwarded-Host", "invalido.example");
        var result = await client.SendAsync(start);
        Assert.Equal(HttpStatusCode.Redirect, result.StatusCode);
        var cookie = Assert.Single(result.Headers.GetValues("Set-Cookie"));
        Assert.Contains("secure", cookie);
        Assert.Contains("httponly", cookie);
        Assert.Contains("samesite=lax", cookie);
        var url = result.Headers.Location!;
        Assert.Equal("https://github.com/login/oauth/authorize", url.GetLeftPart(UriPartial.Path));
        Assert.DoesNotContain("segredo-ficticio", url.AbsoluteUri);
        var query = QueryHelpers.ParseQuery(url.Query);
        Assert.Equal(Origin + Callback, query["redirect_uri"].ToString());
        Assert.Equal("app-ficticia", query["client_id"].ToString());
        Assert.Equal("", query["scope"].ToString());
        Assert.Equal("S256", query["code_challenge_method"].ToString());
        provider.Challenge = query["code_challenge"].ToString();
        Assert.Equal(43, provider.Challenge.Length);
        return query["state"].ToString();
    }

    private static async Task AssertAnonymous(HttpClient client)
    {
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session");
        Assert.True(session.GetProperty("individual").GetBoolean());
        Assert.Equal(JsonValueKind.Null, session.GetProperty("login").ValueKind);
    }

    [Fact]
    public async Task LoginUsesVerifiedIdentityAndLogoutInvalidatesCopiedCookie()
    {
        using var client = Browser();
        using var other = Browser(false);
        await AssertAnonymous(client);
        Assert.Equal(HttpStatusCode.MethodNotAllowed, (await client.PostAsJsonAsync("/api/session", new { key = "abc" })).StatusCode);
        var state = await StartAsync(client);
        var response = await client.GetAsync($"{Callback}?state={state}&code=exemplo&login=falso&returnUrl=https://invalido.example");
        Assert.Equal("/", response.Headers.Location?.OriginalString);
        Assert.True(provider.ValidExchange);
        Assert.True(provider.ValidUserRequest);
        var cookie = response.Headers.GetValues("Set-Cookie").Single(c => c.StartsWith("uaitatu.identity="));
        Assert.Contains("secure", cookie);
        Assert.Contains("httponly", cookie);
        Assert.DoesNotContain("token-ficticio", cookie);
        var session = await client.GetAsync("/api/session");
        Assert.True(session.Headers.CacheControl?.NoStore);
        Assert.Equal("""{"individual":true,"login":"pessoa-teste"}""", await session.Content.ReadAsStringAsync());
        await AssertAnonymous(other);
        var demo = await client.GetFromJsonAsync<JsonElement>("/api/workspace");
        Assert.Equal("local", demo.GetProperty("state").GetProperty("source").GetProperty("type").GetString());
        Assert.False(Directory.Exists(Path.Combine(temp.FullName, "repo.git")));
        Assert.Equal(HttpStatusCode.OK, (await client.DeleteAsync("/api/session")).StatusCode);
        await AssertAnonymous(client);
        other.DefaultRequestHeaders.Add("Cookie", cookie.Split(';')[0]);
        await AssertAnonymous(other);
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    [Fact]
    public async Task SessionExpiresEvenWithRecentActivity()
    {
        using var client = Browser();
        var state = await StartAsync(client);
        await client.GetAsync($"{Callback}?state={state}&code=exemplo");
        clock.Now = clock.Now.AddHours(7);
        var session = await client.GetFromJsonAsync<JsonElement>("/api/session");
        Assert.Equal("pessoa-teste", session.GetProperty("login").GetString());
        clock.Now = clock.Now.AddMinutes(61);
        await AssertAnonymous(client);
    }

    [Fact]
    public async Task RejectsWrongOriginForeignBrowserInvalidStateAndDenial()
    {
        using var client = Browser();
        using var other = Browser();
        using var start = new HttpRequestMessage(HttpMethod.Post, "/auth/github/start");
        start.Headers.Add("Origin", "https://invalido.example");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(start)).StatusCode);
        var state = await StartAsync(client);
        foreach (var result in new[]
        {
            await other.GetAsync($"{Callback}?state={state}&code=exemplo"),
            await client.GetAsync($"{Callback}?state=adulterado&code=exemplo"),
            await client.GetAsync($"{Callback}?state={state}&error=access_denied"),
            await client.GetAsync($"{Callback}?state={state}&code=exemplo")
        })
            Assert.Equal("/?login=erro", result.Headers.Location?.OriginalString);
        Assert.Equal(0, provider.Calls);
        await AssertAnonymous(client);
        await AssertAnonymous(other);
    }

    [Theory]
    [InlineData("token")]
    [InlineData("user")]
    [InlineData("invalid")]
    public async Task ProviderFailureDoesNotOpenSessionOrExposeDetails(string failure)
    {
        provider.Failure = failure;
        using var client = Browser();
        var state = await StartAsync(client);
        var result = await client.GetAsync($"{Callback}?state={state}&code=exemplo");
        Assert.Equal("/?login=erro", result.Headers.Location?.OriginalString);
        Assert.Empty(await result.Content.ReadAsStringAsync());
        await AssertAnonymous(client);
    }

    [Theory]
    [InlineData("TRAMA_ACCESS_KEY", "chave-compartilhada")]
    [InlineData("TRAMA_GITHUB_REPO", "exemplo/privado")]
    [InlineData("UAITATU_ORIGIN", "http://externo.example")]
    [InlineData("UAITATU_GITHUB_CLIENT_ID", "")]
    public void UnsafeConfigurationFailsAtStartup(string name, string value)
    {
        using var invalid = app.WithWebHostBuilder(b => b.UseSetting(name, value));
        Assert.Throws<InvalidOperationException>(() => invalid.CreateClient());
    }

    private const string Catalog = "/api/github/installations";
    private const string Check = Catalog + "/7/repositories/42";

    private async Task SignInAsync(HttpClient client)
    {
        var state = await StartAsync(client);
        var response = await client.GetAsync($"{Callback}?state={state}&code=exemplo");
        Assert.Equal("/", response.Headers.Location?.OriginalString);
    }

    [Fact]
    public async Task ListsOnlyActiveInstallationsAndMatchingRepositoriesAcrossPages()
    {
        using var client = Browser();
        using var other = Browser();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(Catalog)).StatusCode);
        await SignInAsync(client);
        var response = await client.GetAsync(Catalog);
        Assert.True(response.Headers.CacheControl?.NoStore);
        var body = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("token-ficticio", body);
        Assert.DoesNotContain("nao-guardar", body);
        Assert.DoesNotContain("sigiloso", body);
        var json = JsonSerializer.Deserialize<JsonElement>(body);
        var item = Assert.Single(json.GetProperty("installations").EnumerateArray());
        Assert.Equal("7", item.GetProperty("id").GetString());
        var repo = Assert.Single(item.GetProperty("repositories").EnumerateArray());
        Assert.Equal("42", repo.GetProperty("id").GetString());
        Assert.Equal("private", repo.GetProperty("visibility").GetString());
        Assert.Equal("dados", repo.GetProperty("name").GetString());
        Assert.Equal(4, provider.AccessRequests);
        Assert.Equal(HttpStatusCode.Unauthorized, (await other.GetAsync(Check)).StatusCode);
        await client.DeleteAsync("/api/session");
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(Catalog)).StatusCode);
        Assert.Equal(4, provider.AccessRequests);
    }

    [Theory]
    [InlineData("triage", "write", false, false, false)]
    [InlineData("maintain", "write", false, true, false)]
    [InlineData("admin", "write", false, true, true)]
    [InlineData("write", "write", false, true, false)]
    [InlineData("read", "write", false, false, false)]
    [InlineData("admin", "read", false, false, true)]
    [InlineData("write", "write", true, false, false)]
    public async Task CombinesCurrentUserAndInstallationPermissions(string role, string contents,
        bool archived, bool write, bool admin)
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.Role = role;
        provider.Contents = contents;
        provider.Archived = archived;
        var response = await client.GetFromJsonAsync<JsonElement>(Check);
        var access = response.GetProperty("access");
        Assert.True(access.GetProperty("read").GetBoolean());
        Assert.Equal(write, access.GetProperty("write").GetBoolean());
        Assert.Equal(admin, access.GetProperty("admin").GetBoolean());
        Assert.Equal(1, provider.PermissionRequests);
    }

    [Theory]
    [InlineData("login")]
    [InlineData("id")]
    [InlineData("owner")]
    [InlineData("disabled")]
    [InlineData("archived")]
    [InlineData("visibility")]
    [InlineData("null")]
    [InlineData("partial")]
    public async Task ViewerPermissionRejectsInconsistentOrPartialMetadata(string issue)
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.ViewerIssue = issue;
        var response = await client.GetAsync(Check);
        Assert.Equal(issue == "partial" ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.NotFound, response.StatusCode);
        Assert.Empty(await response.Content.ReadAsStringAsync());
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task RechecksThePairAndNeverGrantsPersonalAdministrationToAnotherUser()
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.OwnerType = "User";
        var first = await client.GetFromJsonAsync<JsonElement>(Check);
        Assert.False(first.GetProperty("access").GetProperty("admin").GetBoolean());
        provider.OwnerId = 123;
        var second = await client.GetFromJsonAsync<JsonElement>(Check);
        Assert.True(second.GetProperty("access").GetProperty("admin").GetBoolean());
        provider.Removed = true;
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(Check)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(Catalog + "/8/repositories/42")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(Catalog + "/7/repositories/91")).StatusCode);
        Assert.Equal(2, provider.PermissionRequests);
    }

    [Theory]
    [InlineData("none", "write", 123)]
    [InlineData("admin", "unknown", 123)]
    [InlineData("admin", "write", 999)]
    public async Task MissingOrInconsistentGrantsAreNotConfirmed(string role, string contents, int user)
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.Role = role;
        provider.Contents = contents;
        provider.ReturnedUserId = user;
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(Check)).StatusCode);
    }

    [Theory]
    [InlineData(401, 401)]
    [InlineData(403, 403)]
    [InlineData(404, 403)]
    [InlineData(429, 429)]
    [InlineData(500, 503)]
    public async Task ProviderFailureDiscardsPartialResultsAndRevocationEndsSession(int upstream, int status)
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.AccessError = (HttpStatusCode)upstream;
        var result = await client.GetAsync(Catalog);
        Assert.Equal(status, (int)result.StatusCode);
        Assert.Empty(await result.Content.ReadAsStringAsync());
        provider.AccessError = null;
        if (status == 401)
        {
            await AssertAnonymous(client);
            Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(Catalog)).StatusCode);
        }
        else Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(Catalog)).StatusCode);
    }

    [Fact]
    public async Task SeparateUserTokensNeverShareInstallationsOrPermissions()
    {
        using var first = Browser();
        using var second = Browser();
        await SignInAsync(first);
        provider.SecondLogin = true;
        await SignInAsync(second);
        var result = await second.GetFromJsonAsync<JsonElement>(Catalog);
        Assert.Equal("outra-pessoa", result.GetProperty("login").GetString());
        Assert.Empty(result.GetProperty("installations").EnumerateArray());
        Assert.Equal(HttpStatusCode.NotFound, (await second.GetAsync(Check)).StatusCode);
        Assert.Equal(0, provider.PermissionRequests);
        var verified = await first.GetFromJsonAsync<JsonElement>(Check);
        Assert.Equal("pessoa-teste", verified.GetProperty("login").GetString());
        Assert.True(verified.GetProperty("access").GetProperty("write").GetBoolean());
    }

    [Theory]
    [InlineData("duplicate")]
    [InlineData("empty")]
    [InlineData("changed")]
    public async Task UnstablePagesNeverYieldPartialAccess(string issue)
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.PageIssue = issue;
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await client.GetAsync(Catalog)).StatusCode);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await client.GetAsync(Check)).StatusCode);
        Assert.Equal(0, provider.PermissionRequests);
    }

    [Fact]
    public async Task ShortTokenLifetimeLimitsSession()
    {
        using var client = Browser();
        provider.ExpiresIn = 60;
        await SignInAsync(client);
        clock.Now = clock.Now.AddMinutes(2);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(Catalog)).StatusCode);
        await AssertAnonymous(client);
    }

    private sealed partial class Provider : HttpMessageHandler
    {
        public bool SecondLogin { get; set; }
        public string? SecondRole { get; set; }
        public bool SecondTokenRevoked { get; set; }
        public string? PageIssue { get; set; }
        public int AccessRequests { get; private set; }
        public int PermissionRequests { get; private set; }
        public int OwnerId { get; set; } = 321;
        public string OwnerType { get; set; } = "Organization";
        public bool Removed { get; set; }
        public bool Archived { get; set; }
        public string Role { get; set; } = "admin";
        public string Contents { get; set; } = "write";
        public int ReturnedUserId { get; set; } = 123;
        public int ExpiresIn { get; set; } = 28800;
        public HttpStatusCode? AccessError { get; set; }

        public string? ViewerIssue { get; set; }

        private HttpResponseMessage Access(HttpRequestMessage request, JsonElement? variables = null)
        {
            AccessRequests++;
            var second = request.Headers.Authorization?.ToString() == "Bearer outro-token";
            if (!second && request.Headers.Authorization?.ToString() != "Bearer token-ficticio"
                || request.RequestUri?.GetLeftPart(UriPartial.Authority) != "https://api.github.com")
                throw new InvalidOperationException();
            var account = new { id = OwnerId, login = "equipe", type = OwnerType };
            var permissions = new { contents = Contents };
            var repo = new { id = 42, name = "dados", owner = account, visibility = Visibility,
                archived = Archived, disabled = Removed, description = "sigiloso" };
            static HttpResponseMessage Ok(object body) => new(HttpStatusCode.OK) { Content = JsonContent.Create(body) };
            switch (request.RequestUri.PathAndQuery)
            {
                case "/user/installations?per_page=100&page=1":
                    if (second && SecondRole == null)
                        return Ok(new { total_count = 0, installations = Array.Empty<object>() });
                    return Ok(new { total_count = 2, installations = new[] {
                        new { id = 8, account, permissions, suspended_at = "2026-01-01T00:00:00Z" } } });
                case "/user/installations?per_page=100&page=2":
                    return Ok(new { total_count = 2, installations = new[] {
                        new { id = 7, account, permissions, suspended_at = (string?)null } } });
                case "/user/installations/7/repositories?per_page=100&page=1":
                    return Ok(new { total_count = 2, repositories = new[] { repo } });
                case "/user/installations/7/repositories?per_page=100&page=2":
                    if (TwoRepositories) return Ok(new { total_count = 2, repositories = new[] { repo with { id = 43, name = "outro" } } });
                    if (PageIssue == "duplicate") return Ok(new { total_count = 2, repositories = new[] { repo } });
                    if (PageIssue == "changed") return Ok(new { total_count = 3, repositories = new[] { repo } });
                    if (PageIssue == "empty") return Ok(new { total_count = 2, repositories = Array.Empty<object>() });
                    if (AccessError is { } status) return new(status) { Content = new StringContent("sigiloso") };
                    return Ok(new { total_count = 2, repositories = new[] { repo with { id = 91,
                        owner = account with { id = 999 } } } });
                case "/graphql" when variables is { } input:
                    Assert.Equal("equipe", input.GetProperty("owner").GetString());
                    var name = input.GetProperty("name").GetString();
                    Assert.True(name == "dados" || TwoRepositories && name == "outro");
                    PermissionRequests++;
                    var viewer = new { databaseId = second ? 456 : ReturnedUserId,
                        login = second ? "outra-pessoa" : ViewerIssue == "login" ? "desconhecida" : "pessoa-teste" };
                    var repository = new {
                        databaseId = ViewerIssue == "id" ? 999 : name == "outro" ? 43 : 42,
                        nameWithOwner = (ViewerIssue == "owner" ? "outra/" : "equipe/") + name,
                        viewerPermission = ViewerIssue == "null" ? null : (second ? SecondRole : Role)?.ToUpperInvariant(),
                        isDisabled = ViewerIssue == "disabled",
                        isArchived = ViewerIssue == "archived" || Archived,
                        visibility = ViewerIssue == "visibility" ? "PUBLIC" : Visibility.ToUpperInvariant()
                    };
                    var data = new { viewer, repository };
                    if (ViewerIssue == "partial") return Ok(new { data, errors = new[] { new { message = "sigiloso" } } });
                    return Ok(new { data });
                default: return ActivationResponse(request);
            }
        }

        public int Calls { get; private set; }
        public string Challenge { get; set; } = "";
        public string? Failure { get; set; }
        public bool ValidExchange { get; private set; }
        public bool ValidUserRequest { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Calls++;
            if (Intercept?.Invoke(request) is { } reply) return reply;
            if (request.RequestUri?.AbsoluteUri == "https://github.com/login/oauth/access_token")
            {
                var form = QueryHelpers.ParseQuery(await request.Content!.ReadAsStringAsync(ct));
                var verifier = Encoding.ASCII.GetBytes(form["code_verifier"].ToString());
                ValidExchange = request.Method == HttpMethod.Post && form["code"] == "exemplo"
                    && form["redirect_uri"] == Origin + Callback && form["client_id"] == "app-ficticia"
                    && form["client_secret"] == "segredo-ficticio"
                    && WebEncoders.Base64UrlEncode(SHA256.HashData(verifier)) == Challenge;
                return new(HttpStatusCode.OK) { Content = Failure == "token"
                    ? JsonContent.Create(new { error = "erro-interno" })
                    : JsonContent.Create(new { access_token = SecondLogin ? "outro-token" : "token-ficticio", refresh_token = "nao-guardar", token_type = "bearer", expires_in = ExpiresIn }) };
            }
            if (request.Headers.Authorization?.ToString() == "Bearer outro-token")
            {
                if (SecondTokenRevoked) return new(HttpStatusCode.Unauthorized);
                if (request.RequestUri?.AbsolutePath == "/user")
                    return new(HttpStatusCode.OK) { Content = JsonContent.Create(new { id = 456, login = "outra-pessoa" }) };
            }
            if (request.RequestUri?.AbsolutePath != "/user")
            {
                if (request.RequestUri?.AbsolutePath.EndsWith("/commits", StringComparison.Ordinal) == true && DuringHistory != null)
                    await DuringHistory();
                if (request.Method != HttpMethod.Get)
                {
                    var payload = await request.Content!.ReadAsStringAsync(ct);
                    if (request.RequestUri?.AbsolutePath == "/graphql")
                    {
                        var body = JsonSerializer.Deserialize<JsonElement>(payload);
                        var query = body.GetProperty("query").GetString()!;
                        if (query.StartsWith("query WorkspaceAccess(", StringComparison.Ordinal))
                        {
                            Assert.Contains("viewerPermission", query);
                            Assert.Contains("viewer { databaseId login }", query);
                            return Access(request, body.GetProperty("variables"));
                        }
                    }
                    WroteAsSecondAccount = request.Headers.Authorization?.ToString() == "Bearer outro-token";
                    Writes.Add(payload);
                }
                return Access(request);
            }
            ValidUserRequest = request.RequestUri?.AbsoluteUri == "https://api.github.com/user"
                && request.Method == HttpMethod.Get && request.Headers.Authorization?.ToString() == "Bearer token-ficticio";
            return new(Failure == "user" ? HttpStatusCode.Unauthorized : HttpStatusCode.OK)
            {
                Content = JsonContent.Create(new { id = Failure == "invalid" ? 0 : PrimaryUserId, login = "pessoa-teste", email = "privado@example.org" })
            };
        }
    }
}
