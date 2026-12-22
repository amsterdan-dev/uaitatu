using System.Security.Cryptography;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

public static class Deployment
{
    public static bool Configure(WebApplicationBuilder builder, bool requireRailway = false)
    {
        var config = builder.Configuration;
        var profile = config["UAITATU_PROFILE"];
        var railway = profile == "railway";
        if (!railway && (requireRailway || config["RAILWAY_PROJECT_ID"] != null ||
            new[] { "UAITATU_DB_PASSWORD", "UAITATU_DB_HOST", "UAITATU_GITHUB_CLIENT_SECRET",
                "UAITATU_WEBHOOK_SECRET", "UAITATU_DATA_PEM", "UAITATU_CODE_PEM" }.Any(k => config[k] != null)))
            throw new InvalidOperationException("O Railway exige o perfil de produção.");
        if (profile == null && config["UAITATU_POSTGRES_FILE"] == null)
            return false;
        if (profile is not ("vps" or "railway") ||
            config["UAITATU_MEASURE_READS"] == "1" ||
            !string.IsNullOrEmpty(config["TRAMA_GITHUB_REPO"]) || !string.IsNullOrEmpty(config["TRAMA_ACCESS_KEY"]) ||
            !Uri.TryCreate(config["UAITATU_ORIGIN"], UriKind.Absolute, out var origin) ||
            origin.Scheme != "https" || origin.UserInfo != "" || origin.GetLeftPart(UriPartial.Authority) != config["UAITATU_ORIGIN"] ||
            string.IsNullOrWhiteSpace(config["UAITATU_GITHUB_CLIENT_ID"]) ||
            string.IsNullOrWhiteSpace(config["UAITATU_CODE_CLIENT_ID"]) ||
            config["UAITATU_GITHUB_CLIENT_ID"]!.Trim() == config["UAITATU_CODE_CLIENT_ID"]!.Trim())
            throw new InvalidOperationException("Configuração de hospedagem incompleta.");

        string[] files = ["UAITATU_POSTGRES_FILE", "UAITATU_WEBHOOK_SECRET_FILE", "UAITATU_GITHUB_CLIENT_SECRET_FILE",
            "UAITATU_DATA_KEY", "UAITATU_CODE_KEY"];
        if (railway)
        {
            if (files.Any(k => config[k] != null) || !builder.Environment.IsProduction() ||
                origin.IsLoopback || origin.HostNameType != UriHostNameType.Dns ||
                origin.Host.EndsWith(".railway.internal", StringComparison.OrdinalIgnoreCase) ||
                string.IsNullOrWhiteSpace(config["UAITATU_GITHUB_CLIENT_SECRET"]) ||
                string.IsNullOrWhiteSpace(config["UAITATU_WEBHOOK_SECRET"]) ||
                !int.TryParse(config["PORT"], out var port) || port is < 1 or > 65535)
                throw new InvalidOperationException("Confira a origem, a porta e as variáveis privadas do Railway.");
            builder.WebHost.UseUrls($"http://[::]:{port}");
            builder.Services.AddSingleton(_ => PostgresState.ForRailway(config["UAITATU_DB_HOST"],
                config["UAITATU_DB_PORT"], config["UAITATU_DB_NAME"], config["UAITATU_DB_PASSWORD"]));
        }
        else
        {
            if (files.Any(k => string.IsNullOrWhiteSpace(config[k])))
                throw new InvalidOperationException("Confira os arquivos da VPS.");
            builder.Services.AddSingleton(_ =>
            {
                try
                {
                    return PostgresState.ForCompose(File.ReadAllText(config["UAITATU_POSTGRES_FILE"]!).Trim());
                }
                catch (Exception)
                {
                    throw new InvalidOperationException("Confira o segredo de conexão do PostgreSQL.");
                }
            });
        }

        try
        {
            byte[] PublicKey(string name)
            {
                var pem = railway ? config[$"UAITATU_{name}_PEM"] : File.ReadAllText(config[$"UAITATU_{name}_KEY"]!);
                if (!PemEncoding.TryFind(pem, out var fields) || pem![fields.Label] is not ("RSA PRIVATE KEY" or "PRIVATE KEY"))
                    throw new InvalidOperationException();
                using var rsa = RSA.Create();
                rsa.ImportFromPem(pem);
                if (rsa.KeySize < 2048) throw new InvalidOperationException();
                return rsa.ExportSubjectPublicKeyInfo();
            }
            if (PublicKey("DATA").SequenceEqual(PublicKey("CODE"))) throw new InvalidOperationException();
        }
        catch (Exception)
        {
            throw new InvalidOperationException("Confira as duas chaves privadas distintas das Apps.");
        }
        return true;
    }
}
