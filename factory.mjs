// A launcher only. No commands from the project or user preferences are evaluated.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { appearance as options } from './motor/lib/doctor/visual.mjs'

const root = import.meta.dirname
const english = options.language === 'en'
const windows = process.platform === 'win32'
const say = (en, pt) => (english ? en : pt)
const candidates = windows
  ? ['ProgramFiles', 'ProgramW6432', 'ProgramFiles(x86)'].flatMap((k) =>
      process.env[k] ? [join(process.env[k], 'Git', 'bin', 'bash.exe')] : [],
    )
  : ['bash']
if (windows) {
  if (process.env.LOCALAPPDATA)
    candidates.push(join(process.env.LOCALAPPDATA, 'Programs', 'Git', 'bin', 'bash.exe'))
  // A Windows Bash launcher supplied by WSL cannot access this Node installation directly.
  for (const dir of (process.env.PATH || '').split(';')) {
    if (/[\\/]git[\\/](usr[\\/])?bin[\\/]?$/i.test(dir)) candidates.push(join(dir, 'bash.exe'))
  }
}
const bash = windows ? candidates.find((p) => existsSync(p)) : 'bash'
function available(exe, args) {
  if (!exe) return false
  return spawnSync(exe, args, { stdio: 'ignore', windowsHide: true, timeout: 6000 }).status === 0
}
function list() {
  const result = new Map()
  const pwsh = available('pwsh', ['-NoLogo', '-NoProfile', '-Version'])
    ? 'pwsh'
    : windows &&
      process.env.SystemRoot &&
      join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  if (pwsh && (pwsh === 'pwsh' || existsSync(pwsh)))
    result.set('pwsh', {
      name: 'PowerShell',
      exe: pwsh,
      args: ['-NoLogo', '-NoProfile', '-File', join(root, 'factory.ps1')],
    })
  if (available(bash, ['--version']))
    result.set('bash', {
      name: windows ? 'Git Bash' : 'Bash',
      exe: bash,
      args: ['--noprofile', '--norc', join(root, 'factory.sh').replaceAll('\\', '/')],
    })
  return result
}
async function choose(available) {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const choices = [...available.keys()]
  try {
    console.log('\n  Factory CLI  /  ' + say('Choose a shell', 'Escolha um shell'))
    choices.forEach((id, i) => console.log('  ' + (i + 1) + '  ' + available.get(id).name))
    console.log('  Enter  ' + say('Use the current terminal', 'Usar o terminal atual'))
    console.log(
      '  ' +
        say('O → 8 saves a preferred shell for next time.', 'O → 8 define o shell da próxima abertura.'),
    )
    for (;;) {
      const value = (await rl.question('  > ')).trim()
      if (!value) return 'current'
      if (/^[12]$/.test(value) && choices[Number(value) - 1]) return choices[Number(value) - 1]
    }
  } finally {
    rl.close()
  }
}
const changesHelp = [
  'node factory.mjs --changes 01',
  say(
    '  Run from the clone root to see what changed since your last visit to sprint 01.',
    '  Na raiz do clone, veja o que mudou na sprint 01 desde a última visita.',
  ),
  say(
    '  Replace 01 with the sprint ID. Visit hashes stay in ~/.agentic-factory/visits.',
    '  Troque 01 pelo ID da sprint. Os hashes ficam em ~/.agentic-factory/visits.',
  ),
].join('\n')

async function main() {
  const args = process.argv.slice(2)
  if (args[0] === '--changes') {
    if (args.length !== 2) {
      console.error(changesHelp)
      return 2
    }
    try {
      const { changes } = await import('./changes.mjs')
      await changes(args[1], say)
      return 0
    } catch {
      console.error(
        say(
          'Cannot read this sprint or save the visit. Check the clone, sprint ID and private files.',
          'Não foi possível ler a sprint ou salvar a visita. Confira o clone, o ID e os arquivos privados.',
        ),
      )
      return 1
    }
  }
  if (args[0] === '--desktop') {
    if (args.length > 2) return 2
    if (!existsSync(join(root, 'desktop', 'launch.mjs'))) {
      console.error(say('Use the optional desktop package.', 'Use o pacote desktop opcional.'))
      return 1
    }
    try {
      const { launch } = await import('./desktop/launch.mjs')
      await launch(args[1])
      return 0
    } catch (err) {
      console.error(err.message)
      return 1
    }
  }
  const forced = args[0] === '--shell'
  const tty = process.stdin.isTTY && process.stdout.isTTY
  let shell = forced ? args.splice(0, 2)[1] : tty ? options.shell : 'current'
  if (
    !['pwsh', 'bash', 'current', 'ask'].includes(shell) ||
    args.length > 1 ||
    args[0] === '--changes'
  ) {
    console.error(
      'node factory.mjs [--shell pwsh|bash|current] [project | --demo | --connections | --studio | --team | --version | --help]\n' +
        changesHelp,
    )
    return 2
  }
  if (!args[0]) args.length = 0
  const launchers = shell === 'current' ? new Map() : list()
  if (shell !== 'current' && shell !== 'ask' && !launchers.has(shell)) {
    console.error(
      (shell === 'pwsh' ? 'PowerShell' : 'Bash') + say(' is not available.', ' não está disponível.'),
    )
    if (!tty || forced) return 1
    shell = 'ask'
  }
  if (shell === 'ask') shell = tty && launchers.size ? await choose(launchers) : 'current'
  const selected = launchers.get(shell)
  const mode =
    args[0] === '--demo'
      ? ['demo']
      : ['--version', '--help', '--connections', '--studio', '--team'].includes(args[0])
        ? args
        : ['assistente', ...args]
  const child = selected
    ? spawnSync(selected.exe, [...selected.args, ...args], { stdio: 'inherit' })
    : spawnSync(process.execPath, [join(root, 'motor', 'fabrica.mjs'), ...mode], { stdio: 'inherit' })
  if (child.error) console.error(child.error.message)
  if (child.status === 0 && args[0] === '--help') console.log('\n' + changesHelp)
  if (child.status !== 0 && selected && shell === 'pwsh')
    console.error(
      say(
        'If scripts are restricted, choose the current terminal.',
        'Se houver restrição a scripts, use o terminal atual.',
      ),
    )
  return child.status ?? (child.signal === 'SIGINT' ? 130 : 1)
}
process.exitCode = await main()
