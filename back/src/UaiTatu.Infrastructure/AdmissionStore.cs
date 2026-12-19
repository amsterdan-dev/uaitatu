using System.Text.Json;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

// Single local API instance. Serialize confirmations through the final GitHub check and atomic replacement.
public sealed class AdmissionStore(string directory, int capacity, PostgresState? database = null) : IDisposable
{
    private sealed record Ledger(int Released, List<Admission> Entries, List<ProjectLink>? Links = null);
    private static readonly JsonSerializerOptions Options = new() { RespectRequiredConstructorParameters = true };
    private readonly SemaphoreSlim gate = new(1);
    private readonly string path = Path.Combine(directory, "admissions-v1.json");

    public async Task<T> RunAsync<T>(Func<BetaQueue, Task<T>> action, CancellationToken ct)
    {
        await gate.WaitAsync(ct);
        try
        {
            if (database != null)
                return await database.AdmissionsAsync((bytes, save) => ApplyAsync(bytes, save, action), ct);
            Directory.CreateDirectory(directory);
            byte[]? existing;
            try { existing = await File.ReadAllBytesAsync(path, ct); }
            catch (FileNotFoundException) { existing = null; }
            return await ApplyAsync(existing, async bytes =>
            {
                var temp = path + ".tmp";
                await File.WriteAllBytesAsync(temp, bytes, CancellationToken.None);
                File.Move(temp, path, true);
            }, action);
        }
        finally { gate.Release(); }
    }

    private async Task<T> ApplyAsync<T>(byte[]? bytes, Func<byte[], Task> save, Func<BetaQueue, Task<T>> action)
    {
        var previous = bytes == null ? new Ledger(0, []) :
            JsonSerializer.Deserialize<Ledger>(bytes, Options) ?? throw new InvalidDataException();
        if (previous.Released < 0 || previous.Released > previous.Entries.Count ||
            previous.Entries.Any(e => e.Applicant.HasValue
                ? e.Applicant <= 0 || e.Repository != 0 || e.Owner != 0 || e.Installation != 0 ||
                  e.Active || e.Disconnected || e.Connection != Guid.Empty || e.Visibility != ""
                : e.Repository <= 0) ||
            previous.Entries.DistinctBy(e => (e.Repository, e.Applicant)).Count() != previous.Entries.Count ||
            previous.Entries.Skip(previous.Released).Any(e => e.Active)) throw new InvalidDataException();

        var links = previous.Links ?? [];
        if (links.DistinctBy(x => x.Key).Count() != links.Count ||
            links.DistinctBy(x => (x.Pair.Workspace.Repository, x.Pair.Project.Repository)).Count() != links.Count ||
            links.Any(x => x.Key == Guid.Empty || x.Version == Guid.Empty || ProjectLinks.Block(x.Pair) != null ||
                x.State is not ("active" or "pending" or "revoked" or "rejected" or "disconnected") ||
                (x.State == "active") != x.ActivatedAt.HasValue ||
                (x.State == "pending") != (x.ProjectApproval != null ^ x.WorkspaceApproval != null) ||
                x.ProjectApproval != null && x.WorkspaceApproval != null ||
                !previous.Entries.Any(e => e.Repository == x.Pair.Workspace.Repository && e.Active &&
                    (!e.Disconnected || x.State is not ("active" or "pending")))))
            throw new InvalidDataException();
        var next = new Ledger(Math.Max(previous.Released, capacity), [.. previous.Entries], [.. links]);
        var result = await action(new(next.Entries, next.Released, next.Links));
        next = next with { Released = Math.Min(next.Released, next.Entries.Count) };
        if (next.Released != previous.Released || !next.Entries.SequenceEqual(previous.Entries) ||
            !next.Links!.SequenceEqual(links))
        {
            await save(JsonSerializer.SerializeToUtf8Bytes(next));
        }
        return result;
    }

    public void Dispose() => gate.Dispose();
}
