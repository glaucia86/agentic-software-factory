import fs from 'node:fs'
import {join,resolve,relative,dirname,sep} from 'node:path'
import {spawnSync} from 'node:child_process'
import {hash,ok,caminho,segDir} from '../lib/base.mjs'
import {filtrarLinha} from '../lib/observacao.mjs'
import {lerV5} from './v5-leitura.mjs'
const existe=p=>!!fs.lstatSync(p,{throwIfNoEntry:false})
const igual=(a,b)=>relative(a,b)===''
const permitido=p=>caminho(p)&&p.length<185&&/\.(?:[cm]?[jt]sx?|kt|kts|java|py|css|gradle|xml|swift|rs|go|vue|html|md|yml|yaml|json)$/i.test(p)&&
  !/(?:^|\/)(?:AGENTS\.md|CLAUDE\.md|factory|build|dist|vendor|node_modules|generated|secrets?|credentials?|local|coverage)(?:\/|$)|token|password|passwd|credencial|secret|api[-_]?key|senha|private[-_]?key|firebase|google-services|keystore|package-lock|pnpm-lock|yarn\.lock/i.test(p)
function arquivo(p,limite=16*1024*1024,final=false){
  const st=fs.lstatSync(p,{throwIfNoEntry:false})
  if(!st)return null
  ok(st.isFile()&&!st.isSymbolicLink()&&(final||st.size<=limite),'Registro redirecionado ou fora do limite.')
  const fd=fs.openSync(p,'r')
  try{
    const tam=Math.min(st.size,limite)
    const b=Buffer.alloc(tam)
    ok(fs.readSync(fd,b,0,tam,st.size-tam)===tam,'Registro em atualização.')
    const raw=b.toString('utf8').replace(/^\uFEFF/,'')
    return st.size===tam?raw:raw.slice(raw.indexOf('\n')+1)
  }finally{fs.closeSync(fd)}
}
const sha=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)
const soLeitura=['--no-pager','--no-optional-locks','--literal-pathspecs','--no-replace-objects',
 '-c','core.fsmonitor=false','-c','core.untrackedCache=false','-c','maintenance.auto=false','-c','gc.auto=0',
 '-c','core.quotePath=false','-c','diff.suppressBlankEmpty=false','-c','color.ui=false']
