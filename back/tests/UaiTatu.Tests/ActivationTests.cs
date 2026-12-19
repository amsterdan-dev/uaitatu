using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    [Fact]
    public async Task WaitlistReservesBeforeChoosingAndRechecksTheAccount()
    {
        using var client = Browser();
        using var other = Browser();
        Task<HttpResponseMessage> Queue(HttpClient browser, string action, string login = "pessoa-teste") =>
            browser.PostAsJsonAsync("/api/github/waitlist", new { login, action });
        Assert.Equal(HttpStatusCode.Unauthorized, (await Queue(client, "join")).StatusCode);
        await SignInAsync(client);
        Assert.Equal(HttpStatusCode.BadRequest, (await Queue(client, "release")).StatusCode);
        Assert.Equal("available", await Status(await Queue(client, "status")));
        Assert.Equal("released", await Status(await Queue(client, "join")));
        Assert.Equal("released", await Status(await Queue(client, "join")));
        provider.SecondLogin = true;
        await SignInAsync(other);
        Assert.Equal(HttpStatusCode.Conflict, (await Queue(other, "join")).StatusCode);
        var waiting = await Read(await Queue(other, "join", "outra-pessoa"));
        Assert.Equal(1, waiting.GetProperty("admission").GetProperty("position").GetInt32());
        Assert.DoesNotContain("pessoa-teste", waiting.GetRawText());
        Assert.Equal("released", await Status(await Act(client, "register")));
        Assert.Equal("available", await Status(await Queue(client, "status")));
        Assert.Equal("waiting", await Status(await Queue(other, "status", "outra-pessoa")));
        provider.SecondTokenRevoked = true;
        Assert.Equal(HttpStatusCode.Unauthorized, (await Queue(other, "status", "outra-pessoa")).StatusCode);
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task PersonalReservationsKeepTheirOrderAcrossRestartAndNeverReplaceExistingWorkspaces()
    {
        var repo = new RepositoryTarget(7, 42, 99, "org", "dados", "private", new(true, true, true));
        using (var paused = new AdmissionStore(temp.FullName, 0))
        {
            await Task.WhenAll(Enumerable.Range(0, 8).Select(_ =>
                paused.RunAsync(q => Task.FromResult(q.Personal(123, true)), default)));
            var status = await paused.RunAsync(q => Task.FromResult(q.Personal(456, true)), default);
            Assert.Equal(2, status.Position);
        }
        using var open = new AdmissionStore(temp.FullName, 1);
        await open.RunAsync(q =>
        {
            Assert.Equal("released", q.Register(repo, 123).State);
            Assert.True(q.Activate(repo));
            Assert.Equal("active", q.Register(repo, 456).State);
            Assert.Equal(1, q.Personal(456, false).Position);
            Assert.Equal(1, q.Register(repo with { Repository = 43 }, 456).Position);
            Assert.Equal("available", q.Personal(456, false).State);
            Assert.Equal("active", q.Status(repo).State);
            return Task.FromResult(true);
        }, default);
    }

    private const string Activate = Check + "/activation";

    private static Task<HttpResponseMessage> Act(HttpClient client, string action, string? receipt = null,
        bool acceptsPublic = false, string? prefix = null) =>
        client.PostAsJsonAsync(Activate, new { action, login = "pessoa-teste", receipt, acceptsPublic, prefix });

    private static async Task<JsonElement> Read(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    private static async Task<string?> Status(HttpResponseMessage response) =>
        (await Read(response)).GetProperty("admission").GetProperty("state").GetString();

    private static async Task<string> Preview(HttpClient client, string format = "legacy")
    {
        Assert.Equal("released", await Status(await Act(client, "register")));
        var result = await Read(await Act(client, "preview"));
        Assert.DoesNotContain("sigiloso", result.GetRawText());
        var preview = result.GetProperty("preview");
        Assert.Equal(format, preview.GetProperty("format").GetString());
        return preview.GetProperty("receipt").GetString()!;
    }

    [Fact]
    public async Task OrganizationActivationRequiresRepositoryAdminEvenWhenWriterReserved()
    {
        provider.OwnerType = "Organization";
        provider.Layout = "empty";
        using var admin = Browser();
        using var writer = Browser();
        await SignInAsync(admin);
        provider.SecondLogin = true;
        provider.SecondRole = "write";
        await SignInAsync(writer);
        Task<HttpResponseMessage> AsWriter(string action, string? receipt = null, string? prefix = null) =>
            writer.PostAsJsonAsync(Activate, new { login = "outra-pessoa", action, receipt, prefix });

        Assert.Equal("released", await Status(await AsWriter("register")));
        Assert.Equal(HttpStatusCode.Forbidden, (await AsWriter("preview")).StatusCode);
        var preview = await Read(await Act(admin, "preview"));
        var receipt = preview.GetProperty("preview").GetProperty("receipt").GetString();
        Assert.Equal(HttpStatusCode.Forbidden, (await AsWriter("confirm", receipt, "FIN")).StatusCode);
        Assert.Empty(provider.Writes);
        Assert.Equal("active", await Status(await Act(admin, "confirm", receipt, prefix: "FIN")));
        Assert.Equal("active", await Status(await writer.GetAsync(Check)));
        Assert.Single(provider.Writes);
    }

    [Fact]
    public async Task ActivationRequiresSessionSlotAndCurrentAdministration()
    {
        using var client = Browser();
        Assert.Equal(HttpStatusCode.Unauthorized, (await Act(client, "register")).StatusCode);
        await SignInAsync(client);
        Assert.Equal(HttpStatusCode.Forbidden, (await Act(client, "preview")).StatusCode);
        var receipt = await Preview(client);
        foreach (var role in new[] { "read", "write" })
        {
            provider.Role = role;
            Assert.Equal(HttpStatusCode.Forbidden, (await Act(client, "confirm", receipt)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await Act(client, "preview")).StatusCode);
        }
        provider.Role = "admin";
        provider.AccessError = HttpStatusCode.ServiceUnavailable;
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Act(client, "confirm", receipt)).StatusCode);
        provider.AccessError = null;
        Assert.Equal(HttpStatusCode.Conflict, (await Act(client, "confirm", "alterado")).StatusCode);
        provider.Head = new string('b', 40);
        Assert.Equal(HttpStatusCode.Conflict, (await Act(client, "confirm", receipt)).StatusCode);
        provider.Visibility = "public";
        Assert.Equal(HttpStatusCode.Conflict, (await Act(client, "confirm", receipt, true)).StatusCode);
        Assert.Equal("released", await Status(await client.GetAsync(Check)));
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task ActivationIsBoundToSessionAndPublicConsent()
    {
        using var first = Browser();
        using var second = Browser();
        await SignInAsync(first);
        await SignInAsync(second);
        provider.Visibility = "public";
        var receipt = await Preview(first);
        Assert.Equal(HttpStatusCode.Conflict, (await Act(second, "confirm", receipt, true)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Act(first, "confirm", receipt)).StatusCode);
        Assert.Equal("active", await Status(await Act(first, "confirm", receipt, true)));
        provider.Visibility = "private";
        Assert.Equal("blocked", await Status(await second.GetAsync(Check)));
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData("legacy", "User")]
    [InlineData("current", "Organization")]
    public async Task ActivationPreservesExistingFilesAndSurvivesRestart(string format, string owner)
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.OwnerType = owner;
        if (owner == "User")
        {
            Assert.Equal("released", await Status(await Act(client, "register")));
            Assert.Equal(HttpStatusCode.Forbidden, (await Act(client, "preview")).StatusCode);
            // A transfer does not silently carry the admission across owners.
            provider.OwnerId = 123;
            Assert.Equal("blocked", await Status(await client.GetAsync(Check)));
            provider.OwnerId = 321;
            provider.ReturnedUserId = 321;
            provider.PrimaryUserId = 321;
            await SignInAsync(client);
        }
        provider.Layout = format;
        provider.Protected = true;
        var receipt = await Preview(client, format);
        Assert.Equal("active", await Status(await Act(client, "confirm", receipt)));
        Assert.Equal("active", await Status(await Act(client, "confirm", receipt)));
        var ledger = File.ReadAllText(Path.Combine(temp.FullName, "beta", "admissions-v1.json"));
        Assert.DoesNotContain("sigiloso", ledger);
        Assert.DoesNotContain("token", ledger);
        Assert.DoesNotContain("pessoa-teste", ledger);
        using var restarted = app.WithWebHostBuilder(b => b.UseSetting("UAITATU_BETA_CAPACITY", "0"));
        using var reader = restarted.CreateClient(new() { BaseAddress = new(Origin), AllowAutoRedirect = false });
        provider.PrimaryUserId = provider.ReturnedUserId = 456;
        provider.Role = "read";
        await SignInAsync(reader);
        Assert.Equal("active", await Status(await reader.GetAsync(Check)));
        provider.Role = "write";
        Assert.Equal("active", await Status(await Act(reader, "register")));
        provider.Removed = true;
        Assert.Equal(HttpStatusCode.NotFound, (await reader.GetAsync(Check)).StatusCode);
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData("code")]
    [InlineData("broken")]
    [InlineData("truncated")]
    [InlineData("link")]
    [InlineData("protected")]
    [InlineData("oversize")]
    public async Task ActivationRejectsUnsafeOrIncompleteData(string layout)
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.Layout = layout;
        provider.Protected = layout == "protected";
        await Act(client, "register");
        var response = await Act(client, "preview");
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.DoesNotContain("sigiloso", await response.Content.ReadAsStringAsync());
        Assert.Equal("released", await Status(await client.GetAsync(Check)));
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task ActivationDoesNotReserveUnsupportedVisibilityOrWriteWithoutContents()
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.Visibility = "internal";
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await Act(client, "register")).StatusCode);
        provider.Visibility = "private";
        provider.Layout = "starter";
        provider.Contents = "read";
        Assert.Equal("available", await Status(await client.GetAsync(Check)));
        Assert.Equal("released", await Status(await Act(client, "register")));
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await Act(client, "preview")).StatusCode);
        provider.Layout = "legacy";
        var receipt = await Preview(client);
        Assert.Equal("active", await Status(await Act(client, "confirm", receipt)));
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task ActivationRecoversAfterUnconfirmedInitialCommit()
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.Layout = "starter";
        var receipt = await Preview(client, "new");
        provider.LostResponse = true;
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Act(client, "confirm", receipt, prefix: "FIN")).StatusCode);
        Assert.Equal("released", await Status(await client.GetAsync(Check)));
        provider.Layout = "current";
        provider.Head = new string('d', 40);
        Assert.Equal(HttpStatusCode.Conflict, (await Act(client, "confirm", receipt, prefix: "FIN")).StatusCode);
        var retry = await Preview(client, "current");
        Assert.Equal("active", await Status(await Act(client, "confirm", retry)));
        Assert.Single(provider.Writes);
    }

    [Fact]
    public async Task ActivationRechecksEmptyDestinationAndRequiresFreshConsent()
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.Visibility = "public";
        provider.Layout = "empty";
        var receipt = await Preview(client, "new");
        Assert.Equal(HttpStatusCode.BadRequest, (await Act(client, "confirm", receipt, prefix: "FIN")).StatusCode);
        provider.Layout = "starter";
        Assert.Equal(HttpStatusCode.Conflict, (await Act(client, "confirm", receipt, true, "FIN")).StatusCode);
        Assert.Empty(provider.Writes);
        Assert.Equal("released", await Status(await client.GetAsync(Check)));
        var updated = await Preview(client, "new");
        Assert.Equal("active", await Status(await Act(client, "confirm", updated, true, "FIN")));
        Assert.Single(provider.Writes);
    }

    [Theory]
    [InlineData("starter", "User")]
    [InlineData("starter", "Organization")]
    [InlineData("empty", "Organization")]
    [InlineData("empty", "User")]
    [InlineData("license", "User")]
    [InlineData("ignore", "Organization")]
    public async Task ActivationCreatesJustOneRegistry(string layout, string owner)
    {
        using var client = Browser();
        await SignInAsync(client);
        provider.OwnerType = owner;
        if (owner == "User") provider.OwnerId = provider.PrimaryUserId;
        provider.Layout = layout;
        var receipt = await Preview(client, "new");
        Assert.Empty(provider.Writes);
        Assert.Equal(HttpStatusCode.BadRequest, (await Act(client, "confirm", receipt, prefix: "1")).StatusCode);
        var results = await Task.WhenAll(Act(client, "confirm", receipt, prefix: "FIN"),
            Act(client, "confirm", receipt, prefix: "FIN"));
        foreach (var response in results) Assert.Equal("active", await Status(response));
        var write = JsonSerializer.Deserialize<JsonElement>(Assert.Single(provider.Writes));
        string? encoded;
        if (layout != "empty")
        {
            var input = write.GetProperty("variables").GetProperty("input");
            var branch = input.GetProperty("branch");
            Assert.Equal("equipe/dados", branch.GetProperty("repositoryNameWithOwner").GetString());
            Assert.Equal("main", branch.GetProperty("branchName").GetString());
            Assert.Equal(provider.Head, input.GetProperty("expectedHeadOid").GetString());
            var changes = input.GetProperty("fileChanges");
            Assert.Empty(changes.GetProperty("deletions").EnumerateArray());
            var addition = Assert.Single(changes.GetProperty("additions").EnumerateArray());
            Assert.Equal(WorkspaceFiles.Registry, addition.GetProperty("path").GetString());
            encoded = addition.GetProperty("contents").GetString();
        }
        else
        {
            Assert.False(write.TryGetProperty("sha", out _));
            encoded = write.GetProperty("content").GetString();
        }
        var text = Encoding.UTF8.GetString(Convert.FromBase64String(encoded!));
        Assert.Equal(WorkspaceFiles.IndexText(Numbering.Create("FIN", [])), text);
    }

    [Fact]
    public async Task ActivationQueuePersistsOrderAndPausesWithoutTakingBackReleasedPlaces()
    {
        static RepositoryTarget Target(int id) => new(7, id, 3, "equipe", "dados", "private", new(true, true, true));
        using var store = new AdmissionStore(temp.FullName, 2);
        for (var i = 1; i <= 4; i++)
            await store.RunAsync(q => Task.FromResult(q.Register(Target(i))), default);
        using var paused = new AdmissionStore(temp.FullName, 0);
        await paused.RunAsync(q =>
        {
            Assert.True(q.Activate(Target(1)));
            Assert.Equal("released", q.Status(Target(2)).State);
            Assert.Equal(1, q.Register(Target(3)).Position);
            Assert.Equal(2, q.Status(Target(4)).Position);
            Assert.False(q.Activate(Target(4)));
            return Task.FromResult(true);
        }, default);
        using var resumed = new AdmissionStore(temp.FullName, 3);
        await resumed.RunAsync(q =>
        {
            Assert.Equal("active", q.Status(Target(1)).State);
            Assert.Equal("released", q.Status(Target(3)).State);
            Assert.Equal(1, q.Status(Target(4)).Position);
            return Task.FromResult(true);
        }, default);
    }

    private sealed partial class Provider
    {
        public int PrimaryUserId { get; set; } = 123;
        public string Visibility { get; set; } = "private";
        public bool RestoredCopy { get; set; }
        public string Layout { get; set; } = "legacy";
        public bool Protected { get; set; }
        public bool OtherProtected { get; set; }
        public bool OmitProtection { get; set; }
        public string? BranchResponse { get; set; }
        public bool ProtectAtCommit { get; set; }
        private bool moved;
        public bool LostResponse { get; set; }
        public string Head { get; set; } = new('a', 40);
        public List<string> Writes { get; } = [];

        public HttpResponseMessage ActivationResponse(HttpRequestMessage request)
        {
            static HttpResponseMessage Ok(object body) => new(HttpStatusCode.OK) { Content = JsonContent.Create(body) };
            var urlPath = request.RequestUri!.PathAndQuery;
            var other = urlPath.StartsWith("/repos/equipe/outro", StringComparison.Ordinal);
            var distinct = other && !RestoredCopy;
            var sha = new string(distinct ? 'd' : 'c', 40);
            var content = Encoding.UTF8.GetBytes(Layout == "current" ? WorkspaceFiles.IndexText(Numbering.Create("FIN", []))
                : distinct ? "# reservado" : "# sigiloso");
            var path = Layout switch
            {
                "code" => "src/program.cs",
                "current" or "broken" => WorkspaceFiles.Registry,
                "license" => "LICENSE",
                "ignore" => ".gitignore",
                "starter" or "protected" => "README.md",
                _ => "quadros/equipe/fila/tarefa.md"
            };
            if (Layout == "move" && urlPath == "/graphql")
            {
                if (ProtectAtCommit)
                {
                    Protected = true;
                    return Ok(new { errors = new[] { new { type = "FORBIDDEN", message = "regra privada" } } });
                }
                moved = true;
                Head = new string('f', 40);
            }
            if (Layout == "move" && urlPath == $"/repos/equipe/dados/git/trees/{Head}?recursive=1")
            {
                var folder = moved ? "pronto" : "fila";
                var paths = new[] { "quadros/equipe/fila/.gitkeep", "quadros/equipe/pronto/.gitkeep",
                    $"quadros/equipe/{folder}/tarefa.md" };
                return Ok(new { truncated = false, tree = paths.Select(file => new { path = file,
                    type = "blob", mode = "100644", sha, size = content.Length }) });
            }
            if (Layout == "limit" && urlPath == $"/repos/equipe/dados/git/trees/{Head}?recursive=1")
                return Ok(new { truncated = false, tree = Enumerable.Range(1, 500).Select(i =>
                    new { path = $"quadros/equipe/fila/item-{i}.md", type = "blob", mode = "100644", sha, size = content.Length }) });
            if (urlPath.Contains("/commits?"))
            {
                if (RevokeDuringRead) Removed = true;
                if (DowngradeDuringRead) Role = "read";
                Assert.EndsWith($"?sha={Head}&path=quadros&per_page=20", urlPath);
                return Ok(new[] { new { sha = Head, commit = new { message = "Exemplo\ncorpo omitido",
                    author = new { date = "2026-12-18T00:00:00Z" } } } });
            }
            return urlPath.Replace("/repos/equipe/outro", "/repos/equipe/dados") switch
            {
                "/repos/equipe/dados/git/ref/heads/main" => Ok(new { @ref = "refs/heads/main", node_id = other ? "ref-B" : "ref-A" }),
                "/repos/equipe/dados" => Ok(new { id = other ? 43 : 42, owner = new { id = OwnerId }, visibility = Visibility, default_branch = "main" }),
                "/repos/equipe/dados/branches/main" when BranchResponse != null =>
                    new(HttpStatusCode.OK) { Content = new StringContent(BranchResponse, Encoding.UTF8, "application/json") },
                "/repos/equipe/dados/branches/main" when OmitProtection => Ok(new { name = "main", commit = new { sha = Head } }),
                "/repos/equipe/dados/branches/main" => Layout == "empty" ? new(HttpStatusCode.NotFound) :
                    Ok(new { name = "main", @protected = other ? OtherProtected : Protected, commit = new { sha = Head } }),
                "/repos/equipe/dados/branches?per_page=1" => Ok(Array.Empty<object>()),
                var url when url == $"/repos/equipe/dados/git/trees/{Head}?recursive=1" => Ok(new
                {
                    truncated = Layout == "truncated", tree = new[] { new { path, sha, type = "blob",
                        size = Layout == "oversize" ? 300000 : content.Length, mode = Layout == "link" ? "120000" : "100644" } }
                }),
                var url when url == $"/repos/equipe/dados/git/blobs/{sha}" => Ok(new { sha, encoding = "base64",
                    content = Convert.ToBase64String(content) }),
                "/graphql" when LostResponse => throw new HttpRequestException(),
                "/graphql" when request.Method == HttpMethod.Post => Ok(new
                    { data = new { createCommitOnBranch = new { commit = new { oid = Layout == "move" ? Head : sha } } } }),
                "/repos/equipe/dados/contents/quadros/workspace.json" when request.Method == HttpMethod.Put =>
                    new(HttpStatusCode.Created) { Content = JsonContent.Create(new { commit = new { parents = Array.Empty<object>() } }) },
                _ => throw new InvalidOperationException()
            };
        }
    }
}
