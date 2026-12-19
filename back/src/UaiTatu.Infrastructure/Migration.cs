using System.Security.Cryptography;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed record MigrationPreview(string Revision, string File, string Contents, string Digest);

// Administrative operation. The web API has no authority to approve a migration using the shared session.
public sealed class Migration(LocalGitRepository repository, IWorkspaceCodec codec)
{
    public async Task<MigrationPreview> PreviewAsync(string prefix, CancellationToken ct)
    {
        if (!repository.Exists) throw new WorkspaceException("Selecione um repositório local existente.");
        return Plan(await repository.ReadAsync(ct), codec, prefix);
    }

    public static MigrationPreview Plan(RepositoryState state, IWorkspaceCodec codec, string prefix)
    {
        var workspace = codec.Read(state.Files);
        if (workspace.Numbering != null) throw new WorkspaceException("Este workspace já tem numeração.");
        if (workspace.Boards.Count == 0) throw new WorkspaceException("Nenhum quadro compatível encontrado.");
        var index = Numbering.Create(prefix, workspace.Boards);
        var contents = WorkspaceFiles.IndexText(index);
        var digest = SHA256.HashData(WorkspaceFiles.Utf8.GetBytes(state.Revision + "\n" + contents));
        return new(state.Revision, WorkspaceFiles.Registry, contents, Convert.ToHexStringLower(digest));
    }

    public async Task ApproveAsync(string prefix, string digest, CancellationToken ct)
    {
        var plan = await PreviewAsync(prefix, ct);
        if (digest != plan.Digest) throw new WorkspaceException("A revisão ou a prévia mudou. Gere e confira uma nova prévia.");
        var changes = new FileChanges(new() { [plan.File] = plan.Contents }, []);
        var actor = Environment.UserName.Replace('\n', ' ').Replace('\r', ' ');
        if (!await repository.TryCommitAsync(plan.Revision, $"Numerar workspace {prefix} · aprovação local por {actor}", changes, ct))
            throw new WorkspaceException("A revisão mudou. Confira uma nova prévia.");
    }
}
