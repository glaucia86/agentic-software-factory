import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// This file ships at the root of the portable ZIP. It never accepts a project path.
const windows = process.platform === 'win32'
let stage = 'Confira se o Node.js 24 ou superior está instalado.'
function verify(temp: string) {
  const project = join(temp, 'Projeto & teste !')
  mkdirSync(project)
  const env = {
    PATH: process.env.PATH,
    PATHEXT: process.env.PATHEXT,
    SystemRoot: process.env.SystemRoot,
    TEMP: temp,
    TMP: temp,
    USERPROFILE: temp,
    HOME: temp,
    GIT_CONFIG_GLOBAL: join(temp, 'empty-config'),
    GIT_CONFIG_NOSYSTEM: '1',
    FACTORY_LAUNCHER: join(import.meta.dirname, 'Agentic Software Factory.cmd'),
    FACTORY_PROJECT: project,
    FACTORY_MOTION: '0',
    FACTORY_SOUND: '0',
    FACTORY_LANG: 'pt-BR',
  }
  const options = {
    env,
    windowsHide: true,
    encoding: 'utf8' as const,
    timeout: 20000,
    stdio: 'pipe' as const,
  }
  const git = (...args: string[]) => execFileSync('git', args, { ...options, cwd: project }).trim()
  const open = (input: string) => {
    const command = windows ? join(env.SystemRoot!, 'System32', 'cmd.exe') : process.execPath
    const args = windows
      ? ['/d', '/v:off', '/s', '/c', '""%FACTORY_LAUNCHER%" "%FACTORY_PROJECT%""']
      : [join(import.meta.dirname, 'motor', 'fabrica.mjs'), 'assistente', project]
    const result = spawnSync(command, args, {
      ...options,
      cwd: temp,
      windowsVerbatimArguments: windows,
      input,
    })
    assert.equal(result.status, 0)
    return result.stdout
  }
  stage = 'Confira se o Git está instalado e se é possível criar um repositório temporário.'
  git('init', '-q', '-b', 'main')
  const local = join(project, '.factory')
  stage =
    'Falha ao abrir o menu. Extraia o ZIP inteiro em uma pasta nova e confira o caminho do Node.js.'
  assert.match(open('\r\n'), /A cria apenas a pasta \.factory/)
  assert.deepEqual(readdirSync(project), ['.git'])
  console.log('✓ Cancelamento confirmado antes do primeiro commit.')

  // A is sent only while the fixture has no commits, document, profile or existing sprint.
  stage = 'O preparo inicial ou a exclusão local do Git não foi confirmado.'
  assert.match(open('A\r\n'), /\.factory criada/)
  assert.deepEqual(readdirSync(local), [])
  assert.equal(git('check-ignore', '--', '.factory/spec.md'), '.factory/spec.md')
  assert.equal(git('branch', '--list'), '')
  console.log('✓ Exclusão local confirmada. Nenhuma sprint iniciada.')

  stage = 'O Git não conseguiu criar o primeiro commit do projeto de teste.'
  git(
    '-c',
    'user.name=Teste',
    '-c',
    'user.email=teste@example.invalid',
    '-c',
    'commit.gpgSign=false',
    '-c',
    'core.hooksPath=' + join(temp, 'empty-hooks'),
    'commit',
    '--allow-empty',
    '-qm',
    'Base de teste',
  )
  const base = git('rev-parse', 'HEAD')
  stage = 'Não foi possível gravar a especificação de exemplo.'
  const spec = '# Exemplo\nConfira o total de duas unidades no carrinho fictício.\n'
  writeFileSync(join(local, 'spec.md'), spec, { flag: 'wx' })
  stage = 'O lançador não concluiu a abertura do projeto com o primeiro commit.'
  const menu = open('\r\n')
  stage = /BLOQUEADO/.test(menu)
    ? 'O Doctor bloqueou o projeto de teste após o primeiro commit.'
    : 'O menu não ofereceu o planejamento da especificação de exemplo.'
  assert.match(menu, /Gerar apenas o plano/)
  stage = 'A pausa de teste ou os arquivos locais não puderam ser confirmados.'
  const pause = join(local, 'PAUSAR')
  writeFileSync(pause, 'teste local', { flag: 'wx' })
  const paused = open('\r\n')
  assert.match(paused, /PAUSA_MANUAL/)
  assert.doesNotMatch(paused, /Gerar apenas o plano|implementar em branches/)
  assert.equal(readFileSync(pause, 'utf8'), 'teste local')
  assert.equal(readFileSync(join(local, 'spec.md'), 'utf8'), spec)
  assert.deepEqual(readdirSync(local).sort(), ['PAUSAR', 'spec.md'])
  assert.equal(git('rev-parse', 'HEAD'), base)
  assert.equal(git('status', '--porcelain'), '')
  assert.ok(!existsSync(join(temp, '.agentic-factory')))
  console.log('✓ Pausa manual preservada. Documento e commit intactos.')
}

try {
  assert.ok(Number(process.versions.node.split('.')[0]) >= 24)
  console.log('Agentic Software Factory · Verificação local com dados fictícios')
  stage = 'Confira a permissão para criar uma pasta temporária.'
  // The disposable profile must match the real path checked by the Doctor, even with an 8.3 TEMP.
  const temp = mkdtempSync(join(realpathSync.native(tmpdir()), 'Factory – teste '))
  try {
    verify(temp)
  } finally {
    try {
      rmSync(temp, { recursive: true, force: true, maxRetries: 3 })
    } catch {
      stage = 'Não foi possível limpar o projeto temporário. Confira as permissões da pasta temporária.'
      throw Error()
    }
  }
  console.log(
    windows
      ? '✓ Lançador do Windows confirmado com entrada simulada.'
      : 'Lançador do Windows pendente. A CLI foi verificada diretamente neste sistema.',
  )
  console.log('Teclado interativo, atalhos da instalação e notificações exigem testes separados.')
} catch {
  console.error('Verificação interrompida. ' + stage)
  process.exitCode = 1
}
