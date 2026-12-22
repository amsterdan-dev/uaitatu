using System.Globalization;
using System.Text.Json.Serialization;

namespace UaiTatu.Core;

// A feature switch never erases existing values or makes a card inaccessible.
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record BoardFeatures(bool Tasks, bool Tables, bool Description, bool Assignee,
    bool Priority, bool Due, bool Tag, bool Advanced, bool Totals)
{
    public static BoardFeatures Original { get; } = new(true, false, true, true, true, true, true, true, true);
    public static BoardFeatures Initial { get; } = new(true, false, true, true, false, true, false, false, true);

    public BoardFeatures Validate() => Tasks || Tables ? this :
        throw new WorkspaceException("Ative tarefas, tabelas ou as duas opções.");
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record TableField(string Name, string Type, bool Sum);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record CardTable(TableField[] Fields, string[][] Rows)
{
    public CardTable Copy() => new([..Fields], Rows.Select(row => row.ToArray()).ToArray());

    public bool SameValues(CardTable? other) => other != null && Fields.SequenceEqual(other.Fields) &&
        Rows.Length == other.Rows.Length && Rows.Zip(other.Rows).All(pair => pair.First.SequenceEqual(pair.Second));

    public void Validate()
    {
        if (Fields is not { Length: >= 1 and <= 8 } || Rows is not { Length: <= 100 })
            throw new WorkspaceException("Use de 1 a 8 campos e até 100 linhas por tabela.");
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var field in Fields)
        {
            if (field is null || !names.Add(Rules.Text(field.Name, 40, true).Trim()) ||
                field.Type is not ("text" or "number" or "money" or "date" or "check") ||
                field.Sum && field.Type != "money")
                throw new WorkspaceException("Confira os nomes, os tipos e a soma dos campos da tabela.");
        }
        if (Fields.Count(f => f.Sum) > 1) throw new WorkspaceException("Escolha um único campo em reais para o total.");

        var length = 0;
        foreach (var row in Rows)
        {
            if (row == null || row.Length != Fields.Length) throw new WorkspaceException("Linha de tabela incompleta.");
            for (var i = 0; i < row.Length; i++)
            {
                var value = Rules.Text(row[i], 240);
                length += value.Length;
                if (length > 18000) throw new WorkspaceException("Reduza o conteúdo da tabela a 18.000 caracteres.");
                if (value.Length == 0) continue;
                var valid = Fields[i].Type switch
                {
                    "check" => value is "true" or "false",
                    "date" => DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _),
                    "money" => Numeric(value, 2),
                    "number" => Numeric(value, 6),
                    _ => true
                };
                if (!valid) throw new WorkspaceException("Confira o valor e o tipo de cada célula da tabela.");
            }
        }
    }

    private static bool Numeric(string value, int scale)
    {
        var parts = value.TrimStart('-').Split('.');
        return !value.StartsWith("--", StringComparison.Ordinal) && parts.Length <= 2 &&
            parts[0].Length is >= 1 and <= 9 && parts.All(p => p.Length > 0 && p.All(char.IsAsciiDigit)) &&
            (parts.Length == 1 || parts[1].Length <= scale);
    }
}
