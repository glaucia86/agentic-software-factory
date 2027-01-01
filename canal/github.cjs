// Distribuição da ferramenta. Não recebe diretório, comandos ou credenciais do projeto.
const fs = require('node:fs')
const { dirname, join, relative } = require('node:path')
const { pathToFileURL } = require('node:url')
const { spawnSync } = require('node:child_process')
const { createHash } = require('node:crypto')

const repo = 'glaucia86/agentic-software-factory'
const id = 1518911089
const inicio = '0366eb564ed49520f0e5400fa4d582dae331ec3cb396d34fb9710ccbf2f3a80b'
const pasta = app => join(dirname(app), 'github', String(id))
const exigir = (ok, texto) => { if (!ok) throw Error(texto) }
const digest = b => createHash('sha256').update(b).digest('hex')

function executar(args, maxBuffer = 1024*1024, timeout = 7000) {
  const r = spawnSync(process.platform === 'win32' ? 'gh.exe' : 'gh', args, {
    cwd: __dirname, timeout, maxBuffer, windowsHide:true, shell:false,
    stdio: ['ignore','pipe','pipe'],
    env: {...process.env, GH_HOST:'github.com', GH_PROMPT_DISABLED:'1',
      GH_NO_UPDATE_NOTIFIER:'1', GH_PAGER:'cat', NO_COLOR:'1'}
  })
  exigir(r.status === 0 && !r.error,'GitHub indisponível. Confira a rede e o acesso do GitHub CLI ao repositório da Factory.')
  return r.stdout
}

const api = (gh,rota='',...opcoes) =>
  gh(['api','--hostname','github.com','repos/'+repo+rota,...opcoes])
function metadados(gh) {
  const r = JSON.parse(api(gh))
  exigir(r.id === id && r.full_name === repo && r.private === false && r.visibility === 'public' && r.owner?.id === 1631477,
    'Identidade ou visibilidade divergente no GitHub.')
  const release = JSON.parse(api(gh,'/releases/latest'))
  exigir(release.draft === false && release.prerelease === false && release.published_at &&
    typeof release.tag_name === 'string' && /^v\d+\.\d+\.\d+$/.test(release.tag_name),
    'A release precisa ser estável e publicada.')
  return {release,versao:release.tag_name.slice(1)}
}
function conferirPasta(dir) {
  for (const p of [dirname(dir),dir]) {
    const st = fs.lstatSync(p)
    exigir(st.isDirectory() && !st.isSymbolicLink(),'Pasta do canal inválida.')
  }
}
function iniciador(app) {
  const p = join(app,'iniciar.cjs')
  exigir(fs.lstatSync(p).isFile() && digest(fs.readFileSync(p)) === inicio,
    'Iniciador incompatível. Confira a instalação.')
  return p
}
async function consultar(app, gh=executar) {
  const base = require(iniciador(app))
  const atual = base.ponteiro(app)
  const motor = base.motor(app,atual.id)
  const modulo = 'lib/distribuicao/canal.mjs'
  if (!Object.hasOwn(motor.lista.arquivos,modulo)) return 'LOCAL'
  const lib = await import(pathToFileURL(join(dirname(motor.arquivo),modulo)).href)
  const canal = lib.lerCanal(app)
  const destino = pasta(app)
  if (!canal.ativo || canal.tipo !== 'pasta' || relative(canal.origem,destino) !== '') return 'LOCAL'
  conferirPasta(destino)
  const {release,versao} = metadados(gh)
  if (base.comparar(versao,atual.teto || motor.lista.versao) <= 0) return 'ATUAL'
  const anexos = release.assets.filter(a=>a.name === lib.arquivo)
  const a = anexos[0]
  exigir(anexos.length === 1 && Number.isSafeInteger(a.id) && a.id>0 && a.state === 'uploaded' &&
    Number.isSafeInteger(a.size) && a.size>0 && a.size<=lib.max,'Pacote ausente ou inválido.')
  const dados = gh(['api','--hostname','github.com','repos/'+repo+'/releases/assets/'+a.id,
    '-H','Accept: application/octet-stream'],lib.max,22000)
  exigir(a.size === dados.length && (!a.digest || a.digest === 'sha256:'+digest(dados)),
    'Conteúdo diferente do anunciado na release.')
  const pacote = lib.verificar(dados,canal.publica)
  exigir(pacote.v === versao,'A versão assinada diverge da tag.')
  exigir(digest(pacote.arquivos.get('lib/iniciar.cjs')) === inicio,'A release exige outro iniciador.')
  // A rede fica fora da reserva. Uma troca local prevalece sobre a resposta atrasada.
  return base.exclusivo(app,()=>{
    exigir(JSON.stringify(canal)===JSON.stringify(lib.lerCanal(app)) &&
      JSON.stringify(atual)===JSON.stringify(base.ponteiro(app)),'Canal ou instalação mudou durante a consulta.')
    conferirPasta(destino)
    const alvo = join(destino,lib.arquivo)
    if (fs.lstatSync(alvo,{throwIfNoEntry:false})) {
      const anterior = base.ler(destino,lib.arquivo)
      if (anterior.equals(dados)) return 'PRONTA'
      exigir(base.comparar(versao,lib.verificar(anterior,canal.publica).v)>0,'Pacote já recebido preservado.')
    }
    base.gravar(destino,lib.arquivo,dados)
    return 'PRONTA'
  })
}
async function abrir(app,args) {
  const entrada = iniciador(app)
  if (!args.length || args[0] === '--verificar') {
    try {
      const status = await consultar(app)
      if (status === 'PRONTA') console.log('GitHub · pacote assinado recebido. Iniciando os autotestes.')
      if (args.length) console.log('Canal GitHub · '+status)
    } catch {
      console.warn('GitHub · consulta adiada. Confira gh auth status e a assinatura da release. Usando o canal local.')
    }
  }
  const p = spawnSync(process.execPath,[entrada,...args],{cwd:app,shell:false,stdio:'inherit'})
  process.exitCode = p.status ?? 1
}
module.exports = {consultar,executar,metadados,api,pasta,repo,inicio}
if (require.main === module) abrir(__dirname,process.argv.slice(2)).catch(e=>{
  console.error('Factory · '+e.message)
  process.exitCode=1
})
