using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using UaiTatu.Core;
using UaiTatu.Infrastructure;
using static UaiTatu.Tests.WorkspaceTests;

namespace UaiTatu.Tests;

public sealed partial class GitHubLoginTests
{
    private sealed partial class Provider : IWorkspaceBackup
    {
        public Func<BranchState, CancellationToken, Task<byte[]?>>? Export { get; set; }
        public int Exports { get; private set; }

        public Task<byte[]?> CreateAsync(RepositoryTarget target, BranchState branch, string token, CancellationToken ct)
        {
            Exports++;
            return Export?.Invoke(branch, ct) ?? Task.FromResult<byte[]?>([1, 0, 255]);
        }
    }

    private static Task<HttpResponseMessage> Backup(HttpClient client, JsonElement view, string path = BoardPath) =>
        client.PostAsJsonAsync(path + "/backup", new
        {
            revision = view.GetProperty("state").GetProperty("revision").GetString(),
            binding = view.GetProperty("binding").GetString()
        });

    [Theory]
    [InlineData("private", "read")]
    [InlineData("private", "write")]
    [InlineData("public", "read")]
    [InlineData("public", "write")]
    public async Task BackupRequiresCurrentDataAdminAndBoundSession(string visibility, string role)
    {
        provider.Visibility = visibility;
        using var client = Browser();
        using var guest = Browser();
        var view = await OpenAsync(client);
        await Denied(await Backup(guest, view), HttpStatusCode.Unauthorized);
        await Denied(await Backup(client, view, OtherPath));
        provider.SecondLogin = true;
        provider.SecondRole = role;
        await SignInAsync(guest);
        await Denied(await Backup(guest, view));
        var other = await Read(await guest.GetAsync(BoardPath));
        Assert.False(other.GetProperty("workspaceAccess").GetProperty("canBackup").GetBoolean());
        await Denied(await Backup(guest, other));
        provider.Role = role;
        await Denied(await Backup(client, view));
        provider.Role = "admin";
        provider.OwnerId++;
        await Denied(await Backup(client, view));
        Assert.Equal(0, provider.Exports);
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData("private")]
    [InlineData("public")]
    public async Task BackupAllowsAdminOnProtectedBranchWithoutWrite(string visibility)
    {
        provider.Visibility = visibility;
        provider.Protected = true;
        provider.Contents = "read";
        using var client = Browser();
        var view = await OpenAsync(client);
        Assert.True(view.GetProperty("workspaceAccess").GetProperty("canBackup").GetBoolean());
        Assert.False(view.GetProperty("workspaceAccess").GetProperty("canWrite").GetBoolean());
        var permissions = provider.PermissionRequests;
        using var result = await Backup(client, view);
        Assert.True(result.Headers.CacheControl?.NoStore);
        Assert.Equal(HttpStatusCode.OK, result.StatusCode);
        Assert.Equal("application/octet-stream", result.Content.Headers.ContentType?.MediaType);
        Assert.Equal($"uaitatu-{provider.Head}.bundle", result.Content.Headers.ContentDisposition?.FileName);
        Assert.Equal(new byte[] { 1, 0, 255 }, await result.Content.ReadAsByteArrayAsync());
        Assert.Equal(permissions + 2, provider.PermissionRequests);
        Assert.Empty(provider.Writes);
    }

