import {reconciliarPendencias,RECIBO} from './doctor/revisao.mjs'
import {papeis} from './pedidos.mjs'
import {ok} from './base.mjs'

export function planoLeitura(s,pendentes){
  const {base,sha,rodada,id}=s
  const pareceres=Object.entries(s.revisoes).map(([papel,registro])=>({papel,sessao:registro.thread,registro}))
  const lote=reconciliarPendencias({base,sha,rodada,pendentes,autores:s.autores,papeis:Object.keys(papeis),pareceres})
  const distintas=new Set([...s.autores,...pareceres.map(v=>v.sessao)])
  ok(s.etapa==='REVISAR'&&Object.keys(s.transferencias||{}).length===pendentes.length&&
    pareceres.every(v=>['APROVADO','REPROVADO'].includes(v.registro.resultado)),'Etapa ou pareceres divergentes.')
  const leituras=lote.pendentes.map(papel=>{
    const m=s.transferencias?.[papel]
    const anteriores=[m?.anterior,m?.releitura?.sessao,m?.releitura?.recusada]
    ok(m?.hash&&!m.especial,'Histórico da passagem do revisor não confirmado.')
    for(const x of anteriores){
      ok(typeof x==='string'&&x.trim()&&!distintas.has(x),'Histórico da passagem do revisor não confirmado.')
      distintas.add(x)
    }
    return {papel,passagem:m.hash,anteriores}
  })
  const plano={codigo:RECIBO,papeis:lote.pendentes,id,sha,rodada,selo:lote.selo}
  // Preservar o formato dos checkpoints já salvos com um só revisor.
  if(leituras.length===1)return {...plano,passagem:leituras[0].passagem,anteriores:leituras[0].anteriores}
  return {...plano,leituras}
}
export function conferirLeitura(s,plano){
  ok(JSON.stringify(planoLeitura(s,plano.papeis))===JSON.stringify(plano),'A recuperação diverge da revisão salva.')
}
