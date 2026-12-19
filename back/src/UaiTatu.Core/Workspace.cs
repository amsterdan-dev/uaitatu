namespace UaiTatu.Core;

// Each instance belongs to one read of one Git revision. Nothing mutable is shared across requests.
public sealed partial class Workspace(List<Board> boards, Numbering? numbering)
{
    public List<Board> Boards { get; } = boards;
    public Numbering? Numbering { get; } = numbering;

    public Snapshot Snapshot(RepositoryState state) => new(state.Revision, Boards, state.Commits,
        state.Source, Numbering?.Prefix, Numbering?.Conflicts ?? []);

    public bool IsReplay(Command command) => command.Type == "card.create" && command.RequestId is Guid id
        && (Numbering?.Numbers.ContainsKey($"{command.Board}/{id:D}") == true ||
            Boards.Any(b => b.Id == command.Board && b.Columns.Any(c => c.Cards.Any(t => t.Id == id.ToString("D")))));

    public (string? Board, string Subject) Apply(Command command, string revision = "")
    {
        if (command.Type == "board.create")
        {
            var name = Rules.Name(command.Name);
            var id = Rules.UniqueId(name, Boards.Select(x => x.Id));
            Boards.Add(new(id, name, Rules.Color(command.Color), Rules.Text(command.Description, 1000), Board.DefaultColumns()));
            return (id, $"Criar quadro: {name}");
        }

        var board = Find(Boards, b => b.Id == command.Board);
        if (command.Type == "board.delete")
        {
            if (board.Flow.Closed.Count != 0 || board.Columns.SelectMany(c => c.Cards).Any(c => Used(c.Reference)))
                throw new WorkspaceException("Confira as tarefas encerradas e os vínculos antes de excluir o quadro.");
            Boards.Remove(board);
            return (null, $"Excluir quadro: {board.Name}");
        }
        if (command.Type == "board.edit")
        {
            var edited = board with { Name = Rules.Name(command.Name), Color = Rules.Color(command.Color),
                Description = Rules.Text(command.Description, 1000) };
            Boards[Boards.IndexOf(board)] = edited;
            return (board.Id, $"Editar quadro: {edited.Name}");
        }

        if (command.Type == "flow.set" && command.Automation is { } rules)
        {
            rules.Validate(board);
            board.Flow.Rules = rules with { Extra = board.Flow.Rules.Extra };
            return (board.Id, "Configurar automações do quadro");
        }
        var columns = board.Columns;
        if (command.Type == "column.create")
        {
            if (columns.Count >= 30) throw new WorkspaceException("O quadro já tem 30 colunas.");
            var name = Rules.Name(command.Name);
            columns.Add(new(Rules.UniqueId(name, columns.Select(x => x.Id)), name, Rules.Color(command.Color), []));
            return (board.Id, $"Criar coluna: {name}");
        }

        var column = Find(columns, c => c.Id == command.Column);
        var index = columns.IndexOf(column);
        switch (command.Type)
        {
            case "column.edit":
                columns[index] = column with { Name = Rules.Name(command.Name), Color = Rules.Color(command.Color) };
                return (board.Id, $"Editar coluna: {columns[index].Name}");
            case "column.move":
                if (column.Id != command.Before)
                {
                    columns.Remove(column);
                    InsertBefore(columns, column, command.Before, c => c.Id);
                }
                return (board.Id, $"Reordenar coluna: {column.Name}");
            case "column.shift" when command.Delta is 1 or -1:
                var target = index + command.Delta.Value;
                if (target >= 0 && target < columns.Count)
                    (columns[index], columns[target]) = (columns[target], columns[index]);
                return (board.Id, $"Reordenar coluna: {column.Name}");
            case "column.delete":
                if (columns.Count == 1 || column.Cards.Count > 0)
                    throw new WorkspaceException("Mantenha uma coluna no quadro e mova as tarefas antes de excluir.");
                columns.Remove(column);
                return (board.Id, $"Excluir coluna: {column.Name}");
            default:
                return (board.Id, ApplyCard(board, column, command, revision));
        }
    }

    private string ApplyCard(Board board, Column column, Command command, string revision)
    {
        Card card;
        string verb;
        if (command.Type == "card.create")
        {
            if (command.RequestId is not Guid requestId || requestId == Guid.Empty)
                throw new WorkspaceException("Identificador de criação ausente.");
            var id = requestId.ToString("D");
            card = FromDraft(command, id, column.Cards.Count, Numbering?.Assign(board.Id, id));
            column.Cards.Add(card);
            verb = "Criar";
        }
        else
        {
            card = Find(column.Cards, c => c.Id == command.Card);
            switch (command.Type)
            {
                case "card.dependencies" or "card.close" or "card.ignore":
                    return ApplyWorkflow(board, column, card, command, revision);
                case "card.delete":
                    if (Used(card.Reference)) throw new WorkspaceException("Remova os vínculos antes de excluir a tarefa.");
                    if (card.Reference is { } reference)
                    {
                        board.Flow.Dependencies.Remove(reference);
                        board.Flow.Collaborators.Remove(reference);
                        board.Flow.Notices.Remove(reference);
                    }
                    column.Cards.Remove(card);
                    verb = "Excluir";
                    break;
                case "card.move":
                case "card.edit":
                    var destination = Find(board.Columns, c => c.Id == command.Destination);
                    var editing = command.Type == "card.edit";
                    var next = editing ? FromDraft(command, card.Id, card.Order, card.Reference) : card;
                    if (editing && column == destination)
                        column.Cards[column.Cards.IndexOf(card)] = next;
                    else if (command.Before != card.Id || column != destination)
                    {
                        column.Cards.Remove(card);
                        InsertBefore(destination.Cards, next, editing ? null : command.Before, c => c.Id);
                    }
                    card = next;
                    verb = editing ? "Editar" : "Mover";
                    break;
                default:
                    throw new WorkspaceException("Comando indisponível.");
            }
        }
        foreach (var list in board.Columns.Select(c => c.Cards))
            for (var i = 0; i < list.Count; i++)
                if (list[i].Order != i) list[i] = list[i] with { Order = i };

        return $"{verb} tarefa{(card.Reference is null ? "" : " " + card.Reference)}: {card.Title}";
    }

    private static Card FromDraft(Command input, string id, int order, string? reference) =>
        Rules.Validate(new(id, order, Rules.Name(input.Title), Rules.Text(input.Description, 30000),
            Rules.Text(input.Tag, 32), Rules.Text(input.Assignee, 80), input.Priority ?? "", input.Due ?? "", reference));

    private static T Find<T>(IEnumerable<T> list, Func<T, bool> predicate) where T : class =>
        list.FirstOrDefault(predicate) ?? throw new WorkspaceException("Item indisponível. Atualize o quadro.");

    private static void InsertBefore<T>(List<T> list, T item, string? before, Func<T, string> id)
    {
        var position = before is null ? list.Count : list.FindIndex(x => id(x) == before);
        if (position < 0) throw new WorkspaceException("A posição mudou. Atualize o quadro.");
        list.Insert(position, item);
    }
}
