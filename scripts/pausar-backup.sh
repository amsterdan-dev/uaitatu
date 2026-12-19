#!/bin/sh
# Instrumente apenas a cópia descartável do SDK, sem alterar o checkout ou a autorização.
set -eu
test "${ASPNETCORE_ENVIRONMENT:-}" = Development
test "$PWD" = /app
git_cs=src/UaiTatu.Infrastructure/GitBundleBackup.cs
api_cs=src/UaiTatu.Api/WorkspaceBackup.cs
test "$(grep -c 'var restored = Path.Combine' "$git_cs")" -eq 1
test "$(grep -c 'var source = await AuthorizeAsync' "$api_cs")" -eq 1
test "$(grep -c 'return WorkspaceAccess.MayExport' "$api_cs")" -eq 1

if ! grep -q 'Ensaio backup: pausa' "$git_cs"; then
  sed -i '/var restored = Path.Combine/i\
            if (token != null)\
            {\
                Console.WriteLine("Ensaio backup: pausa");\
                File.WriteAllText(Path.Combine(work.FullName, "aguardando"), "");\
                while (!File.Exists(Path.Combine(work.FullName, "continuar"))) await Task.Delay(100, ct);\
                Console.WriteLine("Ensaio backup: retomada");\
            }' "$git_cs"
fi
if ! grep -q 'Ensaio backup: HTTP' "$api_cs"; then
  sed -i '/var source = await AuthorizeAsync/i\
        user.Context.Response.OnCompleted(() => {\
            var response = user.Context.Response;\
            Console.WriteLine("Ensaio backup: HTTP {0}, tamanho {1}, anexo {2}", response.StatusCode, response.ContentLength, response.Headers.ContainsKey("Content-Disposition"));\
            return Task.CompletedTask;\
        });
  /return WorkspaceAccess.MayExport/i\
            Console.WriteLine("Ensaio backup: leitura {0}, escrita {1}, administracao {2}", target.Access.Read, target.Access.Write, target.Access.Admin);' "$api_cs"
fi
grep -q 'Ensaio backup: retomada' "$git_cs"
grep -q 'Ensaio backup: leitura' "$api_cs"
exec dotnet run --project src/UaiTatu.Api --no-restore
