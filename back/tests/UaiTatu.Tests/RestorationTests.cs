using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    [Theory]
    [InlineData("legacy", "card.edit")]
    [InlineData("legacy", "card.create")]
    [InlineData("current", null)]
    public async Task RestorationUsesNewPlaceAndNeverReinitializesMatchingHistory(string format, string? operation)
    {
        const string destination = Catalog + "/7/repositories/43";
        static Task<HttpResponseMessage> Request(HttpClient client, string action, string? receipt = null) =>
            client.PostAsJsonAsync(destination + "/activation", new { action, login = "pessoa-teste", receipt });

        provider.TwoRepositories = true;
        provider.RestoredCopy = true;
        provider.Layout = format;
        using var first = Browser();
        await SignInAsync(first);
        var originalReceipt = await Preview(first, format);
        Assert.Equal("active", await Status(await Act(first, "confirm", originalReceipt)));
        Assert.Equal("available", await Status(await first.GetAsync(destination)));

        // A third repository was already waiting when the new copy arrived.
        var earlier = new RepositoryTarget(7, 88, 321, "equipe", "fila", "private", new(true, true, true));
        using var paused = new AdmissionStore(Path.Combine(temp.FullName, "beta"), 0);
        await paused.RunAsync(q => Task.FromResult(q.Register(earlier)), default);
        for (var i = 0; i < 2; i++)
        {
            var waiting = (await Read(await Request(first, "register"))).GetProperty("admission");
            Assert.Equal("waiting", waiting.GetProperty("state").GetString());
            Assert.Equal(2, waiting.GetProperty("position").GetInt32());
        }
        await Denied(await Request(first, "preview"));
        await Denied(await first.GetAsync(OtherPath));
        await Read(await first.GetAsync(BoardPath));
        using var next = new AdmissionStore(Path.Combine(temp.FullName, "beta"), 2);
        Assert.Equal("released", (await next.RunAsync(q => Task.FromResult(q.Status(earlier)), default)).State);
        var remaining = (await Read(await first.GetAsync(destination))).GetProperty("admission");
        Assert.Equal(1, remaining.GetProperty("position").GetInt32());

        using var restarted = app.WithWebHostBuilder(b => b.UseSetting("UAITATU_BETA_CAPACITY", "3"));
        using var user = restarted.CreateClient(new() { BaseAddress = new(Origin), AllowAutoRedirect = false });
        await SignInAsync(user);
        Assert.Equal("released", await Status(await user.GetAsync(destination)));
        await Denied(await user.GetAsync(OtherPath));
        provider.Role = "write";
        await Denied(await Request(user, "preview"));
        provider.Role = "admin";
        var preview = (await Read(await Request(user, "preview"))).GetProperty("preview");
        Assert.Equal(format, preview.GetProperty("format").GetString());
        var receipt = preview.GetProperty("receipt").GetString();
        Assert.Equal("active", await Status(await Request(user, "confirm", receipt)));
        Assert.Equal("active", await Status(await Request(user, "register")));
        var source = await Read(await user.GetAsync(BoardPath));
        var copy = await Read(await user.GetAsync(OtherPath));
        foreach (var property in new[] { "revision", "boards", "commits", "prefix" })
            Assert.Equal(source.GetProperty("state").GetProperty(property).GetRawText(),
                copy.GetProperty("state").GetProperty(property).GetRawText());
        Assert.Equal("equipe/outro", copy.GetProperty("state").GetProperty("source").GetProperty("name").GetString());
        await Denied(await Edit(user, source, OtherPath));
        await Denied(await Backup(user, copy, BoardPath));
        Assert.Empty(provider.Writes);
        Assert.Equal(0, provider.Exports);
        if (operation != null)
        {
            await Denied(await Edit(user, copy, BoardPath, type: operation));
            await Read(await Edit(user, copy, OtherPath, type: operation));
            var input = JsonSerializer.Deserialize<JsonElement>(Assert.Single(provider.Writes))
                .GetProperty("variables").GetProperty("input");
            Assert.Equal("ref-B", input.GetProperty("branch").GetProperty("id").GetString());
            Assert.Equal(provider.Head, input.GetProperty("expectedHeadOid").GetString());
            Assert.Equal("Por @pessoa-teste", input.GetProperty("message").GetProperty("body").GetString());
            var files = input.GetProperty("fileChanges");
            Assert.Empty(files.GetProperty("deletions").EnumerateArray());
            var added = Assert.Single(files.GetProperty("additions").EnumerateArray());
            if (operation == "card.create")
                Assert.Matches(@"^quadros/equipe/fila/[0-9a-f-]{36}\.md$", added.GetProperty("path").GetString());
        }
        Assert.Equal("active", await Status(await first.GetAsync(Check)));
        Assert.Equal("active", await Status(await first.GetAsync(destination)));
    }
}
