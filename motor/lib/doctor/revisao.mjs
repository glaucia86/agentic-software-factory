import {createHash} from 'node:crypto'
import {exigir} from './erros.mjs'

// Os adaptadores traduzem a terminologia de cada controlador. Nada aqui decide
// mérito, confia em eventos "fim", conhece repositórios ou escolhe um comando.
export const RECIBO='RECIBO_REVISAO'
const selo=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function reconciliarRevisao(dados){
  const {pendente}=dados
  const {recebidos,selo}=reconciliarPendencias({...dados,pendentes:[pendente]})
  return {papel:pendente,recebidos,selo}
}
// A seleção declarada precisa coincidir com o complemento dos pareceres.
// O adaptador fornece os papéis e comprova a causa de cada interrupção.
export function reconciliarPendencias({papeis,base,sha,rodada,pareceres,pendentes,autores=[]}){
  const conferir=v=>exigir(v,'LOTE_DIVERGENTE','Os pareceres não comprovam o conjunto de revisões pendentes para a mesma candidata.',
    'Compare a base, a rodada, a autoria e os pareceres com a última passagem. Nenhum parecer será refeito.')
  const faltam=new Set(papeis),usadas=new Set(autores)
  conferir(papeis.length>1&&papeis.length===faltam.size&&papeis.every(p=>typeof p==='string'&&p.trim())&&
    base&&sha&&base!==sha&&Number.isInteger(rodada)&&rodada>0&&Array.isArray(pareceres))
  for(const {papel,sessao,registro:v} of pareceres){
    conferir(faltam.delete(papel)&&typeof sessao==='string'&&sessao.trim()&&!usadas.has(sessao.trim())&&
      v?.base===base&&v.sha===sha&&(v.rodada==null||v.rodada===rodada)&&
      ['APROVADO','CORRIGIR','REPROVADO'].includes(v.resultado)&&(!v.motivoBloqueio||v.motivoBloqueio==='NENHUM'))
    usadas.add(sessao.trim())
  }
  conferir(Array.isArray(pendentes)&&pendentes.length>0&&pendentes.length===faltam.size&&
    new Set(pendentes).size===faltam.size&&pendentes.every(p=>faltam.has(p)))
  const ordenados=papeis.map(p=>pareceres.find(x=>x.papel===p))
  return {pendentes:[...faltam],recebidos:pareceres.length,selo:selo([base,sha,rodada,papeis,ordenados])}
}
export function orientarLeitura(comPassagem){
  return 'Revisão independente em sessão exclusiva, somente leitura. '+(comPassagem?
    'Leia integralmente a passagem individual fornecida neste turno. No campo leitura copie somente o identificador da linha Leitura dessa passagem, sem o rótulo.':
    'A passagem individual deste revisor está vazia. Use exatamente "inicial" no campo leitura, em minúsculas.')+
    ' Não use a passagem da coordenação, o ID da conversa, o SHA ou o recibo de outro papel. A confirmação de leitura não decide o resultado da revisão.'
}
