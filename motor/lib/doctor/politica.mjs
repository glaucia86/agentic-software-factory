import {RECIBO} from './revisao.mjs'
import {historico,proxima} from './memoria.mjs'

// A mesma decisão alimenta a consulta JSON, o terminal e o supervisor.
export const registro=Object.freeze([
  {codigo:'RETOMADA_SOLICITADA',aceita:r=>r.pausaSolicitada===true&&r.recuperacao==='RETOMADA_SOLICITADA'&&r.retomavel},
  {codigo:RECIBO,aceita:r=>r.leitura&&r.recuperacao===RECIBO&&(r.revisao?.pendentes?.length===1||
    r.revisao?.pendentes?.length>1&&JSON.stringify(r.exclusiva?.leituras?.map(v=>v.papel))===JSON.stringify(r.revisao.pendentes))},
  {codigo:'LEITURA_REVISAO',aceita:r=>r.leitura&&r.recuperacao==='LEITURA_REVISAO'&&r.revisao?.pendentes?.length===1},
  {codigo:'SERVICO_REVISAO',aceita:r=>!r.leitura&&r.recuperacao==='SERVICO_REVISAO'&&r.revisao?.pendentes?.length>0},
  {codigo:'REPARO_PERFIL',aceita:r=>r.tipo==='git'&&r.recuperacao==='REPARO_PERFIL'&&!!r.regra&&r.incidente?.modo==='repair'},
  {codigo:'SERVICO_PERFIL',aceita:r=>r.tipo==='git'&&r.recuperacao==='SERVICO_PERFIL'&&!!r.regra},
  {codigo:'CACHE',aceita:r=>!r.leitura&&!r.recuperacao&&r.status==='REPARAVEL'}
])
export function causas(r){
  const regra=registro.find(x=>x.aceita(r))
  if(!regra)return []
  return r.status==='REPARAVEL'&&regra.codigo!=='CACHE'?[regra.codigo,'CACHE']:[regra.codigo]
}

export function decisao(r,cwd){
  const tipos=causas(r)
  const executavel=r.retomavel&&['REPARAVEL','LIMPO'].includes(r.status)
  let modo='INTERVENCAO'
  if(r.codigo==='OCUPADO')modo='OBSERVAR'
  else if(r.codigo==='FILA_ENCERRADA')modo='CONCLUIDA'
  else if(r.codigo==='PAUSA_MANUAL')modo='PAUSADA'
  else if(executavel)modo=tipos.length?'AUTOMATICA':'PRONTA'
  else if(r.status==='LIMPO')modo='SEM_EXECUTOR'
  else if(r.status==='REPARAVEL')modo='MANUTENCAO'
  else if(r.status==='REPARADO'||r.status==='RESTAURADO')modo='CONCLUIDA'
  const d={schema:1,modo,causas:tipos}
  if(modo==='AUTOMATICA'&&r.incidente){
    try{
      const plano=proxima(r,tipos,historico(cwd))
      d.tentativasRestantes=plano.limite-plano.numero+1
      d.esperaMs=plano.espera
    }catch(e){
      return {...r,status:'BLOQUEADO',codigo:e.codigo||'INCIDENTE_INCERTO',retomavel:false,
        motivo:e.codigo?e.message:'Não foi possível confirmar o histórico do clone.',
        proxima:e.acao||'Confira os registros em I.',decisao:{...d,modo:'INTERVENCAO',tentativasRestantes:0}}
    }
  }
  return {...r,decisao:d}
}
