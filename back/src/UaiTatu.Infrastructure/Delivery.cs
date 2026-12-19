using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

// A delivery is read with the code App's JWT. Never trust a request body posted to our public URL.
public sealed record DeliveryInfo(long Id, long? Project, long? Installation, bool Relevant, DateTimeOffset DeliveredAt);

public sealed record Delivery(long Id, long Project, long Installation, DateTimeOffset At, string Action,
    Approver Actor, string Branch, int Number = 0, string Body = "", string? Before = null,
    string Target = "", string DefaultBranch = "", bool Draft = false, long ReviewId = 0, long Reviewer = 0)
{
    public override string ToString() => $"Delivery {Id}";
    public string Key => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(Branch)));

    private static Approver Person(JsonElement user) => user.ValueKind == JsonValueKind.Object
        ? new(user.GetProperty("id").GetInt64(), user.GetProperty("login").GetString()!) : new(0, "");

    public static Delivery? Parse(JsonElement delivery)
    {
        var id = delivery.GetProperty("id").GetInt64();
        var type = delivery.GetProperty("event").GetString();
        if (delivery.GetProperty("redelivery").GetBoolean() ||
            type is not ("create" or "delete" or "pull_request" or "pull_request_review")) return null;
        var at = delivery.GetProperty("delivered_at").GetDateTimeOffset();
        var payload = delivery.GetProperty("request").GetProperty("payload");
        var repo = payload.GetProperty("repository");
        var project = repo.GetProperty("id").GetInt64();
        var installation = payload.GetProperty("installation").GetProperty("id").GetInt64();
        if (project != delivery.GetProperty("repository_id").GetInt64() ||
            installation != delivery.GetProperty("installation_id").GetInt64()) throw new InvalidDataException();
        var actor = Person(payload.GetProperty("sender"));
        if (type is "create" or "delete")
            return payload.GetProperty("ref_type").GetString() == "branch" ?
                new(id, project, installation, at, type == "create" ? "branch" : "delete", actor,
                    payload.GetProperty("ref").GetString()!) : null;
        var pr = payload.GetProperty("pull_request");
        var head = pr.GetProperty("head");
        var target = pr.GetProperty("base");
        if (!head.TryGetProperty("repo", out var origin) || origin.ValueKind != JsonValueKind.Object ||
            !target.TryGetProperty("repo", out var destination) || destination.ValueKind != JsonValueKind.Object ||
            head.GetProperty("repo").GetProperty("id").GetInt64() != project ||
            target.GetProperty("repo").GetProperty("id").GetInt64() != project) return null;
        var draft = pr.GetProperty("draft").GetBoolean();
        var action = payload.GetProperty("action").GetString();
        string? before = null;
        long reviewId = 0, reviewer = 0;
        if (type == "pull_request_review")
        {
            var review = payload.GetProperty("review");
            var author = Person(review.GetProperty("user"));
            reviewer = author.Id;
            reviewId = review.GetProperty("id").GetInt64();
            if (reviewer <= 0 || reviewId <= 0) return null;
            if (action == "submitted" && author == actor)
            {
                action = review.GetProperty("state").GetString()?.ToLowerInvariant() switch
                {
                    "approved" => "approved", "changes_requested" => "changes", _ => null
                };
                at = review.GetProperty("submitted_at").GetDateTimeOffset();
            }
            else if (action != "dismissed") return null;
        }
        else if (action == "closed" && pr.GetProperty("merged").GetBoolean())
        {
            actor = pr.TryGetProperty("merged_by", out var merger) ? Person(merger) : new(0, "");
            at = pr.GetProperty("merged_at").GetDateTimeOffset();
            action = "merged";
        }
        else if (action == "opened")
        {
            if (Person(pr.GetProperty("user")) != actor) return null;
            at = pr.GetProperty("created_at").GetDateTimeOffset();
        }
        else if (action == "edited" && payload.TryGetProperty("changes", out var changes) &&
            changes.TryGetProperty("body", out var body)) before = body.GetProperty("from").GetString() ?? "";
        else if (action is not ("edited" or "closed" or "reopened" or "ready_for_review" or "converted_to_draft" or "synchronize"))
            return null;
        if (action == null) return null;
        return new(id, project, installation, at, action, actor, head.GetProperty("ref").GetString()!,
            pr.GetProperty("number").GetInt32(), pr.GetProperty("body").GetString() ?? "", before,
            target.GetProperty("ref").GetString()!, repo.GetProperty("default_branch").GetString()!, draft, reviewId, reviewer);
    }
}

