using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using UaiTatu.Api;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    private sealed class Pages : HttpMessageHandler
    {
        public int Calls;
        public string Mode = "normal";
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Calls++;
            Assert.Equal("api.github.com", request.RequestUri!.Host);
            Assert.Equal("/app/hook/deliveries", request.RequestUri.AbsolutePath);
            Assert.Equal(HttpMethod.Get, request.Method);
            var second = request.RequestUri.Query.Contains("cursor=");
            if (second) Assert.EndsWith("cursor=A%2BB%3D", request.RequestUri.Query);
            IEnumerable<int> ids = Mode is "idle" or "empty" ? [] : Enumerable.Range(second ? 1 : 100, 100).Reverse();
            var result = new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = JsonContent.Create(ids.Select(id => new { id, @event = "ping",
                    redelivery = false, delivered_at = DateTimeOffset.UnixEpoch.AddYears(100).AddSeconds(id) }))
            };
            var host = Mode == "foreign" ? "example.invalid" : "api.github.com";
            if (Mode is not ("missing" or "idle") && (!second || Mode == "loop"))
                result.Headers.Add("Link", $"<https://{host}/app/hook/deliveries?cursor=A%2BB%3D&per_page=100>; rel=\"next\"");
            return Task.FromResult(result);
        }
    }

    [Fact]
    public async Task PageOverlapIsDeduplicatedAndMissingCheckpointStopsBeforeAnyEffect()
    {
        using var pages = new Pages();
        using var client = new HttpClient(pages);
        var github = new LinkGitHub(client, TestApps(), TimeProvider.System);
        var rows = await github.DeliveriesAsync(1, DateTimeOffset.UtcNow, default);
        Assert.Equal(Enumerable.Range(2, 198).Select(x => (long)x), rows.Select(x => x.Id));
        Assert.Equal(2, pages.Calls);
        using var store = new AdmissionStore(temp.FullName, 0);
        var worker = new DeliveryStore(temp.FullName, store, github);
        var file = Path.Combine(temp.FullName, "deliveries-v1.json");
        var saved = JsonSerializer.Serialize(new { Last = 1, Since = DateTimeOffset.UtcNow });
        await File.WriteAllTextAsync(file, saved);
        foreach (var mode in new[] { "foreign", "missing", "empty", "loop" })
        {
            pages.Mode = mode;
            pages.Calls = 0;
            if (mode == "loop")
                await Assert.ThrowsAsync<DeliveryGapException>(() => github.DeliveriesAsync(0, DateTimeOffset.UtcNow, default));
            else await Assert.ThrowsAsync<DeliveryGapException>(() => worker.PollAsync(default));
            Assert.Equal(mode == "loop" ? 2 : 1, pages.Calls);
            Assert.Equal(saved, await File.ReadAllTextAsync(file));
        }
        pages.Mode = "normal";
        await worker.PollAsync(default);
        Assert.Equal(199, JsonDocument.Parse(await File.ReadAllTextAsync(file)).RootElement.GetProperty("Last").GetInt32());
    }

    [Theory]
    [InlineData(0, true)]
    [InlineData(48, false)]
    public async Task AgedOutIdRequiresRecentVerifiedEmptyWindow(int hours, bool safe)
    {
        using var pages = new Pages { Mode = "idle" };
        using var client = new HttpClient(pages);
        using var store = new AdmissionStore(temp.FullName, 0);
        var worker = new DeliveryStore(temp.FullName, store, new(client, TestApps(), TimeProvider.System));
        var file = Path.Combine(temp.FullName, "deliveries-v1.json");
        var now = DateTimeOffset.UtcNow;
        var saved = JsonSerializer.Serialize(new { Last = 4, Since = now.AddDays(-7),
            LastDelivery = now.AddDays(-4), Verified = now.AddHours(-hours) });
        await File.WriteAllTextAsync(file, saved);
        if (safe) await worker.PollAsync(default);
        else await Assert.ThrowsAsync<DeliveryGapException>(() => worker.PollAsync(default));
        Assert.Equal(saved, await File.ReadAllTextAsync(file));
    }

    [Fact]
    public void DismissalUsesSenderForPermissionAndReviewAuthorForState()
    {
        var time = DateTimeOffset.UtcNow;
        var repo = new { id = 81, default_branch = "main" };
        var raw = JsonSerializer.SerializeToElement(new
        {
            id = 5, @event = "pull_request_review", delivered_at = time, redelivery = false,
            repository_id = 81, installation_id = 9,
            request = new { payload = new
            {
                action = "dismissed", repository = repo, installation = new { id = 9 },
                sender = new { id = 1, login = "ana" },
                review = new { id = 95, user = new { id = 2, login = "bia" }, submitted_at = time.AddDays(-1) },
                pull_request = new { number = 3, body = "", draft = false, head = new { repo, @ref = "fix" },
                    @base = new { repo, @ref = "main" } }
            } }
        });
        var parsed = Delivery.Parse(raw);
        Assert.NotNull(parsed);
        Assert.Equal("dismissed", parsed.Action);
        Assert.Equal(1, parsed.Actor.Id);
        Assert.Equal(2, parsed.Reviewer);
        Assert.Equal(95, parsed.ReviewId);
        Assert.Equal(time, parsed.At);
    }

    [Fact]
    public async Task WebhookAcknowledgesOnlyExactSignedBytesWithoutActingOnThePayload()
    {
        var key = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var path = Path.Combine(temp.FullName, "test-hook");
        await File.WriteAllTextAsync(path, key + "\r\n");
        var before = temp.GetFiles().Select(f => f.Name).Order().ToArray();
        var bytes = Encoding.UTF8.GetBytes("ação fictícia");
        var request = new DefaultHttpContext().Request;
        async Task<int?> Respond(byte[] body)
        {
            request.Body = new MemoryStream(body);
            return ((IStatusCodeHttpResult)await DeliveryWorker.Ack(request, path, default)).StatusCode;
        }
        Assert.Equal(401, await Respond(bytes));
        var signature = "sha256=" + Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(key), bytes));
        request.Headers["X-Hub-Signature-256"] = signature;
        Assert.Equal(202, await Respond(bytes));
        Assert.Equal(401, await Respond(bytes[..^1]));
        request.Headers.Append("X-Hub-Signature-256", signature);
        Assert.Equal(401, await Respond(bytes));
        Assert.Equal(before, temp.GetFiles().Select(f => f.Name).Order());
    }

    [Fact]
    public void DismissalRequiresExactReviewAndDoesNotCancelAnotherReviewer()
    {
        var state = new EventState();
        var pr = new Delivery(1, 81, 9, DateTimeOffset.UtcNow, "opened", new(1,"ana"), "fix", 3, "UaiTatu FIN-1");
        state.Receive(pr, "FIN", true);
        state.Receive(pr with { Action = "approved", ReviewId = 11 }, "FIN", true);
        var changes = pr with { Action = "changes", Actor = new(2, "bia"), ReviewId = 12 };
        state.Receive(changes, "FIN", true);
        state.Receive(changes with { ReviewId = 13 }, "FIN", true);
        var dismissed = pr with { Action = "dismissed", ReviewId = 12, Reviewer = 2 };
        Assert.Empty(state.Receive(dismissed, "FIN", true).References);
        Assert.Equal("changes", state.Pulls[3].Stage);
        Assert.Equal("approved", state.Receive(dismissed with { ReviewId = 13 }, "FIN", true).Action);
        Assert.Equal("ready", state.Receive(dismissed with { ReviewId = 11, Reviewer = 1 }, "FIN", true).Action);
        state.Receive(pr with { Action = "approved", ReviewId = 14 }, "FIN", true);
        Assert.Equal("ready", state.Receive(pr with { Action = "synchronize" }, "FIN", true).Action);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public void RenamingOrReusingBranchNeverTransfersCheckbox(bool delete)
    {
        var state = new EventState();
        var branch = new Delivery(1, 81, 9, DateTimeOffset.UtcNow, "branch", new(1,"ana"), "fix/FIN-1");
        state.Receive(branch, "FIN", true);
        var pr = branch with { Action = "opened", Number = 7, Body = "UaiTatu FIN-2" };
        state.Receive(pr, "FIN", true);
        var pull = state.Pulls[7];
        pull.Markers.Add("FIN-1", "anterior");
        pull.Markers.Add("FIN-2", "texto");
        if (delete) state.Receive(branch with { Action = "delete" }, "FIN", true);
        else pr = pr with { Branch = "nova/FIN-1" };
        Assert.Equal(["FIN-2"], state.Receive(pr with { Action = "synchronize" }, "FIN", true).References);
        Assert.False(pull.Markers.ContainsKey("FIN-1"));
        Assert.Equal("texto", pull.Markers["FIN-2"]);
        Assert.Equal("anterior", pull.Retired["FIN-1"]);
        state.Receive(branch with { Branch = pr.Branch }, "FIN", false);
        Assert.Equal(["FIN-2"], state.Receive(pr with { Action = "merged" }, "FIN", true).References);
    }
}
