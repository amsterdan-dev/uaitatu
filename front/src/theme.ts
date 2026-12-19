import { createLocalStorageManager, useColorMode } from '@kobalte/core/color-mode'
import { onCleanup, onMount } from 'solid-js'

export const themeStorageKey = 'notegit:theme'
export const themeStorage = createLocalStorageManager(themeStorageKey)

export function useTheme() {
  const { colorMode, setColorMode } = useColorMode()

  onMount(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === themeStorageKey || event.key === null) {
        const value = themeStorage.get()
        setColorMode(value === 'light' || value === 'dark' ? value : 'system')
      }
    }
    window.addEventListener('storage', sync)
    onCleanup(() => window.removeEventListener('storage', sync))
  })

  return { theme: colorMode, choose: setColorMode }
}
