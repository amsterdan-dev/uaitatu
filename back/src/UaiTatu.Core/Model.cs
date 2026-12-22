using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace UaiTatu.Core;

public sealed class WorkspaceException(string message) : Exception(message);

public sealed record Card(string Id, int Order, string Title, string Description, string Tag,
    string Assignee, string Priority, string Due, string? Reference = null, CardTable? Table = null);
public sealed record Column(string Id, string Name, string Color, List<Card> Cards);
public sealed record Board(string Id, string Name, string Color, string Description, List<Column> Columns)
{
    public Workflow Flow { get; init; } = new();
    public BoardFeatures Features { get; init; } = BoardFeatures.Original;
    public int Schema => 1;

    public static List<Column> DefaultColumns() =>
    [
        new("backlog", "Backlog", "slate", []),
        new("a-fazer", "A fazer", "violet", []),
        new("em-andamento", "Em andamento", "blue", []),
        new("em-revisao", "Em revisão", "amber", []),
        new("aguardando-merge", "Aguardando merge", "pink", []),
        new("concluido", "Concluído", "green", [])
    ];
}

public sealed record Source(string Type, string Name, string Branch, string? Url = null);
public sealed record Commit(string Hash, DateTimeOffset Date, string Subject);
public sealed record Snapshot(string Revision, List<Board> Boards, IReadOnlyList<Commit> Commits,
    Source Source, string? Prefix, IReadOnlyList<string> Conflicts);
public sealed record ChangeRequest(string Revision, Command Command);
public sealed record ChangeResult(Snapshot State, string? Board = null, string? Error = null);
public sealed record Command(string Type, string? Board = null, string? Column = null,
    string? Card = null, string? Name = null, string? Color = null, string? Title = null,
    string? Description = null, string? Tag = null, string? Assignee = null,
    string? Priority = null, string? Due = null, string? Destination = null,
    string? Before = null, int? Delta = null, Guid? RequestId = null, AutomationRules? Automation = null,
    string[]? Dependencies = null, string? Reason = null, string? Original = null,
    BoardFeatures? Features = null, bool? IncludeCards = null, CardTable? Table = null);

public static partial class Rules
{
    [GeneratedRegex(@"\A[a-z0-9][a-z0-9-]{0,63}\z")]
    public static partial Regex Identifier();

    [GeneratedRegex(@"\A[a-f0-9]{40}\z")]
    public static partial Regex Revision();

    [GeneratedRegex(@"\A[A-Z][A-Z0-9]{1,11}\z")]
    public static partial Regex Prefix();

    public static string Id(string? value) => value != null && Identifier().IsMatch(value)
        ? value : throw new WorkspaceException("Identificador inválido.");

    public static string Text(string? value, int limit, bool required = false)
    {
        if (value is null || value.Length > limit || (required && string.IsNullOrWhiteSpace(value)) || value.Contains('\0'))
            throw new WorkspaceException("Confira o preenchimento e o tamanho dos campos.");
        return value;
    }

    public static string Name(string? name) => Text(name?.Trim(), 100, true);

    public static string Color(string? color) => color is "violet" or "blue" or "green" or "amber" or "pink" or "slate"
        ? color : throw new WorkspaceException("Cor inválida.");

    public static Card Validate(Card card)
    {
        Id(card.Id);
        card.Table?.Validate();
        if (card.Order < 0 || card.Priority is not ("none" or "low" or "medium" or "high")
            || (card.Due != "" && !DateOnly.TryParseExact(card.Due, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _)))
            throw new WorkspaceException("Confira a ordem, a prioridade e a data da tarefa.");
        return card with {
            Title = Name(card.Title), Description = Text(card.Description, 30000),
            Assignee = Text(card.Assignee?.Trim(), 80), Tag = Text(card.Tag?.Trim(), 32)
        };
    }

    public static string UniqueId(string name, IEnumerable<string> taken)
    {
        var ascii = new string(name.Normalize(NormalizationForm.FormD).Where(c =>
            CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
        var slug = Regex.Replace(ascii.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
        slug = slug.Length == 0 ? "item" : slug[..Math.Min(45, slug.Length)].TrimEnd('-');
        return taken.Contains(slug) ? $"{slug}-{Guid.NewGuid().ToString("N")[..8]}" : slug;
    }
}
