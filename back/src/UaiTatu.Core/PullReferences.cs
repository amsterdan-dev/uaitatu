using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace UaiTatu.Core;

// Only the authorized source set is retained. A rejected introduction cannot be promoted by a later edit.
public sealed record PullSources(string[] Branch, string[] Description)
{
    public static PullSources Empty => new([], []);
    public string[] References => Branch.Union(Description, StringComparer.Ordinal).ToArray();
}

public static partial class PullReferences
{
    [GeneratedRegex(@"(?<![\p{L}\p{N}_])([A-Z][A-Z0-9]{1,11}-[1-9][0-9]{0,9})(?![\p{L}\p{N}_])")]
    private static partial Regex Reference();
    [GeneratedRegex(@"^ {0,3}UaiTatu(?: +[A-Z][A-Z0-9]{1,11}-[1-9][0-9]{0,9})+ *$", RegexOptions.NonBacktracking)]
    private static partial Regex Directive();
    [GeneratedRegex(@"^ {0,3}(`{3,}|~{3,})")]
    private static partial Regex Fence();

    public static string[] Branch(string branch, string prefix) => Reference().Matches(branch)
        .Select(m => m.Value).Where(r => r.StartsWith(prefix + "-", StringComparison.Ordinal) &&
            int.TryParse(r.AsSpan(prefix.Length + 1), out _)).Distinct().ToArray();

    public static IEnumerable<(string Line, int Position)> Prose(string body)
    {
        var comment = false;
        var fence = "";
        var position = 0;
        var quote = false;
        foreach (var raw in body.Split('\n'))
        {
            var offset = position;
            position += raw.Length + 1;
            var line = raw.TrimEnd('\r');
            if (fence.Length != 0)
            {
                var end = line.Trim();
                if (end.Length >= fence.Length && end.All(c => c == fence[0])) fence = "";
                continue;
            }
            if (!comment && Fence().Match(line) is { Success: true } start)
            {
                fence = start.Groups[1].Value;
                continue;
            }
            if (line.TrimStart().StartsWith('>')) quote = true;
            if (string.IsNullOrWhiteSpace(line)) quote = false;
            if (comment || line.Contains("<!--", StringComparison.Ordinal))
            {
                var cursor = 0;
                while (true)
                {
                    var next = line.IndexOf(comment ? "-->" : "<!--", cursor, StringComparison.Ordinal);
                    if (next < 0) break;
                    cursor = next + (comment ? 3 : 4);
                    comment = !comment;
                }
                continue;
            }
            if (!quote) yield return (line, offset);
        }
    }

    public static string[] Description(string body, string prefix) => Prose(body)
        .Where(row => Directive().IsMatch(row.Line)).SelectMany(row => Branch(row.Line, prefix)).Distinct().ToArray();

    // Changes.body.from comes from the authenticated GitHub event, never from the editor's current view.
    public static PullSources Associate(long project, long headProject, string prefix, string branch,
        string body, string? previousBody, bool opening, bool canIntroduce, string[] approvedBranch,
        PullSources previous)
    {
        if (project <= 0 || headProject != project) return PullSources.Empty;
        var fromBranch = Branch(branch, prefix).Intersect(approvedBranch).ToArray();
        var present = Description(body, prefix);
        var kept = opening ? [] : present.Intersect(previous.Description).ToArray();
        var added = !canIntroduce ? [] : opening ? present :
            previousBody == null ? [] : present.Except(Description(previousBody, prefix)).ToArray();
        return new(fromBranch, kept.Union(added).ToArray());
    }

    public static string Details(string? title, string? url)
    {
        // A literal code span prevents mentions, links and line breaks in a title from creating Markdown.
        var text = title == null ? "" : " · `" + Regex.Replace(title, @"[`\p{C}\s]+", " ").Trim()
            .Replace("<", "‹").Replace(">", "›") + "`";
        return url == null ? text : text + $" · [Abrir cartão]({url})";
    }

    private static string Digest(string extra) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(extra)));

    // The journal holds only the marker and, for opt-in details, a digest of the emitted suffix.
    private static bool Ours(string line, string reference, string marker, bool requireCheck)
    {
        if (line.Length < 6 || !(line.StartsWith("- [x] ", StringComparison.OrdinalIgnoreCase) ||
            !requireCheck && line.StartsWith("- [ ] ", StringComparison.Ordinal))) return false;
        var start = $"UaiTatu — Encerrar {reference} ao fazer merge";
        var end = $" <!-- uaitatu:{marker} -->";
        if (!line.AsSpan(6).StartsWith(start, StringComparison.Ordinal) || !line.EndsWith(end, StringComparison.Ordinal) ||
            line.Length < 6 + start.Length + end.Length) return false;
        var extra = line[(6 + start.Length)..^end.Length];
        return extra == "" ? !marker.Contains('.') : marker.EndsWith("." + Digest(extra), StringComparison.Ordinal);
    }

    public static bool Selected(string body, string reference, IReadOnlyDictionary<string, string> issued)
    {
        if (!issued.TryGetValue(reference, out var marker)) return false;
        var suffix = $" <!-- uaitatu:{marker} -->";
        var matching = body.Split('\n').Where(l => l.Contains(suffix.TrimStart(), StringComparison.Ordinal))
            .Select(l => l.TrimEnd('\r')).ToArray();
        if (matching.Length != 1 || !Ours(matching[0], reference, marker, true)) return false;
        return Prose(body.Replace(suffix, "", StringComparison.Ordinal))
            .Any(x => x.Line == matching[0][..^suffix.Length] && x.Position == body.IndexOf(matching[0], StringComparison.Ordinal));
    }

    // One random marker per association, scoped to the installation, link version and PR by the caller.
    public static string Reconcile(string body, IEnumerable<string> wanted, Dictionary<string, string> issued,
        Func<string, string>? details = null)
    {
        var targets = wanted.Distinct().ToArray();
        var newline = body.Contains("\r\n", StringComparison.Ordinal) ? "\r\n" : "\n";
        var rows = body.Split('\n').ToList();
        foreach (var (reference, marker) in issued.ToArray())
        {
            bool Matches(string raw) => Ours(raw.TrimEnd('\r'), reference, marker, false);
            if (targets.Contains(reference) && rows.Count(Matches) == 1) continue;
            rows.RemoveAll(Matches);
            issued.Remove(reference);
        }
        var result = string.Join('\n', rows);
        foreach (var reference in targets)
        {
            if (issued.ContainsKey(reference)) continue;
            var marker = Guid.NewGuid().ToString("N");
            var extra = details?.Invoke(reference) ?? "";
            if (extra != "") marker += "." + Digest(extra);
            issued.Add(reference, marker);
            if (result.Length != 0 && !result.EndsWith('\n')) result += newline;
            result += $"- [ ] UaiTatu — Encerrar {reference} ao fazer merge{extra} <!-- uaitatu:{marker} -->";
        }
        return result;
    }
}
