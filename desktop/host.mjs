// The only process boundary of the optional desktop package.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { lstatSync } from 'node:fs'
import { join } from 'node:path'
import { childEnvironment } from '../motor/lib/privacy.mjs'

const base = import.meta.dirname
const name = process.platform === 'win32' ? 'factory-desktop.exe' : 'factory-desktop'
const regular = (path) => lstatSync(path, { throwIfNoEntry: false })?.isFile()
export function binary() {
  const packaged = join(base, name)
  return regular(packaged) ? packaged : join(base, 'target', 'release', name)
}

export function requireHost() {
  if (!regular(binary()))
    throw Error('Build the optional desktop package first · Compile o pacote desktop opcional.')
}

export function webviewEnvironment(platform = process.platform, source = process.env) {
  const env = childEnvironment('browser', source)
  if (platform === 'linux' && source.FACTORY_DESKTOP_RENDERER === 'software')
    env.WEBKIT_DISABLE_COMPOSITING_MODE = '1'
  return env
}

// Match the native host's endpoint contract before writing to its input pipe.
function checkSession(address) {
  const parts =
    typeof address === 'string' &&
    /^http:\/\/127\.0\.0\.1:([1-9][0-9]{3,4})\/#[a-fA-F0-9]{56}$/.exec(address)
  if (!parts || parts[0] !== address || Number(parts[1]) < 1024 || Number(parts[1]) > 65535)
    throw Error('Invalid desktop session · Sessão desktop inválida.')
}

function measurements(output) {
  const match = output.match(/Factory webview (\d+) (\d+) (\d+)/)
  if (!match) throw Error('Missing native UI measurements')
  return {
    navigationToFirstFrameMs: +match[1],
    openStudioMs: +match[2],
    viewChanges: 20,
    nextFrameP95Ms: +match[3],
  }
}

export async function showWindow(address, smoke = false, start = spawn) {
  checkSession(address)
  const p = start(binary(), smoke ? ['--smoke'] : [], {
    cwd: base,
    windowsHide: true,
    env: webviewEnvironment(),
    stdio: ['pipe', smoke ? 'pipe' : 'ignore', smoke ? 'inherit' : 'ignore'],
    shell: false,
  })
  let force
  let timedOut = false
  const stop = () => {
    if (force) return
    // A successful kill request does not guarantee that the host has exited.
    force = setTimeout(() => {
      if (p.exitCode == null && p.signalCode == null) p.kill('SIGKILL')
      p.stdin.destroy()
      p.stdout?.destroy()
    }, 2000)
    p.kill('SIGTERM')
  }
  const timer = smoke
    ? setTimeout(() => {
        timedOut = true
        stop()
      }, 45000)
    : null
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  let output = ''
  if (smoke)
    p.stdout.setEncoding('utf8').on('data', (d) => {
      output = (output + d).slice(-1024)
    })
  p.stdin.on('error', stop)
  try {
    const closed = once(p, 'close')
    p.stdin.write(address + '\n')
    const [code] = await closed
    if (timedOut) throw Error('Desktop check timed out · Tempo de validação da janela esgotado.')
    if (code !== 0)
      throw Error('Window unavailable. Check the system WebView · Confira o WebView do sistema. ' + code)
    if (smoke) return measurements(output)
  } finally {
    if (timer) clearTimeout(timer)
    if (force) clearTimeout(force)
    p.stdin.off('error', stop)
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
    p.stdin.destroy()
  }
}
