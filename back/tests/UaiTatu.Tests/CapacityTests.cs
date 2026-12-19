using System.Diagnostics;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed class CapacityTests(Xunit.Abstractions.ITestOutputHelper output)
{
    [Theory]
    [InlineData(10, 8)]
    [InlineData(100, 16)]
    public async Task ParallelReadsAndBackupKeepRevisionWhileAdmissionsPause(int cards, int clients)
    {
        var temp = Directory.CreateTempSubdirectory("uaitatu-load-");
        try
        {
            var codec = new WorkspaceFiles();
            var repository = new LocalGitRepository(temp.FullName, codec);
            var original = await repository.ReadAsync(default);
            if (cards > 10)
            {
                var workspace = codec.Read(original.Files);
                for (var i = 10; i < cards; i++)
                    workspace.Apply(new("card.create", "infraestrutura", "backlog", Title: $"Treino {i}",
                        Description: new string('x', 1024), Priority: "none", Assignee: "", Tag: "", Due: "", RequestId: Guid.NewGuid()));
                Assert.True(await repository.TryCommitAsync(original.Revision, "Ampliar", codec.Write(workspace, original.Files), default));
                original = await repository.ReadAsync(default);
            }
            var service = new WorkspaceService(repository, codec);
            var accounts = Enumerable.Range(1,4).Select(n =>
                new RepositoryTarget(n, n, n, "equipe", "dados", "private", new(true,true,true))).ToArray();
            using (var store = new AdmissionStore(temp.FullName, 2))
                await store.RunAsync(q =>
                {
                    foreach (var account in accounts) q.Register(account);
                    Assert.True(q.Activate(accounts[0]));
                    return Task.FromResult(true);
                }, default);
            using var paused = new AdmissionStore(temp.FullName, 0);
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(60));
            var ct = timeout.Token;
            var timer = Stopwatch.StartNew();
            var backup = GitBundleBackup.BuildAsync(temp.FullName, Path.Combine(temp.FullName, "repo.git"),
                new("main", original.Revision, false), null, ct);
            var reads = await Task.WhenAll(Enumerable.Range(0, clients).Select(async _ =>
            {
                var snapshot = await service.LoadAsync(ct);
                Assert.Equal(original.Revision, snapshot.Revision);
                Assert.Equal(cards, snapshot.Boards.SelectMany(b => b.Columns).Sum(c => c.Cards.Count));
                await paused.RunAsync(q =>
                {
                    Assert.Equal("active", q.Status(accounts[0]).State);
                    Assert.Equal("released", q.Status(accounts[1]).State);
                    Assert.Equal(1, q.Register(accounts[2]).Position);
                    Assert.Equal(2, q.Register(accounts[3]).Position);
                    return Task.FromResult(true);
                }, ct);
                return timer.ElapsedMilliseconds;
            }));
            var bytes = await backup;
            Assert.NotNull(bytes);
            output.WriteLine($"{clients} consultas em até {reads.Max()} ms, bundle de {bytes.Length} bytes, total {timer.ElapsedMilliseconds} ms.");
            var archive = Path.Combine(temp.FullName, "export.bundle");
            var restored = Path.Combine(temp.FullName, "restored.git");
            await File.WriteAllBytesAsync(archive, bytes, ct);
            await WorkspaceTests.RunGit("clone", "--mirror", archive, restored);
            await WorkspaceTests.RunGit("--git-dir", restored, "fsck", "--full");
            Assert.Equal(original.Revision, (await WorkspaceTests.RunGit("--git-dir", restored, "rev-parse", "refs/heads/main")).Trim());
            Assert.Equal(original.Revision, (await repository.ReadAsync(ct)).Revision);
        }
        finally { temp.Delete(true); }
    }
}
