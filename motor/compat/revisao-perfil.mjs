import {local,fileId,json,git,checkTree,exists} from '../lib/perfil-io.mjs'
import {RECIBO,reconciliarPendencias} from '../lib/doctor/revisao.mjs'
import {exigir} from '../lib/doctor/erros.mjs'

// Os dados do projeto nunca são nomes de executáveis ou argumentos. Somente
// o dicionário do perfil privado autoriza um comando fixo por papel.
const nome=p=>typeof p==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(p)
const objeto=x=>x&&typeof x==='object'&&!Array.isArray(x)
const validar=v=>exigir(v,'REVISAO_EXTERNA','O contrato de revisão do executor externo está incompleto ou divergente.',
  'Confira o estado da revisão no executor registrado. A retomada geral permanece desabilitada.')
function parecer(papel,v,s){
  validar(objeto(v)&&v.round===s.round&&['APPROVED','CHANGES_REQUESTED'].includes(v.result))
  return {papel,sessao:v.session,registro:{...v,rodada:v.round,resultado:v.result==='APPROVED'?'APROVADO':'CORRIGIR'}}
}
export function lerRevisaoPerfil(c,p,s){
  const a=s.reviewRecovery
  exigir(objeto(p.reviewRoles)&&p.checks?.length&&Array.isArray(p.locks)&&p.locks.length&&p.state,
    'SEM_SELECAO','O perfil não autoriza um comando de revisão por papel.',
    'Cadastre reviewRoles, state, locks e checks no perfil privado. Nenhum comando geral foi chamado.')
  const papeis=Object.keys(p.reviewRoles)
  validar(papeis.every(k=>nome(k)&&Array.isArray(p.reviewRoles[k])&&p.reviewRoles[k][0]&&
    p.reviewRoles[k].every(x=>typeof x==='string'&&!x.includes('\0'))))
  if(a?.status==='COMPLETE')exigir(false,'REVISAO_CONCLUIDA','O executor já encerrou a revisão.','A próxima etapa cabe ao controlador externo.')
  validar(s.stage==='review'&&typeof s.id==='string'&&/^[A-Za-z0-9._-]{1,100}$/.test(s.id)&&
    typeof s.branch==='string'&&s.branch&&[s.base,s.sha].every(v=>typeof v==='string'&&/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(v))&&
    s.proofsSha===s.sha&&a?.status==='READ_RECEIPT_MISSING'&&objeto(a.saved)&&
    !a.requiresHuman&&!a.paused&&!a.operationPending&&!a.requiresApproval)
  const lista=Array.isArray(a.pending),pendentes=lista?a.pending:[a.pending]
  validar(pendentes.every(k=>nome(k)&&Object.hasOwn(p.reviewRoles,k))&&
    (!lista||objeto(a.handoffs)&&Object.keys(a.handoffs).length===pendentes.length&&
      pendentes.every(k=>Object.hasOwn(a.handoffs,k))))
  const pareceres=Object.entries(a.saved).map(([papel,v])=>parecer(papel,v,s))
  const plano=reconciliarPendencias({papeis,base:s.base,sha:s.sha,rodada:s.round,pendentes,pareceres})
  const docs=[]
  const leituras=plano.pendentes.map(papel=>{
    const ref=lista?a.handoffs[papel]:a.handoff
    if(ref!==null){
      validar(ref?.role===papel&&ref.sha===s.sha&&ref.round===s.round&&typeof ref.path==='string')
      const arq=local(c.root,ref.path)
      validar(!docs.includes(arq)&&fileId(arq)===ref.digest)
      docs.push(arq)
    }
    return {papel,comPassagem:ref!==null}
  })
  const exclusiva=lista?{...plano,leituras}:{papel:leituras[0].papel,recebidos:plano.recebidos,selo:plano.selo,comPassagem:leituras[0].comPassagem}
  return {base:s.base,head:s.sha,branch:s.branch,recuperacao:RECIBO,leitura:true,
    revisao:{recebidos:plano.recebidos,pendentes:plano.pendentes,corrigir:pareceres.filter(x=>x.registro.resultado==='CORRIGIR').map(x=>x.papel)},
    exclusiva,docs}
}
export function confirmarResultadoPerfil(c,p,antes,wt,papel=antes.reviewRecovery.pending){
  const atual=json(local(c.root,p.state)),a=antes.reviewRecovery,b=atual.reviewRecovery
  const corpo=['id','branch','base','sha','stage','proofsSha','round','worktree']
  const conferir=v=>exigir(v,'RECIBO_AUSENTE','O executor externo terminou sem comprovar a revisão exclusiva.',
    'Confira o parecer no controlador. O Doctor não repetirá a chamada nesta candidata.')
  conferir(corpo.every(k=>atual[k]===antes[k])&&objeto(b?.saved)&&
    Object.keys(b.saved).length===Object.keys(a.saved).length+1&&
    Object.keys(a.saved).every(k=>JSON.stringify(a.saved[k])===JSON.stringify(b.saved[k]))&&
    !atual.requiresHuman&&!atual.requiresApproval&&!atual.paused&&!atual.operationPending&&
    !b.requiresHuman&&!b.requiresApproval&&!b.paused&&!b.operationPending)
  const v=b.saved[papel]
  conferir(v?.base===antes.base&&v.sha===antes.sha&&v.round===antes.round&&typeof v.session==='string'&&v.session.trim()&&
    !Object.values(a.saved).some(x=>x.session.trim()===v.session.trim())&&['APPROVED','CHANGES_REQUESTED'].includes(v.result))
  conferir(checkTree(c,wt,antes.branch).head===antes.sha&&!git(wt,'status','--porcelain','--untracked-files=all')&&
    p.locks.every(x=>!exists(local(c.root,x))))
  const restantes=Array.isArray(a.pending)?a.pending.filter(k=>k!==papel):[]
  if(!restantes.length)conferir(b.status==='COMPLETE'&&b.pending===null&&Object.keys(b.saved).length===Object.keys(p.reviewRoles).length)
  else{
    conferir(Array.isArray(b.pending)&&restantes.every(k=>JSON.stringify(a.handoffs[k])===JSON.stringify(b.handoffs?.[k])))
    lerRevisaoPerfil(c,p,atual)
  }
  return atual
}
