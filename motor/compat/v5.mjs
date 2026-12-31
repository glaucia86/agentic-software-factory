// Adaptação da Sprint 06 de Glaucia. Não reescreve o controlador ou a fila.
import fs from 'node:fs'
import {PIN} from './doctor-v5.mjs'
import {join, resolve, dirname} from 'node:path'
import {read,str,hash,fileId,requireThat,mkdir,installFile,local,exists,checkTree} from '../lib/perfil-io.mjs'

export const kitAnterior=c=>exists(join(c.e,'continuidade-04-22','estado.json'))||exists(join(c.dir,'preparar.mjs'))||exists(join(c.e,'s06-auto.jsonl'))
export function reservasAnteriores(c) {
  const p=join(c.r,'.factory','sprint-06','execucao','s06-auto.lock')
  return exists(p)||exists(join(dirname(p),'s06-auto.jsonl')) ? [p] : []
}
export async function painelAntigo(c,uma) {
    requireThat(c.id==='06'&&exists(join(c.e,'s06-auto.jsonl')),'Para acompanhar o controlador vinculado use fabrica painel sem ID.')
    process.argv=[process.execPath,'Painel','--projeto',c.r,...(uma?['--uma-vez']:[])]
    await import('./Lubbli-S06-Painel.mjs')
}
export function vincularV5(ctx,p,o) {
    const source=read(resolve(o.controller))
    const code=source.toString('utf8')
    requireThat(['s06-auto.lock','fabrica-afk.lock','continuidade-04-22','afk','Ubuntu-24.04'].every(x=>code.includes(x)),
      'Esse controlador não corresponde ao adaptador V5. Use init para registrar um projeto genérico.')
    requireThat(exists(local(ctx.root,'.factory/sprint-06/execucao/continuidade-04-22/estado.json')),
      'O controlador ainda não tem um estado local. Use o clone da execução já iniciada.')
    requireThat(/^Ubuntu(-\d{2}\.\d{2})?$/.test(o.distro),'Nome da distribuição Ubuntu inválido.')
    p.kind='codex-v5'
    p.distro=o.distro
    p.controllerHash=hash(source)
    p.controller='controller-'+p.controllerHash.slice(0,16)+'.mjs'
    p.gradle={path:'mobile/android',verify:['python','-B','scripts/ci_android.py','wrapper']}
    mkdir(ctx.dir)
    installFile(join(ctx.dir,p.controller),source)
}
export function codexView(c,p,holding,leituraConferida=false,pausaConferida=false) {
  const e=local(c.root,'.factory/sprint-06/execucao')
  const d=local(e,'continuidade-04-22')
  const state=join(d,'estado.json'), hand=join(e,'HANDOFF-SESSION.md'), queue=join(e,'fila.csv')
  const raw=read(state)
  const data=JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,''))
  const controller=local(c.dir,p.controller)
  requireThat(fileId(controller)===p.controllerHash,'A cópia local do controlador mudou. Confira a instalação.')
  requireThat(data.versao===1&&Array.isArray(data.historico),'Formato de estado V5 desconhecido.')
  const locks=[join(c.common,'fabrica-afk.lock'),join(e,'s06-auto.lock')]
  const pauses=[join(d,'PAUSAR')]
  const s=data.atual
  const out={locks,pauses,controller,stamp:hash(raw),stage:'ENCERRADA',task:null,
    checks:[],resume:['node',controller,'afk',p.distro],block:null}
  if (!s) return {...out,block:'A fila já encerrou.'}
  requireThat(Number.isInteger(s.n)&&s.n>=4&&s.n<=22&&typeof s.fase==='string','Estado V5 incompleto.')
  const task='T'+String(s.n).padStart(2,'0')
  const phase=s.fase
  const reason=s.ocorrencia?.tipo??null
  const revisando=phase==='REVISAR'&&s.ocorrencia?.origem==='REVISAO'
  const leitura=revisando&&leituraConferida===true
  const pausa=revisando&&pausaConferida===true&&p.controllerHash===PIN&&p.distro==='Ubuntu-24.04'
  const treePath='.factory/wt/s06-'+task.toLowerCase()
  Object.assign(out,{task,stage:phase,round:s.rodada,reason,base:s.base})
  if(!holding&&[...locks,...pauses].some(exists)) return out
  requireThat(data.filaFisica?.versao===1 && Array.isArray(data.filaFisica.itens),'Fila física fora do formato V5. Use o controlador de origem.')
  out.stamp+=fileId(hand)+fileId(queue)
  for(const ref of Object.values(s.passagens??{})) {
    requireThat(/^[\da-f-]{36}$/.test(ref.chave),'Referência de passagem inválida.')
    const digest=hash(str(join(d,ref.chave+'.md')))
    requireThat(digest===ref.digest,'Passagem divergente. Preserve as evidências e confira a origem.')
    out.stamp+=digest
  }
  const pending=data.filaFisica.itens.filter(i=>['PENDENTE','CRITICA','FALHOU'].includes(i.estado))
  out.deferred=[...new Set(data.filaFisica.itens.filter(i=>i.estado==='ADIADA').map(i=>i.caso))].sort()
  if (pending.length) out.block='Prova física pendente ou falha. Consulte o controlador antes de avançar.'
  else if(s.fase==='LIMITE'||s.rodada>3) out.block='Limite de rodadas. Contador preservado.'
  else if(s.validacaoPendente||s.falhaValidacao||s.reconciliarValidacao||s.aberturaIncerta)
    out.block='Há uma validação ou operação em trânsito para reconciliar no controlador.'
  else if((reason==='BLOQUEIO'&&!pausa)||(reason==='TRIAGEM'&&!leitura)) out.block='O controlador exige uma decisão sobre o bloqueio atual.'
  else if(!['ISOLAR','CONSTRUIR','REVISAR','CONSOLIDAR','PUBLICAR','ACOMPANHAR','RETORNO','POS_MERGE','QUALIFICAR','ACEITE','FECHAR'].includes(phase))
    out.block='Fase V5 desconhecida. Estado preservado.'
  if(phase==='CONSTRUIR') {
    const wt=local(c.root,treePath)
    out.tree=checkTree(c,wt,'feat/s06-'+task.toLowerCase())
    if(!s.base || ![s.base,s.sha].filter(Boolean).includes(out.tree.head))
      out.block='HEAD diferente da base e do candidato registrado. Confira o commit local antes de prosseguir.'
    if(!out.block && reason==='INFRAESTRUTURA' && s.ocorrencia.origem==='PRODUTO' && p.gradle &&
        exists(local(wt,p.gradle.path))) {
      out.checks=[{name:'gradle',gradle:p.gradle}]
    }
  }
  return out
}
