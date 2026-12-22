using Microsoft.AspNetCore.Builder;
using System.Security.Cryptography;
using UaiTatu.Api;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed class RailwayTests
{
    private static WebApplicationBuilder Settings()
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Production" });
        var config = builder.Configuration;
        config["PORT"] = "8391";
        config["UAITATU_PROFILE"] = "railway";
        config["UAITATU_ORIGIN"] = "https://teste.example.invalid";
        config["UAITATU_GITHUB_CLIENT_ID"] = "dados";
        config["UAITATU_CODE_CLIENT_ID"] = "projeto";
        config["UAITATU_GITHUB_CLIENT_SECRET"] = "segredo-ficticio";
        config["UAITATU_WEBHOOK_SECRET"] = new string('x', 40);
        return builder;
    }

    [Theory]
    [InlineData(null)]
    [InlineData("vps")]
    [InlineData("desconhecido")]
    public void CannotUseLocalOrFileProfile(string? profile)
    {
        var builder = WebApplication.CreateBuilder();
        builder.Configuration["UAITATU_PROFILE"] = profile;
        Assert.Throws<InvalidOperationException>(() => Deployment.Configure(builder, true));
        builder.Configuration["RAILWAY_PROJECT_ID"] = "ficticio";
        Assert.Throws<InvalidOperationException>(() => Deployment.Configure(builder));
    }

    [Fact]
    public void RequiresSeparateAppsAndNeverWritesPemToAFile()
    {
        using var key = RSA.Create(2048);
        using var other = RSA.Create(2048);
        var builder = Settings();
        var config = builder.Configuration;
        config["UAITATU_DATA_PEM"] = key.ExportPkcs8PrivateKeyPem();
        config["UAITATU_CODE_PEM"] = key.ExportRSAPrivateKeyPem();
        Assert.Throws<InvalidOperationException>(() => Deployment.Configure(builder));
        config["UAITATU_CODE_PEM"] = other.ExportRSAPrivateKeyPem();
        Assert.True(Deployment.Configure(builder));
        Assert.Equal("http://[::]:8391", config["urls"]);
    }

    [Theory]
    [InlineData("PORT", "65536")]
    [InlineData("PORT", "0")]
    [InlineData("UAITATU_ORIGIN", "https://api.railway.internal")]
    [InlineData("UAITATU_ORIGIN", "https://localhost")]
    [InlineData("UAITATU_ORIGIN", "https://example.invalid/callback")]
    [InlineData("UAITATU_ORIGIN", "http://example.invalid")]
    [InlineData("UAITATU_CODE_CLIENT_ID", " dados ")]
    [InlineData("UAITATU_GITHUB_CLIENT_SECRET", "")]
    [InlineData("UAITATU_WEBHOOK_SECRET", " ")]
    [InlineData("UAITATU_DATA_KEY", "/tmp/key")]
    [InlineData("UAITATU_POSTGRES_FILE", "/tmp/db")]
    [InlineData("TRAMA_ACCESS_KEY", "legado")]
    public void RejectsUnsafeOverridesBeforeReadingKeys(string name, string value)
    {
        var builder = Settings();
        builder.Configuration[name] = value;
        var failure = Assert.Throws<InvalidOperationException>(() => Deployment.Configure(builder));
        Assert.DoesNotContain("chaves privadas", failure.Message);
        Assert.DoesNotContain("segredo-ficticio", failure.ToString());
    }

    [Theory]
    [InlineData("pg.example.org", "5432")]
    [InlineData("localhost", "5432")]
    [InlineData("pg.railway.internal,other.railway.internal", "5432")]
    [InlineData("pg.railway.internal.evil.invalid", "5432")]
    [InlineData("pg.railway.internal", "0")]
    [InlineData("pg.railway.internal", "invalid")]
    public void DatabaseMustUseAPrivateHost(string host, string port)
    {
        var password = new string('p', 40);
        var error = Assert.Throws<InvalidOperationException>(() => PostgresState.ForRailway(host, port, "teste", password));
        Assert.DoesNotContain(password, error.ToString());
    }

    [Fact]
    public async Task PasswordIsNotAConnectionString()
    {
        const string host = "postgres.railway.internal";
        Assert.Throws<InvalidOperationException>(() => PostgresState.ForRailway(host, "5432", "teste", "x"));
        await using var db = PostgresState.ForRailway(host, "5432", "teste", new string('a', 40) + ";Host=outro");
        Assert.DoesNotContain("outro", db.ToString()!);
    }
}
