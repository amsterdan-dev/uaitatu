using System.Diagnostics;
using System.Text.Json;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed class WorkspaceTests : IDisposable
{
    private readonly DirectoryInfo temp = Directory.CreateTempSubdirectory("uaitatu-test-");
    private readonly WorkspaceFiles files = new();
    private readonly LocalGitRepository git;
    private readonly WorkspaceService service;
    private static CancellationToken Ct => CancellationToken.None;

    public WorkspaceTests()
    {
        git = new(temp.FullName, files);
        service = new(git, files);
    }

    public void Dispose() => temp.Delete(true);

    private static Command NewCard(string board, Guid id) => new("card.create", board, "backlog",
        Title: "Prova de criação", Description: "Olá, **Git**!", Priority: "medium", Assignee: "", Tag: "", Due: "", RequestId: id);

    private static IEnumerable<Card> Cards(Snapshot state) => state.Boards.SelectMany(b => b.Columns).SelectMany(c => c.Cards);

    [Fact]
    public async Task ConcurrentCreationsAndReplaySurviveMirrorRestore()
    {
        var start = await service.LoadAsync(Ct);
        var first = new ChangeRequest(start.Revision, NewCard("infraestrutura", Guid.NewGuid()));
        var second = new ChangeRequest(start.Revision, NewCard("operacoes", Guid.NewGuid()));
        var results = await Task.WhenAll(service.SaveAsync(first, Ct), service.SaveAsync(second, Ct));
        Assert.All(results, r => Assert.Null(r.Error));
        var saved = await service.LoadAsync(Ct);
        Assert.Equal(3, saved.Commits.Count);
        Assert.Equal(12, Cards(saved).Select(c => c.Reference).Distinct().Count());
        Assert.Equal(saved.Revision, (await service.SaveAsync(first, Ct)).State.Revision);

        var original = Cards(saved).Single(c => c.Id == first.Command.RequestId.ToString());
        var deleted = await service.SaveAsync(new(saved.Revision, new("card.delete", "infraestrutura", "backlog", original.Id)), Ct);
        Assert.Equal(deleted.State.Revision, (await service.SaveAsync(first, Ct)).State.Revision);
        var destination = Path.Combine(temp.FullName, "restored");
        var mirror = Path.Combine(destination, "repo.git");
        await RunGit("clone", "--mirror", "--no-local", Path.Combine(temp.FullName, "repo.git"), mirror);
        await RunGit("--git-dir", mirror, "fsck", "--full");
        var restored = new LocalGitRepository(destination, files);
        var copy = new WorkspaceService(restored, files);
        Assert.Equal(deleted.State.Revision, (await copy.LoadAsync(Ct)).Revision);
        var next = await copy.SaveAsync(new(deleted.State.Revision, NewCard("operacoes", Guid.NewGuid())), Ct);
        Assert.Contains(Cards(next.State), c => c.Reference == "UAI-13");
        var path = $"quadros/infraestrutura/backlog/{original.Id}.md";
        var oldBlob = await RunGit("--git-dir", mirror, "show", saved.Revision + ":" + path);
        Assert.True(await restored.TryCommitAsync(next.State.Revision, "Restaurar cartão", new(new() { [path] = oldBlob }, []), Ct));
        Assert.Contains(Cards(await copy.LoadAsync(Ct)), c => c.Id == original.Id && c.Reference == original.Reference);
    }

    [Fact]
    public async Task BetaMirrorKeepsHistoryExtensionsAndNextNumberWithoutOrigin()
    {
        const string registry = WorkspaceFiles.Registry;
        const string card = "quadros/infraestrutura/a-fazer/verificar-backup.md";
        const string moved = "quadros/infraestrutura/concluido/verificar-backup.md";
        const string attachment = "anexos/prova.txt";
        var repo = Path.Combine(temp.FullName, "repo.git");
        await RunGit("init", "--bare", "-b", "main", repo);
        var seed = BetaFiles(card, attachment);
        Assert.True(await git.TryCommitAsync(new string('0', 40), "Preparar FIN", new(seed, []), Ct));
        var initial = await service.LoadAsync(Ct);
        await RunGit("--git-dir", repo, "tag", "antes", initial.Revision);
        await RunGit("--git-dir", repo, "branch", "arquivo", initial.Revision);
        var move = await service.SaveAsync(new(initial.Revision,
            new("card.move", "infraestrutura", "a-fazer", "verificar-backup", Destination: "concluido")), Ct);
        Assert.Null(move.Error);
        var requests = new[] { "infraestrutura", "compras" }.Select(board =>
            new ChangeRequest(move.State.Revision, NewCard(board, Guid.NewGuid()))).ToArray();
        var results = await Task.WhenAll(requests.Select(r => service.SaveAsync(r, Ct)));
        Assert.All(results, result => Assert.Null(result.Error));
        var saved = await service.LoadAsync(Ct);
        Assert.Equal(4, saved.Commits.Count);
        Assert.Empty(saved.Conflicts);
        await VerifyCreationCommits(repo, saved, requests);

        var backup = Path.Combine(temp.FullName, "backup.git");
        await RunGit("clone", "--mirror", "--no-local", repo, backup);
        Directory.Move(repo, repo + ".offline");
        var destination = Path.Combine(temp.FullName, "destino");
        var mirror = Path.Combine(destination, "repo.git");
        await RunGit("clone", "--mirror", "--no-local", backup, mirror);
        await RunGit("--git-dir", mirror, "fsck", "--full");
        foreach (var name in new[] { "refs/heads/arquivo", "refs/tags/antes" })
            Assert.Equal(initial.Revision, (await RunGit("--git-dir", mirror, "rev-parse", name)).Trim());
        Assert.Equal(seed[card], await RunGit("--git-dir", mirror, "show", "antes:" + card));
        Assert.Equal(seed[card], await RunGit("--git-dir", mirror, "show", "main:" + moved));
        var restored = new LocalGitRepository(destination, files);
        var copy = new WorkspaceService(restored, files);
        var recovered = await copy.LoadAsync(Ct);
        Assert.Equal(saved.Revision, recovered.Revision);
        Assert.Equal(saved.Commits.ToArray(), recovered.Commits.ToArray());
        Assert.Contains(Cards(recovered), c => c.Id == "verificar-backup" && c.Reference == "FIN-321");
        foreach (var request in requests)
            Assert.Equal(saved.Revision, (await copy.SaveAsync(request, Ct)).State.Revision);
        var next = await copy.SaveAsync(new(saved.Revision, NewCard("compras", Guid.NewGuid())), Ct);
        Assert.Null(next.Error);
        Assert.Contains(Cards(next.State), c => c.Reference == "FIN-324");
        Assert.Equal(seed[attachment], await RunGit("--git-dir", mirror, "show", "main:" + attachment));
        using var index = JsonDocument.Parse((await restored.ReadAsync(Ct)).Files[registry]);
        var extra = index.RootElement.GetProperty("externo");
        Assert.Equal("0012", extra.GetProperty("codigo").GetString());
        Assert.Equal("b", extra.GetProperty("grupos")[1].GetString());
        Assert.Equal(saved.Revision, (await RunGit("--git-dir", backup, "rev-parse", "main")).Trim());
    }

    [Fact]
    public async Task BundleRestoresClosedLegacyCardWithoutAccessToOrigin()
    {
        const string card = "quadros/infraestrutura/a-fazer/verificar-backup.md";
        var repo = Path.Combine(temp.FullName, "repo.git");
        await RunGit("init", "--bare", "-b", "main", repo);
        var seed = BetaFiles(card, "anexos/prova.txt");
        seed.Remove(WorkspaceFiles.Registry);
        Assert.True(await git.TryCommitAsync(new string('0', 40), "Legado", new(seed, []), Ct));
        var migration = new Migration(git, files);
        var preview = await migration.PreviewAsync("FIN", Ct);
        await migration.ApproveAsync("FIN", preview.Digest, Ct);
        var numbered = await service.LoadAsync(Ct);
        var closed = await service.SaveAsync(new(numbered.Revision,
            new("card.close", "infraestrutura", "a-fazer", "verificar-backup", Reason: "completed")), Ct);
        Assert.Null(closed.Error);
        var archive = Path.Combine(temp.FullName, "workspace.bundle");
        var bytes = await GitBundleBackup.BuildAsync(temp.FullName, repo, new("main", closed.State.Revision, false), null, Ct);
        Assert.NotNull(bytes);
        await File.WriteAllBytesAsync(archive, bytes);
        Directory.Move(repo, repo + ".offline");
        var destination = Path.Combine(temp.FullName, "recuperado");
        var mirror = Path.Combine(destination, "repo.git");
        await RunGit("clone", "--mirror", archive, mirror);
        var copy = new WorkspaceService(new LocalGitRepository(destination, files), files);
        var restored = await copy.LoadAsync(Ct);
        Assert.Equal(closed.State.Revision, restored.Revision);
        Assert.DoesNotContain(Cards(restored), c => c.Id == "verificar-backup");
        var opened = await copy.SaveAsync(new(restored.Revision,
            new("card.reopen", "infraestrutura", Card: "verificar-backup", Destination: "a-fazer")), Ct);
        Assert.Null(opened.Error);
        Assert.Equal("FIN-1", Cards(opened.State).Single(c => c.Id == "verificar-backup").Reference);
        Assert.Equal(seed[card], await RunGit("--git-dir", mirror, "show", "main:" + card));
        Assert.Equal(closed.State.Revision, (await RunGit("--git-dir", repo + ".offline", "rev-parse", "main")).Trim());
    }

    internal static Dictionary<string, string> BetaFiles(string card, string attachment)
    {
        return new Dictionary<string, string>
        {
            [WorkspaceFiles.Registry] = """
                {"schema":2,"prefix":"FIN","LastNumber":321,"numbers":{"infraestrutura/verificar-backup":321},
                 "externo":{"codigo":"0012","grupos":["a","b"]}}
                """,
            ["quadros/infraestrutura/quadro.md"] = """
                ---
                schema: 1
                id: infraestrutura
                name: Infraestrutura
                color: blue
                columns:
                  - {id: backlog, name: Backlog, color: slate}
                  - {id: a-fazer, name: A fazer, color: amber}
                  - {id: concluido, name: Concluído, color: green}
                ---

                Rotinas da equipe de infraestrutura.
                """,
            [card] = """
                ---
                id: verificar-backup
                order: 0
                title: Verificar o backup
                assignee: ''
                tag: infraestrutura
                priority: high
                due: '2026-12-21'
                legado: {codigo: '0012'}
                ---

                Restaurar a cópia e comparar o histórico.
                """,
            ["quadros/infraestrutura/concluido/.gitkeep"] = "",
            ["quadros/infraestrutura/backlog/.gitkeep"] = "",
            ["quadros/compras/backlog/.gitkeep"] = "",
            [attachment] = "Comprovante fictício."
        };
    }

    private static async Task VerifyCreationCommits(string repo, Snapshot saved, ChangeRequest[] requests)
    {
        foreach (var (commit, number) in saved.Commits.Take(2).Zip(new[] { 323, 322 }))
        {
            var changed = await RunGit("--git-dir", repo, "diff-tree", "--no-commit-id", "--name-only", "-r", commit.Hash);
            var card = Cards(saved).Single(c => c.Reference == $"FIN-{number}");
            var request = requests.Single(r => r.Command.RequestId.ToString() == card.Id);
            var key = $"{request.Command.Board}/{request.Command.RequestId}";
            Assert.Equal(new[] { $"quadros/{request.Command.Board}/backlog/{request.Command.RequestId}.md", WorkspaceFiles.Registry },
                changed.Split('\n', StringSplitOptions.RemoveEmptyEntries));
            using var doc = JsonDocument.Parse(await RunGit("--git-dir", repo, "show", commit.Hash + ":" + WorkspaceFiles.Registry));
            Assert.Equal(number, doc.RootElement.GetProperty("LastNumber").GetInt32());
            Assert.Equal(number, doc.RootElement.GetProperty("numbers").GetProperty(key).GetInt32());
        }
    }

    [Fact]
    public async Task FailedMigrationAndRevertKeepLaterEdits()
    {
        var start = await git.ReadAsync(Ct);
        Assert.True(await git.TryCommitAsync(start.Revision, "Formato anterior", new([], [WorkspaceFiles.Registry]), Ct));
        var migration = new Migration(git, files);
        var plan = await migration.PreviewAsync("FIN", Ct);
        var repo = Path.Combine(temp.FullName, "repo.git");
        var branchLock = Path.Combine(repo, "refs/heads/main.lock");
        await File.WriteAllTextAsync(branchLock, "");
        await Assert.ThrowsAsync<WorkspaceException>(() => migration.ApproveAsync("FIN", plan.Digest, Ct));
        File.Delete(branchLock);
        Assert.Equal(plan.Revision, (await git.ReadAsync(Ct)).Revision);
        Assert.Null((await service.LoadAsync(Ct)).Prefix);
        await migration.ApproveAsync("FIN", plan.Digest, Ct);
        var converted = await service.LoadAsync(Ct);
        var edited = await service.SaveAsync(new(converted.Revision,
            new("board.edit", "operacoes", Name: "Depois", Color: "blue", Description: "Manter esta edição.")), Ct);
        Assert.Null(edited.Error);
        var work = Path.Combine(temp.FullName, "recuperacao");
        await RunGit("clone", "--no-local", repo, work);
        await RunGit("-C", work, "-c", "user.name=Teste", "-c", "user.email=teste@example.org",
            "revert", "--no-edit", converted.Revision);
        await RunGit("-C", work, "push", "origin", "main");
        var recovered = await service.LoadAsync(Ct);
        Assert.Null(recovered.Prefix);
        Assert.Equal(edited.State.Revision, recovered.Commits[1].Hash);
        Assert.Contains(recovered.Boards, b => b.Id == "operacoes" && b.Description == "Manter esta edição.");
        Assert.Equal(Cards(converted).Select(c => c.Id), Cards(recovered).Select(c => c.Id));
    }

    [Fact]
    public async Task StaleMoveKeepsPreviousRevision()
    {
        var before = await service.LoadAsync(Ct);
        var moved = await service.SaveAsync(new(before.Revision,
            new("card.move", "infraestrutura", "a-fazer", "backups", Destination: "em-andamento")), Ct);
        var rejected = await service.SaveAsync(new(before.Revision,
            new("card.move", "infraestrutura", "a-fazer", "vpn", Destination: "concluido")), Ct);

        Assert.NotNull(rejected.Error);
        Assert.Equal(moved.State.Revision, rejected.State.Revision);
        var current = await git.ReadAsync(Ct);
        Assert.Equal(2, current.Commits.Count);
        Assert.Contains("quadros/infraestrutura/em-andamento/backups.md", current.Files.Keys);
        Assert.DoesNotContain("quadros/infraestrutura/a-fazer/backups.md", current.Files.Keys);
        Assert.Contains("quadros/infraestrutura/a-fazer/vpn.md", current.Files.Keys);
    }

    [Fact]
    public async Task MigrationRequiresExactPreviewAndPreservesOriginalFiles()
    {
        var before = await git.ReadAsync(Ct);
        Assert.True(await git.TryCommitAsync(before.Revision, "Preparar dados antigos", new([], [WorkspaceFiles.Registry]), Ct));
        var migration = new Migration(git, files);
        var preview = await migration.PreviewAsync("FIN", Ct);
        var old = await service.LoadAsync(Ct);
        Assert.Null(old.Prefix);
        Assert.Equal(preview.Revision, old.Revision);
        await Assert.ThrowsAsync<WorkspaceException>(() => migration.ApproveAsync("OPS", preview.Digest, Ct));
        await service.SaveAsync(new(old.Revision, new("board.edit", "operacoes", Name: "Operação", Color: "blue", Description: "")), Ct);
        await Assert.ThrowsAsync<WorkspaceException>(() => migration.ApproveAsync("FIN", preview.Digest, Ct));
        var final = await migration.PreviewAsync("FIN", Ct);
        var original = await git.ReadAsync(Ct);
        await migration.ApproveAsync("FIN", final.Digest, Ct);
        var converted = await git.ReadAsync(Ct);
        Assert.Equal(original.Commits.Count + 1, converted.Commits.Count);
        Assert.Equal(final.Contents, converted.Files[WorkspaceFiles.Registry]);
        Assert.All(original.Files, item => Assert.Equal(item.Value, converted.Files[item.Key]));
        Assert.Equal("FIN", (await service.LoadAsync(Ct)).Prefix);
        await Assert.ThrowsAsync<WorkspaceException>(() => migration.ApproveAsync("FIN", final.Digest, Ct));
    }

    [Fact]
    public async Task RevertingCodeKeepsBothTasksClosedUntilOneIsReopened()
    {
        var code = Directory.CreateDirectory(Path.Combine(temp.FullName, "codigo")).FullName;
        Task<string> Git(params string[] args) => RunGit(["-C", code, "-c", "user.name=Teste",
            "-c", "user.email=teste@example.org", ..args]);
        await Git("init", "-b", "main");
        await Git("commit", "--allow-empty", "-m", "Início");
        var tree = await Git("rev-parse", "HEAD^{tree}");
        await Git("switch", "-c", "codex/entrega");
        await File.WriteAllTextAsync(Path.Combine(code, "treino.txt"), "Exemplo", Ct);
        await Git("add", "treino.txt");
        await Git("commit", "-m", "Entrega");
        await Git("switch", "main");
        await Git("merge", "--no-ff", "codex/entrega", "-m", "Integrar");
        Assert.NotEqual(tree, await Git("rev-parse", "HEAD^{tree}"));

        var initial = await service.LoadAsync(Ct);
        var board = await service.SaveAsync(new(initial.Revision, new("board.create",
            Name:"Reversao", Color:"blue", Description:"")), Ct);
        Assert.Null(board.Error);
        var id = board.Board!;
        var enabled = await service.SaveAsync(new(board.State.Revision,
            new("board.configure", id, Features: BoardFeatures.Original)), Ct);
        var first = await service.SaveAsync(new(enabled.State.Revision, NewCard(id, Guid.NewGuid()) with { Column = "a-fazer" }), Ct);
        var second = await service.SaveAsync(new(first.State.Revision, NewCard(id, Guid.NewGuid()) with { Column = "a-fazer" }), Ct);
        var before = await git.ReadAsync(Ct);
        var ws = files.Read(before.Files);
        var tasks = ws.Active().Where(t => t.Board.Id == id).Select(t => t.Card).ToArray();
        Assert.Equal(2, tasks.Length);
        var merge = new DevelopmentEvent("merged", "ana", true, true, Checked:true,
            Target:"main", TargetAllowed:true, HistoryConfirmed:true, Merge:"81/5");
        foreach (var task in tasks)
            Automation.Apply(ws, task.Reference!, merge, [], before.Revision);
        Assert.True(await git.TryCommitAsync(second.State.Revision, "Concluir as duas", files.Write(ws, before.Files), Ct));
        var closed = await service.LoadAsync(Ct);
        var records = closed.Boards.Single(b => b.Id == id).Flow.Closed;
        Assert.Equal(tasks.Select(t => t.Reference), records.Select(r => r.Reference));
        Assert.All(records, r => Assert.Equal(("completed", before.Revision), (r.Reason, r.Revision)));

        await Git("revert", "--no-edit", "-m", "1", "HEAD");
        Assert.Equal(tree, await Git("rev-parse", "HEAD^{tree}"));
        var reverted = await service.LoadAsync(Ct);
        Assert.Equal(closed.Revision, reverted.Revision);
        Assert.Equal(records, reverted.Boards.Single(b => b.Id == id).Flow.Closed);
        var reopen = new ChangeRequest(closed.Revision, new("card.reopen", id, Card:tasks[0].Id, Destination:"em-andamento"));
        var result = await service.SaveAsync(reopen, Ct);
        Assert.Null(result.Error);
        Assert.NotNull((await service.SaveAsync(reopen, Ct)).Error);
        var after = await git.ReadAsync(Ct);
        Assert.Equal(result.State.Revision, after.Revision);
        Assert.Equal(before.Files[WorkspaceFiles.Registry], after.Files[WorkspaceFiles.Registry]);
        Assert.Equal(before.Files[$"quadros/{id}/a-fazer/{tasks[0].Id}.md"],
            after.Files[$"quadros/{id}/em-andamento/{tasks[0].Id}.md"]);
        var restored = files.Read(after.Files);
        foreach (var task in tasks)
            Automation.Apply(restored, task.Reference!, merge, [], after.Revision);
        Assert.True(files.Write(restored, after.Files).Empty);
        var active = Assert.Single(restored.Active(), t => t.Board.Id == id);
        Assert.Equal(tasks[0], active.Card);
        Assert.Equal(records[1], Assert.Single(active.Board.Flow.Closed));
        Assert.Empty(active.Board.Flow.Notices);
        Assert.Equal(2, active.Board.Flow.Processed.Count);
    }

    internal static async Task<string> RunGit(params string[] args)
    {
        var start = new ProcessStartInfo("git") { RedirectStandardOutput = true, UseShellExecute = false };
        foreach (var arg in args) start.ArgumentList.Add(arg);
        using var process = Process.Start(start)!;
        var output = await process.StandardOutput.ReadToEndAsync();
        await process.WaitForExitAsync();
        Assert.Equal(0, process.ExitCode);
        return output;
    }
}
