using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

internal static class ServiceHealth
{
    public static void AddServiceHealth(this IServiceCollection services, bool hosted)
    {
        var checks = services.AddHealthChecks();
        if (hosted)
            checks.AddCheck<PostgresReadiness>("postgres", tags: ["ready"], timeout: TimeSpan.FromSeconds(2));
    }

    public static void MapServiceHealth(this WebApplication app, bool railway)
    {
        // A database failure after startup must not cause a restart of a responsive process.
        app.MapGet("/health/live", () => Results.Text("ok"));
        app.MapGet("/health/ready", Ready);
        if (railway)
            app.MapGet("/health", Ready);
        else
            // Local and VPS clients historically received ASP.NET's process-only "Healthy".
            app.MapHealthChecks("/health", new HealthCheckOptions { Predicate = _ => false });
    }

    private static async Task<IResult> Ready(HealthCheckService checks, CancellationToken ct)
    {
        var report = await checks.CheckHealthAsync(check => check.Tags.Contains("ready"), ct);
        return report.Status == HealthStatus.Healthy
            ? Results.Text("ok")
            : Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
    }

    private sealed class PostgresReadiness(PostgresState database) : IHealthCheck
    {
        public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken ct)
        {
            await database.CheckAsync(ct);
            return HealthCheckResult.Healthy();
        }
    }
}
