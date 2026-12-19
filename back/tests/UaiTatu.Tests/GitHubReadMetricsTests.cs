using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    [Fact]
    public async Task MeasuringDoesNotEnableAnyIndividualPost()
    {
        using var owner = Browser();
        await OpenAsync(owner);
        using var lab = app.WithWebHostBuilder(b => b.UseSetting("UAITATU_MEASURE_READS", "1"));
        using var client = lab.CreateClient(new() { BaseAddress = new(Origin), AllowAutoRedirect = false });
        await SignInAsync(client);
        var view = await Read(await client.GetAsync(BoardPath));
        await Denied(await Edit(client, view));
        await Denied(await Act(client, "disconnect"));
        await Read(await client.GetAsync(BoardPath));
        Assert.Empty(provider.Writes);
    }
}

public sealed class GitHubReadMetricsTests
{
    private static HttpResponseMessage Response(int left, int reset = 99)
    {
        var response = new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("sigiloso") };
        response.Headers.Add("X-RateLimit-Limit", "5000");
        response.Headers.Add("X-RateLimit-Remaining", left.ToString(System.Globalization.CultureInfo.InvariantCulture));
        response.Headers.Add("X-RateLimit-Reset", reset.ToString(System.Globalization.CultureInfo.InvariantCulture));
        response.Headers.Add("X-Private", "sigiloso");
        return response;
    }

    [Fact]
    public void OutOfOrderDownloadsKeepLowestBalanceAndPrivateFieldsOut()
    {
        var metrics = new GitHubReadMetrics();
        using var first = Response(4999);
        using var last = Response(4980);
        metrics.Observe(first, "repos/sigiloso/git/trees/x");
        Parallel.For(0, 20, _ => metrics.Observe(last, "repos/sigiloso/git/blobs/x"));
        metrics.Observe(first, "repos/sigiloso/commits?sha=x");
        metrics.Observe(first);
        var report = metrics.Summary();
        Assert.DoesNotContain("sigiloso", report);
        var data = JsonSerializer.Deserialize<JsonElement>(report);
        Assert.Equal(1, data.GetProperty("trees").GetInt32());
        Assert.Equal(20, data.GetProperty("blobs").GetInt32());
        Assert.Equal(1, data.GetProperty("histories").GetInt32());
        Assert.Equal(22, data.GetProperty("rest").GetProperty("calls").GetInt32());
        Assert.Equal(4980, data.GetProperty("rest").GetProperty("remaining").GetInt32());
        Assert.Equal(4999, data.GetProperty("graph").GetProperty("remaining").GetInt32());
    }

    [Theory]
    [InlineData("reset")]
    [InlineData("missing")]
    [InlineData("invalid")]
    [InlineData("duplicate")]
    public void CannotTreatMissingOrMixedQuotasAsAvailable(string issue)
    {
        var metrics = new GitHubReadMetrics();
        using var first = Response(4930);
        using var other = Response(issue == "invalid" ? 6500 : 4999, issue == "reset" ? 100 : 99);
        if (issue == "missing") other.Headers.Remove("X-RateLimit-Remaining");
        if (issue == "duplicate") other.Headers.Add("X-RateLimit-Remaining", "4929");
        metrics.Observe(first);
        metrics.Observe(other);
        var data = JsonSerializer.Deserialize<JsonElement>(metrics.Summary()).GetProperty("graph");
        Assert.Equal(2, data.GetProperty("calls").GetInt32());
        Assert.Equal(JsonValueKind.Null, data.GetProperty("remaining").ValueKind);
        Assert.Equal(issue == "reset", data.GetProperty("changed").GetBoolean());
    }
}
