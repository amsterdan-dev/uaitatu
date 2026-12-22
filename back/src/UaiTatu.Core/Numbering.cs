namespace UaiTatu.Core;

public sealed class Numbering
{
    public string Prefix { get; }
    public int LastNumber { get; private set; }
    public IReadOnlyDictionary<string, int> Numbers => numbers;
    public IReadOnlyList<string> Conflicts => conflicts;
    private readonly Dictionary<string, int> numbers;
    private readonly HashSet<int> duplicated;
    private readonly List<string> conflicts = [];

    public Numbering(string prefix, int lastNumber, Dictionary<string, int> existing)
    {
        if (!Rules.Prefix().IsMatch(prefix) || lastNumber < 0)
            throw new WorkspaceException("Confira a sigla e o contador do workspace.");
        foreach (var (key, number) in existing)
        {
            var parts = key.Split('/');
            if (parts.Length != 2 || parts.Any(x => !Rules.Identifier().IsMatch(x)) || number <= 0 || number > lastNumber)
                throw new WorkspaceException("O índice de tarefas está inconsistente. Confira quadros/workspace.json.");
        }
        Prefix = prefix;
        LastNumber = lastNumber;
        numbers = existing;
        duplicated = existing.Values.GroupBy(n => n).Where(g => g.Count() > 1).Select(g => g.Key).ToHashSet();
        foreach (var number in duplicated)
            conflicts.Add($"Referência repetida {prefix}-{number}. Confira o índice no Git.");
    }

    // Reserve the number even after removing the card. The same file restored from Git keeps its identity.
    public string Assign(string board, string card)
    {
        if (LastNumber == int.MaxValue) throw new WorkspaceException("Limite de numeração atingido.");
        numbers.Add($"{board}/{card}", ++LastNumber);
        return $"{Prefix}-{LastNumber}";
    }

    public string? Lookup(string board, string card)
    {
        if (!numbers.TryGetValue($"{board}/{card}", out var number))
        {
            conflicts.Add($"Cartão sem número em {board}/{card}. Confira o índice no Git.");
            return null;
        }
        return duplicated.Contains(number) ? null : $"{Prefix}-{number}";
    }

    public static Numbering Create(string prefix, IEnumerable<Board> boards)
    {
        var index = new Numbering(prefix, 0, []);
        foreach (var board in boards.OrderBy(x => x.Id, StringComparer.Ordinal))
            foreach (var card in board.Columns.SelectMany(x => x.Cards).Where(c => c.Table is null))
                index.Assign(board.Id, card.Id);
        return index;
    }
}
