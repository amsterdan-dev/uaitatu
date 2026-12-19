using System.Net;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    private Func<int> CountTrees()
    {
        var trees = 0;
        provider.Intercept = request =>
        {
            if (request.RequestUri!.AbsolutePath.Contains("/git/trees/", StringComparison.Ordinal))
                Interlocked.Increment(ref trees);
            return null;
        };
        return () => trees;
    }

    [Fact]
    public async Task CacheExpiresFromFirstReadAndTracksExternalChanges()
    {
        using var client = Browser();
        await OpenAsync(client);
        var trees = CountTrees();
        clock.Now = clock.Now.AddSeconds(119);
        await Read(await client.GetAsync(BoardPath));
        Assert.Equal(0, trees());
        clock.Now = clock.Now.AddSeconds(1);
        await Read(await client.GetAsync(BoardPath));
        Assert.Equal(1, trees());

        var original = provider.Head;
        provider.Head = new string('b', 40);
        provider.Layout = "current";
        var changed = await Read(await client.GetAsync(BoardPath));
        Assert.DoesNotContain("sigiloso", changed.GetRawText());
        Assert.Equal(provider.Head, changed.GetProperty("state").GetProperty("revision").GetString());
        Assert.Equal(2, trees());
        provider.Head = original;
        provider.Layout = "legacy";
        Assert.Contains("sigiloso", (await Read(await client.GetAsync(BoardPath))).GetRawText());
        Assert.Equal(3, trees());
    }

    [Fact]
    public async Task CacheSeparatesLoginsEvenForSameUserAndDropsAllCopiesOnDisconnect()
    {
        using var owner = Browser();
        using var second = Browser();
        await OpenAsync(owner);
        var trees = CountTrees();
        await SignInAsync(second);
        await Read(await second.GetAsync(BoardPath));
        await Read(await second.GetAsync(BoardPath));
        await Read(await owner.GetAsync(BoardPath));
        Assert.Equal(1, trees());
        Assert.Equal("disconnected", await Status(await Act(owner, "disconnect")));
        await Denied(await second.GetAsync(BoardPath));
        Assert.Equal("active", await Status(await Act(owner, "reconnect")));
        await Read(await second.GetAsync(BoardPath));
        await Read(await owner.GetAsync(BoardPath));
        Assert.Equal(3, trees());
        await owner.DeleteAsync("/api/session");
        await Denied(await owner.GetAsync(BoardPath), HttpStatusCode.Unauthorized);
        await SignInAsync(owner);
        await Read(await owner.GetAsync(BoardPath));
        Assert.Equal(4, trees());
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task CacheRechecksAccessAfterHitAndCannotFallBackOnProviderFailure()
    {
        using var client = Browser();
        await OpenAsync(client);
        var trees = CountTrees();
        provider.DuringHistory = () => { provider.Role = "read"; return Task.CompletedTask; };
        var view = await Read(await client.GetAsync(BoardPath));
        Assert.False(view.GetProperty("workspaceAccess").GetProperty("canWrite").GetBoolean());
        provider.DuringHistory = () => { provider.AccessError = HttpStatusCode.ServiceUnavailable; return Task.CompletedTask; };
        await Denied(await client.GetAsync(BoardPath), HttpStatusCode.ServiceUnavailable);
        provider.AccessError = null;
        provider.DuringHistory = () => { provider.Removed = true; return Task.CompletedTask; };
        await Denied(await client.GetAsync(BoardPath));
        Assert.Equal(0, trees());
        provider.DuringHistory = null;
        provider.Removed = false;
        await Read(await client.GetAsync(BoardPath));
        Assert.Equal(1, trees());
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task CachePurgesMissingInstallationWhenCatalogIsRefreshed()
    {
        using var owner = Browser();
        using var guest = Browser();
        await OpenAsync(owner);
        provider.SecondLogin = true;
        provider.SecondRole = "read";
        await SignInAsync(guest);
        var trees = CountTrees();
        await Read(await guest.GetAsync(BoardPath));
        Assert.Equal(1, trees());
        provider.SecondRole = null;
        var list = await Read(await guest.GetAsync(Catalog));
        Assert.Empty(list.GetProperty("installations").EnumerateArray());
        provider.SecondRole = "read";
        await Read(await guest.GetAsync(BoardPath));
        await Read(await owner.GetAsync(BoardPath));
        Assert.Equal(2, trees());
    }

    [Fact]
    public async Task CacheNeverFeedsACommandAndDropsFilesEvenWhenCommitReplyIsLost()
    {
        using var client = Browser();
        var view = await OpenAsync(client);
        var trees = CountTrees();
        provider.LostResponse = true;
        await Denied(await Edit(client, view), HttpStatusCode.ServiceUnavailable);
        Assert.Equal(1, trees());
        Assert.Single(provider.Writes);
        provider.LostResponse = false;
        await Read(await client.GetAsync(BoardPath));
        await Read(await client.GetAsync(BoardPath));
        Assert.Equal(2, trees());
    }

    [Theory]
    [InlineData("revision")]
    [InlineData("connection")]
    public async Task CacheRejectsChangeDuringFinalCheck(string change)
    {
        using var client = Browser();
        await OpenAsync(client);
        if (change == "revision")
        {
            int checks = 0;
            provider.Intercept = request =>
            {
                if (request.RequestUri!.AbsolutePath == "/graphql" && ++checks == 2) provider.Head = new string('b', 40);
                return null;
            };
        }
        else
        {
            provider.DuringHistory = async () =>
            {
                Assert.Equal("disconnected", await Status(await Act(client, "disconnect")));
                Assert.Equal("active", await Status(await Act(client, "reconnect")));
            };
        }
        await Denied(await client.GetAsync(BoardPath),
            change == "revision" ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.Forbidden);
        provider.DuringHistory = null;
        var trees = CountTrees();
        await Read(await client.GetAsync(BoardPath));
        Assert.Equal(1, trees());
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task CacheDoesNotPublishIncompleteReadOrReplaceLiveHistory()
    {
        using var client = Browser();
        await OpenAsync(client);
        provider.Head = new string('d', 40);
        int trees = 0, histories = 0;
        provider.Intercept = request =>
        {
            var path = request.RequestUri!.AbsolutePath;
            if (path.Contains("/git/trees/", StringComparison.Ordinal)) trees++;
            if (path.EndsWith("/commits", StringComparison.Ordinal) && ++histories == 1)
                return new(HttpStatusCode.TooManyRequests);
            return null;
        };
        await Denied(await client.GetAsync(BoardPath), HttpStatusCode.TooManyRequests);
        await Read(await client.GetAsync(BoardPath));
        await Read(await client.GetAsync(BoardPath));
        Assert.Equal(2, trees);
        Assert.Equal(3, histories);
    }
}

public sealed class WorkspaceReadCacheTests
{
    private static WorkspaceReadCache.Key Key() => new(Guid.NewGuid(), 1, 2, 3, 4, "equipe", "dados", "private",
        Guid.NewGuid(), "main", new string('a', 40));

    private sealed class ManualClock : TimeProvider
    {
        public Action? Expire { get; private set; }
        public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period)
        {
            Assert.Equal(TimeSpan.FromMinutes(2), dueTime);
            Assert.Equal(Timeout.InfiniteTimeSpan, period);
            Assert.True(ExecutionContext.IsFlowSuppressed());
            Expire = () => callback(state);
            return new Timer(callback, state, Timeout.Infinite, Timeout.Infinite);
        }
    }

    [Fact]
    public void IdleExpirationDropsContentsAndAnOldTimerCannotRemoveNewerFiles()
    {
        var clock = new ManualClock();
        using var cache = new WorkspaceReadCache(clock);
        var key = Key();
        var old = cache.Begin(key, default).Slot;
        var expire = clock.Expire!;
        var files = new Dictionary<string, string> { ["a"] = "antes" };
        cache.Publish(old, files, default);
        files["a"] = "depois";
        Assert.Equal("antes", old.Files!["a"]);
        expire();
        Assert.Null(old.Files);
        var fresh = cache.Begin(key, default).Slot;
        cache.Publish(fresh, files, default);
        expire();
        Assert.Equal("depois", fresh.Files!["a"]);
    }

    [Fact]
    public void InvalidatedLoadCannotRefillEquivalentSlot()
    {
        using var cache = new WorkspaceReadCache(TimeProvider.System);
        var key = Key();
        var old = cache.Begin(key, default).Slot;
        cache.ForgetSession(key.Session);
        var fresh = cache.Begin(key, default);
        cache.Publish(old, new Dictionary<string, string> { ["a"] = "atrasado" }, default);
        Assert.Null(cache.Begin(key, default).Files);
        cache.Publish(fresh.Slot, new Dictionary<string, string> { ["a"] = "atual" }, default);
        Assert.Equal("atual", cache.Begin(key, default).Files!["a"]);
        cache.ForgetRepository(key.Repository);
        Assert.Null(cache.Begin(key, default).Files);
    }

    [Fact]
    public void BoundedCountAndTextBudgetEvictOldestCopies()
    {
        using var cache = new WorkspaceReadCache(TimeProvider.System);
        var first = Key();
        var slot = cache.Begin(first, default).Slot;
        cache.Publish(slot, new Dictionary<string, string> { ["a"] = "texto" }, default);
        for (var i = 0; i < WorkspaceReadCache.MaxEntries; i++)
            cache.Begin(first with { Session = Guid.NewGuid() }, default);
        Assert.Null(slot.Files);
        var large = new Dictionary<string, string> { ["b"] = new string('x', WorkspaceReadCache.MaxBytes / 4) };
        var left = cache.Begin(first, default).Slot;
        var right = cache.Begin(first with { Session = Guid.NewGuid() }, default).Slot;
        cache.Publish(left, large, default);
        Assert.NotNull(left.Files);
        cache.Publish(right, large, default);
        Assert.Null(left.Files);
        Assert.NotNull(right.Files);
    }
}
