using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using UaiTatu.Core;

namespace UaiTatu.Tests;

public sealed class ApiTests : IDisposable
{
    private const string Key = "somente-teste-isolado";
    private readonly DirectoryInfo temp = Directory.CreateTempSubdirectory("uaitatu-http-");
    private readonly WebApplicationFactory<Program> app;

    public ApiTests()
    {
        app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseSetting("TRAMA_DATA_DIR", temp.FullName)
                .UseSetting("TRAMA_GITHUB_REPO", "")
                .UseSetting("TRAMA_ACCESS_KEY", Key));
    }

    public void Dispose()
    {
        app.Dispose();
        temp.Delete(true);
    }

    [Theory]
    [InlineData("/health/live", "ok")]
    [InlineData("/health/ready", "ok")]
    [InlineData("/health", "Healthy")]
    public async Task HealthDoesNotRequireLoginOrCreateWorkspace(string path, string body)
    {
        using var client = app.CreateClient(new() { AllowAutoRedirect = false });
        using var response = await client.GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(body, await response.Content.ReadAsStringAsync());
        Assert.True(response.Headers.CacheControl?.NoStore);
        Assert.False(response.Headers.Contains("Set-Cookie"));
        Assert.False(Directory.Exists(Path.Combine(temp.FullName, "repo.git")));
    }

    [Fact]
    public async Task DependencyFailureAffectsOnlyReadinessAndRecoveryNeedsNoRestart()
    {
        var calls = 0;
        using var lab = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddHealthChecks().AddCheck("simulated", () =>
                ++calls == 1 ? HealthCheckResult.Unhealthy("private detail") : HealthCheckResult.Healthy(),
                tags: ["ready"])));
        using var client = lab.CreateClient();
        Assert.Equal("ok", await client.GetStringAsync("/health/live"));
        Assert.Equal("Healthy", await client.GetStringAsync("/health"));
        Assert.Equal(0, calls);
        using var failed = await client.GetAsync("/health/ready");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, failed.StatusCode);
        Assert.True(failed.Headers.CacheControl?.NoStore);
        Assert.Empty(await failed.Content.ReadAsStringAsync());
        Assert.Equal("ok", await client.GetStringAsync("/health/live"));
        Assert.Equal(1, calls);
        Assert.Equal("ok", await client.GetStringAsync("/health/ready"));
        Assert.Equal(2, calls);
    }

    [Fact]
    public async Task SessionAndConflictMatchFrontContract()
    {
        using var client = app.CreateClient(new() { AllowAutoRedirect = false });
        const string workspace = "/api/workspace";
        const string commands = workspace + "/commands";
        const string session = "/api/session";
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(workspace)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync(session, new { key = "errada" })).StatusCode);
        var signIn = await client.PostAsJsonAsync(session, new { key = Key });
        Assert.Equal(HttpStatusCode.NoContent, signIn.StatusCode);
        Assert.Contains("httponly", signIn.Headers.GetValues("Set-Cookie").Single(), StringComparison.OrdinalIgnoreCase);

        var start = (await client.GetFromJsonAsync<ChangeResult>(workspace))!.State;
        Assert.True(File.Exists(Path.Combine(temp.FullName, "repo.git", "HEAD")));
        var command = new { type = "card.move", board = "infraestrutura", column = "a-fazer", card = "vpn", destination = "backlog" };
        var request = new { start.Revision, command };
        var accepted = await client.PostAsJsonAsync(commands, request);
        accepted.EnsureSuccessStatusCode();
        var updated = (await accepted.Content.ReadFromJsonAsync<ChangeResult>())!.State;
        Assert.NotEqual(start.Revision, updated.Revision);
        var conflict = await client.PostAsJsonAsync(commands, request);
        Assert.Equal(HttpStatusCode.Conflict, conflict.StatusCode);
        Assert.Equal("UT-CONFLICT", Assert.Single(conflict.Headers.GetValues("X-UaiTatu-Code")));
        Assert.Equal(updated.Revision, (await conflict.Content.ReadFromJsonAsync<ChangeResult>())!.State.Revision);
        var bad = await client.PostAsJsonAsync(commands, new {
            updated.Revision, command = new { type = "card.delete", board = "../quadro-ficticio",
                title = "privado", description = "conteúdo", comment = new { nested = "exemplo" } }
        });
        Assert.Equal(HttpStatusCode.UnprocessableEntity, bad.StatusCode);
        Assert.Equal("UT-INPUT", Assert.Single(bad.Headers.GetValues("X-UaiTatu-Code")));
        await client.DeleteAsync(session);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(workspace)).StatusCode);
    }
}