    [Theory]
    [InlineData("role", HttpStatusCode.Forbidden)]
    [InlineData("provider", HttpStatusCode.ServiceUnavailable)]
    [InlineData("owner", HttpStatusCode.Forbidden)]
    [InlineData("revision", HttpStatusCode.Conflict)]
    [InlineData("mirror", HttpStatusCode.Conflict)]
    [InlineData("git", HttpStatusCode.ServiceUnavailable)]
    [InlineData("logout", HttpStatusCode.Unauthorized)]
    public async Task BackupNeverDeliversOnChangeOrUncertainty(string scenario, HttpStatusCode expected)
    {
        using var client = Browser();
        var view = await OpenAsync(client);
        provider.Export = async (_, ct) =>
        {
            switch (scenario)
            {
                case "role": provider.Role = "write"; break;
                case "provider": provider.AccessError = HttpStatusCode.ServiceUnavailable; break;
                case "owner": provider.OwnerId++; break;
                case "revision": provider.Head = new string('c', 40); break;
                case "mirror": return null;
                case "git": throw new IOException("dado privado");
                case "logout":
                    await client.DeleteAsync("/api/session");
                    ct.ThrowIfCancellationRequested();
                    break;
            }
            return [1, 2, 3];
        };
        await Denied(await Backup(client, view), expected);
        Assert.Equal(1, provider.Exports);
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task BackupRevokedAdminKeepsReadAccessWithoutReceivingTheArchive()
    {
        using var owner = Browser();
        using var guest = Browser();
        var original = await OpenAsync(owner);
        provider.SecondLogin = true;
        provider.SecondRole = "admin";
        await SignInAsync(guest);
        var view = await Read(await guest.GetAsync(BoardPath));
        Assert.True(view.GetProperty("workspaceAccess").GetProperty("canBackup").GetBoolean());
        provider.Export = async (_, _) =>
        {
            provider.SecondRole = "read";
            await Denied(await Backup(owner, original), HttpStatusCode.TooManyRequests);
            return [1, 2, 3];
        };
        using var denied = await Backup(guest, view);
        await Denied(denied);
        Assert.Null(denied.Content.Headers.ContentDisposition);
        Assert.True(denied.Headers.CacheControl?.NoStore);
        await Denied(await Backup(guest, view));
        var current = await Read(await guest.GetAsync(BoardPath));
        Assert.Equal(original.GetProperty("state").GetRawText(), current.GetProperty("state").GetRawText());
        Assert.False(current.GetProperty("workspaceAccess").GetProperty("canBackup").GetBoolean());
        Assert.False(current.GetProperty("workspaceAccess").GetProperty("canWrite").GetBoolean());
        await Denied(await Backup(guest, current));
        Assert.Equal(1, provider.Exports);
        provider.Export = null;
        using var ok = await Backup(owner, original);
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        Assert.Equal(2, provider.Exports);
        Assert.Empty(provider.Writes);
    }

    [Fact]
    public async Task BackupRejectsStaleOrConcurrentRequestsAndReleasesSlot()
    {
        using var client = Browser();
        var view = await OpenAsync(client);
        provider.Head = new string('b', 40);
        await Denied(await Backup(client, view), HttpStatusCode.Conflict);
        Assert.Equal(0, provider.Exports);
        view = await Read(await client.GetAsync(BoardPath));
        provider.Export = async (_, _) =>
        {
            await Denied(await Backup(client, view), HttpStatusCode.TooManyRequests);
            return [1];
        };
        Assert.Equal(HttpStatusCode.OK, (await Backup(client, view)).StatusCode);
        provider.Export = null;
        Assert.Equal(HttpStatusCode.OK, (await Backup(client, view)).StatusCode);
        Assert.Equal(2, provider.Exports);
    }

    [Fact]
    public async Task BackupRestoresOfflineFromHttpAndDiscardsTemporaryFiles()
    {
        const string card = "quadros/infraestrutura/a-fazer/verificar-backup.md";
        const string attachment = "anexos/prova.txt";
        var repo = Path.Combine(temp.FullName, "repo.git");
        var staging = temp.CreateSubdirectory("staging").FullName;
        var archive = Path.Combine(temp.FullName, "workspace.bundle");
        var mirror = Path.Combine(temp.FullName, "backup.git");
        var destination = temp.CreateSubdirectory("recovered").FullName;
        var restored = Path.Combine(destination, "repo.git");
        var files = new WorkspaceFiles();
        var git = new LocalGitRepository(temp.FullName, files);
        var seed = BetaFiles(card, attachment);
        await RunGit("init", "--bare", "-b", "main", repo);
        Assert.True(await git.TryCommitAsync(new string('0', 40), "Preparar", new(seed, []), default));
        var before = (await git.ReadAsync(default)).Revision;
        await RunGit("--git-dir", repo, "-c", "user.name=Teste", "-c", "user.email=teste@example.org",
            "tag", "-a", "antes", "-m", "Exemplo", before);
        await RunGit("--git-dir", repo, "branch", "arquivo", before);
        Assert.True(await git.TryCommitAsync(before, "Encerrar", new([], [card]), default));
        provider.Head = (await git.ReadAsync(default)).Revision;
        var refs = await RunGit("--git-dir", repo, "show-ref");
        var head = new BranchState("main", provider.Head, false);
        Assert.Null(await GitBundleBackup.BuildAsync(staging, repo, head with { Revision = before }, null, default));
        await Assert.ThrowsAsync<WorkspaceException>(() => GitBundleBackup.BuildAsync(staging, repo, head, null, default, 1));
        await Assert.ThrowsAsync<IOException>(() => GitBundleBackup.BuildAsync(staging, archive, head, null, default));
        Assert.Empty(Directory.EnumerateFileSystemEntries(staging));

        using var client = Browser();
        var view = await OpenAsync(client);
        provider.Export = async (branch, ct) =>
        {
            var bytes = await GitBundleBackup.BuildAsync(staging, repo, branch, null, ct);
            provider.Role = "read";
            return bytes;
        };
        await Denied(await Backup(client, view));
        Assert.Empty(Directory.EnumerateFileSystemEntries(staging));
        provider.Role = "admin";
        provider.Export = (branch, ct) => GitBundleBackup.BuildAsync(staging, repo, branch, null, ct);
        using var response = await Backup(client, view);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Empty(Directory.EnumerateFileSystemEntries(staging));
        Assert.Equal(refs, await RunGit("--git-dir", repo, "show-ref"));
        await File.WriteAllBytesAsync(archive, await response.Content.ReadAsByteArrayAsync());
        Directory.Move(repo, repo + ".offline");
        await RunGit("clone", "--mirror", archive, mirror);
        await RunGit("--git-dir", mirror, "bundle", "verify", archive);
        await RunGit("init", "--bare", "-b", "main", restored);
        await RunGit("--git-dir", mirror, "push", "--atomic", restored, "refs/heads/*:refs/heads/*", "refs/tags/*:refs/tags/*");
        await RunGit("--git-dir", restored, "fsck", "--full");
        Assert.Equal(refs, await RunGit("--git-dir", restored, "show-ref"));
        Assert.Equal(seed[card], await RunGit("--git-dir", restored, "show", before + ":" + card));
        Assert.Equal(seed[attachment], await RunGit("--git-dir", restored, "show", "main:" + attachment));
        var local = new LocalGitRepository(destination, files);
        Assert.DoesNotContain(card, (await local.ReadAsync(default)).Files.Keys);
        var recovered = await new WorkspaceService(local, files).LoadAsync(default);
        Assert.Equal(provider.Head, recovered.Revision);
        Assert.Equal(2, recovered.Boards.Count);
        Assert.Empty(provider.Writes);
    }
}
