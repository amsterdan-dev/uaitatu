using UaiTatu.Core;
using UaiTatu.Infrastructure;
using YamlDotNet.RepresentationModel;

namespace UaiTatu.Tests;

public sealed class FormatTests
{
    [Fact]
    public void FirstNumberedCardKeepsIndexAndMarkdownAcrossMove()
    {
        const string index = WorkspaceFiles.Registry;
        var files = new Dictionary<string, string> { [index] = WorkspaceFiles.IndexText(Numbering.Create("FIN", [])) };
        FileChanges Save(Command command, string subject)
        {
            var workspace = codec.Read(files);
            Assert.Equal(subject, workspace.Apply(command).Subject);
            var changes = codec.Write(workspace, files);
            foreach (var path in changes.Deletes) Assert.True(files.Remove(path));
            foreach (var (path, contents) in changes.Writes) files[path] = contents;
            return changes;
        }

        var board = Save(new("board.create", Name: "Entregas", Color: "violet", Description: ""), "Criar quadro: Entregas");
        Assert.Equal(4, board.Writes.Count);
        Assert.DoesNotContain("quadros/entregas/aguardando-merge/.gitkeep", board.Writes.Keys);
        Assert.DoesNotContain(index, board.Writes.Keys);
        var id = Guid.NewGuid();
        var source = $"quadros/entregas/a-fazer/{id}.md";
        var created = Save(new("card.create", "entregas", "a-fazer", Title: "Teste", Description: "**Texto**",
            Priority: "none", Tag: "", Due: "", Assignee: "", RequestId: id), "Criar tarefa FIN-1: Teste");
        Assert.Equal(new[] { source, index }, created.Writes.Keys.Order(StringComparer.Ordinal));
        var moved = Save(new("card.move", "entregas", "a-fazer", id.ToString(), Destination: "concluido"),
            "Mover tarefa FIN-1: Teste");
        Assert.Equal(source, Assert.Single(moved.Deletes));
        var destination = Assert.Single(moved.Writes);
        Assert.Equal($"quadros/entregas/concluido/{id}.md", destination.Key);
        Assert.Equal(created.Writes[source], destination.Value);
        var reloaded = codec.Read(files);
        Assert.Equal(1, reloaded.Numbering!.LastNumber);
        Assert.Equal("FIN-1", Assert.Single(reloaded.Boards.Single().Columns.Single(c => c.Id == "concluido").Cards).Reference);
    }

    private const string Board = "quadros/financeiro/quadro.md";
    private const string Task = "quadros/financeiro/fila/contas.md";
    private readonly WorkspaceFiles codec = new();
    private readonly Dictionary<string, string> initial = new()
    {
        [Board] = """
            ---
            schema: 1
            id: financeiro
            name: Financeiro
            color: blue
            outraFerramenta: {ativo: true}
            columns:
              - {id: fila, name: Fila, color: slate, wip: 12}
              - {id: pronto, name: Pronto, color: green}
            ---

            Planejamento.
            """,
        [Task] = """
            ---
            id: contas
            order: 0
            title: Contas
            assignee: ''
            tag: ''
            due: ''
            priority: none
            legado:
              codigo: '0012'
              grupos: [a, b]
            ---

                bloco de código
            """
    };

    [Fact]
    public void EditingMovingAndReorderingKeepUnknownYamlAndRawBody()
    {
        var workspace = codec.Read(initial);
        workspace.Apply(new("column.move", "financeiro", "pronto", Before: "fila"));
        workspace.Apply(new("card.edit", "financeiro", "fila", "contas", Destination: "pronto",
            Title: "Novo", Description: "bloco de código", Priority: "high", Assignee: "", Tag: "", Due: ""));
        var changes = codec.Write(workspace, initial);
        var board = Header(changes.Writes[Board]);
        Assert.Equal("12", board["columns"][1]["wip"].ToString());
        Assert.Equal("true", board["outraFerramenta"]["ativo"].ToString());
        var text = changes.Writes["quadros/financeiro/pronto/contas.md"];
        Assert.Equal("0012", Header(text)["legado"]["codigo"].ToString());
        Assert.Equal("b", Header(text)["legado"]["grupos"][1].ToString());
        Assert.EndsWith("\n\n    bloco de código", text);
        Assert.Contains(Task, changes.Deletes);
        Assert.DoesNotContain("legado", System.Text.Json.JsonSerializer.Serialize(workspace.Boards));
        Assert.Equal("Novo", codec.Read(changes.Writes).Boards[0].Columns[0].Cards[0].Title);
    }

    [Fact]
    public void DuplicatedNumbersAreAmbiguousAndManualMarkdownIsReadable()
    {
        initial[WorkspaceFiles.Registry] = """
            {"schema":2,"prefix":"FIN","lastNumber":42,"numbers":{"financeiro/contas":42,"financeiro/outro":42}}
            """;
        initial["quadros/financeiro/fila/outro.md"] = "# Outra tarefa\n\nUm texto.";
        var workspace = codec.Read(initial);
        Assert.Single(workspace.Numbering!.Conflicts);
        Assert.All(workspace.Boards[0].Columns[0].Cards, c => Assert.Null(c.Reference));
        Assert.Equal("Outra tarefa", workspace.Boards[0].Columns[0].Cards[1].Title);
    }

    [Fact]
    public void InvalidYamlAndInvalidPathsDoNotWrite()
    {
        initial[Task] = "---\nid: errado\n---\n";
        Assert.Throws<WorkspaceException>(() => codec.Read(initial));
        Assert.False(WorkspaceFiles.Managed("quadros/../x/quadro.md"));
        Assert.False(WorkspaceFiles.Managed("quadros/a/../../secrets.md"));
    }

    [Theory]
    [InlineData("""{"schema":2,"prefix":"FIN","numbers":{}}""")]
    [InlineData("""{"schema":2,"prefix":"FIN","lastNumber":321,"lastNumber":0,"numbers":{}}""")]
    [InlineData("""{"schema":2,"prefix":"FIN","lastNumber":321,"LastNumber":0,"numbers":{}}""")]
    [InlineData("""{"schema":2,"prefix":"FIN","lastNumber":321,"numbers":{"a/b":1,"a/b":2}}""")]
    public void IncompleteOrAmbiguousRegistryCannotResetReservations(string json)
    {
        Assert.Throws<WorkspaceException>(() => codec.Read(new Dictionary<string, string>
        {
            [WorkspaceFiles.Registry] = json
        }));
    }

    private static YamlNode Header(string text)
    {
        var yaml = new YamlStream();
        yaml.Load(new StringReader(text.Split("---\n")[1]));
        return yaml.Documents.Single().RootNode;
    }
}
