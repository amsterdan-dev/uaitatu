using System.Net;
using System.Net.Http.Json;
using System.Text;
using UaiTatu.Api;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    private sealed partial class Provider
    {
        public Func<HttpRequestMessage, HttpResponseMessage?>? Intercept { get; set; }
    }

    [Theory]
    [InlineData(10, 10)]
    [InlineData(100, 100)]
    [InlineData(100, 1)]
    [InlineData(500, 500)]
    public async Task CapacityCountsUserRequestsPerRefresh(int cards, int distinct)
    {
        using var client = Browser();
        await OpenAsync(client);
        // Opening already populated the original revision. A real change starts another cold read.
        provider.Head = new string('e', 40);
        int rest = 0, graph = 0, blobs = 0, trees = 0, histories = 0;
        static byte[] Content(string sha) => Encoding.UTF8.GetBytes("# Exemplo " + sha);
        var tree = Enumerable.Range(0, cards).Select(i =>
        {
            var sha = (1 + i % distinct).ToString("x40");
            return new { path = $"quadros/equipe/fila/item-{i}.md", sha, type = "blob", mode = "100644", size = Content(sha).Length };
        }).ToArray();

        provider.Intercept = request =>
        {
            var path = request.RequestUri!.AbsolutePath;
            if (path == "/graphql") Interlocked.Increment(ref graph);
            else Interlocked.Increment(ref rest);
            if (path == "/repos/equipe/dados/commits") Interlocked.Increment(ref histories);
            if (path.StartsWith("/repos/equipe/dados/git/trees/", StringComparison.Ordinal))
            {
                Interlocked.Increment(ref trees);
                return new(HttpStatusCode.OK) { Content = JsonContent.Create(new { truncated = false, tree }) };
            }
            if (!path.StartsWith("/repos/equipe/dados/git/blobs/", StringComparison.Ordinal)) return null;
            Interlocked.Increment(ref blobs);
            var sha = path.Split('/')[^1];
            return new(HttpStatusCode.OK) { Content = JsonContent.Create(new
                { sha, encoding = "base64", content = Convert.ToBase64String(Content(sha)) }) };
        };
        var view = await Read(await client.GetAsync(BoardPath));
        Assert.Equal(cards, view.GetProperty("state").GetProperty("boards")[0].GetProperty("columns")[0].GetProperty("cards").GetArrayLength());
        Assert.Equal(distinct, blobs);
        Assert.Equal(2, graph);
        Assert.Equal(14 + distinct, rest);
        for (var i = 1; i < 8; i++)
        {
            var next = await Read(await client.GetAsync(BoardPath));
            Assert.Equal(view.GetProperty("state").GetRawText(), next.GetProperty("state").GetRawText());
            Assert.Equal(distinct, blobs);
            Assert.Equal(1, trees);
            Assert.Equal(i + 1, histories);
            Assert.Equal(2 * (i + 1), graph);
            Assert.Equal(14 + distinct + 13 * i, rest);
        }
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData("rest", 123)]
    [InlineData("reset", 180)]
    [InlineData("graphql", 60)]
    [InlineData("graphql-zero", 60)]
    [InlineData("denied", 0)]
    public async Task CapacityLimitsDoNotExposeDataOrConfusePlainDenial(string scenario, int seconds)
    {
        using var client = Browser();
        await OpenAsync(client);
        provider.Intercept = request =>
        {
            var graph = scenario.StartsWith("graphql", StringComparison.Ordinal);
            if (graph && request.RequestUri!.AbsolutePath != "/graphql") return null;
            var response = new HttpResponseMessage(graph ? HttpStatusCode.OK :
                scenario == "rest" ? HttpStatusCode.TooManyRequests : HttpStatusCode.Forbidden)
            {
                Content = JsonContent.Create(new { errors = new[] { new
                    { type = scenario == "graphql" ? "RATE_LIMITED" : "OTHER", message = "sigiloso" } } })
            };
            if (scenario is "rest" or "reset") response.Headers.Add("Retry-After", "123");
            if (scenario is "reset" or "graphql-zero") response.Headers.Add("X-RateLimit-Remaining", "0");
            if (scenario == "reset") response.Headers.Add("X-RateLimit-Reset",
                DateTimeOffset.UtcNow.AddSeconds(seconds).ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture));
            return response;
        };
        using var result = await client.GetAsync(BoardPath);
        await Denied(result, seconds == 0 ? HttpStatusCode.Forbidden : HttpStatusCode.TooManyRequests);
        Assert.Equal(seconds == 0 ? "UT-ACCESS" : "UT-LIMIT", result.Headers.GetValues("X-UaiTatu-Code").Single());
        if (seconds == 0) Assert.Null(result.Headers.RetryAfter);
        else Assert.InRange(result.Headers.RetryAfter!.Delta!.Value.TotalSeconds, seconds - 1, seconds);
        provider.Intercept = null;
        await Read(await client.GetAsync(BoardPath));
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public void CapacityWorkerHonorsLongerDelayAndBacksOffOnRepeatedLimits()
    {
        Assert.Equal(TimeSpan.FromMinutes(1), DeliveryWorker.RetryDelay(new GitHubRateLimitException(15), 0));
        Assert.Equal(TimeSpan.FromMinutes(2), DeliveryWorker.RetryDelay(new GitHubRateLimitException(60), 1));
        Assert.Equal(TimeSpan.FromHours(1), DeliveryWorker.RetryDelay(new GitHubRateLimitException(3600), 10));
    }
}
