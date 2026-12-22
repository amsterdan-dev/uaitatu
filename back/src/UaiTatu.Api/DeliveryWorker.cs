using System.Security.Cryptography;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

public sealed record DeliveryStatus(string State, DateTimeOffset? CheckedAt);

public sealed class DeliveryHealth
{
    private volatile DeliveryStatus current = new("starting", null);
    public void Record(string state) => current = new(state, DateTimeOffset.UtcNow);
    public DeliveryStatus Snapshot()
    {
        return CheckAge(current);
    }

    public static DeliveryStatus CheckAge(DeliveryStatus last)
    {
        return last.State == "ok" && last.CheckedAt < DateTimeOffset.UtcNow.AddMinutes(-3)
            ? last with { State = "delayed" } : last;
    }
}

public sealed class DeliveryWorker(DeliveryStore deliveries, DeliveryHealth health, ILogger<DeliveryWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var consecutiveLimits = 0;
        while (!stoppingToken.IsCancellationRequested)
        {
            var delay = TimeSpan.FromMinutes(1);
            try
            {
                await deliveries.PollAsync(stoppingToken);
                consecutiveLimits = 0;
                health.Record("ok");
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception error)
            {
                if (error is GitHubRateLimitException limit)
                {
                    delay = RetryDelay(limit, consecutiveLimits);
                    consecutiveLimits = Math.Min(5, consecutiveLimits + 1);
                }
                health.Record(error switch
                {
                    DeliveryGapException => "gap",
                    HttpRequestException { StatusCode: System.Net.HttpStatusCode.TooManyRequests } => "limited",
                    _ => "paused"
                });
                log.LogWarning("Automações pausadas até a próxima consulta · {Category}", error.GetType().Name);
            }
            // Task.Delay has a maximum duration. Never shorten the provider's waiting period.
            while (delay > TimeSpan.Zero)
            {
                var interval = delay > TimeSpan.FromDays(1) ? TimeSpan.FromDays(1) : delay;
                await Task.Delay(interval, stoppingToken);
                delay -= interval;
            }
        }
    }

    public static TimeSpan RetryDelay(GitHubRateLimitException limit, int previousLimits) =>
        TimeSpan.FromSeconds(Math.Max(limit.RetryAfterSeconds, 60 << Math.Clamp(previousLimits, 0, 5)));

    public static bool Valid(byte[] secret, byte[] payload, string signature)
    {
        if (secret.Length < 32 || signature.Length != 71 || !signature.StartsWith("sha256=", StringComparison.Ordinal))
            return false;
        try { return CryptographicOperations.FixedTimeEquals(Convert.FromHexString(signature[7..]), HMACSHA256.HashData(secret, payload)); }
        catch (FormatException) { return false; }
    }

    // Acknowledging a signed delivery cannot trigger a write. The worker independently reads GitHub's log.
    public static async Task<IResult> Ack(HttpRequest request, string file, CancellationToken ct)
        => await Ack(request, System.Text.Encoding.UTF8.GetBytes((await File.ReadAllTextAsync(file, ct)).TrimEnd('\r','\n')), ct);

    public static async Task<IResult> Ack(HttpRequest request, byte[] secret, CancellationToken ct)
    {
        using var bytes = new MemoryStream();
        await request.Body.CopyToAsync(bytes, ct);
        return Valid(secret, bytes.ToArray(), request.Headers["X-Hub-Signature-256"].ToString())
            ? Results.Accepted() : Results.Unauthorized();
    }
}
