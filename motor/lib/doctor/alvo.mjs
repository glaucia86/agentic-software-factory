import {interpretar} from './incidente.mjs'
import {lerRevisaoPerfil} from '../../compat/revisao-perfil.mjs'
import {RECIBO} from './revisao.mjs'
import {conferirLeitura} from '../revisao-nativa.mjs'
import fs from 'node:fs'
import {join,dirname} from 'node:path'
import {exists,abs,local,git,checkTree,hash,str,json,fileId,inside,same,environment} from '../perfil-io.mjs'
import {LEGADO,alvoV5,arquivoV5,travaV5,pausaV5} from '../../compat/doctor-v5.mjs'
import {exigir} from './erros.mjs'

const conferir=(v,m)=>exigir(v,'ESTADO_DIVERGENTE',m,'Compare o checkpoint com o Git e mantenha os arquivos locais.')
const valido=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,30}$/.test(id)
const arq=(r,id)=>local(r,'.factory/sprint-'+id+'/execucao/estado.json')
function escolher(c,id){
  const legado=exists(arquivoV5(c.root))
  if(id!=null)conferir(valido(id),'ID de sprint inválido.')
  if(legado){
    conferir(!id||id===LEGADO,'O clone está reservado para o controlador legado.')
    return {tipo:'v5',id:LEGADO}
  }
  if(id){conferir(exists(arq(c.root,id)),'Ainda não há checkpoint para essa sprint.');return {tipo:'nativa',id}}
  const dir=local(c.root,'.factory')
  const ids=exists(dir)?fs.readdirSync(dir).filter(n=>n.startsWith('sprint-')).map(n=>n.slice(7))
    .filter(i=>valido(i)&&exists(arq(c.root,i))):[]
  if(ids.length>1)exigir(false,'ESCOLHER_SPRINT','Há várias sprints neste clone.','Indique o ID no Doctor. Opções disponíveis · '+ids.join(', '))
  return ids.length?{tipo:'nativa',id:ids[0]}:{tipo:'git'}
}
function nativa(c,id){
  const estado=arq(c.root,id),f=json(estado),e=dirname(estado),d=dirname(e)
  const docs=[estado,local(e,'HANDOFF-SESSION.md'),local(d,'plano.json'),local(d,'spec.md')]
  conferir(f.id===id&&f.raiz===c.root&&hash(str(docs[2]))===f.plano&&hash(str(docs[3]))===f.spec,'A raiz, o plano ou a especificação mudaram.')
  exigir(f.status==='PAUSADA','ETAPA_PROTEGIDA','Fila '+String(f.status)+'.','Aguarde o executor ou resolva a decisão humana no fluxo original.')
  const cartoes=[f.atual,f.previa].filter(Boolean)
  const s=cartoes.find(x=>x.id===f.cartaoParado)||f.atual
  conferir(s&&/^T\d{2,3}$/.test(s.id)&&['ISOLAR','PROVAR','REVISAR','ENTREGAR','RED','CONSTRUIR'].includes(s.etapa)&&
    !s.operacao&&!s.pr&&!s.mergePedido&&s.rodada>=1&&s.rodada<=3,'Etapa ou operação externa sem confirmação.')
  const curta=local(c.root,'.factory/handoff.md'),meta=local(c.root,'.factory/handoff.controle.json')
  if(exists(curta)||exists(meta)){
    const h=json(meta)
    conferir(h.id===id&&h.raiz===c.root&&h.execucao===f.execucao&&h.versao===f.versao&&fileId(curta)===h.hash&&!h.sessao,'Passagem curta divergente ou reservada por outra sessão.')
    docs.push(curta,meta)
  }
  for(const x of cartoes){
    const alt=x===f.previa,n='s'+id+'-'+x.id.toLowerCase(),wt=local(c.root,'.factory/wt/'+n+(alt?'-previa':''))
    conferir(/^T\d{2,3}$/.test(x.id)&&wt===x.w&&x.branch===(alt?'factory-preview/'+n.slice(1):'feat/'+n),'Worktree diferente da reserva nativa.')
    if(x!==s){
      const t=checkTree(c,wt,x.branch)
      conferir(t.head===(x.sha||x.base)&&!git(wt,'status','--porcelain=v1','--untracked-files=all'),'O outro cartão em paralelo exige conferência.')
    }
  }
  const revisoes=Object.values(s.revisoes||{})
  conferir(revisoes.every(x=>x.sha===s.sha&&x.base===s.base&&x.thread)&&new Set(revisoes.map(r=>r.thread)).size===revisoes.length,'Pareceres de outra candidata ou duplicados.')
  const head=s.sha||s.base
  conferir(!s.inventario||s.inventario===hash(JSON.stringify([head,[]])),'O checkpoint contém trabalho local que precisa ser preservado.')
  let pendentes
  if(f.recuperacao){
    const m=f.recuperacao
    conferir([RECIBO,'SERVICO_REVISAO'].includes(m.codigo)&&s.etapa==='REVISAR'&&m.id===s.id&&m.sha===s.sha&&m.rodada===s.rodada&&
      exists(meta)&&exists(curta)&&s.sha&&Array.isArray(m.papeis)&&m.papeis.length&&new Set(m.papeis).size===m.papeis.length&&
      m.papeis.every(p=>['verificacao','codigo','limpeza','seguranca'].includes(p)&&!s.revisoes?.[p])&&
      !revisoes.some(x=>x.resultado==='BLOQUEADA'),'A causa declarada não corresponde à revisão pendente.')
    if(m.codigo===RECIBO){
      conferir(!f.previa&&s===f.atual&&f.cartaoParado===s.id,'Não há revisão isolada para retomar.')
      conferirLeitura(s,m)
    }
    pendentes=m.papeis
    const provas=local(e,s.id+'/provas-'+s.sha+'.json')
    conferir(hash(str(provas))===hash(JSON.stringify(s.provas,null,2)+'\n'),'Provas diferentes da candidata.')
    docs.push(provas)
  }
  if(!f.recuperacao&&s.etapa==='REVISAR'&&Object.values(s.transferencias||{}).some(m=>m?.releitura))
    exigir(false,'LEITURA_INCERTA','Há uma releitura de revisão sem causa registrada.',
      'A passagem continua no disco. Confira o motivo da interrupção antes de solicitar outro turno.')
  for(const [papel,m] of Object.entries(s.transferencias||{})){
    conferir(/^(implementador|verificacao|codigo|limpeza|seguranca)$/.test(papel)&&m.etapa===s.etapa&&
      m.rodada===s.rodada&&s.base===m.base&&m.sha===s.sha&&m.inventario===s.inventario,'Metadados da passagem alterados.')
    const arq=local(e,s.id+'/'+papel+'/handoff.md')
    if(f.recuperacao?.codigo===RECIBO){
      const linhas=str(arq).split(/\r?\n/).filter(l=>l.startsWith('Leitura '))
      conferir(linhas.length===1&&linhas[0]==='Leitura '+m.chave,'Leitura individual ambígua.')
    }
    conferir(fileId(arq)===m.hash,'Passagem do agente divergente.')
    docs.push(arq)
  }
  return {tipo:'nativa',execucao:f.execucao,recuperacao:f.recuperacao?.codigo,sprint:id,tarefa:s.id,etapa:s.etapa,base:s.base,head,wt:s.w,branch:s.branch,rodada:s.rodada,estado,docs,
    ...(f.recuperacao?.codigo===RECIBO&&pendentes?.length>1?
      {exclusiva:{pendentes,leituras:pendentes.map(papel=>({papel,comPassagem:true})),selo:f.recuperacao.selo}}:{}),
    leitura:f.recuperacao?.codigo===RECIBO,retomavel:!f.simulacao&&!f.previa&&s.prazo>Date.now(),revisao:{recebidos:revisoes.length,pendentes,corrigir:Object.keys(s.revisoes||{}).filter(k=>s.revisoes[k].resultado==='REPROVADO')}}
}
function generico(c,p){
  const a={tipo:'git',wt:c.root,docs:[],retomavel:false}
  if(!p)return a
  conferir(p.kind==='commands','Perfil sem estado correspondente.')
  if(p.state){
    const estado=local(c.root,p.state),s=json(estado)
    conferir(['build','gate','review','ready','checks'].includes(s.stage),'Etapa de perfil sem autorização para manutenção.')
    conferir(!s.requiresHuman&&!s.paused&&!s.operationPending&&!s.requiresApproval,'Decisão ou operação do projeto pendente.')
    Object.assign(a,{tarefa:s.id,rodada:s.round,etapa:s.stage,estado,docs:[estado]})
    if(s.worktree){
      conferir(typeof s.branch==='string'&&s.branch,'Worktree do perfil sem branch.')
      a.wt=local(c.root,s.worktree);a.branch=s.branch
    }
    if(s.sha||s.head)a.head=s.sha||s.head
    if(Object.hasOwn(s,'factoryIncident'))return Object.assign(a,interpretar(s,p))
    if(Object.hasOwn(s,'reviewRecovery')){
      const {docs,...plano}=lerRevisaoPerfil(c,p,s)
      Object.assign(a,plano,{retomavel:true})
      a.docs.push(...docs)
      return a
    }
  }
  a.retomavel=!!p.checks?.length&&(!p.resume||p.resume.stages?.includes(a.etapa))
  return a
}
export function contextoDoctor(cwd,id,proprias=new Map(),examinarPedido){
  const env=Object.keys(process.env).filter(x=>/^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES)$/i.test(x)&&process.env[x])
  conferir(!env.length,'Ambiente Git redirecionado. Confira '+env.join(', '))
  const c=environment(cwd)
  conferir(same(abs(cwd),c.root),'Abra a raiz do clone de controle.')
  const gitPrincipal=git(c.root,'worktree','list','--porcelain','-z').split('\0')[0].slice(9)
  conferir(same(abs(gitPrincipal),c.root),'Abra o clone principal para respeitar as reservas de todos os worktrees.')
  const s=escolher(c,id),p=exists(c.profile)?json(c.profile):null
  if(p)conferir(p.version===1&&same(p.root,c.root),'Perfil privado de outra raiz.')
  const locks=[c.mutex,join(c.common,'fabrica-afk.lock')],pausas=[local(c.root,'.factory/PAUSAR')]
  if(s.tipo==='v5'){locks.push(travaV5(c.root));pausas.push(pausaV5(c.root))}
  if(s.id)pausas.push(local(c.root,'.factory/sprint-'+s.id+'/execucao/PAUSAR'))
  const custom=(p?.locks??[]).map(x=>local(c.root,x))
  for(const x of p?.pause??[])pausas.push(local(c.root,x))
  for(const path of [...locks,...custom]){
    if(proprias.has(path))conferir(exists(path)&&str(path)===proprias.get(path),'A reserva mudou durante a manutenção.')
    else exigir(!exists(path),'OCUPADO','Há uma reserva de execução.','Aguarde o controlador original. Não remova travas.')
  }
  for(const path of pausas)exigir(!exists(path),'PAUSA_MANUAL','Pausa manual presente.','Confirme a situação no controlador original. A pausa foi preservada.')
  const a=s.tipo==='v5'?alvoV5(c,examinarPedido):s.tipo==='nativa'?nativa(c,s.id):generico(c,p)
  const provas=a.docs.map(fileId)
  if(p){
    a.perfilHash=fileId(c.profile)
    a.docs.push(c.profile)
    if(p.kind==='codex-v5'){
      conferir(a.tipo==='v5'&&fileId(local(c.dir,p.controller))===p.controllerHash,'Controlador diferente do perfil.')
      a.docs.push(local(c.dir,p.controller))
    }
  }
  if(a.tipo==='v5')a.vinculado=p?.kind==='codex-v5'
  const t=checkTree(c,a.wt)
  conferir(!inside(t.wt,c.dir)&&!inside(c.root,c.dir)&&same(t.wt,a.wt),'Área de recuperação ou trabalho redirecionada.')
  exigir(t.branch&&(!a.branch||t.branch===a.branch),'BRANCH_DIVERGENTE','Branch atual · '+(t.branch||'HEAD destacado')+' · esperada · '+(a.branch||'branch local'),'Confira a branch reservada antes de retomar.')
  exigir(!a.head||t.head===a.head,'HEAD_DIVERGENTE','HEAD atual · '+t.head.slice(0,12)+' · esperado · '+String(a.head).slice(0,12),'Compare a candidata e o último commit local.')
  if(a.base){
    conferir(/^[a-f0-9]{40,64}$/.test(a.base),'Base inválida.')
    git(t.wt,'merge-base','--is-ancestor',a.base,t.head)
  }
  if(a.estado)conferir(!git(c.root,'ls-files','--',a.estado),'O estado não pode estar versionado.')
  const hashes=a.docs.map(fileId)
  const checkpoint=hash(JSON.stringify([c.root,t,a.tipo,a.sprint,provas,hash(git(t.wt,'ls-files','--stage','-z'))]))
  const selo=hash(JSON.stringify([checkpoint,hashes]))
  return {c,a:{...a,...t},locks,selo,checkpoint}
}
