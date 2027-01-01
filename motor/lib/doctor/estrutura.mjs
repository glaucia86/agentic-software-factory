// A consulta usa só metadados dos níveis conhecidos. Não carrega scripts do projeto.
import {mkdirSync, readdirSync, lstatSync,writeFileSync} from 'node:fs'
import {appearance} from './visual.mjs'
import {translate} from './locale.mjs'
import {join,dirname} from 'node:path'
import {contexto,exclusivo,privado,ok,texto,processo} from '../base.mjs'
import {local,exists,environment,abs,git,same} from '../perfil-io.mjs'
import {contextoDoctor} from './alvo.mjs'

export function criarRaiz(c){
  const dir=local(c.r,'.factory')
  privado(c)
  if(exists(dir)){
    ok(lstatSync(dir).isDirectory(),'.factory precisa ser uma pasta local.')
    return false
  }
  mkdirSync(dir,{mode:0o700})
  return true
}
export async function inicializarGit(r,cwd=process.cwd()){
  if(r.tipo!=='git'||!['LIMPO','REPARAVEL'].includes(r.status)||exists(local(cwd,'.factory')))return false
  const c=contexto(cwd,'01')
  return exclusivo(c,async marcas=>{
    const atual=contextoDoctor(cwd,undefined,marcas)
    ok(atual.a.tipo==='git'&&atual.checkpoint===r.checkpoint&&atual.a.head===r.head,'A origem mudou antes da criação de .factory.')
    return criarRaiz(c)
  })
}
export function estrutura(root=process.cwd()){
  const dir=local(root,'.factory')
  if(!exists(dir))return {presente:false,sprints:[]}
  const lista=readdirSync(dir,{withFileTypes:true})
  const sprints=lista.filter(x=>x.isDirectory()&&/^sprint-[a-z0-9][a-z0-9-]{0,30}$/.test(x.name)).map(x=>{
    const sub=local(dir,x.name)
    const nomes=readdirSync(sub,{withFileTypes:true})
    function arquivos(pasta){
      return nomes.some(x=>x.name===pasta&&x.isDirectory())?readdirSync(local(sub,pasta),{withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.name):[]
    }
    const op=arquivos('operacao'),t=arquivos('tickets'),e=arquivos('execucao')
    return {id:x.name,areas:['tickets','operacao','execucao'].filter(n=>nomes.some(x=>x.isDirectory()&&x.name===n)),
      tickets:t.filter(x=>/^T\d{2,3}\.md$/i.test(x)).length,contratos:op.filter(x=>/^C\d+\.md$/i.test(x)).length,
      validacao:op.includes('validacao.md'),passagem:e.includes('HANDOFF-SESSION.md'),
      plano:nomes.some(x=>x.isFile()&&x.name==='implementation-slices.md'),
      arquivosOperacionais:op.filter(x=>/\.(?:bak|ps1|py|mjs)$/i.test(x)).length}
  })
  return {presente:true,sprints}
}
export function mostrarEstrutura(cwd){
  const tr=s=>translate(appearance.language,s)
  const r=estrutura(cwd)
  console.log('\n.factory · '+tr('consulta local')+' · '+tr(r.presente?'presente':'ausente'))
  for(const s of r.sprints){
    console.log(texto(s.id)+' · '+s.tickets+tr(' cartões')+' · '+s.contratos+tr(' contratos')+' · '+s.areas.join(', '))
    console.log(tr('  Plano ')+tr(s.plano?'presente':'não localizado')+' · '+tr('validação ')+tr(s.validacao?'presente':'não localizada')+' · '+tr('passagem ')+tr(s.passagem?'presente':'não localizada'))
    if(s.arquivosOperacionais)console.log(tr('  Scripts ou cópias em operação')+' · '+s.arquivosOperacionais+' · '+tr('preservados, sem execução.'))
  }
}

// Antes do primeiro commit ainda não há HEAD para conferir. O menu pode
// preparar a pasta local. Nunca cria .git, branch, commit ou sprint.
export function semBase(root=process.cwd(),includePrepared=false){
  if(Object.keys(process.env).some(x=>/^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES)$/i.test(x)&&process.env[x]))return
  if((!includePrepared&&exists(local(root,'.factory')))||dirname(root)===root)return
  const gitTop=processo(root,['git','rev-parse','--show-toplevel'])
  if(gitTop.code===0){
    const c=environment(root)
    if(!same(abs(root),c.root)||!same(abs(c.root),abs(git(root,'worktree','list','--porcelain','-z').split('\0')[0].slice(9))))return
    if(processo(root,['git','rev-parse','--verify','-q','HEAD']).code!==1)return
    if(['agentic-factory.lock','fabrica-afk.lock','index.lock','MERGE_HEAD','CHERRY_PICK_HEAD','rebase-apply','rebase-merge'].some(x=>exists(join(c.common,x))))return
    if(git(root,'ls-files','--','.factory'))return
    return 'SEM_COMMIT'
  }
  for(let x=root;;x=dirname(x)){
    if(exists(join(x,'.git'))||exists(join(x,'HEAD'))&&exists(join(x,'objects')))return
    if(x===dirname(x))break
  }
  if(gitTop.code===128)return 'SEM_GIT'
}
export async function iniciarSemBase(root,motivo){
  ok(motivo&&semBase(root)===motivo,'A pasta mudou. Reabra a consulta.')
  if(motivo==='SEM_COMMIT'){
    const c=contexto(root,'01')
    return exclusivo(c,async()=>{
      ok(processo(root,['git','rev-parse','--verify','-q','HEAD']).code===1&&!exists(join(c.common,'index.lock')),'O Git mudou durante o preparo.')
      return criarRaiz(c)
    })
  }
  mkdirSync(local(root,'.factory'),{mode:0o700})
  writeFileSync(local(root,'.factory/.gitignore'),'*\n',{flag:'wx',mode:0o600})
}
