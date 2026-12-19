using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    [Theory]
    [InlineData("write")]
    [InlineData("protected")]
    [InlineData("head")]
    [InlineData("prefix")]
    [InlineData("ok")]
    public async Task MigrationIsBoundToPlanAndAdmin(string scenario)
    {
        using var browser = Browser();
        var view = await OpenAsync(browser);
        Task<HttpResponseMessage> Post(string? receipt = null, string prefix = "FIN") =>
            browser.PostAsJsonAsync(BoardPath + "/migration", new {
                revision = view.GetProperty("state").GetProperty("revision").GetString(),
                binding = view.GetProperty("binding").GetString(), prefix, receipt
            });
        var plan = (await Read(await Post())).GetProperty("migration");
        Assert.Equal("quadros/workspace.json", plan.GetProperty("file").GetString());
        Assert.Empty(provider.Writes);
        if (scenario == "head") provider.Head = new('b', 40);
        if (scenario == "write") provider.Role = "write";
        if (scenario == "protected") provider.Protected = true;
        var response = await Post(plan.GetProperty("receipt").GetString(), scenario == "prefix" ? "COM" : "FIN");
        if (scenario != "ok")
        {
            Assert.Equal(scenario is "head" or "prefix" ? HttpStatusCode.Conflict : HttpStatusCode.Forbidden, response.StatusCode);
            Assert.Empty(provider.Writes);
            return;
        }
        Assert.True((await Read(response)).GetProperty("migrated").GetBoolean());
        var input = JsonSerializer.Deserialize<JsonElement>(Assert.Single(provider.Writes)).GetProperty("variables").GetProperty("input");
        Assert.Equal(provider.Head, input.GetProperty("expectedHeadOid").GetString());
        var files = input.GetProperty("fileChanges");
        Assert.Empty(files.GetProperty("deletions").EnumerateArray());
        var added = Assert.Single(files.GetProperty("additions").EnumerateArray());
        Assert.Equal("quadros/workspace.json", added.GetProperty("path").GetString());
        Assert.Equal(plan.GetProperty("contents").GetString(), Encoding.UTF8.GetString(added.GetProperty("contents").GetBytesFromBase64()));
    }
}
