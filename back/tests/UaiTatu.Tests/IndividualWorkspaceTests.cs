using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    private const string BoardPath = Check + "/workspace";
    private const string OtherPath = Catalog + "/7/repositories/43/workspace";

    private sealed partial class Provider
    {
        public Func<Task>? DuringHistory { get; set; }
        public bool TwoRepositories { get; set; }
        public bool RevokeDuringRead { get; set; }
        public bool DowngradeDuringRead { get; set; }
        public bool WroteAsSecondAccount { get; set; }
    }

    private async Task<JsonElement> OpenAsync(HttpClient client)
    {
        await SignInAsync(client);
        var receipt = await Preview(client);
        Assert.Equal("active", await Status(await Act(client, "confirm", receipt, true)));
        return await Read(await client.GetAsync(BoardPath));
    }

    private static Task<HttpResponseMessage> Edit(HttpClient client, JsonElement view, string path = BoardPath,
        string? revision = null, string type = "card.edit") =>
        client.PostAsJsonAsync(path + "/commands", new
        {
            revision = revision ?? view.GetProperty("state").GetProperty("revision").GetString(),
            binding = view.GetProperty("binding").GetString(),
            command = new { type, board = "equipe", column = "fila", card = "tarefa", destination = "fila",
                requestId = Guid.NewGuid(), title = "Teste", description = "", tag = "", due = "", assignee = "outra-pessoa", priority = "none" }
        });

    private static async Task Denied(HttpResponseMessage response, HttpStatusCode status = HttpStatusCode.Forbidden)
    {
        Assert.Equal(status, response.StatusCode);
        Assert.Empty(await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task IndividualRequiresActiveWorkspaceAndKeepsDemoSeparate()
    {
        using var client = Browser();
        await Denied(await client.GetAsync(BoardPath), HttpStatusCode.Unauthorized);
        await SignInAsync(client);
        await Denied(await client.GetAsync(BoardPath));
        var receipt = await Preview(client);
        await Denied(await client.GetAsync(BoardPath));
        await Act(client, "confirm", receipt);
        var view = await Read(await client.GetAsync(BoardPath));
        Assert.Contains("sigiloso", view.GetRawText());
        Assert.DoesNotContain("corpo omitido", view.GetRawText());
        Assert.DoesNotContain("token-ficticio", view.GetRawText());
        Assert.DoesNotContain("sigiloso", await client.GetStringAsync("/api/workspace"));
        await client.DeleteAsync("/api/session");
        await Denied(await Edit(client, view), HttpStatusCode.Unauthorized);
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task IndividualIsolatesTwoActiveRepositoriesSessionsAndMatchingRevisions()
    {
        using var first = Browser();
        using var second = Browser();
        provider.TwoRepositories = true;
        var view = await OpenAsync(first);
        await SignInAsync(second);
        await Denied(await Edit(second, view));
        await Denied(await Edit(first, view, revision: new string('b', 40)));
        await Denied(await first.GetAsync(OtherPath));
        using var releases = new AdmissionStore(Path.Combine(temp.FullName, "beta"), 2);
        var target = new RepositoryTarget(7, 43, 321, "equipe", "outro", "private", new(true, true, true));
        await releases.RunAsync(q =>
        {
            q.Register(target);
            return Task.FromResult(q.Activate(target));
        }, default);
        var other = await Read(await first.GetAsync(OtherPath));
        Assert.Contains("reservado", other.GetRawText());
        Assert.DoesNotContain("sigiloso", other.GetRawText());
        await Denied(await Edit(first, view, OtherPath));
        await Denied(await Edit(first, other));
        await Denied(await first.GetAsync(Catalog + "/8/repositories/42/workspace"));
        Assert.Empty(provider.Writes);
        await Read(await Edit(first, other, OtherPath));
        Assert.Contains("ref-B", Assert.Single(provider.Writes));
        Assert.DoesNotContain("reservado", await first.GetStringAsync(BoardPath));
    }

    [Theory]
    [InlineData("read")]
    [InlineData("write")]
    [InlineData("token")]
    [InlineData("during")]
    public async Task IndividualRevocationAffectsOnlyTheSecondAccount(string scenario)
    {
        using var owner = Browser();
        using var guest = Browser();
        var ownerView = await OpenAsync(owner);
        provider.SecondLogin = true;
        await SignInAsync(guest);
        await Denied(await guest.GetAsync(BoardPath));
        provider.SecondRole = scenario == "read" ? "read" : "write";
        var check = await Read(await guest.GetAsync(Check));
        Assert.Equal("active", check.GetProperty("admission").GetProperty("state").GetString());
        Assert.False(check.GetProperty("access").GetProperty("admin").GetBoolean());
        var view = await Read(await guest.GetAsync(BoardPath));
        Assert.Equal("outra-pessoa", view.GetProperty("login").GetString());
        Assert.Equal(scenario != "read", view.GetProperty("workspaceAccess").GetProperty("canWrite").GetBoolean());
        Assert.Equal(ownerView.GetProperty("state").GetRawText(), view.GetProperty("state").GetRawText());
        await Denied(await Edit(owner, view));
        await Denied(await Edit(guest, ownerView));
        if (scenario == "read") await Denied(await Edit(guest, view));

        if (scenario == "during")
            provider.DuringHistory = () => { provider.SecondRole = null; return Task.CompletedTask; };
        else if (scenario == "token") provider.SecondTokenRevoked = true;
        else provider.SecondRole = null;
        var expected = scenario == "token" ? HttpStatusCode.Unauthorized : HttpStatusCode.Forbidden;
        await Denied(await guest.GetAsync(BoardPath), expected);
        await Denied(await Edit(guest, view), expected);
        provider.DuringHistory = null;
        if (scenario == "token") await AssertAnonymous(guest);
        else
        {
            var catalog = await Read(await guest.GetAsync(Catalog));
            Assert.Equal("outra-pessoa", catalog.GetProperty("login").GetString());
            Assert.Empty(catalog.GetProperty("installations").EnumerateArray());
            await Denied(await guest.GetAsync(Check), HttpStatusCode.NotFound);
        }
        var stillOpen = await Read(await owner.GetAsync(BoardPath));
        Assert.Equal("pessoa-teste", stillOpen.GetProperty("login").GetString());
        Assert.True(stillOpen.GetProperty("workspaceAccess").GetProperty("canWrite").GetBoolean());
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task IndividualRevocationBlocksPreviousWriterBeforeCommit()
    {
        using var owner = Browser();
        using var guest = Browser();
        await OpenAsync(owner);
        provider.SecondLogin = true;
        provider.SecondRole = "write";
        await SignInAsync(guest);
        var view = await Read(await guest.GetAsync(BoardPath));
        var permission = provider.PermissionRequests;
        provider.DuringHistory = () => { provider.SecondRole = null; return Task.CompletedTask; };
        await Denied(await Edit(guest, view));
        Assert.Equal(permission + 1, provider.PermissionRequests);
        Assert.Empty(provider.Writes);
        provider.DuringHistory = null;
        await Read(await owner.GetAsync(BoardPath));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task IndividualLogoutCancelsInFlightOperation(bool write)
    {
        using var client = Browser();
        var view = await OpenAsync(client);
        provider.DuringHistory = async () => await client.DeleteAsync("/api/session");
        await Denied(write ? await Edit(client, view) : await client.GetAsync(BoardPath), HttpStatusCode.Unauthorized);
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData("read")]
    [InlineData("app")]
    [InlineData("protected")]
    [InlineData("archived")]
    public async Task IndividualReadOnlyCannotMutateEvenWithOldView(string reason)
    {
        using var client = Browser();
        var view = await OpenAsync(client);
        provider.Protected = reason == "protected";
        provider.Archived = reason == "archived";
        if (reason == "app") provider.Contents = "read";
        if (reason == "read") provider.Role = "read";
        var read = await Read(await client.GetAsync(BoardPath));
        var access = read.GetProperty("workspaceAccess");
        Assert.False(access.GetProperty("canWrite").GetBoolean());
        Assert.Equal(provider.Protected, access.GetProperty("branchProtected").GetBoolean());
        await Denied(await Edit(client, view));
        await Denied(await Edit(client, read));
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData("remove")]
    [InlineData("owner")]
    [InlineData("public")]
    [InlineData("during")]
    [InlineData("outage")]
    [InlineData("expired")]
    public async Task IndividualDeniesRevocationWithoutReturningCachedContent(string reason)
    {
        using var client = Browser();
        var view = await OpenAsync(client);
        if (reason == "remove") provider.Removed = true;
        if (reason == "owner") provider.OwnerId++;
        if (reason == "public") provider.Visibility = "public";
        if (reason == "during") provider.RevokeDuringRead = true;
        if (reason == "outage") provider.AccessError = HttpStatusCode.ServiceUnavailable;
        if (reason == "expired") provider.AccessError = HttpStatusCode.Unauthorized;
        var status = provider.AccessError ?? HttpStatusCode.Forbidden;
        await Denied(await client.GetAsync(BoardPath), status);
        await Denied(await Edit(client, view), status);
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task IndividualChecksWriteImmediatelyBeforeCommitAndProtectsConflicts()
    {
        using var client = Browser();
        var view = await OpenAsync(client);
        provider.DowngradeDuringRead = true;
        await Denied(await Edit(client, view));
        provider.DowngradeDuringRead = false;
        provider.Role = "write";
        provider.Head = new string('b', 40);
        var conflict = await Edit(client, view);
        Assert.Equal(HttpStatusCode.Conflict, conflict.StatusCode);
        Assert.Contains(provider.Head, await conflict.Content.ReadAsStringAsync());
        provider.RevokeDuringRead = true;
        await Denied(await Edit(client, view));
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task IndividualRejectsChangesExceedingReadLimits()
    {
        using var client = Browser();
        provider.Layout = "limit";
        var view = await OpenAsync(client);
        var response = await Edit(client, view, type: "card.create");
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData(false, "pessoa-teste")]
    [InlineData(true, "outra-pessoa")]
    public async Task IndividualMoveReturnsTheNewRevisionAndPreservesMarkdown(bool second, string actor)
    {
        using var client = Browser();
        using var guest = Browser();
        provider.Layout = "move";
        var view = await OpenAsync(client);
        provider.Role = "write";
        if (second)
        {
            provider.SecondLogin = true;
            provider.SecondRole = "write";
            await SignInAsync(guest);
            await Denied(await MoveCard(guest, view));
            view = await Read(await guest.GetAsync(BoardPath));
        }
        var response = await Read(await MoveCard(second ? guest : client, view));
        Assert.Equal(second, provider.WroteAsSecondAccount);
        Assert.Equal(actor, response.GetProperty("login").GetString());
        var input = JsonSerializer.Deserialize<JsonElement>(Assert.Single(provider.Writes))
            .GetProperty("variables").GetProperty("input");
        var files = input.GetProperty("fileChanges");
        Assert.Equal("quadros/equipe/fila/tarefa.md", Assert.Single(files.GetProperty("deletions").EnumerateArray()).GetProperty("path").GetString());
        var addition = Assert.Single(files.GetProperty("additions").EnumerateArray());
        Assert.Equal("quadros/equipe/pronto/tarefa.md", addition.GetProperty("path").GetString());
        Assert.Equal("# sigiloso", WorkspaceFiles.Utf8.GetString(addition.GetProperty("contents").GetBytesFromBase64()));
        Assert.Equal($"Por @{actor}", input.GetProperty("message").GetProperty("body").GetString());
        var state = response.GetProperty("state");
        Assert.Equal(new string('f', 40), state.GetProperty("revision").GetString());
        var columns = state.GetProperty("boards")[0].GetProperty("columns");
        Assert.Empty(columns[0].GetProperty("cards").EnumerateArray());
        Assert.Equal("tarefa", columns[1].GetProperty("cards")[0].GetProperty("id").GetString());
    }

    [Theory]
    [InlineData("private", "card.edit")]
    [InlineData("private", "card.create")]
    [InlineData("private", "card.delete")]
    [InlineData("public", "card.edit")]
    public async Task IndividualCommitsAsWriterWithVisibilitySpecificMessage(string visibility, string type)
    {
        using var client = Browser();
        provider.Visibility = visibility;
        var view = await OpenAsync(client);
        provider.Role = "write";
        await Read(await Edit(client, view, type: type));
        var write = JsonSerializer.Deserialize<JsonElement>(Assert.Single(provider.Writes));
        var input = write.GetProperty("variables").GetProperty("input");
        Assert.Equal("ref-A", input.GetProperty("branch").GetProperty("id").GetString());
        Assert.Equal(provider.Head, input.GetProperty("expectedHeadOid").GetString());
        var message = input.GetProperty("message");
        Assert.Equal(visibility == "private" ? "Por @pessoa-teste" : null, message.GetProperty("body").GetString());
        Assert.DoesNotContain("outra-pessoa", message.GetRawText());
        Assert.DoesNotContain("@example.org", message.GetRawText());
    }
}
