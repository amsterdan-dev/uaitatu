using System.Text.Json;
using System.Text.Json.Serialization;

namespace UaiTatu.Core;

public sealed record AutomationRules(string Progress = "em-andamento", string Review = "em-revisao",
    string Approved = "aguardando-merge", string Reopen = "", bool BlockDependencies = false,
    bool Assign = true, bool Collaborate = true, bool Close = true, bool Enabled = true,
    string[]? ProtectMove = null, string[]? ProtectClose = null, string[]? Disabled = null,
    Dictionary<string, string>? Destinations = null)
{
    [JsonExtensionData] public Dictionary<string, JsonElement>? Extra { get; init; }
    public AutomationRules Copy() => this with
    {
        ProtectMove = ProtectMove?.ToArray(), ProtectClose = ProtectClose?.ToArray(),
        Disabled = Disabled?.ToArray(), Destinations = Destinations?.ToDictionary(), Extra = Extra?.ToDictionary()
    };
    public bool Allows(string action) => Enabled && Disabled?.Contains(action) != true;
    public void Validate(Board board)
    {
        var ids = board.Columns.Select(x => x.Id).ToHashSet();
        if (new[] { Progress, Review, Approved, Reopen }.Any(x => x == null || x != "" && !ids.Contains(x)) ||
            (ProtectMove ?? []).Concat(ProtectClose ?? []).Any(x => !ids.Contains(x)) ||
            Destinations?.Values.Any(x => !ids.Contains(x)) == true ||
            (Disabled ?? []).Concat(Destinations?.Keys.AsEnumerable() ?? []).Any(x => x is not ("branch" or "draft" or "ready" or "changes" or "approved" or "closed" or "unchecked")))
            throw new WorkspaceException("Confira as colunas e as regras do quadro.");
    }
}

public sealed record ClosedCard(string Id, string Reference, string Title, string Assignee, string Column,
    string Revision, string Reason, DateTimeOffset At, string? Original = null)
{
    [JsonExtensionData] public Dictionary<string, JsonElement>? Extra { get; init; }
}

public sealed class Workflow
{
    public int Schema { get; init; } = 1;
    public AutomationRules Rules { get; set; } = new();
    public List<ClosedCard> Closed { get; init; } = [];
    public Dictionary<string, string[]> Dependencies { get; init; } = [];
    public Dictionary<string, string[]> Collaborators { get; init; } = [];
    public Dictionary<string, string> Notices { get; init; } = [];
    public HashSet<string> Processed { get; init; } = [];
    [JsonExtensionData] public Dictionary<string, JsonElement>? Extra { get; init; }
}

public sealed partial class Workspace
{
    public Dictionary<string, string> Restored { get; } = [];

    public IEnumerable<(Board Board, Column Column, Card Card)> Active() =>
        from b in Boards from c in b.Columns from task in c.Cards select (b, c, task);

    public bool Blocked(Board board, string reference) => board.Flow.Rules.BlockDependencies &&
        board.Flow.Dependencies.TryGetValue(reference, out var requires) &&
        requires.Any(r => !Boards.Any(b => b.Flow.Closed.Any(t => t.Reference == r && t.Reason == "completed")));

    private void ValidateGraph()
    {
        var graph = Boards.SelectMany(b => b.Flow.Dependencies).ToDictionary();
        var done = new HashSet<string>();
        var path = new List<string>();
        void Visit(string item)
        {
            if (done.Contains(item)) return;
            if (path.Count >= 256) throw new WorkspaceException("Cadeia de dependências muito longa.");
            if (path.Contains(item)) throw new WorkspaceException("Dependência circular · " + string.Join(" → ", path.Append(item)));
            path.Add(item);
            foreach (var next in graph.GetValueOrDefault(item) ?? []) Visit(next);
            path.RemoveAt(path.Count - 1);
            done.Add(item);
        }
        foreach (var key in graph.Keys) Visit(key);
    }

    private bool Used(string? reference) => reference != null && Boards.Any(b =>
        b.Flow.Dependencies.Values.Any(list => list.Contains(reference)) || b.Flow.Closed.Any(c => c.Original == reference));

    public void Close(Board board, Column column, Card task, string revision, string? reason, string? original = null)
    {
        if (task.Reference is not { } reference || !Rules.Revision().IsMatch(revision) ||
            reason is not ("completed" or "cancelled" or "duplicate" or "unplanned"))
            throw new WorkspaceException("Confira a referência, a revisão e o motivo de encerramento.");
        if (reason == "completed" && Blocked(board, reference))
            throw new WorkspaceException("Conclua ou remova as dependências pendentes.");
        if (reason == "duplicate")
        {
            if (original == null || original == reference || !Active().Any(x => x.Card.Reference == original))
                throw new WorkspaceException("Escolha a tarefa original aberta neste workspace.");
            var transfers = Boards.SelectMany(b => b.Flow.Dependencies.Where(p => p.Value.Contains(reference))
                .Select(p => (b.Flow, p.Key, p.Value))).ToArray();
            foreach (var (flow, key, values) in transfers)
                flow.Dependencies[key] = values.Select(v => v == reference ? original : v).Distinct().ToArray();
            try { ValidateGraph(); }
            catch
            {
                foreach (var (flow, key, values) in transfers) flow.Dependencies[key] = values;
                throw;
            }
        }
        board.Flow.Closed.Add(new(task.Id, reference, task.Title, task.Assignee, column.Id, revision,
            reason, DateTimeOffset.UtcNow, reason == "duplicate" ? original : null));
        board.Flow.Notices.Remove(reference);
        column.Cards.Remove(task);
    }

    public void Reopen(Board board, ClosedCard record, string? destination, Card original, string markdown)
    {
        if (record.Id != original.Id || record.Reference != original.Reference ||
            board.Columns.Any(c => c.Cards.Any(x => x.Id == record.Id))) throw new WorkspaceException("Histórico incompatível.");
        var column = Find(board.Columns, c => c.Id == destination);
        column.Cards.Add(original with { Order = column.Cards.Count });
        Restored.Add($"{board.Id}/{record.Id}", markdown);
        board.Flow.Closed.Remove(record);
    }

    private string ApplyWorkflow(Board board, Column column, Card card, Command command, string revision)
    {
        var reference = card.Reference ?? throw new WorkspaceException("Confira a numeração do cartão.");
        switch (command.Type)
        {
            case "card.dependencies":
                var list = command.Dependencies?.Distinct().ToArray();
                if (list == null || list.Length > 100 || list.Any(r => r == null || !Active().Any(x => x.Card.Reference == r)
                    && !Boards.Any(b => b.Flow.Closed.Any(t => t.Reference == r))))
                    throw new WorkspaceException("Use referências válidas do mesmo workspace.");
                var before = board.Flow.Dependencies.GetValueOrDefault(reference);
                if (list.Length == 0) board.Flow.Dependencies.Remove(reference);
                else board.Flow.Dependencies[reference] = list;
                try { ValidateGraph(); }
                catch
                {
                    if (before == null) board.Flow.Dependencies.Remove(reference);
                    else board.Flow.Dependencies[reference] = before;
                    throw;
                }
                return $"Atualizar dependências de {reference}";
            case "card.close":
                Close(board, column, card, revision, command.Reason, command.Original);
                return $"Encerrar {reference}";
            case "card.ignore":
                board.Flow.Notices.Remove(reference);
                return $"Dispensar aviso de {reference}";
            default: throw new WorkspaceException("Comando indisponível.");
        }
    }
}
