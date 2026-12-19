using UaiTatu.Core;
using UaiTatu.Infrastructure;

namespace UaiTatu.Api;

internal static class MigrationCommand
{
    public static async Task<int> RunAsync(Migration migration, string[] args)
    {
        try
        {
            var prefix = args[1];
            if (args.Length == 2)
            {
                var plan = await migration.PreviewAsync(prefix, CancellationToken.None);
                Console.WriteLine($"Prévia 1 → 2 · revisão {plan.Revision}\n+ {plan.File}\n{plan.Contents}");
                Console.WriteLine($"Para aplicar após conferir o backup: migrate {prefix} --approve {plan.Digest}");
            }
            else
            {
                await migration.ApproveAsync(prefix, args[3], CancellationToken.None);
                Console.WriteLine("Numeração registrada em um commit exclusivo.");
            }
            return 0;
        }
        catch (WorkspaceException e)
        {
            Console.Error.WriteLine(e.Message);
            return 1;
        }
    }
}
