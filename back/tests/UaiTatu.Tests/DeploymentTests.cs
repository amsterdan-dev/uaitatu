using Microsoft.AspNetCore.Builder;
using UaiTatu.Api;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public class DeploymentTests
{
    [Fact]
    public void LocalDevelopmentDoesNotRequireTheVpsDatabase()
    {
        var builder = WebApplication.CreateBuilder();
        builder.Configuration["UAITATU_PROFILE"] = null;
        builder.Configuration["UAITATU_POSTGRES_FILE"] = null;
        Assert.False(Deployment.Configure(builder));
    }

    [Theory]
    [InlineData(null, "/run/secrets/app_password")]
    [InlineData("", null)]
    [InlineData("vps", null)]
    [InlineData("vps", "/run/secrets/app_password")]
    [InlineData("other", "/run/secrets/app_password")]
    public void InvalidDeploymentCannotFallBackToLocalFiles(string? profile, string? file)
    {
        var builder = WebApplication.CreateBuilder();
        builder.Configuration["UAITATU_PROFILE"] = profile;
        builder.Configuration["UAITATU_POSTGRES_FILE"] = file;
        builder.Configuration["UAITATU_ORIGIN"] = "http://localhost";
        Assert.Throws<InvalidOperationException>(() => Deployment.Configure(builder));
    }

    [Fact]
    public void VpsRequiresADedicatedDatabasePassword()
    {
        Assert.Throws<InvalidOperationException>(() => PostgresState.ForCompose(new string('x', 31)));
    }

    [Fact]
    public void OldSharedHealthCannotMeanSuccess()
    {
        var old = DateTimeOffset.UtcNow.AddMinutes(-4);
        Assert.Equal("delayed", DeliveryHealth.CheckAge(new("ok", old)).State);
        Assert.Equal("gap", DeliveryHealth.CheckAge(new("gap", old)).State);
    }
}

public sealed class PostgresFactAttribute : FactAttribute
{
    public PostgresFactAttribute()
    {
        if (Environment.GetEnvironmentVariable("UAITATU_TEST_DB") != "isolated")
            Skip = "Executado pela prova isolada de publicação com PostgreSQL.";
    }
}

public sealed partial class GitHubLoginTests
{
    [PostgresFact]
    public async Task PostgresSerializesAdmissionsAndReplaysAfterLostCommit()
    {
        var secret = File.ReadAllText("/run/secrets/app_password").Trim();
        PostgresState Connect() => Environment.GetEnvironmentVariable("UAITATU_TEST_RAILWAY") == "1"
            ? PostgresState.ForRailway("postgres.railway.internal", "5432", "uaitatu", secret)
            : PostgresState.ForCompose(secret);
        await using var db = Connect();
        await using var other = Connect();
        await db.CheckAsync(default);
        using var first = new AdmissionStore(temp.FullName, 1, db);
        using var second = new AdmissionStore(temp.FullName, 0, other);
        var target = new RepositoryTarget(7, 42, 321, "equipe", "dados", "private", new(true, true, true));
        await first.RunAsync(q =>
        {
            q.Register(target);
            Assert.True(q.Activate(target));
            q.Links.Replace(null, new(Guid.NewGuid(), Guid.NewGuid(),
                new(new(42, 7, 321, "Organization", "private"), new(81, 9, 321, "Organization", "private"), "FIN"),
                "active", null, null, DateTimeOffset.UtcNow.AddMinutes(-1)));
            return Task.FromResult(true);
        }, default);
        var seats = await Task.WhenAll(Enumerable.Range(1, 10).Select(n => (n % 2 == 0 ? first : second)
            .RunAsync(q => Task.FromResult(q.Personal(n, true).Position!.Value), default)));
        Assert.Equal(Enumerable.Range(1, 10), seats.Order());
        await Assert.ThrowsAsync<InvalidDataException>(() => first.RunAsync<bool>(q =>
        {
            q.Personal(100, true);
            throw new InvalidDataException();
        }, default));
        Assert.Equal("available", await second.RunAsync(q => Task.FromResult(q.Personal(100, false).State), default));

        var codec = new WorkspaceFiles();
        var workspace = new Workspace([new Board("dados", "Dados", "blue", "", Board.DefaultColumns())],
            Numbering.Create("FIN", []));
        workspace.Apply(new("card.create", "dados", "backlog", Title: "Somente no Git", Description: "",
            Tag: "", Assignee: "", Priority: "none", Due: "", RequestId: Guid.NewGuid()));
        using var github = new DeliveryHandler
        {
            Files = codec.Write(workspace, new Dictionary<string, string>()).Writes, Count = 1
        };
        github.Files.Add(".uaitatu/projetos/81.json", """{"schema":1,"repository":81}""");
        using var client = new HttpClient(github);
        var gateway = new LinkGitHub(client, TestApps(), TimeProvider.System);
        var worker = new DeliveryStore(temp.FullName, first, gateway, db);
        var replacement = new DeliveryStore(temp.FullName, second, gateway, other);
        await db.PollAsync(async (_, _) =>
        {
            await replacement.PollAsync(default);
            Assert.Equal(0, github.Commits);
        }, default);
        await worker.PollAsync(default);
        github.Body = github.Body.Replace("[ ]", "[x]");
        github.Count = 2;
        github.LostCommit = true;
        await Assert.ThrowsAsync<HttpRequestException>(() => worker.PollAsync(default));
        Assert.Equal("paused", (await other.HealthAsync(default)).State);
        Assert.Equal(2, github.Commits);
        await replacement.PollAsync(default);
        await replacement.PollAsync(default);
        Assert.Equal("ok", (await db.HealthAsync(default)).State);
        Assert.Equal(2, github.Commits);
        Assert.Equal(1, github.Patches);
        Assert.Single(Assert.Single(codec.Read(github.Files).Boards).Flow.Closed);
        Assert.Empty(temp.GetFiles("*-v1.json"));

        await Assert.ThrowsAsync<GitHubRateLimitException>(() => db.PollAsync((_, _) =>
            throw new GitHubRateLimitException(600), default));
        await other.PollAsync((_, _) => throw new InvalidOperationException("Retry too early"), default);
        Assert.Equal("limited", (await db.HealthAsync(default)).State);
    }
}
