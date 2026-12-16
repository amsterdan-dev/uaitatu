import type { Board, Card, Column, Color, Draft } from '../model'

function sample(id: string, title: string, tag: string, assignee: string,
  priority: Draft['priority'], order: number, due = ''): Card {
  return { id, title, tag, assignee, priority, order, due, description: '' }
}

const columns: Column[] = [
  { id: 'backlog', name: 'Backlog', color: 'slate', cards: [
    sample('inventario', 'Mapear serviços e dependências', 'Inventário', 'Marina Costa', 'medium', 0),
    sample('rotacao', 'Planejar rotação de credenciais', 'Segurança', '', 'high', 1),
  ] },
  { id: 'a-fazer', name: 'A fazer', color: 'violet', cards: [
    sample('backups', 'Automatizar backups do PostgreSQL', 'Backups', 'Rafael Lima', 'high', 0, '2026-12-18'),
    sample('vpn', 'Revisar acessos à VPN', 'Segurança', 'Marina Costa', 'medium', 1, '2026-12-21'),
    sample('runbook', 'Documentar acesso aos servidores', 'Documentação', '', 'low', 2),
  ] },
  { id: 'em-andamento', name: 'Em andamento', color: 'blue', cards: [
    sample('alertas', 'Configurar alertas de disponibilidade', 'Monitoramento', 'Julia Alves', 'high', 0, '2026-12-17'),
    sample('logs', 'Centralizar logs de produção', 'Observabilidade', 'Rafael Lima', 'medium', 1),
  ] },
  { id: 'em-revisao', name: 'Em revisão', color: 'amber', cards: [
    sample('recuperacao', 'Validar procedimento de recuperação', 'Backups', 'Julia Alves', 'medium', 0),
  ] },
  { id: 'concluido', name: 'Concluído', color: 'green', cards: [
    sample('status', 'Publicar página de status interna', 'Monitoramento', 'Julia Alves', 'low', 0),
    sample('permissoes', 'Auditar permissões do GitHub', 'Segurança', 'Marina Costa', 'medium', 1),
  ] },
]

export function defaultColumns(): Column[] {
  return columns.map((column) => ({ ...column, cards: [] }))
}

export function demoBoards(): Board[] {
  const other = (id: string, name: string, color: Color, description: string): Board => ({
    id, schema: 1, name, color, description, columns: defaultColumns(),
  })
  return [
    { id: 'infraestrutura', schema: 1, name: 'Infraestrutura interna', color: 'violet',
      description: 'Acompanhe manutenção, acessos e melhorias nos serviços internos.', columns },
    other('seguranca', 'Segurança', 'amber', 'Controle de acessos e melhorias de segurança.'),
    other('operacoes', 'Operações', 'green', 'Demandas e rotinas da equipe de operações.'),
  ]
}
