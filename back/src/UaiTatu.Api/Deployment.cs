using System.Security.Cryptography;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

public static class Deployment
{
    public static string? Configure(WebApplicationBuilder builder)
    {
        var config = builder.Configuration;
        var profile = config["UAITATU_PROFILE"];
        if (profile == null && config["K_SERVICE"] == null && config["UAITATU_POSTGRES_FILE"] == null)
            return null;
        if (profile is not ("cloud-web" or "cloud-poll" or "vps") ||
            (config["K_SERVICE"] != null && profile == "vps") ||
            config["UAITATU_MEASURE_READS"] == "1" ||
            !string.IsNullOrEmpty(config["TRAMA_GITHUB_REPO"]) || !string.IsNullOrEmpty(config["TRAMA_ACCESS_KEY"]) ||
            !Uri.TryCreate(config["UAITATU_ORIGIN"], UriKind.Absolute, out var origin) ||
            origin.Scheme != "https" || origin.UserInfo != "" || origin.GetLeftPart(UriPartial.Authority) != config["UAITATU_ORIGIN"] ||
            string.IsNullOrWhiteSpace(config["UAITATU_GITHUB_CLIENT_ID"]) ||
            string.IsNullOrWhiteSpace(config["UAITATU_CODE_CLIENT_ID"]) ||
            config["UAITATU_GITHUB_CLIENT_ID"] == config["UAITATU_CODE_CLIENT_ID"])
            throw new InvalidOperationException("Configuração de hospedagem incompleta.");

        foreach (var key in new[] { "UAITATU_DATA_KEY", "UAITATU_CODE_KEY" })
        {
            using var rsa = RSA.Create();
            var pem = File.ReadAllText(config[key] ?? throw new InvalidOperationException("Falta a chave da App."));
            if (!PemEncoding.TryFind(pem, out var fields) || pem[fields.Label] is not ("RSA PRIVATE KEY" or "PRIVATE KEY"))
                throw new InvalidOperationException("Falta a chave privada.");
            rsa.ImportFromPem(pem);
            if (rsa.KeySize < 2048) throw new InvalidOperationException("Confira a chave privada.");
        }
        if (profile != "cloud-poll" && (string.IsNullOrWhiteSpace(config["UAITATU_WEBHOOK_SECRET_FILE"]) ||
            string.IsNullOrWhiteSpace(config["UAITATU_GITHUB_CLIENT_SECRET_FILE"])))
            throw new InvalidOperationException("Faltam as credenciais da interface.");
        builder.Services.AddSingleton(_ =>
        {
            try
            {
                var file = config["UAITATU_POSTGRES_FILE"] ?? throw new InvalidOperationException();
                var credential = File.ReadAllText(file).Trim();
                return profile == "vps" ? PostgresState.ForCompose(credential) : new PostgresState(credential);
            }
            catch (Exception)
            {
                throw new InvalidOperationException("Confira o segredo de conexão do PostgreSQL.");
            }
        });
        return profile;
    }

    // Only the IAM-protected Cloud Run service gets this endpoint. No OAuth, webhook or workspace API.
    public static async Task RunSchedulerAsync(WebApplicationBuilder builder)
    {
        var config = builder.Configuration;
        var services = builder.Services;
        services.AddHttpClient("github", client => client.Timeout = TimeSpan.FromSeconds(15))
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false });
        builder.Logging.AddFilter("System.Net.Http.HttpClient", LogLevel.None);
        services.AddSingleton(sp => new AdmissionStore("", 0, sp.GetRequiredService<PostgresState>()));
        services.AddSingleton(sp => new DeliveryStore("", sp.GetRequiredService<AdmissionStore>(),
            new LinkGitHub(sp.GetRequiredService<IHttpClientFactory>().CreateClient("github"),
                new(new(config["UAITATU_GITHUB_CLIENT_ID"]!, config["UAITATU_DATA_KEY"]!),
                    new(config["UAITATU_CODE_CLIENT_ID"]!, config["UAITATU_CODE_KEY"]!)),
                TimeProvider.System, config["UAITATU_ORIGIN"]), sp.GetRequiredService<PostgresState>()));
        await using var app = builder.Build();
        await app.Services.GetRequiredService<PostgresState>().CheckAsync(app.Lifetime.ApplicationStopping);
        app.MapGet("/health", () => Results.Ok());
        app.MapPost("/internal/poll", async (DeliveryStore deliveries, CancellationToken ct) =>
        {
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct, app.Lifetime.ApplicationStopping);
            deadline.CancelAfter(TimeSpan.FromSeconds(100));
            try
            {
                await deliveries.PollAsync(deadline.Token);
                return Results.NoContent();
            }
            catch (Exception error)
            {
                app.Logger.LogWarning("Consulta de entregas interrompida · {Category}", error.GetType().Name);
                return Results.StatusCode(503);
            }
        });
        await app.RunAsync();
    }
}
