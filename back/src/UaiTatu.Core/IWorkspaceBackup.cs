namespace UaiTatu.Core;

public interface IWorkspaceBackup
{
    // A null result means that the mirrored default branch no longer matches the requested revision.
    Task<byte[]?> CreateAsync(RepositoryTarget target, BranchState branch, string token, CancellationToken ct);
}
