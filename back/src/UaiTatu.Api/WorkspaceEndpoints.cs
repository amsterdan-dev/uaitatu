using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using UaiTatu.Core;

namespace UaiTatu.Api;

internal sealed record Login(string Key);

internal static class WorkspaceEndpoints
{
    public static void MapWorkspaceApi(this WebApplication app, byte[]? key, bool individual)
    {
        var group = app.MapGroup("/api/workspace");
        if (key != null) group.RequireAuthorization();
        group.MapGet("", async (WorkspaceService service, CancellationToken ct) =>
            Results.Ok(new { state = await service.LoadAsync(ct) }));
        group.MapPost("/commands", async (ChangeRequest request, WorkspaceService service, CancellationToken ct) =>
        {
            var result = await service.SaveAsync(request, ct);
            return result.Error is null ? Results.Ok(result) : Results.Conflict(result);
        });
        app.MapGet("/api/session", (HttpContext context) => Results.Ok(new
        {
            individual,
            login = individual ? context.User.Identity?.Name : null
        }));
        if (!individual) app.MapPost("/api/session", async (Login login, HttpContext context) =>
        {
            if (key is not null)
            {
                if (login.Key is not { Length: > 0 and <= 512 } ||
                    !CryptographicOperations.FixedTimeEquals(SHA256.HashData(Encoding.UTF8.GetBytes(login.Key)), key))
                    return Results.Unauthorized();
                var identity = new ClaimsIdentity([new Claim(ClaimTypes.Name, "prototype")],
                    CookieAuthenticationDefaults.AuthenticationScheme);
                await context.SignInAsync(new ClaimsPrincipal(identity));
            }
            return Results.NoContent();
        }).RequireRateLimiting("login");
        app.MapDelete("/api/session", async (HttpContext context) =>
        {
            await context.SignOutAsync();
            return Results.Ok(new { locked = key != null });
        });
    }
}
