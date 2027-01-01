import {tela,appearance} from './visual.mjs'
import {decisao} from './politica.mjs'
import {estrategia} from './estrategia.mjs'
import fs from 'node:fs'
import {join,dirname,basename} from 'node:path'
import {homedir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {setTimeout as espera} from 'node:timers/promises'
import {texto,conferirBasePlanejamento} from '../base.mjs'
import {abs,exists,local,str,hash,read,json,encode,newFile,mkdir,git,gitBytes,now,same} from '../perfil-io.mjs'
import {contextoDoctor} from './alvo.mjs'
import {catalogar,grupo,planoPara} from './regras.mjs'
import {exigir} from './erros.mjs'
import {verificarProcessosV5} from '../../compat/doctor-v5.mjs'

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const mudou=(v,msg='O estado ou os arquivos mudaram durante a conferência.')=>exigir(v,'MUDOU',msg,'Aguarde o fim da escrita e repita o diagnóstico.')
function privado(c){
  const p=local(abs(homedir()),'.agentic-factory/projects/'+basename(c.dir)+'/doctor')
  mudou(same(p,join(c.dir,'doctor')),'Área de recuperação redirecionada.')
  return p
}
function linhas(w){
  const raw=gitBytes(w,'status','--porcelain=v1','--no-renames','-z','--untracked-files=all','--ignore-submodules=none')
  return new TextDecoder('utf-8',{fatal:true}).decode(raw).split('\0').filter(Boolean).sort()
}
const indice=w=>new Set(git(w,'ls-files','-z').split('\0').filter(Boolean))
export function verificarHistorico(dir,restaurar){
  if(!exists(dir))return
  for(const id of fs.readdirSync(dir)){
    if(!uuid.test(id)||id===restaurar)continue
    const p=local(dir,id)
    if(exists(join(p,'plano.json'))&&!exists(join(p,'restaurado.json'))&&
       (!exists(join(p,'concluido.json'))||exists(join(p,'restaurando.json'))))
      exigir(false,'INCOMPLETO','A operação '+id+' foi interrompida.','Revise o recibo e use doctor --restore '+id+' antes de prosseguir.')
  }
}
function documentosIniciais(root,linhasGit){
  if(!linhasGit.length||linhasGit.length>3)return
  const pasta=local(root,'.factory')
  if(exists(pasta)&&fs.readdirSync(pasta).some(n=>/^(?:sprint-|wt$|handoff(?:\.md|\.controle\.json)$)/i.test(n)))return
  const nomes=linhasGit.map(x=>x.slice(3))
  if(new Set(nomes.map(n=>basename(n).toLowerCase())).size!==nomes.length)return
  // O guia valida o conteúdo depois. O diagnóstico só consulta nomes e metadados.
  for(const nome of nomes){
    const stat=fs.lstatSync(local(root,nome))
    if(!stat.isFile()||stat.size<21||stat.size>300000)return
  }
  return nomes
}
function snapshot(cwd,id,locks,restaurar,examinarBase=false){
  const b=contextoDoctor(cwd,id,locks), {a,c}=b
  const dir=privado(c)
  verificarHistorico(dir,restaurar)
  const linhasGit=linhas(a.wt), index=indice(a.wt)
  // Preserve o diagnóstico de trabalho local, caches e filas com executor próprio.
  if(examinarBase&&a.tipo==='git'&&!a.perfilHash&&
    linhasGit.every(x=>/^\?\? (?:(?:docs|\.factory)\/)?(?:spec|prd|respostas-grill-me)\.md$/i.test(x))){
    // Antes da primeira execução, o plano guiado ainda não tem estado.json para identificar a sprint.
    exigir(!exists(local(c.root,'.factory/sprint-01/execucao/PAUSAR')),'PAUSA_MANUAL',
      'Pausa manual presente.','Confirme a situação no controlador original. A pausa foi preservada.')
    conferirBasePlanejamento(a.branch,appearance.language)
    const documentos=documentosIniciais(c.root,linhasGit)
    if(documentos)return {...b,documentos}
  }
  const itens=planoPara(a.wt,linhasGit,index)
  const plano=hash(JSON.stringify([b.selo,itens]))
  return {...b,dir,index,itens,plano,linhasGit}
}
function relatorio(s){
  const {tipo,sprint,tarefa,etapa,branch,head,revisao,rodada,retomavel,vinculado,leitura}=s.a
  const grupos=s.itens.map(x=>({regra:x.regra,caminho:texto(x.caminho,512),arquivos:x.arquivos.length,bytes:x.bytes}))
  const arquivos=grupos.reduce((n,g)=>n+g.arquivos,0)
  const proxima=s.a.incidente?'Incidente '+s.a.incidente.codigo+' · prova '+s.a.incidente.prova+
    (s.a.incidente.modo==='retry'?' · repetir com espera limitada.':' · preparar somente com falha prevista e verificar novamente.') :
    arquivos?'A recuperação move somente os caches identificados para uma pasta privada.':
    leitura?'O revisor pendente ainda precisa confirmar a leitura. A nova tentativa cabe ao controlador.':
    retomavel?'O controlador pode reavaliar a retomada.':'Nenhuma correção de cache necessária.'
  return {status:arquivos?'REPARAVEL':'LIMPO',tipo,sprint,tarefa,etapa,rodada,branch:texto(branch),head,revisao,
    retomavel,vinculado,perfilHash:s.a.perfilHash,execucao:s.a.execucao,pausaLeitura:s.a.pausaLeitura,pausaSolicitada:s.a.pausaSolicitada,
    regra:s.a.regra,incidente:s.a.incidente,recuperacao:s.a.recuperacao,leitura:!!leitura,grupos,arquivos,proxima,snapshot:s.plano,checkpoint:s.checkpoint}
}
function bloquear(e){
  const ocupado=['EPERM','EACCES','EBUSY','ETXTBSY'].includes(e.code)
  const proxima=ocupado?'Aguarde a sincronização ou o build terminar. Confira as permissões do caminho.':
    e.code==='EXDEV'?'A área privada e o projeto precisam estar no mesmo volume para mover sem cópia.':
    e.acao||'Confira o projeto e os arquivos locais. A execução continua parada.'
  return {status:'BLOQUEADO',codigo:e.codigo||e.code||'INSPECAO',motivo:texto(e.message,450),proxima:texto(proxima,500),
    ...(e.codigo==='BASE_INCOMPATIVEL'?{motivo:e.motivo,branch:e.branch,retomavel:false}:{}),
    ...(e.codigo==='LIMITE_V5'?{tipo:'v5',sprint:e.sprint,tarefa:e.tarefa,etapa:'LIMITE',rodada:e.rodada,retomavel:false}:{}),
    recibo:e.recibo}
}
async function reservado(s,fn){
  if(s.a.tipo==='v5')verificarProcessosV5()
  const marcas=new Map(),dono=encode({pid:process.pid,executor:'factory-doctor',inicio:now(),nonce:randomUUID()})
  try{
    for(const p of s.locks){
      try{newFile(p,dono)}catch{exigir(false,'OCUPADO','Uma reserva está ocupada ou indisponível.','Confira o executor atual. As reservas anteriores foram preservadas.')}
      marcas.set(p,dono)
    }
    return await fn(marcas)
  }finally{
    let perda=false
    for(const [p,v] of [...marcas].reverse()){
      try{if(str(p)===v)fs.unlinkSync(p);else perda=true}catch{perda=true}
    }
    mudou(!perda,'Uma reserva mudou ou não pôde ser liberada. Confira os processos.')
  }
}
const checarGrupo=(raiz,g,index)=>mudou(igual(catalogar(raiz,g,index),g),'Conteúdo alterado em '+g.caminho)
function transferir(de,para,g,index){
  const a=local(de,g.caminho),b=local(para,g.caminho)
  checarGrupo(de,g,index)
  exigir(!exists(b),'DESTINO_OCUPADO','O caminho já existe em '+g.caminho,'Preserve as duas versões e compare o conteúdo antes de decidir.')
  mkdir(dirname(b))
  mudou(local(para,g.caminho)===b&&!exists(b))
  fs.renameSync(a,b)
}
function pastas(id,s){
  exigir(uuid.test(id),'RECIBO','Identificador de recibo inválido.')
  const dest=local(s.dir,id)
  return {dest,area:local(dest,'arquivos'),plano:local(dest,'plano.json')}
}
async function aplicar(s,locks){
  // Duas amostras, sob reserva, antes de qualquer movimentação.
  await espera(250)
  const conferir=()=>snapshot(s.c.root,s.a.sprint,locks)
  mudou(conferir().plano===s.plano)
  const id=randomUUID(), {dest,area,plano}=pastas(id,s),movidos=[]
  mkdir(s.dir)
  fs.mkdirSync(dest,{mode:0o700})
  fs.mkdirSync(area,{mode:0o700})
  if(s.a.estado){
    const bytes=read(s.a.estado)
    newFile(join(dest,'estado.json'),bytes)
    mudou(read(join(dest,'estado.json')).equals(bytes))
  }
  const {head,wt,branch}=s.a
  const registro={formato:1,id,inicio:now(),head,wt,branch,selo:s.selo,snapshot:s.plano,itens:s.itens}
  newFile(plano,encode(registro))
  try{
    for(const [i,g] of s.itens.entries()){
      const atual=contextoDoctor(s.c.root,s.a.sprint,locks)
      mudou(atual.selo===s.selo)
      const restantes=s.itens.slice(i).flatMap(x=>x.arquivos.map(f=>'?? '+x.caminho+(f.nome?'/'+f.nome:''))).sort()
      mudou(igual(linhas(wt),restantes))
      transferir(wt,area,g,s.index)
      movidos.push(g)
      checarGrupo(area,g,s.index)
    }
    const fim=snapshot(s.c.root,s.a.sprint,locks,id)
    mudou(fim.selo===s.selo&&!fim.linhasGit.length,'Worktree ou estado mudou depois do reparo.')
    for(const g of s.itens)checarGrupo(area,g,s.index)
    newFile(join(dest,'concluido.json'),encode({fim:now(),plano:hash(read(plano))}))
    return {...relatorio(fim),status:'REPARADO',recibo:id,backup:dest,preservados:relatorio(s).arquivos}
  }catch(e){
    e.recibo=id
    // Sem sobrescrever conteúdo recriado, inclusive numa nova sincronização.
    try{
      for(const g of movidos.reverse()){
        mudou(contextoDoctor(s.c.root,s.a.sprint,locks).selo===s.selo)
        transferir(area,wt,g,s.index)
        checarGrupo(wt,g,s.index)
      }
      newFile(join(dest,'restaurado.json'),encode({fim:now(),motivo:'reversao-automatica'}))
    }catch{
      e.codigo='INCOMPLETO'
      e.acao='Recuperação parcial preservada em '+dest+'. Confira o recibo e use doctor --restore '+id+'.'
    }
    throw e
  }
}
function restaurar(s,id,locks){
  const {dest,area,plano}=pastas(id,s), r=json(plano)
  const concluido=local(dest,'concluido.json')
  exigir(!exists(join(dest,'restaurado.json')),'JA_RESTAURADO','Este recibo já foi restaurado.')
  if(exists(concluido))mudou(json(concluido).plano===hash(read(plano)),'O manifesto do backup mudou.')
  mudou(r.id===id&&r.formato===1&&r.wt===s.a.wt&&r.branch===s.a.branch&&r.head===s.a.head&&r.selo===s.selo&&
    hash(JSON.stringify([s.selo,r.itens]))===r.snapshot,'O recibo pertence a outra versão, tarefa ou árvore.')
  const pendentes=[]
  for(const g of r.itens){
    const a=g.arquivos[0],n=g.caminho+(a.nome?'/'+a.nome:'')
    mudou(grupo(n)?.caminho===g.caminho)
    const tem=exists(local(area,g.caminho))
    if(tem)exigir(!exists(local(r.wt,g.caminho)),'DESTINO_OCUPADO','Já existe conteúdo no destino.','Preserve a versão atual e o backup.')
    checarGrupo(tem?area:r.wt,g,s.index)
    if(tem)pendentes.push(g)
  }
  const inicio=local(dest,'restaurando.json')
  if(!exists(inicio))newFile(inicio,encode({inicio:now()}))
  for(const g of pendentes){
    mudou(contextoDoctor(s.c.root,s.a.sprint,locks).selo===s.selo)
    transferir(area,r.wt,g,s.index)
    checarGrupo(r.wt,g,s.index)
  }
  newFile(join(dest,'restaurado.json'),encode({fim:now()}))
  return {status:'RESTAURADO',recibo:id,proxima:'Caches devolvidos. A fila e os pareceres continuam intactos.'}
}
export async function doctor(op={}){
  // Esperas breves só para leituras ocupadas. Nunca repetir uma transação.
  let r=await diagnosticar(op)
  if(!op.fix&&!op.restore)for(const ms of [100,350,800]){
    if(!['EBUSY','ETXTBSY'].includes(r.codigo))break
    await espera(ms)
    r=await diagnosticar(op)
  }
  return decisao(r,op.cwd)
}
async function diagnosticar({cwd=process.cwd(),id,fix=false,restore,esperado,confirmacaoPausa}={}){
  try{
    const s=snapshot(cwd,id,undefined,restore,!fix&&!restore)
    if(esperado)mudou(esperado===s.plano)
    if(s.documentos){
      const en=appearance.language==='en'
      return {status:'AGUARDANDO',codigo:'DOCUMENTO_LOCAL',tipo:'git',retomavel:false,
        branch:texto(s.a.branch),head:s.a.head,
        motivo:(en?'Untracked planning documents':'Documentos de planejamento fora do Git')+' · '+s.documentos.join(' · '),
        proxima:en?'Open the project menu and press N to review the documents. Implementation needs separate approval.':
          'Abra o menu do projeto e pressione N para revisar os documentos. A implementação exige autorização separada.'}
    }
    if(restore)return await reservado(s,locks=>{
      const atual=snapshot(cwd,id,locks,restore)
      mudou(atual.plano===s.plano)
      return restaurar(atual,restore,locks)
    })
    if(s.a.pausaSolicitada&&confirmacaoPausa!==s.checkpoint){
      return {...relatorio(s),status:'BLOQUEADO',retomavel:false,codigo:'RETOMAR_V5',
        motivo:'A coordenação registrou uma pausa solicitada. Os três pareceres conferem.',
        proxima:'Para encerrar esta pausa, pressione A no menu interativo do Doctor. Enter mantém a fila pausada.'}
    }
    if(s.a.pausaLeitura&&confirmacaoPausa!==s.checkpoint){
      const base=relatorio(s)
      return {...base,status:'BLOQUEADO',retomavel:false,codigo:'RELEITURA_V5',
        motivo:'A passagem confirma a interrupção de '+base.revisao.pendentes[0]+' sem recibo de leitura. Os três pareceres conferem.',
        proxima:'No Factory Doctor interativo, A solicita uma única retomada à V5.2.3 após conferir o status nativo. Enter mantém a pausa.'}
    }
    if(!fix||!s.itens.length)return estrategia(relatorio(s),s)
    return await reservado(s,locks=>aplicar(s,locks))
  }catch(e){return bloquear(e)}
}
export function mostrar(r){
  console.log(tela.diagnostico(r))
}

// Conferência já dentro da reserva do lançador. A leitura anterior não concede
// autorização para outra árvore, outra etapa ou outra versão do controlador.
export function validarEntrega(cwd,resultado,proprias=new Map()){
  const s=snapshot(cwd,resultado.sprint,proprias)
  mudou(s.plano===resultado.snapshot&&!s.linhasGit.length&&s.a.retomavel&&s.a.tipo===resultado.tipo)
  if(s.a.incidente||resultado.incidente)mudou(s.a.regra===resultado.regra&&s.a.recuperacao===resultado.recuperacao&&
    igual(s.a.incidente,resultado.incidente),'O incidente mudou durante a entrega.')
  if(s.a.exclusiva?.leituras||resultado.exclusiva?.leituras)
    mudou(resultado.recuperacao===s.a.recuperacao&&igual(s.a.exclusiva,resultado.exclusiva)&&igual(s.a.revisao,resultado.revisao)&&
      s.a.head===resultado.head&&s.a.rodada===resultado.rodada&&s.a.tarefa===resultado.tarefa,'O lote de leituras mudou antes da entrega.')
  exigir(!s.a.pausaSolicitada||resultado.confirmacaoPausa===s.checkpoint&&resultado.pausaSolicitada===true&&!resultado.pausaLeitura,
    'RETOMAR_V5','A retomada precisa de uma escolha para esta pausa.','Confira o cartão e use A na janela interativa.')
  exigir(!s.a.pausaLeitura||resultado.confirmacaoPausa===s.checkpoint&&resultado.pausaLeitura===true,
    'RELEITURA_V5','A revisão pausada depende de uma nova escolha no Doctor.','Confira o cartão e use A na janela interativa.')
  return s.a
}
export function ultimoRecibo(cwd=process.cwd(),id){
  const dir=privado(contextoDoctor(cwd,id).c)
  if(!exists(dir))return
  const opcoes=fs.readdirSync(dir).filter(x=>uuid.test(x)).map(x=>{
    const pasta=local(dir,x)
    if(!exists(join(pasta,'plano.json'))||exists(join(pasta,'restaurado.json')))return
    const plano=json(local(pasta,'plano.json'))
    return {id:x,inicio:plano.inicio,incompleto:!exists(join(pasta,'concluido.json'))||exists(join(pasta,'restaurando.json'))}
  }).filter(Boolean)
  return opcoes.sort((a,b)=>Number(b.incompleto)-Number(a.incompleto)||b.inicio.localeCompare(a.inicio))[0]
}
