import fs from 'node:fs'
import { join, resolve, relative, dirname } from 'node:path'
import { homedir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'

const raiz = resolve(import.meta.dirname,'..')
const fonte = join(raiz,'motor')
const hash = b => createHash('sha256').update(b).digest('hex')
const exigir = (ok,msg) => { if(!ok) throw Error(msg) }
const ler = p => {
  exigir(fs.lstatSync(p).isFile(),'Arquivo irregular no pacote.')
  return fs.readFileSync(p)
}
export function conferirPacote(dir=raiz) {
  const resumo = JSON.parse(ler(join(dir,'canal','pacote.json')))
  for (const p of ['motor/arquivos.json','canal/github.cjs','canal/instalar.mjs'])
    exigir(hash(ler(join(dir,p))) === resumo[p],'O pacote mudou em '+p+'. Extraia a release completa.')
  const m = JSON.parse(ler(join(dir,'motor','arquivos.json')))
  for (const [n,h] of Object.entries(m.arquivos)) {
    exigir(n.split('/').every(x=>/^[a-zA-Z0-9_][a-zA-Z0-9_ .-]*$/.test(x)) &&
      hash(ler(join(dir,'motor',n))) === h,'Arquivo divergente no motor.')
  }
  exigir(m.versao===resumo.versao,'Versão divergente.')
  return resumo
}

const resumo = conferirPacote()
const github = createRequire(import.meta.url)('./github.cjs')
const { instalar } = await import('../motor/lib/instalar.mjs')
const { default:base } = await import('../motor/lib/iniciar.cjs')
const { lerCanal,arquivo } = await import('../motor/lib/distribuicao/canal.mjs')
const { abs,local,mkdir,installFile,exists } = await import('../motor/lib/perfil-io.mjs')

const {atalhosWindows,comandoCanal:cmd} = await import('../motor/lib/atalhos.mjs')

// Exact launcher shipped by 0.4.0 and the 0.4.1 previews. Never replace a custom copy.
const anterior = '649b0c2d4eff2fc45e40c67ed2823db5eafeff0de3954a20e2d17270f12b29aa'
function ponteAnterior(app,entrada) {
  const path = local(app,'github.cjs')
  if(!exists(path)) return
  const salvo = base.ler(app,'github.cjs')
  if(salvo.equals(entrada)) return
  exigir(hash(salvo)===anterior,'Iniciador GitHub personalizado preservado. Confira a instalação existente.')
  const copia = local(app,'github-040.cjs')
  exigir(!exists(copia)||base.ler(app,'github-040.cjs').equals(salvo),'Cópia anterior diferente preservada.')
  return salvo
}

function desktop() {
  if(process.platform!=='win32') return
  const ps = join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const r = spawnSync(ps,['-NoProfile','-NonInteractive','-Command',
    "[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);[Console]::Write([Environment]::GetFolderPath('DesktopDirectory'))"],
    {windowsHide:true,encoding:'utf8',timeout:10000})
  if (r.status===0 && r.stdout.trim()) return abs(r.stdout.trim())
}

export function instalarCanal(home,area,{nativo=false}={}) {
  const priv = local(abs(home),'.agentic-factory')
  const app = local(priv,'app')
  const entrada = ler(join(raiz,'canal','github.cjs'))
  exigir(hash(entrada)===resumo['canal/github.cjs'] &&
    hash(ler(join(fonte,'lib','iniciar.cjs')))===github.inicio,'Ponte de distribuição incompatível.')
  const nome = 'Agentic Factory.cmd'
  ponteAnterior(app,entrada)
  const {iniciar}=instalar(fonte,home)
  const ativo = base.exclusivo(app,()=>{
    const salvo = ponteAnterior(app,entrada)
    if(salvo){
      installFile(local(app,'github-040.cjs'),salvo)
      base.gravar(app,'github.cjs',entrada)
    }
    installFile(local(app,'github.cjs'),entrada)
    installFile(local(app,nome),cmd)
    const c = lerCanal(app)
    const destino = local(priv,relative(priv,github.pasta(app)))
    const padrao = local(priv,'receber')
    if(c.tipo!=='pasta') return false
    if (relative(c.origem,destino)==='') return c.ativo
    // Não mude um canal personalizado, desativado ou com entrega local pendente.
    if (!c.ativo || relative(c.origem,padrao)!=='' || exists(local(padrao,arquivo))) return false
    mkdir(destino)
    base.gravar(app,'canal.json',JSON.stringify({...c,origem:destino}))
    return true
  })
  let atalho = local(app,nome)
  if(nativo&&process.platform==='win32'){
    try{
      const links=atalhosWindows(app,join(dirname(iniciar),'ui','agentic-factory.ico'))
      if(links.menu)console.log('Menu Iniciar · procure por Agentic Factory')
      else console.warn('Menu Iniciar preservado. Use o caminho indicado abaixo.')
      if(links.backup)console.log('Atalho anterior guardado em '+links.backup)
      atalho=links.desktop||links.menu||atalho
      if(!links.desktop&&!links.menu)area=desktop()
    }catch{
      console.warn('O Windows não confirmou o ícone. O lançador de comando permanece disponível.')
      area=desktop()
    }
  }
  if(area) {
    try {
      const p = local(area,nome)
      installFile(p,cmd)
      atalho=p
    } catch { console.warn('Atalho existente preservado. Use o caminho indicado abaixo.') }
  }
  console.log(ativo?'Atualização automática · GitHub Releases · '+github.repo:'Canal atual preservado. GitHub não ativado.')
  console.log('Abra o atalho permanente · '+atalho)
  console.log('Nenhum projeto foi aberto. Sessões em andamento continuam na versão de origem.')
  return {atalho,github:ativo}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    exigir(Number(process.versions.node.split('.')[0])>=24,'Use Node.js 24 ou superior.')
    instalarCanal(homedir(),undefined,{nativo:true})
  } catch(e) {
    console.error('Instalação interrompida · '+e.message)
    process.exitCode=1
  }
}