public sealed class PullState
{
    public PullSources Sources { get; set; } = PullSources.Empty;
    public Dictionary<string, string> Markers { get; set; } = [];
    public string Stage { get; set; } = "ready";
    public HashSet<long> Changes { get; set; } = [];
    public Dictionary<long, long> Reviews { get; set; } = [];
    public string? BranchKey { get; set; }
    public Dictionary<string, string> Retired { get; set; } = [];

    public void ForgetBranch()
    {
        foreach (var reference in Sources.Branch.Except(Sources.Description))
            if (Markers.Remove(reference, out var marker)) Retired[reference] = marker;
        Sources = Sources with { Branch = [] };
        BranchKey = null;
    }

    public string? Witness { get; set; }
    public DateTimeOffset? Observed { get; set; }
}

public sealed class EventState
{
    public long Last { get; set; }
    public long? Pending { get; set; }
    public bool Read { get; set; }
    public bool Write { get; set; }
    public Dictionary<string, string[]> Branches { get; set; } = [];
    public Dictionary<int, PullState> Pulls { get; set; } = [];

    public (string Action, string[] References) Receive(Delivery e, string prefix, bool read)
    {
        if (e.Action is "branch" or "delete")
        {
            Branches.Remove(e.Key);
            foreach (var prior in Pulls.Values.Where(p => p.BranchKey == e.Key)) prior.ForgetBranch();
            if (!read || e.Action == "delete") return ("", []);
            var refs = PullReferences.Branch(e.Branch, prefix);
            if (refs.Length > 0) Branches[e.Key] = refs;
            return ("branch", refs);
        }
        if (!Pulls.TryGetValue(e.Number, out var pull))
        {
            if (e.Action is not ("opened" or "edited")) return ("", []);
            pull = new();
        }
        if (pull.Stage == "closed" && e.Action is not ("reopened" or "merged" or "closed")) return ("", []);
        if (e.Action == "dismissed" && (!pull.Reviews.TryGetValue(e.Reviewer, out var id) ||
            e.ReviewId <= 0 || id != e.ReviewId)) return ("", []);
        if (pull.BranchKey != e.Key) pull.ForgetBranch();
        pull.BranchKey = e.Key;
        var sources = PullReferences.Associate(e.Project, e.Project, prefix, e.Branch, e.Body, e.Before,
            e.Action == "opened", read, Branches.GetValueOrDefault(e.Key) ?? [], pull.Sources);
        foreach (var removed in pull.Sources.References.Except(sources.References))
            if (pull.Markers.Remove(removed, out var marker)) pull.Retired[removed] = marker;
        pull.Sources = sources;
        if (sources.References.Length == 0 && pull.Markers.Count == 0 && pull.Retired.Count == 0) return ("", []);
        Pulls[e.Number] = pull;
        if (e.Action is "synchronize" or "reopened")
            foreach (var user in pull.Reviews.Keys.Except(pull.Changes).ToArray()) pull.Reviews.Remove(user);
        if (e.Action is "changes" or "approved")
        {
            pull.Reviews[e.Actor.Id] = e.ReviewId;
            if (e.Action == "changes") pull.Changes.Add(e.Actor.Id);
            else pull.Changes.Remove(e.Actor.Id);
        }
        if (e.Action == "dismissed")
        {
            pull.Reviews.Remove(e.Reviewer);
            pull.Changes.Remove(e.Reviewer);
        }
        if (e.Action != "edited" || pull.Stage == "closed")
            pull.Stage = e.Action is "closed" or "merged" ? "closed" : e.Draft ? "draft" :
                pull.Changes.Count > 0 ? "changes" : pull.Reviews.Count > 0 ? "approved" : "ready";
        return (e.Action is "closed" or "merged" ? e.Action : pull.Stage, sources.References);
    }
}
