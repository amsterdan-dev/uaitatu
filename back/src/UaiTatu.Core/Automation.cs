namespace UaiTatu.Core;

public sealed record DevelopmentEvent(string Action, string Actor, bool Read, bool Write, string? Author = null,
    bool AuthorReads = false, bool Checked = false, string? Target = null, bool TargetAllowed = false,
    bool HistoryConfirmed = false, string? Merge = null);

public static class Automation
{
    public static string? Destination(AutomationRules rules, string action, IEnumerable<string> open)
    {
        if (!rules.Allows(action)) return null;
        var stages = open.ToArray();
        var trigger = stages.Length == 0 ? action : stages.Contains("changes") ? "changes" :
            stages.Contains("draft") ? "draft" : stages.All(s => s == "approved") ? "approved" : "ready";
        if (rules.Destinations?.TryGetValue(trigger, out var target) == true) return target;
        return trigger switch { "approved" => rules.Approved, "ready" => rules.Review, _ => rules.Progress };
    }

    public static void Apply(Workspace workspace, string reference, DevelopmentEvent change,
        string[] open, string revision)
    {
        var (board, column, card) = workspace.Active().SingleOrDefault(x => x.Card.Reference == reference);
        if (card == null || card.Table != null || !board.Features.Advanced || !board.Flow.Rules.Enabled) return;
        var flow = board.Flow;
        var rules = flow.Rules;
        if (change.Action == "branch" && change.Read && board.Features.Assignee && rules.Assign && string.IsNullOrWhiteSpace(card.Assignee))
        {
            var assigned = card with { Assignee = Rules.Text(change.Actor, 80, true) };
            column.Cards[column.Cards.IndexOf(card)] = assigned;
            card = assigned;
        }
        if (change.Action is "ready" or "draft" && change.AuthorReads && change.Author is { } author &&
            rules.Collaborate && card.Assignee != "" && !card.Assignee.TrimStart('@').Equals(author, StringComparison.OrdinalIgnoreCase))
        {
            var people = flow.Collaborators.GetValueOrDefault(reference) ?? [];
            if (!people.Contains(author, StringComparer.OrdinalIgnoreCase))
                flow.Collaborators[reference] = [..people, Rules.Text(author, 80, true)];
        }
        var action = change.Action;
        if (action == "merged")
        {
            if (change.Merge == null || !flow.Processed.Add(change.Merge + "/" + reference)) return;
            if (change.Checked)
            {
                var reason = !rules.Close ? "Encerramento automático desativado." :
                    !change.TargetAllowed ? $"O destino {change.Target} não permite encerrar automaticamente. Confira a regra." :
                    !change.Write ? "O PR foi integrado. Alguém com escrita precisa confirmar o encerramento." :
                    rules.ProtectClose?.Contains(column.Id) == true ? "O PR foi integrado e a coluna protege o encerramento." :
                    workspace.Blocked(board, reference) ? "O PR foi integrado com dependências pendentes." :
                    !change.HistoryConfirmed ? "Confira a tarefa antes de encerrar. O histórico após o merge mudou ou está incompleto." : null;
                if (reason == null)
                {
                    workspace.Close(board, column, card, revision, "completed");
                    return;
                }
                flow.Notices.TryAdd(reference, reason);
                return;
            }
            if (open.Length == 0) flow.Notices.TryAdd(reference, "O último PR foi integrado. Deseja encerrar a tarefa?");
            action = "unchecked";
        }
        if (!change.Write || rules.ProtectMove?.Contains(column.Id) == true) return;
        var destination = Destination(rules, action, open);
        if (string.IsNullOrEmpty(destination) || destination == column.Id) return;
        if (board.Columns.All(x => x.Id != destination))
        {
            flow.Notices.TryAdd(reference, "Configure a coluna de destino da automação no quadro.");
            return;
        }
        workspace.Apply(new("card.move", board.Id, column.Id, card.Id, Destination: destination));
    }
}
