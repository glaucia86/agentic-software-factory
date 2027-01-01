// UI colors are shared by the terminal and the standalone preview. The logo and sprite keep their own palette.
function palette(name: string, light: boolean, colors: string) {
  const [bg, bar, fg, label, line, accent, onAccent, green, key, warn, error, soft] = colors
    .split(' ')
    .map((s) => '#' + s)
  return { name, light, bg, bar, fg, label, line, accent, onAccent, green, key, warn, error, soft }
}
export const themes = {
  factory: palette(
    'Factory Dark',
    false,
    '10141b 161b24 edf1f7 abb8c9 435265 ffe038 15181e 61e1bc 80cbff ffe043 ff9a91 283344',
  ),
  dracula: palette(
    'Dracula',
    false,
    '282a36 21222c f8f8f2 b6bede 6272a4 bd93f9 191924 50fa7b 8be9fd f1fa8c ff7c91 44475a',
  ),
  tokyo: palette(
    'Tokyo Night',
    false,
    '1a1b26 16161e c0caf5 a9b7e8 485678 7aa2f7 101725 9ece6a 7dcfff e0af68 f7768e 292e42',
  ),
  nord: palette(
    'Nord',
    false,
    '2e3440 252b35 eceff4 c0cbe1 596880 88c0d0 202633 a3be8c 81d4e9 ebcb8b ff929f 434c5e',
  ),
  mocha: palette(
    'Catppuccin Mocha',
    false,
    '1e1e2e 181825 cdd6f4 bac2de 585b70 f5c2e7 242030 a6e3a1 89dceb fab387 f38ba8 36364e',
  ),
  light: palette(
    'Factory Light',
    true,
    'fbfcfe f1f4f9 131e2e 465269 a3b2c1 ffe038 14171d 006759 175b98 805a02 a92c32 dce4ed',
  ),
  solar: palette(
    'Solarized Light',
    true,
    'fdf6e3 eee8d5 073642 495e63 a6aea7 126396 fdf6e3 486900 006877 955100 af272c e4dfcd',
  ),
  contrast: palette(
    'High Contrast',
    false,
    '000000 080808 ffffff f0f0f0 acacac ffff00 000000 6aff8c 00ffff ffff00 ff9797 222222',
  ),
}
export type ThemeId = keyof typeof themes | 'auto'
export type TextStyle = 'bold' | 'italic' | 'plain'
export const themeIds: ThemeId[] = ['auto', ...(Object.keys(themes) as (keyof typeof themes)[])]
export const textStyles: TextStyle[] = ['bold', 'italic', 'plain']
export type ThemeSettings = { theme: ThemeId; emphasis: TextStyle }
export const rgbCode = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(';')
export const fg = (hex: string) => '38;2;' + rgbCode(hex)
export const bg = (hex: string) => '48;2;' + rgbCode(hex)
export const emphasis = (v: TextStyle) => (v === 'italic' ? '3' : v === 'plain' ? '22' : '1')
export function activeTheme(settings: ThemeSettings, rgb: boolean) {
  return rgb && settings.theme && settings.theme !== 'auto' && Object.hasOwn(themes, settings.theme)
    ? themes[settings.theme]
    : undefined
}
// Reset at every line, even if the caller stops displaying the view or the terminal is resized.
export function surface(line: string, theme: typeof themes.factory | undefined, fill = false) {
  if (!theme) return line
  const base = '\x1b[' + fg(theme.fg) + ';' + bg(theme.bg) + 'm'
  return (
    base +
    line.replaceAll('\x1b[0m', '\x1b[0m' + base).replaceAll('\x1b[49m', base) +
    (fill ? '\x1b[K' : '') +
    '\x1b[0m'
  )
}
