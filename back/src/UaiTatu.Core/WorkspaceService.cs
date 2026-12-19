namespace UaiTatu.Core;

public sealed record RepositoryState(string Revision, Source Source, IReadOnlyList<Commit> Commits,
    IReadOnlyDictionary<string, string> Files);
public sealed record FileChanges(Dictionary<string, string> Writes, List<string> Deletes)
{
    public bool Empty => Writes.Count == 0 && Deletes.Count == 0;
}

public interface IWorkspaceRepository
{
    Task<RepositoryState> ReadAsync(CancellationToken cancellationToken);
    // Compare and swap. A false result means the expected revision lost the race.
    Task<bool> TryCommitAsync(string revision, string subject, FileChanges changes, CancellationToken cancellationToken);
}

public interface IRevisionReader
{
    Task<string> MarkdownAsync(ClosedCard closed, string board, CancellationToken ct);
}

public interface IWorkspaceCodec
{
    Workspace Read(IReadOnlyDictionary<string, string> files);
    FileChanges Write(Workspace workspace, IReadOnlyDictionary<string, string> previous);
}

public sealed class WorkspaceService(IWorkspaceRepository repository, IWorkspaceCodec codec)
{
    public async Task<Snapshot> LoadAsync(CancellationToken ct)
    {
        var state = await repository.ReadAsync(ct);
        return codec.Read(state.Files).Snapshot(state);
    }

    public async Task<ChangeResult> SaveAsync(ChangeRequest input, CancellationToken ct)
    {
        if (input.Command is null || input.Revision is null || !Rules.Revision().IsMatch(input.Revision))
            throw new WorkspaceException("Comando ou revisão inválida.");

        for (var attempt = 0; attempt < 4; attempt++)
        {
            var state = await repository.ReadAsync(ct);
            var workspace = codec.Read(state.Files);
            // Only independent, uniquely identified creations can be retried without overwriting edits.
            if (workspace.IsReplay(input.Command))
                return new(workspace.Snapshot(state), input.Command.Board);
            if (input.Revision != state.Revision && input.Command.Type != "card.create")
                return new(workspace.Snapshot(state), Error: "O repositório mudou desde a última leitura. Confira o quadro atualizado e tente de novo.");

            string? board;
            string subject;
            if (input.Command.Type == "card.reopen")
            {
                var selected = workspace.Boards.Find(b => b.Id == input.Command.Board);
                var closed = selected?.Flow.Closed.Find(c => c.Id == input.Command.Card);
                if (selected == null || closed == null || repository is not IRevisionReader reader)
                    throw new WorkspaceException("Confira o histórico da tarefa encerrada.");
                var markdown = await reader.MarkdownAsync(closed, selected.Id, ct);
                var path = $"quadros/{selected.Id}/{closed.Column}/{closed.Id}.md";
                var files = new Dictionary<string,string> { [path] = markdown,
                    ["quadros/workspace.json"] = state.Files["quadros/workspace.json"] };
                var original = codec.Read(files).Active().Single().Card;
                workspace.Reopen(selected, closed, input.Command.Destination, original, markdown);
                board = selected.Id;
                subject = $"Reabrir {closed.Reference}";
            }
            else (board, subject) = workspace.Apply(input.Command, state.Revision);
            var changes = codec.Write(workspace, state.Files);
            if (changes.Empty) return new(workspace.Snapshot(state), board);

            var headline = subject.Replace('\r', ' ').Replace('\n', ' ');
            if (await repository.TryCommitAsync(state.Revision, headline, changes, ct))
                return new(await LoadAsync(ct), board);
            if (input.Command.Type != "card.create") break;
        }
        return new(await LoadAsync(ct), Error: "Outra alteração chegou primeiro. Confira o quadro atualizado.");
    }
}
