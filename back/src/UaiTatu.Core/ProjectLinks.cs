namespace UaiTatu.Core;

public sealed record Approver(long Id, string Login);
public sealed record LinkSide(long Repository, long Installation, long Owner, string OwnerType, string Visibility);
public sealed record LinkPair(LinkSide Workspace, LinkSide Project, string Prefix);
public sealed record PullDetails(bool Title, bool Link);

public sealed record ProjectLink(Guid Key, Guid Version, LinkPair Pair, string State,
    Approver? WorkspaceApproval, Approver? ProjectApproval, DateTimeOffset? ActivatedAt,
    string? Targets = null, DateTimeOffset? TargetsChangedAt = null,
    PullDetails? Details = null, DateTimeOffset? DetailsChangedAt = null)
{
    public bool AllowsTarget(string target, string defaultBranch, DateTimeOffset mergedAt) =>
        (TargetsChangedAt == null || mergedAt > TargetsChangedAt) &&
        (Targets ?? defaultBranch).Split('\n').Contains(target, StringComparer.Ordinal);

    public ProjectLink SelectDetails(PullDetails? details, DateTimeOffset now)
    {
        if (State != "active" || details == null)
            throw new WorkspaceException("Confirme quais informações podem aparecer no projeto.");
        return this with { Details = details, DetailsChangedAt = now };
    }

    public ProjectLink SelectTargets(string[]? names, DateTimeOffset now)
    {
        if (State != "active" || names == null || names.Length > 20 ||
            names.Any(n => string.IsNullOrWhiteSpace(n) || n.Length > 200 || n.Any(c => char.IsWhiteSpace(c)
                || char.IsControl(c) || "~^:?*[".Contains(c)) || n.Contains("..") || n.StartsWith('/') || n.EndsWith('/')))
            throw new WorkspaceException("Informe até vinte nomes exatos de branches.");
        return this with { Targets = names.Length == 0 ? null : string.Join('\n', names.Distinct()), TargetsChangedAt = now };
    }

    // Approval versions are never reused, even when reconnecting the same two repositories.
    public bool Accepts(Guid version, DateTimeOffset occurredAt, LinkPair verified, bool configured) =>
        State == "active" && configured && Version == version && Pair == verified && occurredAt > ActivatedAt;

    public ProjectLink End(string state) => new(Key, Guid.NewGuid(), Pair, state, null, null, null);
}

public sealed class ProjectLinks(List<ProjectLink> records)
{
    public bool ActiveVersion(Guid version) => records.Any(x => x.State == "active" && x.Version == version);

    public IEnumerable<ProjectLink> For(long repository, bool project) =>
        records.Where(x => (project ? x.Pair.Project : x.Pair.Workspace).Repository == repository);

    public ProjectLink? Find(long workspace, long project) =>
        For(workspace, false).SingleOrDefault(x => x.Pair.Project.Repository == project);

    public static string? Block(LinkPair pair) => Block(pair.Workspace, pair.Project) ??
        (Rules.Prefix().IsMatch(pair.Prefix) ? null : "prefix");

    public static string? Block(LinkSide data, LinkSide code)
    {
        if (data.Repository <= 0 || code.Repository <= 0 || code.Repository == data.Repository ||
            data.Installation <= 0 || code.Installation <= 0 || data.Installation == code.Installation)
            return "repositories";
        if (data.Owner <= 0 || data.Owner != code.Owner || data.OwnerType != code.OwnerType ||
            data.OwnerType is not ("Organization" or "User")) return "owner";
        if (data.Visibility is not ("private" or "public") || data.Visibility != code.Visibility)
            return "visibility";
        return null;
    }

    public bool Collision(LinkPair pair) => For(pair.Project.Repository, true).Any(x =>
        x.Pair.Workspace.Repository != pair.Workspace.Repository && x.Pair.Prefix == pair.Prefix &&
        x.State is "active" or "pending");

    public void Disconnect(long workspace)
    {
        foreach (var link in For(workspace, false).ToArray())
            if (link.State is "active" or "pending") Replace(link, link.End("disconnected"));
    }

    public ProjectLink Replace(ProjectLink? current, ProjectLink next)
    {
        var previous = Find(next.Pair.Workspace.Repository, next.Pair.Project.Repository);
        if (current != previous || previous != null && previous.Key != next.Key) throw new InvalidOperationException();
        if (previous == null) records.Add(next);
        else records[records.IndexOf(previous)] = next;
        return next;
    }

    // The caller supplies only approvals that were reverified against GitHub in this operation.
    public ProjectLink Decide(LinkPair pair, ProjectLink? prior, string action, Approver actor,
        bool workspaceAdmin, bool projectAdmin, bool previousWorkspaceValid, bool previousProjectValid,
        bool configured, DateTimeOffset now)
    {
        static WorkspaceException Invalid() => new("Pedido inválido. Confira o vínculo e as permissões novamente.");
        if (!workspaceAdmin && !projectAdmin || prior != null &&
            (prior.Pair.Workspace.Repository != pair.Workspace.Repository ||
             prior.Pair.Project.Repository != pair.Project.Repository)) throw Invalid();
        if (action is "reject" or "revoke")
        {
            if (prior == null ||
                prior.State != (action == "reject" ? "pending" : "active")) throw Invalid();
            return prior.End(action == "reject" ? "rejected" : "revoked");
        }
        if (Block(pair) != null || Collision(pair) || action is not ("workspace" or "project" or "both") ||
            action != "project" && !workspaceAdmin || action != "workspace" && !projectAdmin ||
            action == "project" && prior?.State != "pending") throw Invalid();
        if (prior?.State == "active") throw Invalid();
        var same = prior?.State == "pending" && prior.Pair == pair;
        var data = action != "project" ? actor : same && previousWorkspaceValid && configured ? prior!.WorkspaceApproval : null;
        var code = action != "workspace" ? actor : same && previousProjectValid ? prior!.ProjectApproval : null;
        var active = data != null && code != null;
        if (data != null && !configured) throw Invalid();
        if (same && prior!.WorkspaceApproval == data && prior.ProjectApproval == code) return prior;
        return new(prior?.Key ?? Guid.NewGuid(), Guid.NewGuid(), pair, active ? "active" : "pending",
            active ? null : data, active ? null : code, active ? now : null);
    }
}
