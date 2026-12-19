using UaiTatu.Core;

namespace UaiTatu.Infrastructure;

internal static class Demo
{
    public static Workspace Create()
    {
        Board[] boards = [
            new("infraestrutura", "Infraestrutura interna", "violet", "Acompanhe manutenção, acessos e melhorias nos serviços internos.", Board.DefaultColumns()),
            new("seguranca", "Segurança", "amber", "Controle de acessos e melhorias de segurança.", Board.DefaultColumns()),
            new("operacoes", "Operações", "green", "Demandas e rotinas da equipe de operações.", Board.DefaultColumns())
        ];
        var columns = boards[0].Columns;
        void Add(int col, string id, string title, string tag, string person, string priority, string due = "")
            => columns[col].Cards.Add(new(id, columns[col].Cards.Count, title, "", tag, person, priority, due));

        Add(0, "inventario", "Mapear serviços e dependências", "Inventário", "Marina Costa", "medium");
        Add(0, "rotacao", "Planejar rotação de credenciais", "Segurança", "", "high");
        Add(1, "backups", "Automatizar backups do PostgreSQL", "Backups", "Rafael Lima", "high", "2026-12-18");
        Add(1, "vpn", "Revisar acessos à VPN", "Segurança", "Marina Costa", "medium", "2026-12-21");
        Add(1, "runbook", "Documentar acesso aos servidores", "Documentação", "", "low");
        Add(2, "alertas", "Configurar alertas de disponibilidade", "Monitoramento", "Julia Alves", "high", "2026-12-17");
        Add(2, "logs", "Centralizar logs de produção", "Observabilidade", "Rafael Lima", "medium");
        Add(3, "recuperacao", "Validar procedimento de recuperação", "Backups", "Julia Alves", "medium");
        Add(5, "status", "Publicar página de status interna", "Monitoramento", "Julia Alves", "low");
        Add(5, "permissoes", "Auditar permissões do GitHub", "Segurança", "Marina Costa", "medium");
        return new([..boards], Numbering.Create("UAI", boards));
    }
}
