import { readFileSync, writeFileSync, lstatSync, mkdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { unzipSync, zipSync, strToU8 } from 'fflate'

const names = (list: string) => list.trim().split(/\s+/)
const core =
  names(`antecipar approval avisos base codex connections mcp mcp-policy mcp-transport provider-access dashboard demo fluxo github github-binding handoff implementacao
  inventario-skills jornada laboratorio observacao painel paralelo pedidos perfil-io perfis prevoo privacy
  studio studio-kit studio-worker subdivisao produto project-context task-readiness provas regressao revisao-nativa revisores telemetria troca workspace`)
const cli =
  names(`abertura afk-art afk-view alvo anexo appearance aprovacao-ui assistente assistido cli companion connections mcp decisao entrada erros estrategia estrutura guide-view incidente index
  memoria painel planejar politica recuperacao regras reserva revisao sala session setup studio splash terminal terminal-view themes locale vigia visual`)
const allowed = [
  'fabrica.mjs',
  'lib/destino.mjs',
  'ui/painel.html',
  'ui/agentic-factory.ico',
  'compat/revisao-perfil.mjs',
  ...core.map((n) => 'lib/' + n + '.mjs'),
  ...cli.map((n) => 'lib/doctor/' + n + '.mjs'),
  ...names('base.test.mjs carrinho.mjs cliente.mjs plano.json spec.md').map((n) => 'exemplo/' + n),
]
const carriers = names('v5 doctor-v5 turno-v5 pausa-v5 revisao-v5 v5-monitor confirmar-v5')
// Retain read-only markers to defer to the existing controller. No project adapter or decisions.
const unsupported = `import {existsSync} from 'node:fs'
import {join} from 'node:path'
const stop=()=>{throw Error('Este projeto exige o controlador privado de origem. Nenhuma operação iniciada.')}
export const LEGADO='06',PIN='disabled'
const state=(root,name)=>join(root,'.factory','sprint-06','execucao',name)
export const arquivoV5=root=>state(root,'continuidade-04-22/estado.json')
export const kitAnterior=c=>existsSync(arquivoV5(c.r))||existsSync(join(c.dir,'preparar.mjs'))||existsSync(join(c.e,'s06-auto.jsonl'))
export const reservasAnteriores=c=>[state(c.r,'s06-auto.lock')].filter(existsSync)
export const exigeEscolhaV5=()=>false
export const alvoV5=stop,travaV5=stop,pausaV5=stop,localizarV5=stop,verificarProcessosV5=stop,passoLocalV5=stop,
  compararTentativaV5=stop,conferirFonteV5=stop,comLeituraExclusiva=stop,confirmarStatusPausaV5=stop,consultarDecisao=stop,
  codexView=stop,vincularV5=stop,painelAntigo=stop,contextoMonitorV5=stop,dadosMonitorV5=stop
`
const readme = `Agentic Software Factory | Local test build

Extract into a new folder. Requires Git and Node.js 24 or newer. Run Verificar Windows.cmd on Windows
for an isolated check. This test build is unsigned. Keep the stable installation separate.
Run node factory.mjs to choose a shell. On Windows you can open Agentic Software Factory.cmd.
To use an existing shell run bash ./factory.sh in Bash or .\\factory.ps1 in PowerShell.
From a clone root, node /path/to/factory.mjs --changes 01 summarizes local sprint changes.
Append --demo for an offline demo. No login is required. Use a new, trusted test clone with sample data.
K opens project connections. Start with local processing. To allow a provider, configure it in K.
Use the shield or /connections to review or revoke permissions. Only K adds new destinations.
Use K then M or /mcp to manage optional tools. Type / in Factory CLI for shortcuts.
O opens settings. 5 toggles two-line mode, 6 changes colors, 7 emphasis, 8 shell and 9 language.
S saves and Enter cancels. Fonts and font sizes are controlled by the terminal application.
N opens guided setup. C copies a specification. G authorizes planning with the selected provider.
The provider may receive your documents, answers and project context. Review the draft and its SHA-256.
Type PRD to approve product requirements. Answer one technical question at a time when needed.
Type SPEC to approve the technical version before slicing. Enter pauses review. G resumes it.
After reviewing the cards, A authorizes local writes and tests. Codex can send project data to your provider. Project code runs
with your account permissions. Keep the dashboard link and project data private. Do not use live sprints.

Português (Brasil)

Agentic Software Factory | Versão de teste local sem assinatura

Extraia em uma pasta nova, fora dos projetos e da instalação anterior. Requer Node.js 24+ e Git.
No Windows, comece por Verificar Windows.cmd. Ele usa um projeto temporário, sem instalar, chamar o Codex ou abrir o seu projeto.
Abra Agentic Software Factory.cmd e selecione um clone de teste confiável com commit inicial.
Você também pode arrastar a pasta desse clone para o arquivo .cmd. Isso abre o menu do projeto.
N abre o preparo guiado. C anexa a especificação. G autoriza planejar com o provedor selecionado.
O provedor pode receber documentos, respostas e contexto do projeto. Confira o rascunho e o SHA-256.
Digite PRD para aprovar os requisitos. Responda uma pergunta técnica por vez quando necessário.
Digite SPEC para aprovar a versão técnica antes das fatias. Enter pausa a revisão. G volta a ela.
Durante o preparo, use 1 a 4 para consultar resumo, provas, skills e eventos. ? mostra ajuda.
E consulta a aba sugerida pelo Fábio sem autorizar uma ação. Use 1 para voltar ao resumo.
K abre as conexões. Comece com processamento local. Para permitir um provedor, configure em K.
Use o escudo ou /connections para conferir ou revogar permissões. Só K inclui destinos novos.
Use K e depois M ou /mcp para ferramentas opcionais. Digite / no Factory CLI para atalhos.
O abre os ajustes. 5 alterna a faixa de duas linhas, 6 o tema, 7 o destaque, 8 o shell e 9 o idioma.
S salva os ajustes. Enter cancela. A fonte e seu tamanho são gerenciados pelo terminal.
Na raiz do clone, node /caminho/factory.mjs --changes 01 resume as mudanças da sprint local.
Abra com node factory.mjs, bash ./factory.sh ou .\\factory.ps1 no PowerShell. --demo usa dados fictícios.
Use as setas para mudar de aba e de página. FACTORY_VIEW=log mantém a saída em texto corrido.
A permite escrita local e execução de testes. Enter retorna ao menu interativo. S e S encerram.
Não selecione uma sprint em andamento. O adaptador legado e o atualizador automático estão desativados.
Em um terminal na pasta extraída, node motor/fabrica.mjs demo usa dados fictícios sem login.
O painel é local. Não compartilhe o endereço nem capturas de código, diagnósticos ou decisões.
O Codex pode enviar conteúdo ao provedor. Remova dados pessoais, segredos e documentos reais dos testes.
Projetos podem executar código com sua conta do sistema. As verificações de entrada não isolam o sistema.
GitHub é opcional, fora da preparação guiada. Não ative publicação para experimentar o fluxo.
Esta prévia não é uma release assinada. Não redistribua o arquivo nem o repositório.
`
const command = [
  '@echo off',
  'setlocal DisableDelayedExpansion',
  'title Agentic Software Factory',
  'chcp 65001 >nul',
  'node.exe "%~dp0factory.mjs" "%~1"',
  'set "rc=%errorlevel%"',
  'if not "%rc%"=="0" pause',
  'exit /b %rc%',
  '',
].join('\r\n')
const check = [
  '@echo off',
  'setlocal DisableDelayedExpansion',
  'title Agentic Software Factory - Verificacao local',
  'chcp 65001 >nul',
  'node.exe -e "process.exit(Number(process.versions.node.split(\'.\')[0]) < 24 ? 1 : 0)" >nul 2>&1',
  'if errorlevel 1 (',
  '  echo Instale o Node.js 24 ou superior e abra novamente.',
  '  pause',
  '  exit /b 1',
  ')',
  'node.exe "%~dp0verificar.mts"',
  'set "rc=%errorlevel%"',
  'pause',
  'exit /b %rc%',
  '',
].join('\r\n')

export function buildPreview(root: string): Uint8Array {
  const bundle: Record<string, Uint8Array> = {}
  const load = (path: string) => {
    let dir = root
    for (const part of path.split('/')) {
      dir = join(dir, part)
      if (lstatSync(dir).isSymbolicLink()) throw Error('Link recusado no pacote.')
    }
    if (!lstatSync(dir).isFile()) throw Error('Item irregular no pacote.')
    return readFileSync(dir)
  }
  for (const name of allowed) {
    const path = 'motor/' + name
    bundle[path] = load(path)
  }
  bundle['motor/lib/doctor/installation.mjs'] = strToU8('export const getLauncher=()=>undefined\n')
  bundle['motor/compat/unavailable.mjs'] = strToU8(unsupported)
  for (const name of carriers)
    bundle['motor/compat/' + name + '.mjs'] = strToU8("export * from './unavailable.mjs'\n")
  const version = JSON.parse(load('motor/package.json').toString('utf8')).version
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Versão inválida.')
  bundle['motor/package.json'] = strToU8(JSON.stringify({ private: true, type: 'module', version }))
  for (const name of ['factory.mjs', 'changes.mjs', 'factory.sh', 'factory.ps1'])
    bundle[name] = load(name)
  bundle['LEIA-ME.txt'] = strToU8(readme)
  bundle['Agentic Software Factory.cmd'] = strToU8(command)
  bundle['Verificar Windows.cmd'] = strToU8(check)
  bundle['verificar.mts'] = load('tools/verify-preview.mts')
  return zipSync(bundle, { level: 7, mtime: new Date(2026, 0, 1, 0, 0, 0) })
}

// The fixtures always expand a freshly built, allowlisted preview into a new folder.
export function extractPreview(root: string, destination: string) {
  const files = unzipSync(buildPreview(root))
  mkdirSync(destination)
  for (const [path, bytes] of Object.entries(files)) {
    const file = join(destination, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes, { flag: 'wx' })
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const root = resolve(import.meta.dirname, '..')
  const dest = join(root, 'dist', 'Agentic-Software-Factory-Preview.zip')
  mkdirSync(dirname(dest), { recursive: true })
  writeFileSync(dest, buildPreview(root), { mode: 0o600 })
  console.log('Prévia local gerada em dist/. Sem atualização ou publicação.')
}
