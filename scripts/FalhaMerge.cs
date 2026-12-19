// Only mounted by compose.teste-merge.yaml. No public test endpoint or production dependency.
namespace UaiTatu.Infrastructure;

internal static class FalhaMerge
{
    private const string Prefix = "/tmp/uaitatu-merge.";
    private static bool Alvo(Delivery e) =>
        Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development" &&
        e.Action == "merged" && e.Branch == Environment.GetEnvironmentVariable("UAITATU_MERGE_BRANCH");

    internal static void Antes(Delivery e)
    {
        if (!Alvo(e) || File.Exists(Prefix + "disponivel")) return;
        File.WriteAllText(Prefix + "interrompido", "");
        throw new HttpRequestException("Ensaio de indisponibilidade antes do commit.");
    }

    internal static void Depois(Delivery e)
    {
        if (!Alvo(e) || File.Exists(Prefix + "gravado")) return;
        File.WriteAllText(Prefix + "gravado", "");
        throw new HttpRequestException("Ensaio de resposta perdida depois do commit.");
    }
}
