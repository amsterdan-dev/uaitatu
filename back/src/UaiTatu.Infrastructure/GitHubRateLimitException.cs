using System.Globalization;
using System.Net;
using System.Text.Json;

namespace UaiTatu.Infrastructure;

public sealed class GitHubRateLimitException(int seconds)
    : HttpRequestException("Limite do GitHub.", null, HttpStatusCode.TooManyRequests)
{
    public int RetryAfterSeconds { get; } = seconds;

    // Also inspect GraphQL errors delivered with HTTP 200. A successful last request can consume the quota.
    internal static void Check(HttpResponseMessage response, JsonElement? errors = null)
    {
        var headers = response.Headers;
        string? Header(string name) => headers.TryGetValues(name, out var values) ? values.FirstOrDefault() : null;
        var exhausted = Header("X-RateLimit-Remaining") == "0";
        var retry = headers.RetryAfter;
        var limited = errors is { ValueKind: JsonValueKind.Array } array && array.EnumerateArray().Any(e =>
            e.ValueKind == JsonValueKind.Object && e.TryGetProperty("type", out var type) &&
            type.ValueKind == JsonValueKind.String && type.GetString() == "RATE_LIMITED");
        if (response.StatusCode == HttpStatusCode.TooManyRequests || limited ||
            ((response.StatusCode == HttpStatusCode.Forbidden || errors is { ValueKind: JsonValueKind.Array } list && list.GetArrayLength() > 0)
            && (exhausted || retry != null)))
        {
            var now = DateTimeOffset.UtcNow;
            var wait = retry?.Delta?.TotalSeconds ?? (retry?.Date - now)?.TotalSeconds ?? 0;
            if (exhausted && long.TryParse(Header("X-RateLimit-Reset"), NumberStyles.None, CultureInfo.InvariantCulture, out var reset))
                wait = Math.Max(wait, (double)reset - now.ToUnixTimeSeconds());
            throw new GitHubRateLimitException(wait > 0 ? (int)Math.Min(Math.Ceiling(wait), int.MaxValue) : 60);
        }
        response.EnsureSuccessStatusCode();
    }
}
