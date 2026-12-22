using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed class BoardFeaturesTests
{
    private readonly WorkspaceFiles codec = new();
    private readonly Dictionary<string, string> files = new()
    {
        [WorkspaceFiles.Registry] = WorkspaceFiles.IndexText(Numbering.Create("CAS", []))
    };
    private static readonly BoardFeatures Mixed = BoardFeatures.Original with { Tables = true };
    private static CardTable Expenses() => new([new("Item", "text", false), new("Valor", "money", true),
        new("Pago", "check", false)], [["Café & pão", "19.90", "true"], ["Feira", "20", "false"]]);
    private static Command Add(CardTable? table = null) => new("card.create", "casa", "a-fazer", Title: "Feira",
        Description: "Notas", Priority: "high", Tag: "Casa", Due: "2026-12-22", Assignee: "Ana",
        RequestId: Guid.NewGuid(), Table: table);

    private Board Save(Command command)
    {
        var workspace = codec.Read(files);
        var id = workspace.Apply(command).Board;
        var changes = codec.Write(workspace, files);
        foreach (var path in changes.Deletes) Assert.True(files.Remove(path));
        foreach (var (path, contents) in changes.Writes) files[path] = contents;
        var saved = codec.Read(files);
        Assert.Empty(saved.Numbering!.Conflicts);
        Assert.True(codec.Write(saved, files).Empty);
        return saved.Boards.Single(b => b.Id == id);
    }

    [Fact]
    public void ConfigurationProtectsExistingValuesAndControlsCreation()
    {
        var board = Save(new("board.create", Name: "Casa", Color: "pink", Description: ""));
        Assert.Equal(BoardFeatures.Initial, board.Features);
        Assert.Equal(["a-fazer", "em-andamento", "concluido"], board.Columns.Select(c => c.Id));
        Assert.Throws<WorkspaceException>(() => codec.Read(files).Apply(Add(Expenses())));
        Assert.Throws<WorkspaceException>(() => codec.Read(files).Apply(new("board.configure", "casa",
            Features: Mixed with { Tasks = false, Tables = false })));
        Save(new("board.configure", "casa", Features: Mixed));
        var original = Save(Add()).Columns[0].Cards.Single();
        Save(new("board.configure", "casa", Features: new(false, true, false, false, false, false, false, false, true)));
        Assert.Throws<WorkspaceException>(() => codec.Read(files).Apply(Add()));
        var renamed = Save(new("card.edit", "casa", "a-fazer", original.Id, Destination: "a-fazer",
            Title: "Lista", Priority: "none")).Columns[0].Cards.Single();
        Assert.Equal(original with { Title = "Lista" }, renamed);
        var ws = codec.Read(files);
        Automation.Apply(ws, original.Reference!, new("branch", "bia", true, true), [], new string('a', 40));
        Assert.True(codec.Write(ws, files).Empty);
        var command = Add(Expenses());
        var table = Save(command).Columns[0].Cards.Last();
        Assert.True(codec.Read(files).IsReplay(command));
        Assert.Null(table.Reference);
        Assert.Equal("Café & pão", table.Table!.Rows[0][0]);
        Assert.Single(Numbering.Create("CAS", [codec.Read(files).Boards.Single()]).Numbers);
        Save(new("board.configure", "casa", Features: BoardFeatures.Original));
        var edit = new Command("card.edit", "casa", "a-fazer", table.Id, Title: "Gastos", Destination: "concluido");
        Assert.Throws<WorkspaceException>(() => codec.Read(files).Apply(edit));
        Assert.Equal("19.90", Save(edit with { Table = Expenses() }).Columns.Last().Cards.Single().Table!.Rows[0][1]);
    }

    [Fact]
    public void CopyHasIndependentSettingsCardsAndNumbersAndNoWorkflowHistory()
    {
        Save(new("board.create", Name: "Casa", Color: "pink", Description: "Contas"));
        Save(new("board.configure", "casa", Features: Mixed));
        Save(Add());
        var source = Save(Add(Expenses()));
        var originals = files.Where(p => p.Key.StartsWith("quadros/casa/", StringComparison.Ordinal)).ToArray();
        var copy = new Command("board.copy", "casa", Name: "Casa", IncludeCards: false);
        var empty = Save(copy);
        Assert.NotEqual(source.Id, empty.Id);
        Assert.Equal(source.Features, empty.Features);
        Assert.Equal(source.Description, empty.Description);
        Assert.Equal(source.Columns.Select(c => c.Id), empty.Columns.Select(c => c.Id));
        Assert.All(empty.Columns, c => Assert.Empty(c.Cards));
        var full = Save(copy with { IncludeCards = true });
        var cards = full.Columns[0].Cards;
        Assert.Equal(2, cards.Count);
        Assert.Equal("CAS-2", cards[0].Reference);
        Assert.Null(cards[1].Reference);
        Assert.Equal("19.90", cards[1].Table!.Rows[0][1]);
        Assert.Empty(cards.Select(c => c.Id).Intersect(source.Columns[0].Cards.Select(c => c.Id)));
        var changed = Expenses();
        changed.Rows[0][1] = "99";
        Save(new("card.edit", full.Id, "a-fazer", cards[1].Id, Title: "Cópia", Destination: "a-fazer", Table: changed));
        Assert.All(originals, pair => Assert.Equal(pair.Value, files[pair.Key]));
        var ws = codec.Read(files);
        var flow = ws.Boards.Single(b => b.Id == "casa").Flow;
        flow.Notices["CAS-1"] = "Aviso";
        flow.Rules = flow.Rules with { ProtectMove = ["concluido"] };
        var id = ws.Apply(copy with { IncludeCards = true }).Board;
        var second = ws.Boards.Single(b => b.Id == id);
        Assert.Empty(second.Flow.Notices);
        Assert.Equal(flow.Rules.ProtectMove, second.Flow.Rules.ProtectMove);
        Assert.NotSame(flow.Rules.ProtectMove, second.Flow.Rules.ProtectMove);
    }

    [Fact]
    public void LegacyBoardsKeepAllTaskControlsAndRejectInvalidTables()
    {
        files["quadros/casa/a-fazer/.gitkeep"] = "";
        Assert.Equal(BoardFeatures.Original, codec.Read(files).Boards.Single().Features);
        Save(new("board.configure", "casa", Features: Mixed));
        foreach (var invalid in new CardTable[] {
            new([], []), new([new("A", "number", true)], []), new([new("A", "unknown", false)], []),
            new([new("A", "text", false), new("a ", "text", false)], []),
            new([new("A", "money", true), new("B", "money", true)], []),
            new([new("A", "date", false)], [["2026-02-30"]]), new([new("A", "check", false)], [["sim"]]),
            new([new("A", "money", true)], [["1.234"]]), new([new("A", "number", false)], [["1e3"]]),
            new([new("A", "text", false)], [["a","b"]]), new([new("A", "text", false)], new string[101][])
        }) Assert.Throws<WorkspaceException>(() => codec.Read(files).Apply(Add(invalid)));
    }
}
