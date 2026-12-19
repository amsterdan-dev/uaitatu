using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    private sealed partial class Provider : ILinkGitHub
    {
        public bool LostProjectAdmin, Both, NoCode, Configured, ProtectedLink, RefuseCommit;
        public string CodeVisibility = "private";
        public int LinkCommits;
        public int CodeOwner = 321;
        public string Prefix = "FIN";

        public Task<bool> IdentityAsync(string token, Approver actor, CancellationToken ct) =>
            Task.FromResult(token == (actor.Id == 123 ? "token-ficticio" : "outro-token"));

        public Task<LinkRepo> ResolveAsync(bool project, string? name, LinkSide? known, CancellationToken ct)
        {
            if (project && NoCode) throw new HttpRequestException(null, null, HttpStatusCode.NotFound);
            var side = project ? new LinkSide(81, 9, CodeOwner, OwnerType, CodeVisibility)
                : new LinkSide(42, 7, OwnerId, OwnerType, Visibility);
            return Task.FromResult(new LinkRepo(side, "equipe", project ? "privado" : "dados", "sigiloso", false));
        }

        public Task<RepositoryAccess?> PermissionAsync(LinkRepo repo, Approver actor, CancellationToken ct)
        {
            var admin = repo.Side.Repository == 42 ? actor.Id == 123 && Role == "admin" :
                actor.Id == 456 && !LostProjectAdmin || Both;
            return Task.FromResult(admin ? new RepositoryAccess(true, false, true) : null);
        }

        public TaskCompletionSource? ConcurrentReads;
        private int readers;

        public async Task<LinkFiles> FilesAsync(LinkRepo workspace, CancellationToken ct)
        {
            var files = new LinkFiles(Prefix, new("main", new string('a', 40), ProtectedLink), Configured ? [81] : []);
            if (ConcurrentReads is { } barrier)
            {
                if (Interlocked.Increment(ref readers) == 2) barrier.TrySetResult();
                await barrier.Task.WaitAsync(TimeSpan.FromSeconds(5), ct);
            }
            return files;
        }

        public Task<bool> ConfigureAsync(LinkRepo workspace, long project, LinkFiles files, string token,
            Approver actor, CancellationToken ct)
        {
            Assert.Equal(123, actor.Id);
            Assert.Equal(81, project);
            Assert.False(Configured);
            Assert.False(ProtectedLink);
            if (RefuseCommit) return Task.FromResult(false);
            LinkCommits++;
            return Task.FromResult(Configured = true);
        }
    }

    private static Task<HttpResponseMessage> Link(HttpClient client, string action, JsonElement? proof = null,
        bool code = false, string? projectId = "81", string[]? targets = null, PullDetails? details = null) =>
        client.PostAsJsonAsync("/api/github/links", new {
            login = code ? "outra-pessoa" : "pessoa-teste", action, targets, details, side = code ? "project" : "workspace",
            repository = code ? "equipe/privado" : "equipe/dados", peer = code ? null : "equipe/privado", projectId,
            key = proof is { } p && p.TryGetProperty("key", out var key) ? key.GetString() : null,
            receipt = proof is { } r && r.TryGetProperty("receipt", out var receipt) ? receipt.GetString() : null
        });

    private static async Task<JsonElement> Panel(Task<HttpResponseMessage> task, string state)
    {
        var panel = (await Read(await task)).GetProperty("links");
        Assert.Equal(state, panel.GetProperty("state").GetString());
        Assert.DoesNotContain("sigiloso", panel.GetRawText());
        return panel;
    }

    [Fact]
    public async Task TargetSelectionNeedsWorkspaceAdminAndFreshReview()
    {
        using var browser = Browser();
        provider.Both = true;
        await OpenAsync(browser);
        await Panel(Link(browser, "both", await Panel(Link(browser,"review"),"review")), "active");
        var active = await Panel(Link(browser, "review"), "review");
        Assert.Empty(active.GetProperty("targets").EnumerateArray());
        await Panel(Link(browser, "targets", active, targets:["release/v1"]), "active");
        Assert.Equal(HttpStatusCode.Conflict, (await Link(browser,"targets",active,targets:["develop"])).StatusCode);
        var current = await Panel(Link(browser, "review"), "review");
        Assert.Equal("release/v1",current.GetProperty("targets")[0].GetString());
        Assert.False(current.GetProperty("details").GetProperty("title").GetBoolean());
        await Panel(Link(browser, "details", current, details: new(true, false)), "active");
        Assert.Equal(HttpStatusCode.Conflict, (await Link(browser, "details", current, details: new(false, true))).StatusCode);
        current = await Panel(Link(browser, "review"), "review");
        Assert.True(current.GetProperty("details").GetProperty("title").GetBoolean());
        Assert.False(current.GetProperty("details").GetProperty("link").GetBoolean());
        provider.Role = "write";
        Assert.Equal(HttpStatusCode.Forbidden, (await Link(browser, "details", current, details: new(true, true))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Link(browser,"targets",current,targets:[])).StatusCode);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task LinksRecheckBothAdminsBeforeActivationOnly(bool lost)
    {
        using var first = Browser();
        using var second = Browser();
        Assert.Equal(HttpStatusCode.Unauthorized, (await Link(first, "list")).StatusCode);
        await OpenAsync(first);
        provider.SecondLogin = true;
        await SignInAsync(second);
        Assert.Equal(HttpStatusCode.Forbidden, (await Link(first, "review", projectId: null)).StatusCode);
        var review = await Panel(Link(first, "review"), "review");
        Assert.DoesNotContain("privado", review.GetRawText());
        Assert.Equal(HttpStatusCode.Forbidden, (await Link(first, "both", review)).StatusCode);
        var pending = await Panel(Link(first, "workspace", review), "pending");
        var workspace = await Panel(Link(first, "list"), "list");
        Assert.Equal("disabled", workspace.GetProperty("processing").GetProperty("state").GetString());
        var project = await Panel(Link(second, "list", code: true), "list");
        Assert.Equal(JsonValueKind.Null, project.GetProperty("processing").ValueKind);
        var row = project.GetProperty("items")[0];
        Assert.Equal(pending.GetProperty("key").GetString(), row.GetProperty("key").GetString());
        var other = await Panel(Link(second, "review", row, true), "review");
        Assert.DoesNotContain("dados", other.GetRawText());
        Assert.Equal(HttpStatusCode.Conflict, (await Link(first, "workspace", other)).StatusCode);
        if (lost) provider.Role = "read";
        await Panel(Link(second, "project", other, true), lost ? "pending" : "active");
        if (lost)
        {
            Assert.Equal(HttpStatusCode.Forbidden, (await Link(first, "list")).StatusCode);
            provider.Role = "admin";
            await Panel(Link(first, "workspace", await Panel(Link(first, "review"), "review")), "active");
        }
        provider.Role = "read";
        var active = await Panel(Link(second, "review", row, true), "review");
        Assert.Equal("active", active.GetProperty("status").GetString());
        Assert.Equal(JsonValueKind.Null, active.GetProperty("details").ValueKind);
        Assert.Equal(HttpStatusCode.Forbidden, (await Link(second, "details", active, true, details: new(true,true))).StatusCode);
        provider.LostProjectAdmin = true;
        Assert.Equal(HttpStatusCode.Forbidden, (await Link(second, "list", code: true)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Link(second, "revoke", row, true)).StatusCode);
        provider.LostProjectAdmin = false;
        var latest = (await Panel(Link(second, "list", code: true), "list")).GetProperty("items")[0];
        await Panel(Link(second, "revoke", latest, true), "revoked");
        Assert.Equal(HttpStatusCode.Conflict, (await Link(second, "project", other, true)).StatusCode);
        Assert.Equal(1, provider.LinkCommits);
    }

    [Fact]
    public async Task LinksRecoverIntentWithoutReusingApprovals()
    {
        using var admin = Browser();
        provider.Both = true;
        await OpenAsync(admin);
        var review = await Panel(Link(admin, "review"), "review");
        provider.RefuseCommit = true;
        Assert.Equal(HttpStatusCode.Conflict, (await Link(admin, "both", review)).StatusCode);
        Assert.Empty((await Panel(Link(admin, "list"), "list")).GetProperty("items").EnumerateArray());
        provider.RefuseCommit = false;
        // Both requests inspect the very same tree before either can write.
        provider.ConcurrentReads = new(TaskCreationOptions.RunContinuationsAsynchronously);
        var results = await Task.WhenAll(Link(admin, "both", review), Link(admin, "both", review));
        provider.ConcurrentReads = null;
        Assert.Equal(1, provider.LinkCommits);
        await Panel(Task.FromResult(Assert.Single(results, r => r.StatusCode == HttpStatusCode.OK)), "active");
        Assert.Single(results, r => r.StatusCode == HttpStatusCode.Conflict);
        var row = (await Panel(Link(admin, "list"), "list")).GetProperty("items")[0];
        provider.CodeVisibility = "public";
        var blocked = await Panel(Link(admin, "review", row), "blocked");
        Assert.Equal("visibility", blocked.GetProperty("reason").GetString());
        Assert.DoesNotContain("privado", blocked.GetRawText());
        provider.CodeVisibility = "private";
        provider.CodeOwner++;
        await Panel(Link(admin, "review", row), "blocked");
        provider.CodeOwner--;
        provider.Prefix = "COM";
        await Panel(Link(admin, "review", row), "blocked");
        provider.Prefix = "FIN";
        provider.NoCode = true;
        await Panel(Link(admin, "revoke", row), "revoked");
        provider.NoCode = false;
        await Panel(Link(admin, "workspace", await Panel(Link(admin, "review"), "review")), "pending");
        var pending = (await Panel(Link(admin, "list"), "list")).GetProperty("items")[0];
        await Panel(Link(admin, "reject", pending), "rejected");
        await Panel(Link(admin, "both", await Panel(Link(admin, "review"), "review")), "active");
        Assert.Equal("disconnected", await Status(await Act(admin, "disconnect")));
        Assert.False((await admin.GetAsync(BoardPath)).IsSuccessStatusCode);
        Assert.Equal("active", await Status(await Act(admin, "reconnect")));
        await Read(await admin.GetAsync(BoardPath));
        var restored = await Panel(Link(admin, "configuration"), "configuration");
        Assert.Equal("81", restored.GetProperty("projects")[0].GetString());
        Assert.Equal(HttpStatusCode.Conflict, (await Link(admin, "both", review)).StatusCode);
        var fresh = await Panel(Link(admin, "review"), "review");
        Assert.Equal("disconnected", fresh.GetProperty("status").GetString());
        await Panel(Link(admin, "workspace", fresh), "pending");
        Assert.Equal(1, provider.LinkCommits);
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task LinksRequirePrefixAndRespectProtectedBranch()
    {
        using var admin = Browser();
        await OpenAsync(admin);
        provider.Prefix = "";
        await Panel(Link(admin, "review"), "blocked");
        provider.Prefix = "FIN";
        provider.ProtectedLink = true;
        var review = await Panel(Link(admin, "review"), "review");
        Assert.Empty(review.GetProperty("actions").EnumerateArray());
        Assert.Equal(HttpStatusCode.Forbidden, (await Link(admin, "workspace", review)).StatusCode);
        Assert.Equal(0, provider.LinkCommits);
    }

    [Fact]
    public async Task LinksDiscardIncompleteApprovalsAndOldReviewsAcrossReconnect()
    {
        using var admin = Browser();
        provider.Both = true;
        await OpenAsync(admin);
        var old = await Panel(Link(admin, "review"), "review");
        Assert.Equal("disconnected", await Status(await Act(admin, "disconnect")));
        Assert.Equal("active", await Status(await Act(admin, "reconnect")));
        Assert.Equal(HttpStatusCode.Conflict, (await Link(admin, "both", old)).StatusCode);
        Assert.Equal(0, provider.LinkCommits);
        await Panel(Link(admin, "workspace", await Panel(Link(admin, "review"), "review")), "pending");
        Assert.Equal("disconnected", await Status(await Act(admin, "disconnect")));
        Assert.Equal("active", await Status(await Act(admin, "reconnect")));
        var current = await Panel(Link(admin, "review"), "review");
        Assert.Equal("disconnected", current.GetProperty("status").GetString());
        await Panel(Link(admin, "both", current), "active");
        Assert.Equal(1, provider.LinkCommits);
    }

    [Theory]
    [InlineData("User", "public", "public", true)]
    [InlineData("User", "private", "private", true)]
    [InlineData("Organization", "public", "private", false)]
    [InlineData("Organization", "private", "public", false)]
    public void LinksCheckVisibilityAndOwnerType(string type, string dataVisibility, string codeVisibility, bool allowed)
    {
        var data = new LinkSide(42, 7, 123, type, dataVisibility);
        var code = new LinkSide(81, 9, 123, type, codeVisibility);
        Assert.Equal(allowed, ProjectLinks.Block(data, code) == null);
        Assert.Equal("owner", ProjectLinks.Block(data, code with { OwnerType = type == "User" ? "Organization" : "User" }));
    }

    [Fact]
    public void SharedProjectsReservePrefixesAndInvalidatePreviousEvents()
    {
        var data = new LinkSide(1, 11, 3, "Organization", "public");
        var code = data with { Repository = 2, Installation = 12 };
        var pair = new LinkPair(data, code, "FIN");
        var links = new ProjectLinks([]);
        var now = DateTimeOffset.UtcNow;
        ProjectLink Grant(LinkPair target, ProjectLink? old = null) => links.Decide(target, old, "both",
            new(3, "ana"), true, true, false, false, true, now);
        var first = links.Replace(null, Grant(pair));
        var next = pair with { Workspace = data with { Repository = 4 } };
        Assert.Throws<WorkspaceException>(() => Grant(next));
        Assert.Throws<WorkspaceException>(() => Grant(pair with { Project = data }));
        Assert.Throws<WorkspaceException>(() => Grant(pair with { Project = code with { Visibility = "internal" } }));
        var other = links.Replace(null, Grant(next with { Prefix = "COM" }));
        Assert.False(first.Accepts(first.Version, now, pair, true));
        Assert.False(first.Accepts(first.Version, now.AddSeconds(1), pair, false));
        links.Disconnect(1);
        var old = links.Find(1, 2)!;
        Assert.False(old.Accepts(first.Version, now.AddSeconds(1), pair, true));
        var renewed = links.Replace(old, Grant(pair, old));
        Assert.False(renewed.Accepts(first.Version, now.AddSeconds(1), pair, true));
        Assert.True(links.Find(4, 2)!.Accepts(other.Version, now.AddSeconds(1), other.Pair, true));
    }
}
