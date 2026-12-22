using System.Security.Cryptography;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

public static class Deployment
{
    public static bool ConfigureVps(WebApplicationBuilder builder)
    {
        var config = builder.Configuration;
        var profile = config["UAITATU_PROFILE"];
        if (profile == null && config["UAITATU_POSTGRES_FILE"] == null)
            return false;
        if (profile != "vps" || string.IsNullOrWhiteSpace(config["UAITATU_POSTGRES_FILE"]) ||
            string.IsNullOrWhiteSpace(config["UAITATU_WEBHOOK_SECRET_FILE"]) ||
            string.IsNullOrWhiteSpace(config["UAITATU_GITHUB_CLIENT_SECRET_FILE"]) ||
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
        builder.Services.AddSingleton(_ =>
        {
            try
            {
                var file = config["UAITATU_POSTGRES_FILE"] ?? throw new InvalidOperationException();
                var credential = File.ReadAllText(file).Trim();
                return PostgresState.ForCompose(credential);
            }
            catch (Exception)
            {
                throw new InvalidOperationException("Confira o segredo de conexão do PostgreSQL.");
            }
        });
        return true;
    }
}
