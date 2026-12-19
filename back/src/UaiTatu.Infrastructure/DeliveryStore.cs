using System.Text.Json;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed class DeliveryGapException : Exception;

internal sealed class DeliveryAccessChangedException(RepositoryAccess? access) : InvalidOperationException
{
    internal RepositoryAccess? Access { get; } = access;
}

// Only one consumer runs per single-instance beta deployment. No PR body, branch name or task text on disk.
public sealed class DeliveryStore(string directory, AdmissionStore store, LinkGitHub provider, PostgresState? database = null)
{
    private sealed class Journal
    {
        public Dictionary<Guid, EventState> Links { get; init; } = [];
        public long Last { get; set; }
        public DateTimeOffset? LastDelivery { get; set; }
        public DateTimeOffset? Verified { get; set; }
        public DateTimeOffset Since { get; init; } = DateTimeOffset.UtcNow;
    }

    public async Task PollAsync(CancellationToken ct)
    {
        if (database != null)
        {
            await database.PollAsync((read, write) => ProcessAsync(read, write, ct), ct);
            return;
        }
        Directory.CreateDirectory(directory);
        var file = Path.Combine(directory, "deliveries-v1.json");
        await ProcessAsync(() => File.ReadAllBytesAsync(file, ct), async bytes =>
        {
            await File.WriteAllBytesAsync(file + ".tmp", bytes, ct);
            File.Move(file + ".tmp", file, true);
        }, ct);
    }

    private async Task ProcessAsync(Func<Task<byte[]>> read, Func<byte[], Task> write, CancellationToken ct)
    {
        Journal journal;
        Task Save() => write(JsonSerializer.SerializeToUtf8Bytes(journal));
        async Task<Journal> Load() =>
            JsonSerializer.Deserialize<Journal>(await read()) ?? throw new InvalidDataException();
        try { journal = await Load(); }
        catch (FileNotFoundException) when (database == null) { journal = new(); await Save(); }

        // Validate continuity before processing even the first event.
        var started = DateTimeOffset.UtcNow;
        // After days of inactivity the last ID can age out of GitHub's history. Only use a
        // time boundary when a recent complete poll proved the queue had already been drained.
        var verified = journal.Verified ?? journal.Since;
        if (verified > started || started - verified > TimeSpan.FromDays(2) && journal.Last == 0)
            throw new DeliveryGapException();
        DateTimeOffset? idleBoundary = journal.LastDelivery < verified.AddDays(-2) && started - verified < TimeSpan.FromDays(1)
            ? verified.AddMinutes(-1) : null;
        var batch = await provider.DeliveriesAsync(journal.Last, journal.Since, ct, idleBoundary);
        if (journal.Links.Count > 0)
        {
            var obsolete = await store.RunAsync(q => Task.FromResult(journal.Links.Keys
                .Where(version => !q.Links.ActiveVersion(version)).ToArray()), ct);
            foreach (var version in obsolete) journal.Links.Remove(version);
            if (obsolete.Length > 0) await Save();
        }
        foreach (var row in batch)
        {
            var links = !row.Relevant || row.Project == null ? [] :
                await store.RunAsync(q => Task.FromResult(q.Links.For(row.Project.Value, true)
                    .Where(l => l.State == "active" && l.Pair.Project.Installation == row.Installation).ToArray()), ct);
            if (links.Length > 0 && await provider.DeliveryAsync(row.Id, ct) is { } e &&
                e.Project == row.Project && e.Installation == row.Installation && e.At > journal.Since)
            {
                foreach (var link in links.Where(l => e.At > l.ActivatedAt))
                {
                    if (!journal.Links.TryGetValue(link.Version, out var state))
                        journal.Links.Add(link.Version, state = new());
                    if (row.Id <= state.Last) continue;
                    try { await provider.ProcessAsync(e, link, state, journal.Links, store, Save, ct); }
                    catch (DeliveryAccessChangedException changed)
                    {
                        // Keep only the reduced rights, never the uncommitted associations from Receive.
                        journal = await Load();
                        if (!journal.Links.TryGetValue(link.Version, out var saved) || saved.Pending != e.Id)
                            throw new InvalidDataException();
                        saved.Read &= changed.Access?.Read == true;
                        saved.Write &= changed.Access?.Write == true;
                        await Save();
                        throw;
                    }
                    state.Last = row.Id;
                    state.Pending = null;
                    await Save();
                }
            }
            journal.Last = row.Id;
            journal.LastDelivery = row.DeliveredAt;
            await Save();
        }
        if (journal.Verified == null || started - verified >= TimeSpan.FromHours(1) || batch.Length > 0)
        {
            journal.Verified = started;
            await Save();
        }
    }
}
