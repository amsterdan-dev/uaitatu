namespace UaiTatu.Core;

public sealed record WorkspaceAccess(bool CanWrite, bool BranchProtected, bool CanBackup)
{
    public static bool MayExport(RepositoryTarget target, AdmissionStatus admission) =>
        admission.State == "active" && target.Access is { Read: true, Admin: true } &&
        target.Visibility is "private" or "public";

    public static WorkspaceAccess? Evaluate(RepositoryTarget target, AdmissionStatus admission, BranchState branch)
    {
        if (admission.State != "active" || !target.Access.Read || branch.Revision == null ||
            target.Visibility is not ("private" or "public")) return null;
        return new(target.Access.Write && !branch.Protected, branch.Protected, MayExport(target, admission));
    }

    public static string? Attribution(RepositoryTarget target, Command command, string login) =>
        target.Visibility == "private" && command.Type is "card.create" or "card.edit" or "card.delete" or "card.move" or "card.close" or "card.reopen" or "card.ignore" or "card.dependencies"
            ? $"Por @{login}" : null;
}
