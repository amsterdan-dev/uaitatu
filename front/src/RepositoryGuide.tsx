import { Button } from '@kobalte/core/button'
import { ArrowLeft, ArrowRight, ExternalLink, FolderGit2, LockKeyhole } from 'lucide-solid'
import { onMount, Show } from 'solid-js'
import { enterSurface } from './Tatu'

const steps = {
  choose: 'Criar meu workspace',
  create: 'Criar repositório no GitHub',
  authorize: 'Autorizar o repositório',
  help: 'O repositório não aparece?',
}
export type GuidePage = keyof typeof steps

// These instructions stay visible when the GitHub tab opens. They contain no repository or session data.
export function RepositoryGuide(props: {
  page: GuidePage
  change: (page: GuidePage) => void
  connect: () => void
  cancel: () => void
}) {
  function reveal(element: HTMLElement) {
    onMount(() => {
      element.focus()
      enterSurface(element)
    })
  }

  return <Show when={props.page} keyed>{page =>
    <div class="repository-guide">
      <h2 ref={reveal} tabindex="-1">{steps[page]}</h2>
      {page === 'choose' && <>
        <p>Reserve um repositório só para os quadros e o histórico da equipe. Mantenha o código do projeto separado.</p>
        <Button class="button primary" onClick={() => props.change('create')}>
          <LockKeyhole size={17} aria-hidden="true" /> Criar repositório no GitHub
        </Button>
        <Button class="button" onClick={props.connect}>
          <FolderGit2 size={17} aria-hidden="true" /> Conectar repositório existente
        </Button>
        <p>Se o workspace já existir, a conexão preserva os cartões e o histórico.</p>
      </>}
      {page === 'create' && <>
        <ol>
          <li>Escolha a <strong>conta pessoal ou organização</strong> que será dona dos dados. Uma App privada só pode ser instalada na conta que a criou. Para uma organização, use uma App que ela possa instalar.</li>
          <li>Escolha um nome, como <code>tarefas-equipe</code>. Recomendamos <strong>Privado</strong> (Private). O GitHub pode abrir com Public selecionado. Nesse caso, qualquer pessoa poderá ler os dados se você mantiver essa opção.</li>
          <li>Deixe o repositório vazio ou use apenas <code>README.md</code>, <code>LICENSE</code> e <code>.gitignore</code>. Confira o titular, o nome e a visibilidade antes de confirmar no GitHub.</li>
        </ol>
        <a class="button primary" href="https://github.com/new" target="_blank" rel="noopener noreferrer">
          Abrir GitHub em nova aba <ExternalLink size={16} aria-hidden="true" />
        </a>
        <p>Para restaurar um backup, use um destino vazio e envie o histórico pelo Git antes de conectar.</p>
        <Button class="button" onClick={() => props.change('authorize')}>
          Já criei o repositório <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </>}
      {(page === 'authorize' || page === 'help') && <>
        <p>Confira a conta do login e a GitHub App. A App precisa de acesso a esse repositório.</p>
        <ol>
          <li>Nas configurações do titular, abra as GitHub Apps instaladas e escolha <strong>Configurar</strong> na App usada para entrar. Se necessário, peça a instalação a quem administra a conta ou organização.</li>
          <li>Se a instalação usa <strong>Somente repositórios selecionados</strong>, acrescente o destino e salve. Preserve os acessos anteriores.</li>
          <li>Volte aqui e consulte as instalações. Confira titular, nome e visibilidade antes de solicitar a vaga. A primeira ativação exige administração do repositório.</li>
        </ol>
        <a class="guide-link" href="https://github.com/settings/installations" target="_blank" rel="noopener noreferrer">
          Apps da conta pessoal em nova aba <ExternalLink size={15} aria-hidden="true" />
        </a>
        <a class="guide-link" href="https://github.com/settings/organizations" target="_blank" rel="noopener noreferrer">
          Organizações em nova aba <ExternalLink size={15} aria-hidden="true" />
        </a>
        <Button class="button primary" onClick={props.connect}>Consultar instalações</Button>
      </>}
      <div class="guide-navigation">
        <Show when={page === 'create' || page === 'authorize'}>
          <Button class="text-button" onClick={() => props.change(page === 'create' ? 'choose' : 'create')}>
            <ArrowLeft size={15} aria-hidden="true" /> Voltar
          </Button>
        </Show>
        <Button class="text-button" onClick={props.cancel}>Cancelar guia</Button>
      </div>
    </div>
  }</Show>
}
