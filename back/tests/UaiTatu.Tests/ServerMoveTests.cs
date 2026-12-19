using System.Text.Json;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task ServerMovePreservesQueueAndResumesPendingMergeOnce(bool commitAlreadyReachedGitHub)
    {
        const string ledger = "admissions-v1.json", journal = "deliveries-v1.json";
        var source = temp.CreateSubdirectory("source/beta").FullName;
        var destination = temp.CreateSubdirectory("destination/beta").FullName;
        var codec = new WorkspaceFiles();
        var workspace = new Workspace([new Board("dados", "Dados", "blue", "", Board.DefaultColumns())],
            Numbering.Create("FIN", []));
        workspace.Apply(new("card.create", "dados", "backlog", Title: "Exemplo", Description: "",
            Tag: "", Assignee: "", Priority: "none", Due: "", RequestId: Guid.NewGuid()));
        using var remote = new DeliveryHandler
        {
            Files = codec.Write(workspace, new Dictionary<string, string>()).Writes, Count = 1
        };
        remote.Files.Add(".uaitatu/projetos/81.json", """{"schema":1,"repository":81}""");
        var target = new RepositoryTarget(7, 42, 321, "equipe", "dados", "private", new(true, true, true));
        var link = new ProjectLink(Guid.NewGuid(), Guid.NewGuid(),
            new(new(42, 7, 321, "Organization", "private"), new(81, 9, 321, "Organization", "private"), "FIN"),
            "active", null, null, DateTimeOffset.UtcNow.AddMinutes(-1));
        var apps = TestApps(); // Separate fixtures outside both data directories.
        using (var client = new HttpClient(remote, disposeHandler: false))
        using (var original = new AdmissionStore(source, 1))
        {
            await original.RunAsync(q =>
            {
                q.Register(target);
                Assert.True(q.Activate(target));
                q.Links.Replace(null, link);
                Assert.Equal(1, q.Personal(456, true).Position);
                Assert.Equal(2, q.Personal(789, true).Position);
                return Task.FromResult(true);
            }, default);
            var worker = new DeliveryStore(source, original, new(client, apps, TimeProvider.System));
            await worker.PollAsync(default);
            remote.Body = remote.Body.Replace("[ ]", "[x]");
            remote.Count = 2;
            remote.BeforeCommit = !commitAlreadyReachedGitHub;
            remote.LostCommit = commitAlreadyReachedGitHub;
            await Assert.ThrowsAsync<HttpRequestException>(() => worker.PollAsync(default));
            Assert.Equal(commitAlreadyReachedGitHub ? 2 : 1, remote.Commits);
        }

        // Stop the only writer first. Move only the two operational files.
        var snapshot = new[] { ledger, journal }.ToDictionary(name => name,
            name => File.ReadAllBytes(Path.Combine(source, name)));
        foreach (var name in snapshot.Keys)
            File.Copy(Path.Combine(source, name), Path.Combine(destination, name));

        JsonElement Checkpoint() => JsonSerializer.Deserialize<JsonElement>(
            File.ReadAllBytes(Path.Combine(destination, journal)));
        JsonElement Pending() => Checkpoint().GetProperty("Links").GetProperty(link.Version.ToString()).GetProperty("Pending");
        Assert.Equal(1, Checkpoint().GetProperty("Last").GetInt64());
        Assert.Equal(2, Pending().GetInt64());

        using var nextClient = new HttpClient(remote, disposeHandler: false);
        using var restored = new AdmissionStore(destination, 0);
        await restored.RunAsync(q =>
        {
            Assert.Equal("active", q.Status(target).State);
            Assert.Equal(link, q.Links.Find(42, 81));
            Assert.Equal(new AdmissionStatus("waiting", 1), q.Personal(456, false));
            Assert.Equal(new AdmissionStatus("waiting", 2), q.Personal(789, false));
            return Task.FromResult(true);
        }, default);
        var next = new DeliveryStore(destination, restored, new(nextClient, apps, TimeProvider.System));
        await next.PollAsync(default);
        await next.PollAsync(default);
        Assert.Equal(2, Checkpoint().GetProperty("Last").GetInt64());
        Assert.Equal(JsonValueKind.Null, Pending().ValueKind);
        Assert.Equal(2, remote.Commits); // One for review, one for the merge.
        Assert.Equal(1, remote.Patches);
        var board = Assert.Single(codec.Read(remote.Files).Boards);
        Assert.Equal("FIN-1", Assert.Single(board.Flow.Closed).Reference);
        Assert.Equal("81/5/FIN-1", Assert.Single(board.Flow.Processed));
        Assert.Equal(snapshot[ledger], File.ReadAllBytes(Path.Combine(destination, ledger)));
        foreach (var (name, bytes) in snapshot)
            Assert.Equal(bytes, File.ReadAllBytes(Path.Combine(source, name)));
    }
}
