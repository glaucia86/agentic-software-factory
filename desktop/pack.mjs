// Portable preview only. Uses the same explicit file list as the CLI package.
import { join } from 'node:path'
import { mkdirSync, copyFileSync, mkdtempSync, writeFileSync } from 'node:fs'
import { extractPreview } from '../tools/preview.mts'
import { binary } from './launch.mjs'
const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist')
mkdirSync(dist, { recursive: true })
const destination = join(mkdtempSync(join(dist, 'native-')), 'Factory')
extractPreview(root, destination)
mkdirSync(join(destination, 'desktop'))
copyFileSync(join(root, 'Demonstracao.html'), join(destination, 'Demonstracao.html'))
for (const file of ['launch.mjs', 'host.mjs', 'session.mjs'])
  copyFileSync(join(import.meta.dirname, file), join(destination, 'desktop', file))
const win = process.platform === 'win32'
copyFileSync(binary(), join(destination, 'desktop', win ? 'factory-desktop.exe' : 'factory-desktop'))
if (win)
  writeFileSync(
    join(destination, 'Factory Desktop.cmd'),
    [
      '@echo off',
      'setlocal',
      'set "target=%~1"',
      'if not defined target set "target=--demo"',
      'node.exe "%~dp0factory.mjs" --desktop "%target%"',
      'if errorlevel 1 pause',
      '',
    ].join('\r\n'),
  )
else
  writeFileSync(
    join(destination, 'Factory Desktop.command'),
    '#!/bin/sh\nexec node "$(dirname "$0")/factory.mjs" --desktop "\${1:---demo}"\n',
    { mode: 0o755 },
  )
writeFileSync(
  join(destination, 'Desktop.txt'),
  [
    'Agentic Software Factory · Tauri · 0.4.1',
    'Private unsigned preview. Use an isolated trusted sample clone. Requires Node.js 24+, Git and system WebView.',
    'Open Factory Desktop for the demo. To open a project, run the command below in this folder.',
    'Prévia privada sem assinatura. Use um clone de teste confiável. Requer Node.js 24+, Git e WebView do sistema.',
    'Abra Factory Desktop para a demonstração. Para abrir um projeto, execute o comando nesta pasta.',
    'node factory.mjs --desktop "/path/to/project"',
    'Windows · WebView2   macOS · WKWebView   Linux · WebKitGTK 4.1',
    'Linux only · If graphics are slow, try this for one launch. / Se a interface estiver lenta, teste uma vez.',
    'FACTORY_DESKTOP_RENDERER=software node factory.mjs --desktop --demo',
    'Use /studio or /team inside Factory CLI. Use /atelie ou /equipe na aba Factory CLI.',
  ].join('\n') + '\n',
)
console.log(destination)
