using System.Diagnostics;
using System.Text;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed class LocalGitRepository(string directory, IWorkspaceCodec codec) : IWorkspaceRepository, IRevisionReader
{
    private const string Branch = "refs/heads/main";
    private static readonly Source Local = new("local", "Repositório local", "main");
    private readonly string path = Path.GetFullPath(Path.Combine(directory, "repo.git"));
    private static readonly string EmptyRevision = new('0', 40);
    public bool Exists => File.Exists(Path.Combine(path, "HEAD"));

    private async Task EnsureCreatedAsync(CancellationToken ct)
    {
        if (Exists) return;
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var temp = path + "-" + Guid.NewGuid().ToString("N");
        Directory.CreateDirectory(temp);
        try
        {
            await Git(temp, ["init", "--bare", "--initial-branch=main", "--object-format=sha1"], ct);
            var changes = codec.Write(Demo.Create(), new Dictionary<string, string>());
            await CommitAsync(temp, EmptyRevision, "Criar quadros de demonstração", changes, ct);
            try { Directory.Move(temp, path); }
            catch (IOException) when (Exists) { /* Another process initialized the workspace. */ }
        }
        finally
        {
            if (Directory.Exists(temp)) Directory.Delete(temp, true);
        }
    }

    public async Task<string> MarkdownAsync(ClosedCard closed, string board, CancellationToken ct)
    {
        var file = $"quadros/{Rules.Id(board)}/{Rules.Id(closed.Column)}/{Rules.Id(closed.Id)}.md";
        await Git(path, ["merge-base", "--is-ancestor", closed.Revision, Branch], ct);
        return await Git(path, ["show", closed.Revision + ":" + file], ct);
    }

    public async Task<RepositoryState> ReadAsync(CancellationToken cancellationToken)
    {
        var ct = cancellationToken;
        await EnsureCreatedAsync(ct);
        var revision = (await Git(path, ["rev-parse", "--verify", Branch], ct)).Trim();
        var entries = await Git(path, ["ls-tree", "-rz", revision, "--", "quadros"], ct);
        var blobs = new List<(string Path, string Hash)>();
        foreach (var line in entries.Split('\0', StringSplitOptions.RemoveEmptyEntries))
        {
            var pair = line.Split('\t', 2);
            var meta = pair[0].Split(' ');
            if (meta[0] is not ("100644" or "100755"))
                throw new WorkspaceException("Use apenas arquivos comuns em quadros, sem links ou submódulos.");
            if (WorkspaceFiles.Managed(pair[1])) blobs.Add((pair[1], meta[2]));
        }
        var files = new Dictionary<string, string>();
        if (blobs.Count > 0)
        {
            var payload = string.Join('\n', blobs.Select(b => b.Hash)) + "\n";
            var batch = await Run(path, ["cat-file", "--batch"], ct, payload);
            var start = 0;
            foreach (var blob in blobs)
            {
                var end = Array.IndexOf(batch, (byte)'\n', start);
                var size = int.Parse(Encoding.ASCII.GetString(batch, start, end - start).Split(' ')[2],
                    System.Globalization.CultureInfo.InvariantCulture);
                files.Add(blob.Path, WorkspaceFiles.Utf8.GetString(batch, end + 1, size));
                start = end + size + 2;
            }
        }
        var log = await Git(path, ["log", "-20", "--format=%H%x1f%aI%x1f%s", revision, "--", "quadros"], ct);
        var commits = log.Split('\n', StringSplitOptions.RemoveEmptyEntries)
            .Select(line => line.Split('\x1f', 3))
            .Select(p => new Commit(p[0], DateTimeOffset.Parse(p[1], System.Globalization.CultureInfo.InvariantCulture), p[2]))
            .ToArray();
        return new(revision, Local, commits, files);
    }

    public Task<bool> TryCommitAsync(string revision, string subject, FileChanges changes, CancellationToken cancellationToken) =>
        CommitAsync(path, revision, subject, changes, cancellationToken);

    // A private index avoids checkouts and keeps concurrent writes independent until update-ref.
    private static async Task<bool> CommitAsync(string repo, string revision, string subject, FileChanges changes, CancellationToken ct)
    {
        var index = Path.Combine(repo, $"index-{Guid.NewGuid():N}");
        try
        {
            if (revision != EmptyRevision) await Git(repo, ["read-tree", revision], ct, index: index);
            var input = new StringBuilder();
            foreach (var (file, text) in changes.Writes)
            {
                var hash = (await Git(repo, ["hash-object", "-w", "--stdin"], ct, text)).Trim();
                input.Append($"100644 {hash}\t{file}\0");
            }
            foreach (var file in changes.Deletes) input.Append($"0 {EmptyRevision}\t{file}\0");
            await Git(repo, ["update-index", "-z", "--index-info"], ct, input.ToString(), index);
            var tree = (await Git(repo, ["write-tree"], ct, index: index)).Trim();
            string[] args = revision == EmptyRevision ? ["commit-tree", tree] : ["commit-tree", tree, "-p", revision];
            var commit = (await Git(repo, args, ct, subject + "\n")).Trim();
            try
            {
                await Git(repo, ["update-ref", Branch, commit, revision], ct);
                return true;
            }
            catch (WorkspaceException) when (revision != EmptyRevision)
            {
                if ((await Git(repo, ["rev-parse", Branch], ct)).Trim() != revision) return false;
                throw;
            }
        }
        finally
        {
            File.Delete(index);
            File.Delete(index + ".lock");
        }
    }

    private static async Task<string> Git(string repo, string[] args, CancellationToken ct, string? input = null, string? index = null)
        => WorkspaceFiles.Utf8.GetString(await Run(repo, args, ct, input, index));

    private static async Task<byte[]> Run(string repo, string[] args, CancellationToken ct, string? input, string? index = null)
    {
        var start = new ProcessStartInfo("git")
        {
            WorkingDirectory = repo, UseShellExecute = false,
            RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
        };
        var systemPath = start.Environment["PATH"];
        start.Environment.Clear();
        start.Environment["PATH"] = systemPath;
        start.Environment["GIT_CONFIG_NOSYSTEM"] = "1";
        start.Environment["GIT_CONFIG_GLOBAL"] = "/dev/null";
        start.Environment["GIT_TERMINAL_PROMPT"] = "0";
        if (index != null) start.Environment["GIT_INDEX_FILE"] = index;
        foreach (var arg in new[] { "-c", "core.hooksPath=/dev/null", "-c", "user.name=UaiTatu",
            "-c", "user.email=uaitatu@users.noreply.github.com" }.Concat(args)) start.ArgumentList.Add(arg);

        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
        deadline.CancelAfter(TimeSpan.FromSeconds(30));
        using var process = Process.Start(start) ?? throw new WorkspaceException("Git indisponível.");
        using var cancel = deadline.Token.Register(() => { if (!process.HasExited) process.Kill(true); });
        using var output = new MemoryStream();
        var read = process.StandardOutput.BaseStream.CopyToAsync(output, deadline.Token);
        var errors = process.StandardError.BaseStream.CopyToAsync(Stream.Null, deadline.Token);
        if (input != null)
            await process.StandardInput.BaseStream.WriteAsync(WorkspaceFiles.Utf8.GetBytes(input), deadline.Token);
        process.StandardInput.Close();
        await Task.WhenAll(read, errors, process.WaitForExitAsync(deadline.Token));
        if (process.ExitCode != 0) throw new WorkspaceException("Falha no Git local. Confira o repositório de dados e a branch main.");
        return output.ToArray();
    }
}
