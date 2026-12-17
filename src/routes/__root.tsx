import { ColorModeProvider, ColorModeScript } from '@kobalte/core/color-mode'
import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/solid-router'
import { Suspense, type JSX } from 'solid-js'
import { HydrationScript } from 'solid-js/web'
import stylesheet from '../style.css?url'
import { themeStorage, themeStorageKey } from '../theme'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Notegit · CloudCo' },
      { name: 'description', content: 'Gestão de tarefas e quadros Kanban da equipe CloudCo.' },
    ],
    links: [{ rel: 'stylesheet', href: stylesheet }, { rel: 'icon', href: '/favicon.png', type: 'image/png' }],
  }),
  component: Outlet,
  shellComponent: Document,
})

function Document(props: { children: JSX.Element }) {
  return (
    <html lang="pt-BR">
      <head><ColorModeScript storageKey={themeStorageKey} /><HydrationScript /><HeadContent /></head>
      <body><ColorModeProvider storageManager={themeStorage}><Suspense>{props.children}</Suspense></ColorModeProvider><Scripts /></body>
    </html>
  )
}
