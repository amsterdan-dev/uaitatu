using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using UaiTatu.Api;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    [Fact]
    public void SignatureIsOverTheExactBytes()
    {
        var key = RandomNumberGenerator.GetBytes(32);
        byte[] bytes = Encoding.UTF8.GetBytes("ação\n");
        var signature = "sha256=" + Convert.ToHexStringLower(HMACSHA256.HashData(key, bytes));
        Assert.True(DeliveryWorker.Valid(key, bytes, signature));
        Assert.False(DeliveryWorker.Valid(key, bytes[..^1], signature));
        Assert.False(DeliveryWorker.Valid(key, bytes, signature + " "));
        Assert.False(DeliveryWorker.Valid(key, bytes, "sha256=" + new string('x', 64)));
    }

    [Fact]
    public void StateRequiresFreshIntroductionAndTracksReviewsByAccount()
    {
        var state = new EventState();
        var branch = new Delivery(1, 81, 9, DateTimeOffset.UtcNow, "branch", new(1,"ana"), "fix/FIN-1");
        state.Receive(branch, "FIN", false);
        var pr = branch with { Action = "opened", Number = 4, Body = "UaiTatu FIN-2" };
        Assert.Empty(state.Receive(pr, "FIN", false).References);
        var edit = pr with { Action = "edited", Before = pr.Body, Body = pr.Body + "\nMais" };
        Assert.Empty(state.Receive(edit, "FIN", true).References);
        Assert.Equal(["FIN-2"], state.Receive(edit with { Before = "" }, "FIN", true).References);
        var review = edit with { Action = "changes" };
        Assert.Equal("changes", state.Receive(review, "FIN", true).Action);
        Assert.Equal("changes", state.Receive(review with { Action = "approved", Actor = new(2,"bia") }, "FIN", true).Action);
        Assert.Equal("approved", state.Receive(review with { Action = "approved" }, "FIN", true).Action);
        Assert.Equal("closed", state.Receive(review with { Action = "closed" }, "FIN", true).Action);
    }

    private sealed class DeliveryHandler : HttpMessageHandler
    {
        public Dictionary<string, string> Files = [];
        public int Count, Commits, Patches, Trees, External;
        public bool Protected, Unrelated;
        public string Body = "Modelo de entrega\nUaiTatu FIN-1";
        public string Role = "write";
        public string ReviewerRole = "none";
        public int ReviewerChecks, RevokeOnCheck;
        public string ReducedRole = "missing";
        public readonly Dictionary<int, string> Reviews = [];
        private static readonly object Reviewer = new { id = 124, login = "bia" };
        public bool Fork, HistoryUnavailable, LostPatch, LostCommit, BeforeCommit;
        public string? StableBoard;
        public Action? BeforeRef;
        public string Head => (Commits + External + 1).ToString("x40");
        private static readonly object Actor = new { id = 123, login = "ana" };
        private static readonly object Owner = new { id = 321, type = "Organization", login = "equipe" };
        private static object Repo(bool code) => new { id = code ? 81 : 42, owner = Owner, name = code ? "backend" : "dados",
                visibility = "private", archived = false, disabled = false, default_branch = "main" };
        private object Pull(bool merged) => new
        {
            number = 5, state = merged ? "closed" : "open", body = Body, draft = false, merged,
            user = Actor, merged_by = Actor, created_at = DateTimeOffset.UtcNow.AddSeconds(2), merged_at = DateTimeOffset.UtcNow.AddSeconds(4),
            head = new { repo = new { id = Fork ? 82 : 81 }, @ref = "exemplo" },
            @base = new { repo = Repo(true), @ref = "main" }
        };
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            static HttpResponseMessage Ok(object value) => new(HttpStatusCode.OK) { Content = JsonContent.Create(value) };
            var path = request.RequestUri!.PathAndQuery;
            var token = request.Headers.Authorization!.Parameter!;
            if (token.StartsWith("ey", StringComparison.Ordinal))
            {
                var code = new JwtSecurityTokenHandler().ReadJwtToken(token).Issuer == "code";
                if (path.StartsWith("/app/hook/", StringComparison.Ordinal))
                {
                    Assert.True(code);
                    if (path.Contains('?')) return Ok(Enumerable.Range(1, Count).Reverse().Select(id => new { id, delivered_at = DateTimeOffset.UtcNow.AddSeconds(5), @event = Reviews.ContainsKey(id) ? "pull_request_review" : "pull_request", redelivery = false, repository_id = 81, installation_id = 9 }));
                    var num = int.Parse(path.Split('/').Last());
                    if (Reviews.TryGetValue(num, out var decision))
                        return Ok(new { id = num, @event = "pull_request_review", redelivery = false,
                            delivered_at = DateTimeOffset.UtcNow, repository_id = 81, installation_id = 9,
                            request = new { payload = new { sender = Reviewer, action = "submitted",
                                review = new { id = 500 + num, user = Reviewer, state = decision, submitted_at = DateTimeOffset.UtcNow },
                                repository = Repo(true), installation = new { id = 9 }, pull_request = Pull(false) } } });
                    return Ok(new { id = num, @event = "pull_request", redelivery = false,
                        delivered_at = DateTimeOffset.UtcNow.AddSeconds(5), repository_id = 81, installation_id = 9,
                        request = new { payload = new { sender = Actor, action = num == 1 ? "opened" : "closed",
                            repository = Repo(true), installation = new { id = 9 }, pull_request = Pull(num == 2) } } });
                }
                var id = code ? 9 : 7;
                if (path == $"/app/installations/{id}/access_tokens")
                {
                    var input = await request.Content!.ReadFromJsonAsync<JsonElement>(ct);
                    var p = Assert.Single(input.GetProperty("permissions").EnumerateObject());
                    Assert.Equal(code ? 81 : 42, Assert.Single(input.GetProperty("repository_ids").EnumerateArray()).GetInt32());
                    var writing = p.Value.GetString() == "write";
                    Assert.Equal(code ? writing ? "pull_requests" : "metadata" : "contents", p.Name);
                    return Ok(new { token = (code ? "code" : "data") + (writing ? "-writer" : ""),
                        permissions = new Dictionary<string,string> { ["metadata"] = "read", [p.Name] = p.Value.GetString()! } });
                }
                Assert.Contains(path, new[] { $"/app/installations/{id}", code ? "/repos/equipe/backend/installation" : "/repos/equipe/dados/installation" });
                return Ok(new { id, client_id = code ? "code" : "data", account = Owner, repository_selection = "selected",
                    suspended_at = (string?)null, permissions = code ? (object)new { metadata = "read", contents = "read", pull_requests = "write" }
                        : new { metadata = "read", contents = "write" } });
            }
            if (path == "/installation/repositories?per_page=2")
                return Ok(new { total_count = 1, repositories = new[] { Repo(token.StartsWith("code", StringComparison.Ordinal)) } });
            if (path == "/repos/equipe/backend") return Ok(Repo(true));
            if (path == "/repos/equipe/backend/pulls/5")
            {
                Assert.Equal("code-writer", token);
                if (request.Method == HttpMethod.Patch)
                {
                    Body = (await request.Content!.ReadFromJsonAsync<JsonElement>(ct)).GetProperty("body").GetString()!;
                    Patches++;
                    if (LostPatch) { LostPatch = false; throw new HttpRequestException(); }
                }
                return Ok(Pull(false));
            }
            if (path == "/graphql")
            {
                Assert.Equal("data-writer", token);
                var input = (await request.Content!.ReadFromJsonAsync<JsonElement>(ct)).GetProperty("variables").GetProperty("input");
                Assert.Equal(Head, input.GetProperty("expectedHeadOid").GetString());
                if (BeforeCommit) { BeforeCommit = false; throw new HttpRequestException(); }
                var changes = input.GetProperty("fileChanges");
                foreach (var addition in changes.GetProperty("additions").EnumerateArray())
                    Files[addition.GetProperty("path").GetString()!] = Encoding.UTF8.GetString(addition.GetProperty("contents").GetBytesFromBase64());
                foreach (var deletion in changes.GetProperty("deletions").EnumerateArray()) Files.Remove(deletion.GetProperty("path").GetString()!);
                Commits++;
                if (LostCommit) { LostCommit = false; throw new HttpRequestException(); }
                return Ok(new { data = new { createCommitOnBranch = new { commit = new { oid = Head } } } });
            }
            Assert.StartsWith("data", token);
            const string root = "/repos/equipe/dados";
            if (path == root) return Ok(Repo(false));
            if (path == root + "/collaborators/ana/permission") return Ok(new { permission = Role, user = Actor });
            if (path == root + "/collaborators/bia/permission")
            {
                if (++ReviewerChecks == RevokeOnCheck) ReviewerRole = ReducedRole;
                return ReviewerRole == "missing" ? new(HttpStatusCode.NotFound) : Ok(new { permission = ReviewerRole, user = Reviewer });
            }
            if (path == root + "/branches/main") return Ok(new { name = "main", @protected = Protected, commit = new { sha = Head } });
            if (path == root + "/git/ref/heads/main")
            {
                BeforeRef?.Invoke();
                BeforeRef = null;
                return Ok(new { @ref = "refs/heads/main", node_id = "dados" });
            }
            if (path.StartsWith(root + "/compare/", StringComparison.Ordinal))
                return HistoryUnavailable ? new(HttpStatusCode.NotFound) : Ok(new { merge_base_commit = new { sha = 2.ToString("x40") } });
            if (path.StartsWith(root + "/commits?", StringComparison.Ordinal))
            {
                var stable = Unrelated || StableBoard != null &&
                    Uri.UnescapeDataString(path).Contains($"path=quadros/{StableBoard}/", StringComparison.Ordinal);
                return Ok(new[] { new { sha = stable ? 2.ToString("x40") : path.Split("sha=")[1][..40] } });
            }
            var tree = Files.Select((f,i) => new { path = f.Key, sha = i.ToString("x40"), mode = "100644", type = "blob",
                size = Encoding.UTF8.GetByteCount(f.Value) }).ToArray();
            if (path == root + "/git/trees/" + Head + "?recursive=1") { Trees++; return Ok(new { truncated = false, tree }); }
            var entry = tree.Single(f => path == root + "/git/blobs/" + f.sha);
            return Ok(new { entry.sha, encoding = "base64", content = Convert.ToBase64String(Encoding.UTF8.GetBytes(Files[entry.path])) });
        }
    }

    [Theory]
    [InlineData("revoke-before-apply")]
    [InlineData("revoke-before-commit")]
    [InlineData("revoke-to-read")]
    [InlineData("revoke-persistent")]
    [InlineData("review-none")]
    [InlineData("review-read")]
    [InlineData("review-missing")]
    [InlineData("details")]
    [InlineData("later")]
    [InlineData("ok")]
    [InlineData("fork")]
    [InlineData("none")]
    [InlineData("read")]
    [InlineData("protected")]
    [InlineData("revoked")]
    [InlineData("changed")]
    [InlineData("unrelated")]
    [InlineData("history")]
    [InlineData("lostPatch")]
    [InlineData("lostCommit")]
    [InlineData("pending-edit")]
    [InlineData("pending-concurrent-edit")]
    [InlineData("pending-disconnect")]
    [InlineData("pending-read")]
    [InlineData("recover-two-boards")]
    [InlineData("recover-after-reopen")]
    public async Task DeliveryReplayUsesBothAppsAndCurrentAuthorization(string scenario)
    {
        var codec = new WorkspaceFiles();
        var board = new Board("dados","Dados","blue","",Board.DefaultColumns());
        var ws = new Workspace([board], Numbering.Create("FIN", []));
        ws.Apply(new("card.create","dados","backlog", Title:"Título privado", Description:"", Tag:"", Assignee:"",
            Priority:"none", Due:"", RequestId:Guid.NewGuid()));
        var recovery = scenario is "recover-two-boards" or "recover-after-reopen";
        if (recovery)
        {
            ws.Boards.Add(new("outro", "Outro", "blue", "", Board.DefaultColumns()));
            ws.Apply(new("card.create","outro","backlog", Title:"Outra tarefa", Description:"", Tag:"", Assignee:"",
                Priority:"none", Due:"", RequestId:Guid.NewGuid()));
        }
        using var handler = new DeliveryHandler { Files = codec.Write(ws, new Dictionary<string,string>()).Writes,
            Fork = scenario == "fork", Protected = scenario == "protected", Role = scenario == "none" ? "none" : "write" };
        if (recovery) handler.Body += " FIN-2";
        handler.Files.Add(".uaitatu/projetos/81.json", """{"schema":1,"repository":81}""");
        using var http = new HttpClient(handler);
        var gateway = new LinkGitHub(http, TestApps(), TimeProvider.System, "https://exemplo.invalid");
        using var admissions = new AdmissionStore(temp.FullName, 1);
        var data = await gateway.ResolveAsync(false, null, new(42,7,321,"Organization","private"), default);
        var project = await gateway.ResolveAsync(true, null, new(81,9,321,"Organization","private"), default);
        var target = data.Target with { Access = new(true,true,true) };
        await admissions.RunAsync(q =>
        {
            q.Register(target);
            Assert.True(q.Activate(target));
            q.Links.Replace(null, new(Guid.NewGuid(), Guid.NewGuid(), new(data.Side, project.Side, "FIN"),
                "active", null, null, DateTimeOffset.UtcNow.AddMinutes(-1),
                Details: scenario is "details" or "later" ? new(true, true) : null,
                DetailsChangedAt: DateTimeOffset.UtcNow.AddMinutes(scenario == "later" ? 1 : -1)));
            return Task.FromResult(true);
        }, default);
        Task Poll() => new DeliveryStore(temp.FullName, admissions, gateway).PollAsync(default);
        handler.Count = 1;
        if (scenario == "lostPatch")
        {
            handler.LostPatch = true;
            await Assert.ThrowsAsync<HttpRequestException>(Poll);
        }
        await Poll();
        await Poll();
        if (scenario is "fork" or "none")
        {
            Assert.Equal(0, handler.Trees);
            Assert.Equal(0, handler.Patches);
            return;
        }
        Assert.Equal(1, handler.Patches);
        Assert.Equal(scenario == "details", handler.Body.Contains("Título privado", StringComparison.Ordinal));
        Assert.Equal(scenario == "details", handler.Body.Contains("https://exemplo.invalid/#tarefa/7/42/FIN-1", StringComparison.Ordinal));
        Assert.Contains("- [ ] UaiTatu", handler.Body);
        if (recovery)
        {
            await RecoverMerge(handler, codec, Poll, scenario == "recover-after-reopen");
            return;
        }
        Assert.Equal(scenario == "protected" ? "backlog" : "em-revisao", codec.Read(handler.Files).Active().Single().Column.Id);
        if (scenario.StartsWith("revoke-", StringComparison.Ordinal))
        {
            var description = handler.Body;
            handler.ReviewerRole = "write";
            handler.RevokeOnCheck = scenario == "revoke-before-apply" ? 2 : 3;
            if (scenario == "revoke-to-read") handler.ReducedRole = "read";
            handler.Reviews.Add(++handler.Count, "changes_requested");
            await Assert.ThrowsAnyAsync<InvalidOperationException>(Poll);
            Assert.Equal(handler.RevokeOnCheck, handler.ReviewerChecks);
            Assert.Equal(1, handler.Commits);
            var journalPath = Path.Combine(temp.FullName, "deliveries-v1.json");
            using (var checkpoint = JsonDocument.Parse(await File.ReadAllTextAsync(journalPath)))
            {
                var root = checkpoint.RootElement;
                var saved = Assert.Single(root.GetProperty("Links").EnumerateObject()).Value;
                Assert.Equal(1, root.GetProperty("Last").GetInt64());
                Assert.Equal(2, saved.GetProperty("Pending").GetInt64());
                Assert.False(saved.GetProperty("Write").GetBoolean());
                Assert.Equal(scenario == "revoke-to-read", saved.GetProperty("Read").GetBoolean());
                Assert.Equal("ready", saved.GetProperty("Pulls").GetProperty("5").GetProperty("Stage").GetString());
            }
            // A grant after an observed revocation must never revive the pending write.
            if (scenario != "revoke-persistent") handler.ReviewerRole = "write";
            await Poll();
            await Poll();
            Assert.Equal(1, handler.Commits);
            Assert.Equal("em-revisao", Assert.Single(codec.Read(handler.Files).Active()).Column.Id);
            using (var resumed = JsonDocument.Parse(await File.ReadAllTextAsync(journalPath)))
            {
                var root = resumed.RootElement;
                var saved = Assert.Single(root.GetProperty("Links").EnumerateObject()).Value;
                Assert.Equal(2, root.GetProperty("Last").GetInt64());
                Assert.Equal(JsonValueKind.Null, saved.GetProperty("Pending").ValueKind);
                Assert.False(saved.GetProperty("Write").GetBoolean());
            }
            Assert.Equal(description, handler.Body);
            Assert.Equal(1, handler.Patches);
            handler.ReviewerRole = "write";
            handler.Reviews.Add(++handler.Count, "approved");
            await Poll();
            Assert.Equal(2, handler.Commits);
            Assert.Equal("aguardando-merge", Assert.Single(codec.Read(handler.Files).Active()).Column.Id);
            return;
        }
        if (scenario.StartsWith("review-", StringComparison.Ordinal))
        {
            var limited = scenario["review-".Length..];
            var description = handler.Body;
            async Task Review(string role, string decision, string column, int commits)
            {
                handler.ReviewerRole = role;
                handler.Reviews.Add(++handler.Count, decision);
                await Poll();
                await Poll();
                Assert.Equal(column, Assert.Single(codec.Read(handler.Files).Active()).Column.Id);
                Assert.Equal(commits, handler.Commits);
                Assert.Equal(description, handler.Body);
                Assert.Equal(1, handler.Patches);
            }
            await Review(limited, "changes_requested", "em-revisao", 1);
            handler.ReviewerRole = "write";
            await Poll();
            Assert.Equal(1, handler.Commits);
            await Review("write", "changes_requested", "em-andamento", 2);
            await Review(limited, "approved", "em-andamento", 2);
            await Review("write", "APPROVED", "aguardando-merge", 3);
            await Review("write", "commented", "aguardando-merge", 3);
            await Review("write", "changes_requested", "em-andamento", 4);
            return;
        }
        handler.Body = handler.Body.Replace("[ ]", "[x]");
        handler.Count = 2;
        if (scenario.StartsWith("pending-", StringComparison.Ordinal))
        {
            var path = handler.Files.Keys.Single(f => f.Contains("/em-revisao/") && f.EndsWith(".md"));
            var before = new Dictionary<string,string>(handler.Files);
            handler.BeforeCommit = true;
            await Assert.ThrowsAsync<HttpRequestException>(Poll);
            Assert.Equal(before, handler.Files);
            void Edit()
            {
                handler.Files[path] += "\nNova descrição\n";
                handler.External++;
            }
            if (scenario == "pending-edit") Edit();
            if (scenario == "pending-concurrent-edit")
            {
                // Another writer advances the branch between the proof and the last head check.
                handler.BeforeRef = Edit;
                await Assert.ThrowsAsync<InvalidOperationException>(Poll);
                Assert.Equal(1, handler.Commits);
                Assert.Equal(1, handler.External);
            }
            if (scenario == "pending-read") handler.Role = "read";
            if (scenario == "pending-disconnect")
                await admissions.RunAsync(q => Task.FromResult(q.SetConnection(target, false)), default);
            var markdown = handler.Files[path];
            await Poll();
            await Poll();
            var resumed = codec.Read(handler.Files);
            var task = Assert.Single(resumed.Active());
            Assert.Equal(("FIN-1", "em-revisao"), (task.Card.Reference, task.Column.Id));
            Assert.Equal(markdown, handler.Files[path]);
            Assert.Empty(task.Board.Flow.Closed);
            if (scenario == "pending-disconnect")
            {
                Assert.Equal(1, handler.Commits);
                Assert.Equal(before, handler.Files);
                Assert.Empty(task.Board.Flow.Processed);
                Assert.Empty(task.Board.Flow.Notices);
            }
            else
            {
                Assert.Equal(2, handler.Commits);
                Assert.Equal("81/5/FIN-1", Assert.Single(task.Board.Flow.Processed));
                Assert.Contains(scenario == "pending-read" ? "escrita" : "histórico",
                    Assert.Single(task.Board.Flow.Notices).Value);
                if (scenario != "pending-read") Assert.Equal("Nova descrição", task.Card.Description);
            }
            return;
        }
        if (scenario == "read") handler.Role = "read";
        if (scenario == "revoked") await admissions.RunAsync(q => Task.FromResult(q.SetConnection(target, false)), default);
        if (scenario is "changed" or "unrelated" or "history") handler.External++;
        handler.HistoryUnavailable = scenario == "history";
        if (scenario == "lostCommit")
        {
            handler.LostCommit = true;
            await Assert.ThrowsAsync<HttpRequestException>(Poll);
            Assert.Equal(2, handler.Commits);
        }
        handler.Unrelated = scenario == "unrelated";
        await Poll();
        var count = handler.Commits;
        await Poll();
        Assert.Equal(count, handler.Commits);
        var result = codec.Read(handler.Files);
        if (scenario is "details" or "later" or "ok" or "unrelated" or "lostPatch" or "lostCommit")
        {
            Assert.Equal(2, count);
            Assert.Equal(1, handler.Patches);
            Assert.Single(result.Boards.Single().Flow.Closed);
        }
        else
        {
            Assert.Single(result.Active());
            if (scenario is "read" or "changed" or "history") Assert.Single(result.Boards.Single().Flow.Notices);
        }
        var ledger = await File.ReadAllTextAsync(Path.Combine(temp.FullName, "deliveries-v1.json"));
        Assert.DoesNotContain("Modelo", ledger);
        Assert.DoesNotContain("Título privado", ledger);
    }

    private async Task RecoverMerge(DeliveryHandler handler, WorkspaceFiles codec, Func<Task> poll, bool reopen)
    {
        async Task Checkpoint(bool pending)
        {
            using var doc = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(temp.FullName, "deliveries-v1.json")));
            var root = doc.RootElement;
            var link = Assert.Single(root.GetProperty("Links").EnumerateObject()).Value;
            Assert.Equal(pending ? 1 : 2, root.GetProperty("Last").GetInt64());
            Assert.Equal(pending ? 1 : 2, link.GetProperty("Last").GetInt64());
            if (pending) Assert.Equal(2, link.GetProperty("Pending").GetInt64());
            else Assert.Equal(JsonValueKind.Null, link.GetProperty("Pending").ValueKind);
        }

        var before = new Dictionary<string, string>(handler.Files);
        var tasks = codec.Read(before).Active().ToArray();
        Assert.Equal(2, tasks.Length);
        Assert.All(tasks, item => Assert.Equal("em-revisao", item.Column.Id));
        handler.Body = handler.Body.Replace("[ ]", "[x]");
        handler.Count = 2;
        handler.BeforeCommit = true;
        await Assert.ThrowsAsync<HttpRequestException>(poll);
        await Checkpoint(true);
        Assert.Equal(1, handler.Commits);
        Assert.Equal(before, handler.Files);

        // The second path was moved out and back. Identical bytes, different last touching commit.
        handler.External += 2;
        handler.StableBoard = "dados";
        handler.LostCommit = true;
        var revision = handler.Head;
        await Assert.ThrowsAsync<HttpRequestException>(poll);
        await Checkpoint(true);
        Assert.Equal(2, handler.Commits);
        var result = codec.Read(handler.Files);
        var first = result.Boards.Single(b => b.Id == "dados");
        var second = result.Boards.Single(b => b.Id == "outro");
        var closed = Assert.Single(first.Flow.Closed);
        Assert.Equal(("FIN-1", revision, "completed"), (closed.Reference, closed.Revision, closed.Reason));
        Assert.Equal("81/5/FIN-1", Assert.Single(first.Flow.Processed));
        Assert.Equal("81/5/FIN-2", Assert.Single(second.Flow.Processed));
        Assert.Empty(first.Flow.Notices);
        Assert.Empty(second.Flow.Closed);
        var active = Assert.Single(result.Active());
        Assert.Equal(("FIN-2", "em-revisao"), (active.Card.Reference, active.Column.Id));
        Assert.Equal("FIN-2", Assert.Single(second.Flow.Notices).Key);
        Assert.Contains("histórico", second.Flow.Notices["FIN-2"]);
        if (reopen)
        {
            var original = tasks.Single(t => t.Card.Reference == closed.Reference).Card;
            var path = $"quadros/{first.Id}/{closed.Column}/{closed.Id}.md";
            result.Reopen(first, closed, closed.Column, original, before[path]);
            result.Apply(new("card.ignore", second.Id, active.Column.Id, active.Card.Id));
            var edits = codec.Write(result, handler.Files);
            foreach (var (file, value) in edits.Writes) handler.Files[file] = value;
            foreach (var file in edits.Deletes) handler.Files.Remove(file);
            handler.External++;
        }
        var accepted = new Dictionary<string, string>(handler.Files);
        await poll();
        await Checkpoint(false);
        await poll();
        Assert.Equal(accepted, handler.Files);
        Assert.Equal(2, handler.Commits);
        Assert.Equal(1, handler.Patches);
        var final = codec.Read(handler.Files);
        Assert.Equal(reopen ? 2 : 1, final.Active().Count());
        Assert.Equal(reopen ? 0 : 1, final.Boards.Sum(b => b.Flow.Notices.Count));
        Assert.All(final.Boards, b => Assert.Single(b.Flow.Processed));
    }
}
