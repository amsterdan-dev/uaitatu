using System.Diagnostics;
using System.Globalization;
using System.Text.Json;

namespace UaiTatu.Infrastructure;

// One opt-in laboratory GET. Retain counters only, never the URL, response, secret or identity.
public sealed class GitHubReadMetrics
{
    private readonly Lock gate = new();
    private readonly long start = Stopwatch.GetTimestamp();
    private readonly Budget rest = new(), graph = new();
    private int trees, blobs, histories;

    private sealed class Budget
    {
        private int calls, samples;
        private int? limit, remaining;
        private long? window;
        private bool changed;

        public void Observe(HttpResponseMessage message)
        {
            calls++;
            long? Number(string header)
            {
                if (!message.Headers.TryGetValues(header, out var values)) return null;
                var items = values.Take(2).ToArray();
                return items.Length == 1 && long.TryParse(items[0], NumberStyles.None, CultureInfo.InvariantCulture,
                    out var value) ? value : null;
            }

            var ceiling = Number("X-RateLimit-Limit");
            var left = Number("X-RateLimit-Remaining");
            var reset = Number("X-RateLimit-Reset");
            if (ceiling is not (> 0 and <= int.MaxValue) || left is null || left > ceiling || reset is not > 0) return;
            samples++;
            if (window != null && (window != reset || limit != ceiling)) changed = true;
            window = reset;
            limit = (int)ceiling;
            // Parallel blob responses need not arrive in order.
            remaining = Math.Min(remaining ?? int.MaxValue, (int)left);
        }

        public object Summary() => new { calls, samples, changed,
            limit = changed ? null : limit, remaining = changed || samples != calls ? null : remaining };
    }

    internal void Observe(HttpResponseMessage message, string? restPath = null)
    {
        lock (gate)
        {
            if (restPath == null) { graph.Observe(message); return; }
            rest.Observe(message);
            if (restPath.Contains("/git/trees/", StringComparison.Ordinal)) trees++;
            if (restPath.Contains("/git/blobs/", StringComparison.Ordinal)) blobs++;
            if (restPath.Contains("/commits?", StringComparison.Ordinal)) histories++;
        }
    }

    public string Summary()
    {
        lock (gate) return JsonSerializer.Serialize(new
        {
            ms = (long)Math.Ceiling(Stopwatch.GetElapsedTime(start).TotalMilliseconds),
            trees, blobs, histories, rest = rest.Summary(), graph = graph.Summary()
        });
    }
}
