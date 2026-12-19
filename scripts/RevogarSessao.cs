// Compiled exclusively in the disposable development container of compose.revogacao.yaml.
using System.Text;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.Extensions.Options;

namespace UaiTatu.Api;

internal static class RevogarSessao
{
    private static int used;

    internal static void AposLeitura(HttpContext context, string login, string token)
    {
        if (!context.RequestServices.GetRequiredService<IHostEnvironment>().IsDevelopment() ||
            login != Environment.GetEnvironmentVariable("UAITATU_REVOGAR_LOGIN") ||
            !token.StartsWith("ghu_", StringComparison.Ordinal) ||
            Interlocked.Exchange(ref used, 1) != 0) return;

        var options = context.RequestServices.GetRequiredService<IOptionsMonitor<OAuthOptions>>().Get(GitHubLogin.Scheme);
        context.Response.OnCompleted(async () =>
        {
            if (context.Response.StatusCode != StatusCodes.Status200OK || context.RequestAborted.IsCancellationRequested) return;
            try
            {
                using var client = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })
                    { Timeout = TimeSpan.FromSeconds(15) };
                var id = Uri.EscapeDataString(options.ClientId);
                using var request = new HttpRequestMessage(HttpMethod.Delete, $"https://api.github.com/applications/{id}/token");
                request.Headers.UserAgent.ParseAdd("UaiTatu");
                request.Headers.Accept.ParseAdd("application/vnd.github+json");
                request.Headers.Add("X-GitHub-Api-Version", "2026-03-10");
                request.Headers.Authorization = new("Basic", Convert.ToBase64String(
                    Encoding.UTF8.GetBytes($"{options.ClientId}:{options.ClientSecret}")));
                request.Content = JsonContent.Create(new { access_token = token });
                using var result = await client.SendAsync(request);
                Console.WriteLine("Ensaio de revogação individual HTTP {0}", (int)result.StatusCode);
            }
            catch (Exception)
            {
                Console.WriteLine("Ensaio de revogação individual sem confirmação");
            }
        });
    }
}
