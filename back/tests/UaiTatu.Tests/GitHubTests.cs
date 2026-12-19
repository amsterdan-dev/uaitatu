using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Tests;

public sealed class GitHubTests
{
    private static readonly GitHubSettings Settings = new("exemplo", "dados", "tarefas", "123", "nao-usado");
    private static readonly string Revision = new('a', 40);
    private const string From = "quadros/financeiro/fila/contas.md";
    private const string To = "quadros/financeiro/pronto/contas.md";
    private const string Text = "# Conferir o mês\n";
    private static readonly FileChanges Move = new(new() { [To] = Text }, [From]);

    [Fact]
    public async Task MoveIsOneAtomicGraphQlRequest()
    {
        var handler = new Response(new { data = new { createCommitOnBranch = new { commit = new { oid = new string('b', 40) } } } });
        using var client = new HttpClient(handler);
        Assert.True(await GitHubRepository.CommitAsync(client, "teste", Settings, Revision, "Mover", Move, CancellationToken.None));
        Assert.Equal(1, handler.Count);
        var input = handler.Input;
        Assert.Equal(Revision, input.GetProperty("expectedHeadOid").GetString());
        Assert.Equal("exemplo/dados", input.GetProperty("branch").GetProperty("repositoryNameWithOwner").GetString());
        Assert.Equal("tarefas", input.GetProperty("branch").GetProperty("branchName").GetString());
        var changes = input.GetProperty("fileChanges");
        var added = Assert.Single(changes.GetProperty("additions").EnumerateArray());
        Assert.Equal(To, added.GetProperty("path").GetString());
        Assert.Equal(Text, WorkspaceFiles.Utf8.GetString(added.GetProperty("contents").GetBytesFromBase64()));
        Assert.Equal(From, Assert.Single(changes.GetProperty("deletions").EnumerateArray()).GetProperty("path").GetString());
    }

    [Fact]
    public async Task OnlyStaleDataMayBeRetried()
    {
        using var stale = new HttpClient(new Response(new { errors = new[] { new { type = "STALE_DATA" } } }));
        Assert.False(await GitHubRepository.CommitAsync(stale, "teste", Settings, Revision, "Mover", Move, CancellationToken.None));
        using var denied = new HttpClient(new Response(new { errors = new[] { new { type = "FORBIDDEN" } } }));
        await Assert.ThrowsAsync<WorkspaceException>(() =>
            GitHubRepository.CommitAsync(denied, "teste", Settings, Revision, "Mover", Move, CancellationToken.None));
    }

    [Fact]
    public async Task BranchProtectionRefusalCannotBeMaskedByStaleData()
    {
        var response = new Response(new { errors = new[] { new { type = "STALE_DATA" }, new { type = "FORBIDDEN" } } });
        using var client = new HttpClient(response);
        await Assert.ThrowsAsync<WorkspaceException>(() =>
            GitHubRepository.CommitAsync(client, "teste", Settings, Revision, "Criar", Move, CancellationToken.None));
        Assert.Equal(1, response.Count);
    }

    private sealed class Response(object body) : HttpMessageHandler
    {
        public JsonElement Input { get; private set; }
        public int Count { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Count++;
            Assert.Equal("https://api.github.com/graphql", request.RequestUri?.AbsoluteUri);
            Assert.Equal(HttpMethod.Post, request.Method);
            Assert.Equal("Bearer teste", request.Headers.Authorization?.ToString());
            var json = await request.Content!.ReadFromJsonAsync<JsonElement>(ct);
            Assert.Contains("createCommitOnBranch", json.GetProperty("query").GetString());
            Input = json.GetProperty("variables").GetProperty("input");
            return new(HttpStatusCode.OK) { Content = JsonContent.Create(body) };
        }
    }
}
