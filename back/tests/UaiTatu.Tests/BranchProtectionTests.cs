using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using UaiTatu.Core;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    private static Task<HttpResponseMessage> MoveCard(HttpClient client, JsonElement view) =>
        client.PostAsJsonAsync(BoardPath + "/commands", new
        {
            revision = view.GetProperty("state").GetProperty("revision").GetString(),
            binding = view.GetProperty("binding").GetString(),
            command = new { type = "card.move", board = "equipe", column = "fila", card = "tarefa", destination = "pronto" }
        });

    [Theory]
    [InlineData("private")]
    [InlineData("public")]
    public async Task BranchProtectionBlocksEveryCommandOnFirstOpenEvenForAdmin(string visibility)
    {
        provider.Visibility = visibility;
        provider.Layout = "move";
        provider.Protected = true;
        using var client = Browser();
        var view = await OpenAsync(client);
        var permissions = (await Read(await client.GetAsync(Check))).GetProperty("access");
        Assert.True(permissions.GetProperty("write").GetBoolean());
        Assert.True(permissions.GetProperty("admin").GetBoolean());
        var access = view.GetProperty("workspaceAccess");
        Assert.True(access.GetProperty("branchProtected").GetBoolean());
        Assert.False(access.GetProperty("canWrite").GetBoolean());
        Assert.True(access.GetProperty("canBackup").GetBoolean());

        var create = new Command("card.create", "equipe", "fila", Title: "Exemplo", Description: "",
            Priority: "none", Assignee: "", Tag: "", Due: "", RequestId: Guid.NewGuid());
        Command[] commands =
        [
            new("board.create", Name: "Novo", Color: "blue", Description: ""),
            new("board.edit", "equipe", Name: "Outro", Color: "green", Description: ""),
            new("board.delete", "equipe"),
            new("column.create", "equipe", Name: "Nova", Color: "blue"),
            new("column.edit", "equipe", "fila", Name: "Outra", Color: "green"),
            new("column.shift", "equipe", "fila", Delta: 1),
            new("column.move", "equipe", "pronto", Before: "fila"),
            new("column.delete", "equipe", "pronto"),
            create,
            create with { Type = "card.edit", Card = "tarefa", Destination = "fila", RequestId = null },
            new("card.move", "equipe", "fila", "tarefa", Destination: "pronto"),
            new("flow.set", "equipe", Automation:new()),
            new("card.dependencies", "equipe", "fila", "tarefa", Dependencies:[]),
            new("card.close", "equipe", "fila", "tarefa", Reason:"completed"),
            new("card.reopen", "equipe", Card:"tarefa", Destination:"fila"),
            new("card.ignore", "equipe", "fila", "tarefa"),
            new("card.delete", "equipe", "fila", "tarefa")
        ];
        foreach (var command in commands)
            await Denied(await client.PostAsJsonAsync(BoardPath + "/commands", new
            {
                binding = view.GetProperty("binding").GetString(), revision = provider.Head, command
            }));
        var fresh = await Read(await client.GetAsync(BoardPath));
        Assert.Equal(view.GetProperty("state").GetRawText(), fresh.GetProperty("state").GetRawText());
        Assert.Single(fresh.GetProperty("state").GetProperty("commits").EnumerateArray());
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task BranchProtectionMetadataKeepsActiveWorkspaceReadOnly()
    {
        // The optional public sample contains only name, protected and commit.sha.
        // Set the same revision for all simulated files so no real content enters the suite.
        provider.BranchResponse = Environment.GetEnvironmentVariable("UAITATU_TEST_PROTECTED_MAIN") ??
            """{"name":"main","protected":true,"commit":{"sha":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}}""";
        provider.Head = JsonSerializer.Deserialize<JsonElement>(provider.BranchResponse)
            .GetProperty("commit").GetProperty("sha").GetString()!;
        using var client = Browser();
        var view = await OpenAsync(client);
        var access = view.GetProperty("workspaceAccess");
        Assert.True(access.GetProperty("branchProtected").GetBoolean());
        Assert.False(access.GetProperty("canWrite").GetBoolean());
        Assert.Equal(provider.Head, view.GetProperty("state").GetProperty("revision").GetString());
        Assert.Contains("sigiloso", view.GetRawText());
        await Denied(await Edit(client, view));
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task BranchProtectionChangeInvalidatesInitializationPreview()
    {
        using var client = Browser();
        provider.Layout = "starter";
        await SignInAsync(client);
        var receipt = await Preview(client, "new");
        provider.Protected = true;
        await Denied(await Act(client, "confirm", receipt, prefix: "FIN"), HttpStatusCode.Conflict);
        Assert.Equal("released", await Status(await client.GetAsync(Check)));
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData("before", HttpStatusCode.Forbidden)]
    [InlineData("during", HttpStatusCode.Forbidden)]
    [InlineData("github", HttpStatusCode.UnprocessableEntity)]
    [InlineData("lost", HttpStatusCode.ServiceUnavailable)]
    public async Task BranchProtectionReconcilesMoveWithFreshRead(string phase, HttpStatusCode status)
    {
        using var client = Browser();
        provider.Layout = "move";
        var view = await OpenAsync(client);
        var initial = provider.Head;
        provider.Protected = phase == "before";
        if (phase == "during")
            provider.DuringHistory = () => { provider.Protected = true; return Task.CompletedTask; };
        provider.ProtectAtCommit = phase == "github";
        provider.LostResponse = phase == "lost";
        var attempt = await MoveCard(client, view);
        Assert.Equal(status, attempt.StatusCode);
        var body = await attempt.Content.ReadAsStringAsync();
        Assert.DoesNotContain("regra privada", body);
        Assert.DoesNotContain("sigiloso", body);
        if (status == HttpStatusCode.Forbidden) Assert.Empty(body);
        provider.DuringHistory = null;
        var current = await Read(await client.GetAsync(BoardPath));
        var saved = phase == "lost";
        var access = current.GetProperty("workspaceAccess");
        Assert.Equal(!saved, access.GetProperty("branchProtected").GetBoolean());
        Assert.Equal(saved, access.GetProperty("canWrite").GetBoolean());
        var state = current.GetProperty("state");
        Assert.Equal(saved ? new string('f', 40) : initial, state.GetProperty("revision").GetString());
        Assert.Single(state.GetProperty("commits").EnumerateArray());
        var columns = state.GetProperty("boards")[0].GetProperty("columns");
        Assert.Empty(columns[saved ? 0 : 1].GetProperty("cards").EnumerateArray());
        var card = Assert.Single(columns[saved ? 1 : 0].GetProperty("cards").EnumerateArray());
        Assert.Equal("tarefa", card.GetProperty("id").GetString());
        Assert.Equal(phase is "github" or "lost" ? 1 : 0, provider.Writes.Count);
    }

    [Theory]
    [InlineData("read", false)]
    [InlineData("write", true)]
    public async Task BranchProtectionReleaseRequiresCurrentPermission(string role, bool editable)
    {
        using var client = Browser();
        provider.Protected = true;
        var view = await OpenAsync(client);
        Assert.False(view.GetProperty("workspaceAccess").GetProperty("canWrite").GetBoolean());
        await Denied(await Edit(client, view));
        provider.Role = role;
        provider.Protected = false;
        provider.TwoRepositories = true;
        provider.OtherProtected = true;
        var fresh = await Read(await client.GetAsync(BoardPath));
        Assert.Equal(editable, fresh.GetProperty("workspaceAccess").GetProperty("canWrite").GetBoolean());
        if (editable) await Read(await Edit(client, fresh));
        else await Denied(await Edit(client, fresh));
        Assert.Equal(editable ? 1 : 0, provider.Writes.Count);
    }

    [Fact]
    public async Task BranchProtectionUnknownCannotBeTreatedAsWritable()
    {
        using var client = Browser();
        var view = await OpenAsync(client);
        provider.OmitProtection = true;
        await Denied(await client.GetAsync(BoardPath), HttpStatusCode.ServiceUnavailable);
        await Denied(await Edit(client, view), HttpStatusCode.ServiceUnavailable);
        Assert.Empty(provider.Writes);
    }
}