function gitRO(cwd,args,extra=[],aceita=[]){
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_/i.test(k)))
  Object.assign(env,{GIT_OPTIONAL_LOCKS:'0',GIT_NO_LAZY_FETCH:'1',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'',GIT_PAGER:'cat',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null'})
  const r=spawnSync('git',[...soLeitura,...extra,...args],{cwd,env,encoding:'utf8',maxBuffer:5*1024*1024,timeout:4000,windowsHide:true})
  ok(!r.error&&(r.status===0||aceita.includes(r.status)),'Consulta Git indisponível.')
  return r.stdout
}
function filtrarPatch(path,raw){
  const linhas=raw.split(/\r?\n/)
  const pos=linhas.findIndex(l=>l.startsWith('@@ '))
  if(pos<0||/-----BEGIN .*PRIVATE KEY|\x00/.test(raw))return null
  const corpo=linhas.slice(pos).filter(l=>l.length)
  return {path,add:corpo.filter(x=>x[0]==='+').length,del:corpo.filter(x=>x[0]==='-').length,cortado:corpo.length>320,
    linhas:corpo.slice(0,320).map(x=>({op:x[0],v:filtrarLinha(x.slice(1))}))}
}
function lerDiff(c,s){
  if(!sha(s.base)||s.n>21||s.fase==='ISOLAR')return {arquivos:[],aviso:'Ainda não há uma comparação Git disponível.'}
  const id='s06-t'+String(s.n).padStart(2,'0'),versao=sha(s.sha)&&s.sha!==s.base
  const vivo=s.fase==='CONSTRUIR'&&!versao
  if(!vivo&&!versao)return {arquivos:[],aviso:'Ainda não há uma candidata registrada.'}
  const w=segDir(c.r,'.factory','wt',id)
  const chave=[id,s.base,s.sha,s.fase,s.rodada].join(':')
  const anterior=c.cache
  if(anterior?.chave===chave&&Date.now()-anterior.em<(vivo?4800:13000))return anterior.item
  let cwd=c.r,gitEstado='Candidata salva',extras=[]
  const g=segDir(c.r,'.git')
  ok(existe(g),'Clone principal indisponível.')
  if(existe(w)){
    const arquivoGit=arquivo(join(w,'.git'),4096)
    ok(arquivoGit?.startsWith('gitdir: '),'Não é um worktree vinculado.')
    const idx=resolve(w,arquivoGit.slice(8).trim())
    const gerenciador=segDir(g,'worktrees')
    ok(igual(dirname(idx),gerenciador)&&fs.lstatSync(idx).isDirectory()&&igual(resolve(idx,arquivo(join(idx,'commondir'),4096).trim()),g),'Clone inesperado.')
    const [head,ref]=gitRO(w,['rev-parse','HEAD','--symbolic-full-name','HEAD']).trim().split(/\r?\n/)
    const correta=ref==='refs/heads/feat/'+id
    gitEstado=!correta?'Branch diferente da esperada':head===(versao?s.sha:s.base)?'HEAD e branch conferem':
      versao?'HEAD diferente da candidata':'HEAD diferente da base · sem candidata registrada'
    if(vivo){
      ok(correta&&sha(head),'Worktree fora da branch esperada.')
      cwd=w
      // Não executar filtros de limpeza ou processos de atributos do repositório.
      const filtros=gitRO(w,['config','--name-only','--get-regexp','^filter\\..*\\.(clean|process|required)$'],[],[1]).split(/\r?\n/).filter(Boolean)
      for(const key of filtros){
        ok(/^filter\.[a-z0-9._-]+\.(clean|process|required)$/i.test(key),'Filtro incompatível.')
        extras.push('-c',key+(/\.required$/i.test(key)?'=false':'='))
      }
    }
  }else ok(versao,'Worktree ausente.')
  const op=['diff','--no-ext-diff','--no-textconv','--no-color','--no-renames','--no-relative','--ignore-submodules=all']
  const alvo=versao?[s.base,s.sha]:[s.base]
  const alterados=gitRO(cwd,[...op,'--numstat','-z',...alvo,'--'],extras).split('\0').filter(Boolean).map(x=>x.split('\t'))
  const novos=vivo?gitRO(w,['ls-files','--others','--exclude-standard','-z','--'],extras).split('\0').filter(Boolean):[]
  const interessantes=alterados.filter(([a,b,p,...resto])=>p&&!resto.length&&permitido(p)&&Number(a)+Number(b)<3500)
  const nomes=interessantes.map(r=>r[2]).slice(0,24)
  const arquivos=[]
  if(nomes.length){
    const bruto=gitRO(cwd,[...op,'--unified=3','--src-prefix=a/','--dst-prefix=b/',...alvo,'--',...nomes],extras)
    // Se o nome for ambíguo, não atribuir linhas a outro arquivo.
    for(const part of bruto.split(/^diff --git /m).slice(1)){
      const cab=part.slice(0,part.indexOf('\n')).replace(/\r$/,'')
      const path=nomes.find(n=>cab==='a/'+n+' b/'+n)
      if(path){
        const item=filtrarPatch(path,part)
        if(item)arquivos.push(item)
      }
    }
  }
  for(const path of novos.filter(permitido).slice(0,24-arquivos.length)){
    const partes=path.split('/'),nome=partes.pop()
    const p=join(segDir(w,...partes),nome)
    const st=fs.lstatSync(p,{throwIfNoEntry:false})
    if(!st?.isFile()||st.size>256000||st.nlink!==1)continue
    const conteudo=arquivo(p,256000)
    if(!conteudo||conteudo.includes('\0'))continue
    const linhas=conteudo.replace(/\n$/,'').split('\n')
    const item=filtrarPatch(path,'@@ -0,0 +1,'+linhas.length+' @@\n'+linhas.map(l=>'+'+l).join('\n'))
    if(item)arquivos.push(item)
  }
  const item={arquivos,gitEstado,tipoDiff:vivo?'Alterações no worktree':'Base → candidata',omitidos:alterados.length+novos.length-arquivos.length,
    aviso:'Nenhuma alteração de código visível nos limites do painel.'}
  c.cache={chave,item,em:Date.now()}
  return item
}
export function contextoMonitorV5(raiz,{semDiff=false}={}){
  const r=fs.realpathSync(raiz)
  const e=segDir(r,'.factory','sprint-06','execucao')
  const d=segDir(e,'continuidade-04-22')
  ok(existe(join(d,'estado.json')),'Escolha a raiz do clone que contém o estado da V5.')
  return {r,e,d,id:'06',semDiff}
}
export async function dadosMonitorV5(c,escolha){
  const io={
    ler:(nome,tipo)=>{
      segDir(c.r,'.factory','sprint-06','execucao','continuidade-04-22')
      return arquivo(join(nome==='fila.csv'?c.e:c.d,nome),tipo==='log'?384*1024:16*1024*1024,tipo==='log')
    },
    reservas:()=>{
      const g=segDir(c.r,'.git')
      const temGit=existe(g)
      return {sprint:arquivo(join(c.e,'s06-auto.lock'),16384),git:temGit?arquivo(join(g,'fabrica-afk.lock'),16384):null,
        extra:temGit?arquivo(join(g,'agentic-factory.lock'),16384):null,pausar:existe(join(c.d,'PAUSAR')),restrito:!temGit}
    },
    digest:hash,diff:s=>c.semDiff?{arquivos:[],aviso:'Leitura do Git desativada com --sem-diff.'}:lerDiff(c,s)
  }
  return lerV5(io,escolha)
}
