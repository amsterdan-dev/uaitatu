using System.Diagnostics;
using System.Text;
using System.Text.RegularExpressions;
using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

public sealed class GitBundleBackup(string memoryDirectory = "/dev/shm") : IWorkspaceBackup
{
    public Task<byte[]?> CreateAsync(RepositoryTarget target, BranchState branch, string token, CancellationToken ct)
    {
        if (!Regex.IsMatch(target.Account, @"\A[A-Za-z0-9-]+\z") ||
            !Regex.IsMatch(target.Name, @"\A[A-Za-z0-9_.-]+\z") || target.Name is "." or ".." ||
            string.IsNullOrWhiteSpace(token)) throw new InvalidDataException();
        return BuildAsync(memoryDirectory, $"https://github.com/{target.Account}/{target.Name}.git", branch, token, ct);
    }

    // Only the offline test suite uses file transport. Never put a credential in a URL or an argument.
    internal static async Task<byte[]?> BuildAsync(string root, string source, BranchState branch, string? token,
        CancellationToken ct, long limit = 32 * 1024 * 1024)
    {
        ct.ThrowIfCancellationRequested();
        if (!OperatingSystem.IsLinux() || !Directory.Exists(root)) throw new IOException();
        var work = Directory.CreateDirectory(Path.Combine(root, "uaitatu-" + Guid.NewGuid().ToString("N")),
            UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
        try
        {
            await Git(work.FullName, token, ct, "clone", "--quiet", "--mirror", "--no-local", "--", source, "mirror.git");
            var mirror = Path.Combine(work.FullName, "mirror.git");
            if (await Git(mirror, null, ct, "symbolic-ref", "HEAD") != "refs/heads/" + branch.Name ||
                await Git(mirror, null, ct, "rev-parse", "--verify", "HEAD") != branch.Revision ||
                await Git(mirror, null, ct, "rev-parse", "--is-shallow-repository") != "false") return null;
            var archive = Path.Combine(work.FullName, "workspace.bundle");
            await Git(mirror, null, ct, "bundle", "create", archive, "--all");
            var size = new FileInfo(archive).Length;
            if (size <= 0) throw new InvalidDataException();
            if (size > limit) throw new WorkspaceException("O arquivo de backup excede 32 MiB. Use a cópia pelo Git.");
            await Git(mirror, null, ct, "bundle", "verify", "--quiet", archive);
            // Avoid retaining three copies of the history on a small shared-memory mount.
            var refs = await Git(mirror, null, ct, "show-ref");
            Directory.Delete(mirror, true);
            // Read the archive as an independent repository before releasing any bytes.
            var restored = Path.Combine(work.FullName, "restored.git");
            await Git(work.FullName, null, ct, "clone", "--quiet", "--mirror", "--", archive, restored);
            await Git(restored, null, ct, "fsck", "--full", "--no-progress");
            if (refs != await Git(restored, null, ct, "show-ref") ||
                await Git(restored, null, ct, "rev-parse", "--verify", "HEAD") != branch.Revision)
                throw new InvalidDataException();
            return await File.ReadAllBytesAsync(archive, ct);
        }
        finally { work.Delete(true); }
    }

    private static async Task<string> Git(string path, string? token, CancellationToken ct, params string[] args)
    {
        ct.ThrowIfCancellationRequested();
        var start = new ProcessStartInfo("git")
        {
            WorkingDirectory = path, UseShellExecute = false, RedirectStandardInput = true,
            RedirectStandardOutput = true, RedirectStandardError = true
        };
        var systemPath = start.Environment["PATH"];
        start.Environment.Clear();
        start.Environment["PATH"] = systemPath;
        start.Environment["GIT_CONFIG_GLOBAL"] = "/dev/null";
        start.Environment["GIT_CONFIG_NOSYSTEM"] = "1";
        start.Environment["GIT_TERMINAL_PROMPT"] = "0";
        start.Environment["GIT_NO_REPLACE_OBJECTS"] = "1";
        start.Environment["GIT_ALLOW_PROTOCOL"] = token == null ? "file" : "https";
        start.Environment["TMPDIR"] = path;
        if (token != null)
        {
            start.Environment["GIT_CONFIG_COUNT"] = "1";
            start.Environment["GIT_CONFIG_KEY_0"] = "http.https://github.com/.extraHeader";
            start.Environment["GIT_CONFIG_VALUE_0"] = "Authorization: Basic " +
                Convert.ToBase64String(Encoding.UTF8.GetBytes("x-access-token:" + token));
        }
        foreach (var arg in new[] { "-c", "core.hooksPath=/dev/null", "-c", "http.followRedirects=false",
            "-c", "pack.threads=1" }.Concat(args)) start.ArgumentList.Add(arg);
        using var process = Process.Start(start) ?? throw new IOException();
        process.StandardInput.Close();
        using var cancellation = ct.Register(() =>
        {
            try { if (!process.HasExited) process.Kill(entireProcessTree: true); }
            catch (InvalidOperationException) { /* Already exited. */ }
        });
        var result = process.StandardOutput.ReadToEndAsync();
        var errors = process.StandardError.BaseStream.CopyToAsync(Stream.Null);
        await Task.WhenAll(result, errors, process.WaitForExitAsync());
        ct.ThrowIfCancellationRequested();
        if (process.ExitCode != 0) throw new IOException("Falha na geração do backup.");
        return (await result).TrimEnd('\r', '\n');
    }
}
