using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using UaiTatu.Core;
using YamlDotNet.Core;
using YamlDotNet.RepresentationModel;
using static UaiTatu.Infrastructure.Markdown;

namespace UaiTatu.Infrastructure;

public sealed class WorkspaceFiles : IWorkspaceCodec
{
    public const string Registry = "quadros/workspace.json";
    public static readonly Encoding Utf8 = new UTF8Encoding(false, true);
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true, AllowDuplicateProperties = false, RespectRequiredConstructorParameters = true
    };

    public static bool Managed(string path)
    {
        if (path == Registry) return true;
        var parts = path.Split('/');
        if (parts is not ["quadros", _, "quadro.md" or "fluxo.json"] && parts is not ["quadros", _, _, _]) return false;
        if (!Rules.Identifier().IsMatch(parts[1])) return false;
        return parts.Length == 3 || Rules.Identifier().IsMatch(parts[2]) &&
            (parts[3] == ".gitkeep" || parts[3].EndsWith(".md", StringComparison.Ordinal));
    }

    public Workspace Read(IReadOnlyDictionary<string, string> files)
    {
        try
        {
            var index = files.TryGetValue(Registry, out var json) ? ParseIndex(json) : null;
            var boards = files.Where(x => x.Key != Registry && Managed(x.Key))
                .GroupBy(x => x.Key.Split('/')[1])
                .Select(g => ReadBoard(g.Key, g.ToDictionary(), index))
                .OrderByDescending(b => b.Id == "infraestrutura")
                .ThenBy(b => b.Name, StringComparer.Ordinal).ToList();
            return new(boards, index);
        }
        catch (Exception ex) when (ex is YamlException or JsonException or ArgumentException or FormatException
                                   or InvalidOperationException or OverflowException)
        {
            throw Invalid();
        }
    }

    private static Numbering ParseIndex(string json)
    {
        var registry = JsonSerializer.Deserialize<RegistryFile>(json, Json);
        if (registry is not { Schema: 2, Prefix: not null, Numbers: not null }) throw Invalid();
        return new(registry.Prefix, registry.LastNumber, registry.Numbers);
    }

    private sealed record RegistryFile(int Schema, string Prefix, int LastNumber, Dictionary<string, int> Numbers);

    public static string IndexText(Numbering index, string? original = null)
    {
        // Preserve extensions added by other readers of the format.
        var json = original is null ? new JsonObject() : JsonNode.Parse(original)!.AsObject();
        // Web deserialization accepts alternate casing. Update the same key to avoid a duplicate on reread.
        string Key(string name) => json.Select(pair => pair.Key)
            .FirstOrDefault(key => key.Equals(name, StringComparison.OrdinalIgnoreCase)) ?? name;
        json[Key("schema")] = 2;
        json[Key("prefix")] = index.Prefix;
        json[Key("lastNumber")] = index.LastNumber;
        json[Key("numbers")] = JsonSerializer.SerializeToNode(index.Numbers, Json);
        return json.ToJsonString(Json) + "\n";
    }

    private static string Label(string id) => char.ToUpperInvariant(id[0]) + id[1..].Replace('-', ' ');

    private static Board ReadBoard(string id, Dictionary<string, string> files, Numbering? index)
    {
        var root = $"quadros/{id}/";
        var board = new Board(id, Label(id), "violet", "", []);
        if (files.TryGetValue(root + "quadro.md", out var text))
        {
            var doc = Markdown.Read(text) ?? throw Invalid();
            var map = doc.Map;
            if (Field(map, "id") != id || Field(map, "schema") != "1" ||
                !map.Children.TryGetValue("columns", out var node) || node is not YamlSequenceNode sequence ||
                sequence.Children.Count == 0) throw Invalid();
            board = board with { Name = Rules.Name(Field(map, "name")), Color = Rules.Color(Field(map, "color")),
                Description = doc.Body.Trim(), Features = map.Children.ContainsKey("uaitatuFeatures")
                    ? JsonSerializer.Deserialize<BoardFeatures>(Field(map, "uaitatuFeatures"), Json)?.Validate() ?? throw Invalid()
                    : BoardFeatures.Original };
            foreach (var item in sequence)
            {
                if (item is not YamlMappingNode col) throw Invalid();
                board.Columns.Add(new(Rules.Id(Field(col, "id")), Rules.Name(Field(col, "name")),
                    Rules.Color(Field(col, "color")), []));
            }
        }

        if (files.TryGetValue(root + "fluxo.json", out var flowJson))
        {
            var flow = JsonSerializer.Deserialize<Workflow>(flowJson, Json);
            if (flow is not { Schema: 1, Rules: not null, Closed: not null, Dependencies: not null,
                    Collaborators: not null, Notices: not null, Processed: not null } ||
                flow.Closed.Any(x => x == null || x.Id == null || x.Column == null || x.Revision == null ||
                    !Rules.Identifier().IsMatch(x.Id) || !Rules.Identifier().IsMatch(x.Column) ||
                    !Rules.Revision().IsMatch(x.Revision) || x.Reference == null || index?.Lookup(id, x.Id) != x.Reference) ||
                flow.Closed.DistinctBy(x => x.Id).Count() != flow.Closed.Count ||
                flow.Dependencies.Values.Concat(flow.Collaborators.Values).Any(x => x == null || x.Any(v => v == null)))
                throw Invalid();
            board = board with { Flow = flow };
        }
        var columns = board.Columns.ToDictionary(c => c.Id);
        var seen = board.Flow.Closed.Select(x => x.Id).ToHashSet();
        foreach (var (path, content) in files.OrderBy(x => x.Key, StringComparer.Ordinal))
        {
            var parts = path.Split('/');
            if (parts.Length != 4) continue;
            if (!columns.TryGetValue(parts[2], out var column))
            {
                column = new(parts[2], Label(parts[2]), "slate", []);
                board.Columns.Add(column);
                columns.Add(column.Id, column);
            }
            if (parts[3] == ".gitkeep") continue;
            var cardId = Rules.Id(parts[3][..^3]);
            if (!seen.Add(cardId)) throw new WorkspaceException("Identificador de cartão repetido no quadro.");
            var card = ReadCard(content, cardId, column.Cards.Count);
            column.Cards.Add(card with { Reference = card.Table == null ? index?.Lookup(id, cardId) : null });
        }
        if (board.Columns.Count is < 1 or > 30) throw Invalid();
        foreach (var column in board.Columns)
            column.Cards.Sort((a,b) => a.Order == b.Order ? string.CompareOrdinal(a.Id, b.Id) : a.Order.CompareTo(b.Order));
        return board;
    }

    private static Card ReadCard(string content, string id, int order)
    {
        if (Markdown.Read(content) is { } doc)
        {
            var map = doc.Map;
            if (Field(map, "id") != id ||
                !int.TryParse(Field(map, "order"), NumberStyles.None, CultureInfo.InvariantCulture, out order))
                throw Invalid();
            return Rules.Validate(new(id, order, Field(map,"title"), doc.Body.Trim(), Field(map, "tag"),
                Field(map, "assignee"), Field(map, "priority"), Field(map, "due"), Table:
                map.Children.ContainsKey("uaitatuTable")
                    ? JsonSerializer.Deserialize<CardTable>(Field(map, "uaitatuTable"), Json) ?? throw Invalid() : null));
        }
        var lines = content.Trim().Split('\n', 2);
        var heading = lines[0].StartsWith("# ", StringComparison.Ordinal);
        var title = heading ? lines[0][2..].Trim() : Label(id);
        var body = heading ? (lines.ElementAtOrDefault(1) ?? "").Trim() : content.Trim();
        return new(id, order, title[..Math.Min(100, title.Length)], body, "", "", "none", "");
    }

    public FileChanges Write(Workspace workspace, IReadOnlyDictionary<string, string> previous)
    {
        var old = Read(previous);
        var writes = new Dictionary<string, string>();
        var deletes = previous.Keys.Where(Managed).ToHashSet();
        void Keep(string path, string content)
        {
            deletes.Remove(path);
            if (!previous.TryGetValue(path, out var before) || before != content) writes.Add(path, content);
        }

        if (workspace.Numbering is { } numbers)
        {
            var original = previous.GetValueOrDefault(Registry);
            Keep(Registry, original != null && old.Numbering?.LastNumber == numbers.LastNumber
                ? original : IndexText(numbers, original));
        }
        else if (previous.ContainsKey(Registry)) throw Invalid();

        foreach (var board in workspace.Boards)
        {
            var prior = old.Boards.Find(b => b.Id == board.Id);
            var root = $"quadros/{board.Id}/";
            var flowPath = root + "fluxo.json";
            var flow = JsonSerializer.Serialize(board.Flow, Json);
            var oldFlow = JsonSerializer.Serialize(prior?.Flow ?? new Workflow(), Json);
            if (oldFlow != flow) Keep(flowPath, flow + "\n");
            else if (previous.TryGetValue(flowPath, out var unchanged)) Keep(flowPath, unchanged);
            var path = root + "quadro.md";
            var manifest = previous.GetValueOrDefault(path);
            var changed = prior is null || prior.Features != board.Features || prior.Name != board.Name || prior.Color != board.Color ||
                prior.Description != board.Description || !prior.Columns.Select(c => (c.Id,c.Name,c.Color))
                    .SequenceEqual(board.Columns.Select(c => (c.Id,c.Name,c.Color)));
            if (changed) Keep(path, WriteBoard(board, manifest));
            else if (manifest is not null) Keep(path, manifest);

            var originals = prior?.Columns.SelectMany(c => c.Cards.Select(t => (Column: c.Id, Card: t)))
                .ToDictionary(x => x.Card.Id);
            foreach (var column in board.Columns)
            {
                var folder = root + column.Id + "/";
                var marker = folder + ".gitkeep";
                if (previous.TryGetValue(marker, out var keep)) Keep(marker, keep);
                else if (prior is null || !prior.Columns.Any(c => c.Id == column.Id) || manifest is null && column.Cards.Count == 0)
                    Keep(marker, "");
                foreach (var card in column.Cards)
                {
                    var before = originals?.GetValueOrDefault(card.Id);
                    var source = before?.Card is null ? workspace.Restored.GetValueOrDefault($"{board.Id}/{card.Id}") : previous[root + before.Value.Column + "/" + card.Id + ".md"];
                    var same = before?.Card is { } priorCard && (priorCard with { Table = card.Table }) == card &&
                        (priorCard.Table == card.Table || priorCard.Table?.SameValues(card.Table) == true);
                    Keep(folder + card.Id + ".md", same ? source! : WriteCard(card, source));
                }
            }
        }
        return new(writes, [..deletes]);
    }

    private static string WriteBoard(Board board, string? text)
    {
        var doc = Markdown.Read(text);
        var map = doc?.Map ?? new YamlMappingNode();
        map.Children["schema"] = new YamlScalarNode("1");
        Set(map, "id", board.Id);
        Set(map, "name", board.Name);
        Set(map, "color", board.Color);
        if (board.Features != BoardFeatures.Original || map.Children.ContainsKey("uaitatuFeatures"))
            map.Children["uaitatuFeatures"] = new YamlScalarNode(JsonSerializer.Serialize(board.Features, Json)) { Style = ScalarStyle.Literal };
        map.Children.TryGetValue("columns", out var existing);
        var prior = (existing as YamlSequenceNode)?
            .Cast<YamlMappingNode>().ToDictionary(m => Field(m, "id"));
        var columns = new YamlSequenceNode();
        foreach (var col in board.Columns)
        {
            var node = prior?.GetValueOrDefault(col.Id) ?? new YamlMappingNode();
            Set(node, "id", col.Id);
            Set(node, "name", col.Name);
            Set(node, "color", col.Color);
            columns.Add(node);
        }
        map.Children["columns"] = columns;
        return Render(map, board.Description, doc?.Body);
    }

    private static string WriteCard(Card card, string? original)
    {
        var doc = Markdown.Read(original);
        var map = doc?.Map ?? new YamlMappingNode();
        Set(map, "id", card.Id);
        map.Children["order"] = new YamlScalarNode(card.Order.ToString(CultureInfo.InvariantCulture));
        Set(map, "title", card.Title);
        Set(map, "assignee", card.Assignee);
        Set(map, "tag", card.Tag);
        Set(map, "due", card.Due);
        Set(map, "priority", card.Priority);
        if (card.Table != null)
            map.Children["uaitatuTable"] = new YamlScalarNode(JsonSerializer.Serialize(card.Table, Json)) { Style = ScalarStyle.Literal };
        return Render(map, card.Description, doc?.Body);
    }
}
