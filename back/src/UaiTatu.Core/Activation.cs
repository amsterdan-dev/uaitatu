namespace UaiTatu.Core;

public sealed record RepositoryTarget(long Installation, long Repository, long Owner, string Account,
    string Name, string Visibility, RepositoryAccess Access);
public sealed record BranchState(string Name, string? Revision, bool Protected);
public sealed record ActivationPlan(RepositoryTarget Target, BranchState Branch, string Format, int Boards)
{
    public static ActivationPlan Inspect(RepositoryTarget target, BranchState branch, Workspace workspace, bool onlyStarterFiles)
    {
        var existing = workspace.Boards.Count > 0 || workspace.Numbering != null;
        if (!existing && !onlyStarterFiles)
            throw new WorkspaceException("Há outros arquivos e nenhum workspace reconhecido. Escolha outro repositório ou crie um dedicado.");
        if (!existing && (!target.Access.Write || branch.Protected))
            throw new WorkspaceException("Criar o índice exige escrita direta na branch. Confira as permissões ou escolha outro repositório.");
        var format = !existing ? "new" : workspace.Numbering == null ? "legacy" : "current";
        return new(target, branch, format, workspace.Boards.Count);
    }

    public bool CanConfirm(bool acceptsPublic, string? prefix) =>
        Target.Access.Admin && (Target.Visibility != "public" || acceptsPublic) &&
        (Format == "new" ? prefix != null && Rules.Prefix().IsMatch(prefix) : prefix == null);
}

public sealed record Admission(long Repository, long Owner, long Installation, string Visibility, bool Active, bool Disconnected = false, Guid Connection = default, long? Applicant = null);
public sealed record AdmissionStatus(string State, int? Position = null);

// The ordered list is append-only. A released place remains reserved when admissions pause.
public sealed class BetaQueue(List<Admission> entries, int released, List<ProjectLink>? links = null)
{
    public ProjectLinks Links { get; } = new(links ?? []);

    public bool IsWorkspace(long repository) => entries.Any(e => e.Repository == repository && e.Active);

    public Guid Connection(long repository) => entries.Single(e => e.Repository == repository && e.Active).Connection;

    public bool SetConnection(RepositoryTarget target, bool connected)
    {
        if (!target.Access.Admin || Status(target).State != (connected ? "disconnected" : "active")) return false;
        var index = entries.FindIndex(e => e.Repository == target.Repository);
        entries[index] = entries[index] with { Disconnected = !connected, Connection = Guid.NewGuid() };
        if (!connected) Links.Disconnect(target.Repository);
        return true;
    }

    public AdmissionStatus Status(RepositoryTarget target)
    {
        var index = entries.FindIndex(e => e.Repository == target.Repository);
        if (Links.For(target.Repository, true).Any(x => x.State is "pending" or "active")) return new("blocked");
        if (index < 0) return new("available");
        var entry = entries[index];
        if (entry.Owner != target.Owner || entry.Installation != target.Installation ||
            entry.Active && entry.Visibility != target.Visibility)
            return new("blocked");
        if (entry.Active) return new(entry.Disconnected ? "disconnected" : "active");
        return Position(index);
    }

    private AdmissionStatus Position(int index) =>
        index < released ? new("released") : new("waiting", index - released + 1);

    public AdmissionStatus Personal(long user, bool join)
    {
        if (user <= 0) throw new ArgumentOutOfRangeException(nameof(user));
        var index = entries.FindIndex(e => e.Applicant == user);
        if (index >= 0) return Position(index);
        if (!join) return new("available");
        entries.Add(new(0, 0, 0, "", false, Applicant: user));
        return Position(entries.Count - 1);
    }

    public AdmissionStatus Register(RepositoryTarget target, long? user = null)
    {
        if (Status(target).State == "available")
        {
            var seat = new Admission(target.Repository, target.Owner, target.Installation, target.Visibility, false);
            var reserved = user is > 0 ? entries.FindIndex(e => e.Applicant == user) : -1;
            if (reserved >= 0) entries[reserved] = seat;
            else entries.Add(seat);
        }
        return Status(target);
    }

    public bool Activate(RepositoryTarget target)
    {
        if (!target.Access.Admin || Status(target).State != "released") return false;
        var index = entries.FindIndex(e => e.Repository == target.Repository);
        entries[index] = entries[index] with { Active = true, Visibility = target.Visibility };
        return true;
    }
}
