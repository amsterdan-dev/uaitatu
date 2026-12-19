using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

internal static partial class AccessEndpoints
{
    internal sealed record IndividualChange(string Revision, Command Command, string Binding);
    private sealed record OpenRevision(string Branch, string Revision);

    private static IDataProtector WorkspaceProtector(GitHubUser user, long installation, long repository) =>
        user.Context.RequestServices.GetRequiredService<IDataProtectionProvider>()
            .CreateProtector("UaiTatu.Workspace.v1", user.Encrypted, $"{installation}/{repository}");

    private static OpenRevision? CheckBinding(IDataProtector protector, string binding, string revision)
    {
        if (string.IsNullOrEmpty(binding) || string.IsNullOrEmpty(revision)) return null;
        try
        {
            var opened = JsonSerializer.Deserialize<OpenRevision>(protector.Unprotect(binding));
            return opened?.Revision == revision ? opened : null;
        }
        catch (Exception e) when (e is CryptographicException or FormatException or JsonException) { return null; }
    }

    internal sealed record MigrationRequest(string Revision, string Binding, string Prefix, string? Receipt = null);
    private static async Task<IResult> MigrateAsync(GitHubUser user, long installation, long repository, MigrationRequest input)
    {
        var (context, github, id, login, token, _, ct) = user;
        var scope = WorkspaceProtector(user, installation, repository);
        var opened = CheckBinding(scope, input.Binding, input.Revision);
        if (opened == null || input.Prefix == null || !Rules.Prefix().IsMatch(input.Prefix)) return Results.BadRequest();
        var adapter = new IndividualRepository(github, context.RequestServices.GetRequiredService<AdmissionStore>(),
            token, id, login, installation, repository, new("migration"), opened.Branch);
        var state = await adapter.ReadAsync(ct);
        if (state.Revision != opened.Revision) return Results.Conflict(new { error = "A revisão mudou. Atualize o quadro." });
        var plan = Migration.Plan(state, new WorkspaceFiles(), input.Prefix);
        var proof = scope.CreateProtector("migration-v1", opened.Branch, input.Prefix).ToTimeLimitedDataProtector();
        if (input.Receipt == null)
        {
            await adapter.VerifyDeliveryAsync(ct);
            return Results.Ok(new { login, migration = new { plan.File, plan.Contents, plan.Revision,
                receipt = proof.Protect(plan.Digest, TimeSpan.FromMinutes(10)) } });
        }
        try
        {
            if (proof.Unprotect(input.Receipt) != plan.Digest) return Results.Conflict(new { error = "Revise a prévia." });
        }
        catch (CryptographicException) { return Results.Conflict(new { error = "Gere uma nova prévia." }); }
        var changed = await adapter.TryCommitAsync(plan.Revision, $"Numerar workspace {input.Prefix}",
            new(new() { [plan.File] = plan.Contents }, []), ct);
        return changed ? Results.Ok(new { login, migrated = true }) : Results.Conflict(new { error = "Atualize o quadro e gere outra prévia." });
    }

    private static async Task<IResult> WorkspaceAsync(GitHubUser user, long installation, long repository,
        IndividualChange? change)
    {
        var (context, github, id, login, token, encrypted, ct) = user;
        var services = context.RequestServices;
        // Even two forks with identical commits cannot exchange edit requests or use another session's view.
        var protector = WorkspaceProtector(user, installation, repository);
        OpenRevision? opened = null;
        if (change != null)
        {
            if (change.Command == null || string.IsNullOrEmpty(change.Binding)) return Results.BadRequest();
            opened = CheckBinding(protector, change.Binding, change.Revision);
            if (opened == null) return Results.StatusCode(403);
        }

        var adapter = new IndividualRepository(github, services.GetRequiredService<AdmissionStore>(),
            token, id, login, installation, repository, change?.Command, opened?.Branch);
        var service = new WorkspaceService(adapter, services.GetRequiredService<IWorkspaceCodec>());
        var result = change == null ? new ChangeResult(await service.LoadAsync(ct)) :
            await service.SaveAsync(new(change.Revision, change.Command), ct);
        await adapter.VerifyDeliveryAsync(ct);
        var state = result.State;
        var binding = protector.Protect(JsonSerializer.Serialize(new OpenRevision(state.Source.Branch, state.Revision)));
        var draftOwner = Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes($"uaitatu/drafts/v1/{id}")));
        var response = new { login, draftOwner, state, binding, workspaceAccess = adapter.Access, result.Board, result.Error };
        return result.Error == null ? Results.Ok(response) : Results.Conflict(response);
    }
}
