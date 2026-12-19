using System.Collections.ObjectModel;

namespace UaiTatu.Infrastructure;

// Only validated files can be reused. Never store authorization, HTTP responses or credentials.
public sealed class WorkspaceReadCache(TimeProvider clock) : IDisposable
{
    internal const int MaxEntries = 64;
    internal const int MaxBytes = 16 * 1024 * 1024;
    internal static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(2);
    internal sealed record Key(Guid Session, long User, long Installation, long Repository, long Owner,
        string Account, string Name, string Visibility, Guid Connection, string Branch, string Revision);

    // The object identity of a pending entry prevents a late reader from repopulating an evicted slot.
    internal sealed class Entry(Key key, DateTimeOffset started)
    {
        internal Key Id { get; } = key;
        internal DateTimeOffset Started { get; } = started;
        internal ITimer? Timer;
        internal int Bytes;
        internal ReadOnlyDictionary<string, string>? Files;
    }

    private readonly Lock gate = new();
    private readonly List<Entry> entries = [];
    private int bytes;

    private void Remove(Entry entry)
    {
        if (!entries.Remove(entry)) return;
        entry.Timer?.Dispose();
        bytes -= entry.Bytes;
        entry.Files = null;
    }

    private void Discard(Func<Key, bool> filter)
    {
        lock (gate)
            foreach (var entry in entries.Where(e => filter(e.Id)).ToArray()) Remove(entry);
    }

    public void ForgetSession(Guid session) => Discard(k => k.Session == session);
    public void ForgetRepository(long repository) => Discard(k => k.Repository == repository);
    internal void KeepInstallations(Guid session, HashSet<long> ids) =>
        Discard(k => k.Session == session && !ids.Contains(k.Installation));
    internal void KeepRepositories(Guid session, long installation, HashSet<long> ids) =>
        Discard(k => k.Session == session && k.Installation == installation && !ids.Contains(k.Repository));

    private bool Expired(Entry entry)
    {
        var age = clock.GetUtcNow() - entry.Started;
        return age < TimeSpan.Zero || age >= Lifetime;
    }

    internal (Entry Slot, IReadOnlyDictionary<string, string>? Files) Begin(Key id, CancellationToken ct)
    {
        lock (gate)
        {
            ct.ThrowIfCancellationRequested();
            foreach (var entry in entries.ToArray())
            {
                var old = entry.Id;
                if (Expired(entry) || old.Repository == id.Repository &&
                    (old.Revision != id.Revision || old.Branch != id.Branch || old.Connection != id.Connection ||
                     old.Installation != id.Installation || old.Owner != id.Owner || old.Visibility != id.Visibility))
                    Remove(entry);
            }
            if (entries.Find(e => e.Id == id) is { } hit) return (hit, hit.Files);
            if (entries.Count >= MaxEntries) Remove(entries[0]);
            var slot = new Entry(id, clock.GetUtcNow());
            entries.Add(slot);
            // A timer must not capture the ambient HTTP request, session or diagnostic context.
            using var flow = ExecutionContext.SuppressFlow();
            slot.Timer = clock.CreateTimer(_ => { lock (gate) Remove(slot); }, null, Lifetime, Timeout.InfiniteTimeSpan);
            return (slot, null);
        }
    }

    internal void Publish(Entry slot, IReadOnlyDictionary<string, string> files, CancellationToken ct)
    {
        // Charge UTF-16 text, paths and a per-entry/per-file allowance. This is a budget, not process RSS.
        var size = 1024L + files.Sum(pair => 256L + 2L * (pair.Key.Length + (long)pair.Value.Length));
        lock (gate)
        {
            ct.ThrowIfCancellationRequested();
            if (!entries.Contains(slot) || slot.Files != null) return;
            if (Expired(slot) || size > MaxBytes) { Remove(slot); return; }
            while (bytes + size > MaxBytes) Remove(entries.First(e => e.Bytes > 0));
            // Preserve the Git tree order, even for boards with identical display names.
            slot.Files = new ReadOnlyDictionary<string, string>(new Dictionary<string, string>(files, StringComparer.Ordinal));
            slot.Bytes = (int)size;
            bytes += slot.Bytes;
        }
    }

    public void Dispose() => Discard(_ => true);
}
