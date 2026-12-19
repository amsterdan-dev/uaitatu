// Compiled only in the SDK container by compose.teste-revogacao-pr.yaml.
namespace UaiTatu.Infrastructure;

internal static class PausaRevisao
{
    internal static async Task Aguardar(Delivery delivery, EventState state, CancellationToken ct)
    {
        if (Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") != "Development" ||
            delivery.Actor.Login != Environment.GetEnvironmentVariable("UAITATU_REVIEWER") ||
            delivery.Action != "changes" || !state.Write || state.Pending != delivery.Id) return;

        const string gate = "/tmp/uaitatu-revisao";
        if (File.Exists(gate + ".concluida")) return;
        await File.WriteAllTextAsync(gate + ".pausada", "", ct);
        // Never resume a write on timeout. The normal permission check runs after release.
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromMinutes(3));
        while (!File.Exists(gate + ".liberar")) await Task.Delay(250, timeout.Token);
        File.Move(gate + ".pausada", gate + ".concluida");
    }
}
