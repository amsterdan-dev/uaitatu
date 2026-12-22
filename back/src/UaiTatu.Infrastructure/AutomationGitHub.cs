using System.Text.Json;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed partial class LinkGitHub
{
    // Extract only the opaque cursor. The authenticated request always uses our fixed host and path.
    private static string? NextCursor(System.Net.Http.Headers.HttpResponseHeaders headers)
    {
        if (!headers.TryGetValues("Link", out var links)) return null;
        string? next = null;
        foreach (var part in links.SelectMany(line => line.Split(',')))
        {
            var fields = part.Split(';', StringSplitOptions.TrimEntries);
            if (!fields.Skip(1).Contains("rel=\"next\"")) continue;
            if (next != null || !Uri.TryCreate(fields[0].Trim('<', '>'), UriKind.Absolute, out var url) ||
                url.GetLeftPart(UriPartial.Path) != "https://api.github.com/app/hook/deliveries")
                throw new DeliveryGapException();
            next = System.Web.HttpUtility.ParseQueryString(url.Query)["cursor"];
            if (string.IsNullOrWhiteSpace(next) || next.Length > 1024) throw new DeliveryGapException();
        }
        return next;
    }

    internal async Task<DeliveryInfo[]> DeliveriesAsync(long last, DateTimeOffset since, CancellationToken ct,
        DateTimeOffset? idleBoundary = null)
    {
        static long? Id(JsonElement row, string key) => row.TryGetProperty(key, out var value) &&
            value.ValueKind == JsonValueKind.Number ? value.GetInt64() : null;
        var jwt = await Sign(apps.Code, clock.GetUtcNow(), ct);
        var seen = new HashSet<string>();
        var batch = new SortedDictionary<long, DeliveryInfo>();
        string? cursor = null;
        for (var page = 0; page < 20; page++)
        {
            var path = "app/hook/deliveries?per_page=100";
            if (cursor != null) path += "&cursor=" + Uri.EscapeDataString(cursor);
            var rows = await Request(jwt, path, ct, headers: headers => cursor = NextCursor(headers));
            if (rows.GetArrayLength() == 0 && cursor != null) throw new DeliveryGapException();
            var overlap = false;
            foreach (var row in rows.EnumerateArray())
            {
                var id = row.GetProperty("id").GetInt64();
                if (id <= 0) throw new DeliveryGapException();
                var delivered = row.GetProperty("delivered_at").GetDateTimeOffset();
                if (id == last || last == 0 && delivered <= since || idleBoundary != null && delivered <= idleBoundary)
                    overlap = true;
                if (id <= last) continue;
                var info = new DeliveryInfo(id, Id(row, "repository_id"), Id(row, "installation_id"),
                    !row.GetProperty("redelivery").GetBoolean() && row.GetProperty("event").GetString()
                        is "create" or "delete" or "pull_request" or "pull_request_review", delivered);
                if (!batch.TryAdd(id, info) && batch[id] != info) throw new DeliveryGapException();
            }
            if (overlap || (last == 0 || idleBoundary != null) && cursor == null && rows.GetArrayLength() < 100)
                return batch.Values.ToArray();
            if (cursor == null || !seen.Add(cursor)) throw new DeliveryGapException();
        }
        throw new DeliveryGapException();
    }

    internal async Task<Delivery?> DeliveryAsync(long id, CancellationToken ct)
    {
        var row = await Request(await Sign(apps.Code, clock.GetUtcNow(), ct), $"app/hook/deliveries/{id}", ct);
        if (row.GetProperty("id").GetInt64() != id) throw new InvalidDataException();
        return Delivery.Parse(row);
    }

    private async Task<string> Writer(LinkRepo repo, bool project, CancellationToken ct)
    {
        var jwt = await Sign(project ? apps.Code : apps.Data, clock.GetUtcNow(), ct);
        var permission = project ? "pull_requests" : "contents";
        var issued = await Request(jwt, $"app/installations/{repo.Side.Installation}/access_tokens", ct,
            new { repository_ids = new[] { repo.Side.Repository }, permissions = new Dictionary<string,string> { [permission] = "write" } });
        var effective = issued.GetProperty("permissions");
        if (effective.GetProperty(permission).GetString() != "write" || effective.GetProperty("metadata").GetString() != "read" ||
            effective.EnumerateObject().Any(p => p.Name != permission && p.Name != "metadata" && p.Value.GetString() != "none"))
            throw new InvalidDataException();
        var token = issued.GetProperty("token").GetString()!;
        var list = await Request(token, "installation/repositories?per_page=2", ct);
        var current = list.GetProperty("repositories").EnumerateArray().Single();
        if (list.GetProperty("total_count").GetInt32() != 1 || current.GetProperty("id").GetInt64() != repo.Side.Repository ||
            current.GetProperty("owner").GetProperty("id").GetInt64() != repo.Side.Owner ||
            current.GetProperty("visibility").GetString() != repo.Side.Visibility ||
            current.GetProperty("archived").GetBoolean() || current.GetProperty("disabled").GetBoolean())
            throw new InvalidDataException();
        return token;
    }

    // A timestamp supplied by a commit author is not proof. Compare the last touching commits at two
    // immutable revisions. An out-and-back movement changes that commit even when the blob is identical.
    private async Task<bool> Unchanged(LinkRepo data, PullState pull, DateTimeOffset merged,
        string revision, string path, CancellationToken ct)
    {
        if (pull.Witness is not { } old || !(pull.Observed < merged) || !Rules.Revision().IsMatch(old)) return false;
        if (old == revision) return true;
        try
        {
            return await SameHistory(data, old, revision, path, ct);
        }
        catch (HttpRequestException ex) when (ex.StatusCode is System.Net.HttpStatusCode.NotFound or
            System.Net.HttpStatusCode.Conflict or System.Net.HttpStatusCode.UnprocessableEntity)
        {
            return false;
        }
    }

    private async Task<bool> SameHistory(LinkRepo data, string old, string revision, string path, CancellationToken ct)
    {
        var root = $"repos/{data.FullName}";
        var comparison = await Request(data.Token, $"{root}/compare/{old}...{revision}?per_page=1", ct);
        if (comparison.GetProperty("merge_base_commit").GetProperty("sha").GetString() != old) return false;
        async Task<string?> Touch(string sha)
        {
            var rows = await Request(data.Token, $"{root}/commits?sha={sha}&path={Uri.EscapeDataString(path)}&per_page=1", ct);
            return rows.GetArrayLength() == 1 ? rows[0].GetProperty("sha").GetString() : null;
        }
        return await Touch(old) is { } last && Rules.Revision().IsMatch(last) && last == await Touch(revision);
    }

    private async Task Patch(LinkRepo code, Delivery e, PullState pull, string[] wanted, Func<string, string> details,
        Func<Task> save, CancellationToken ct)
    {
        var token = await Writer(code, true, ct);
        var path = $"repos/{code.FullName}/pulls/{e.Number}";
        var current = await Request(token, path, ct);
        bool SamePull(JsonElement pr)
        {
            var head = pr.GetProperty("head");
            var origin = head.GetProperty("repo");
            var target = pr.GetProperty("base");
            return pr.GetProperty("state").GetString() == "open" &&
                origin.ValueKind == JsonValueKind.Object && origin.GetProperty("id").GetInt64() == e.Project &&
                target.GetProperty("repo").GetProperty("id").GetInt64() == e.Project &&
                target.GetProperty("ref").GetString() == e.Target && head.GetProperty("ref").GetString() == e.Branch;
        }
        if (!SamePull(current)) return;
        var body = current.GetProperty("body").GetString() ?? "";
        // Other links may already have appended their checkboxes. Do not rewrite concurrent human edits.
        if (body != e.Body && !OnlyAppendedChecks(e.Body, body)) return;
        var cleaned = PullReferences.Reconcile(body, [], new(pull.Retired));
        var updated = PullReferences.Reconcile(cleaned, wanted, pull.Markers, details);
        if (updated == body || updated.Length > 65536) return;
        await save();
        var verify = await Request(token, path, ct);
        if ((verify.GetProperty("body").GetString() ?? "") != body || !SamePull(verify)) return;
        await Request(token, path, ct, new { body = updated }, patch:true);
        pull.Retired.Clear();
    }

    private static bool OnlyAppendedChecks(string before, string after) =>
        after.StartsWith(before, StringComparison.Ordinal) &&
        after[before.Length..].Split('\n').All(l => l.Trim().Length == 0 ||
            l.StartsWith("- [ ] UaiTatu — Encerrar ", StringComparison.Ordinal) && l.Contains("<!-- uaitatu:"));

    internal async Task ProcessAsync(Delivery e, ProjectLink link, EventState state, Dictionary<Guid,EventState> all,
        AdmissionStore store, Func<Task> save, CancellationToken ct)
    {
        var pair = link.Pair;
        var data = await ResolveAsync(false, null, pair.Workspace, ct);
        var code = await ResolveAsync(true, null, pair.Project, ct);
        if (data.Archived || code.Archived || data.Side != pair.Workspace || code.Side != pair.Project) return;
        bool Active(BetaQueue q) => q.Status(data.Target).State == "active" && !q.IsWorkspace(e.Project) &&
            q.Links.Find(data.Side.Repository, e.Project) == link;
        if (!await store.RunAsync(q => Task.FromResult(Active(q)), ct)) return;
        var role = await RoleAsync(data, e.Actor, "write", ct);
        async Task VerifyRole()
        {
            var current = await RoleAsync(data, e.Actor, "write", ct);
            if (current != role) throw new DeliveryAccessChangedException(current);
        }
        // Persist the lower bound before any effect. A grant during a retry cannot promote this event.
        state.Read = role?.Read == true && (state.Pending != e.Id || state.Read);
        state.Write = role?.Write == true && (state.Pending != e.Id || state.Write);
        state.Pending = e.Id;
        await save();
        var previous = state.Pulls.GetValueOrDefault(e.Number)?.Sources.References ?? [];
        var (action, references) = state.Receive(e, pair.Prefix, state.Read);
        var pull = state.Pulls.GetValueOrDefault(e.Number);
        if (action == "" || references.Length == 0 && pull?.Markers.Count is not > 0 && pull?.Retired.Count is not > 0) return;
        var config = await FilesAsync(data, ct);
        if (!link.Accepts(link.Version, e.At, new(data.Side, code.Side, config.Prefix), config.Projects.Contains(e.Project)))
        {
            // A missing configuration must not leave a new association available after restoration.
            state.Pulls.Remove(e.Number);
            state.Branches.Remove(e.Key);
            return;
        }
        var head = config.Branch;
        var revision = head.Revision!;
        var (files, _) = await github.ReadFilesAsync(data.Token, data.Target, head, ct);
        var codec = new WorkspaceFiles();
        var workspace = codec.Read(files);
        var wanted = workspace.Active().Where(c => c.Card.Table == null && c.Board.Features.Advanced &&
                c.Board.Flow.Rules.Enabled && references.Contains(c.Card.Reference))
            .Select(c => c.Card.Reference!).ToArray();
        if (pull != null)
            pull.Sources = new(pull.Sources.Branch.Intersect(wanted).ToArray(), pull.Sources.Description.Intersect(wanted).ToArray());
        else if (wanted.Length == 0) state.Branches.Remove(e.Key);
        else state.Branches[e.Key] = wanted;
        string Details(string reference)
        {
            if (!state.Read || link.Details is not { } fields || !(link.DetailsChangedAt < e.At)) return "";
            var title = fields.Title ? workspace.Active().Single(x => x.Card.Reference == reference).Card.Title : null;
            var url = fields.Link && origin?.StartsWith("https://", StringComparison.Ordinal) == true
                ? $"{origin}/#tarefa/{data.Side.Installation}/{data.Side.Repository}/{reference}" : null;
            return PullReferences.Details(title, url);
        }
        var proofs = new HashSet<string>();
        if (e.Action == "merged" && pull != null)
            foreach (var (board, column, card) in workspace.Active().Where(c => wanted.Contains(c.Card.Reference)))
                if (PullReferences.Selected(e.Body, card.Reference!, pull.Markers) &&
                    await Unchanged(data, pull, e.At, revision, $"quadros/{board.Id}/{column.Id}/{card.Id}.md", ct))
                    proofs.Add(card.Reference!);

        await store.RunAsync(async q =>
        {
            if (!Active(q)) throw new InvalidOperationException();
            await VerifyRole();
            if (await github.BranchAsync(data.Token, data.Target, ct) != head) throw new InvalidOperationException();
            var open = q.Links.For(data.Side.Repository, false).Where(l => l.State == "active" && all.ContainsKey(l.Version))
                .SelectMany(l => all[l.Version].Pulls.Values).Where(p => p.Stage != "closed").ToArray();
            var allowed = false;
            if (e.Action == "merged")
            {
                var details = await Request(code.Token, $"repos/{code.FullName}", ct);
                allowed = details.GetProperty("id").GetInt64() == e.Project &&
                    link.AllowsTarget(e.Target, e.DefaultBranch, e.At) &&
                    link.AllowsTarget(e.Target, details.GetProperty("default_branch").GetString()!, e.At);
            }
            foreach (var reference in wanted)
            {
                if (head.Protected || e.Action == "edited" && previous.Contains(reference)) continue;
                var stages = open.Where(p => p.Sources.References.Contains(reference)).Select(p => p.Stage).ToArray();
                Automation.Apply(workspace, reference, new(action, e.Actor.Login, state.Read, state.Write,
                    e.Action == "opened" ? e.Actor.Login : null, state.Read,
                    pull != null && PullReferences.Selected(e.Body, reference, pull.Markers),
                    e.Target, allowed, proofs.Contains(reference), $"{e.Project}/{e.Number}"), stages, revision);
            }
            var changes = codec.Write(workspace, files);
            if (!head.Protected && !changes.Empty)
            {
                var sizes = files.ToDictionary(p => p.Key, p => WorkspaceFiles.Utf8.GetByteCount(p.Value));
                foreach (var path in changes.Deletes) sizes.Remove(path);
                foreach (var (path, text) in changes.Writes) sizes[path] = WorkspaceFiles.Utf8.GetByteCount(text);
                GitHubAccess.CheckSize(sizes.Count, sizes.Values.Max(), sizes.Values.Sum(n => (long)n));
                var token = await Writer(data, false, ct);
                var id = await github.RefIdAsync(token, data.Target, head.Name, ct);
                await VerifyRole();
                if (await github.BranchAsync(token, data.Target, ct) != head ||
                    !await github.CommitToRefAsync(token, id, revision, "Aplicar automações do quadro", null, changes, ct))
                    throw new InvalidOperationException();
            }
            if (pull != null && pull.Stage != "closed")
            {
                var after = await github.BranchAsync(data.Token, data.Target, ct);
                if (after.Name != head.Name) throw new InvalidOperationException();
                if (pull.Witness == null || !changes.Empty)
                {
                    pull.Witness = after.Revision;
                    pull.Observed = clock.GetUtcNow();
                }
                await VerifyRole();
                if (wanted.Length > 0 || pull.Markers.Count > 0 || pull.Retired.Count > 0) await Patch(code, e, pull, wanted, Details, save, ct);
            }
            return true;
        }, ct);
    }
}
