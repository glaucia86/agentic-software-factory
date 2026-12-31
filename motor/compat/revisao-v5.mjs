import {dirname} from 'node:path'
import {local,str,hash,json} from '../lib/perfil-io.mjs'
import {revisoesV5} from './v5-leitura.mjs'
import {exigir} from '../lib/doctor/erros.mjs'
import {reconciliarRevisao} from '../lib/doctor/revisao.mjs'
import {classificarPausa,conferirCabecalhoLeitura} from './pausa-v5.mjs'

const exigirLote=(v,m)=>exigir(v,'LOTE_DIVERGENTE',m,'Compare a passagem em H com o histórico em I. A fila continua preservada.')
function lote(f,papel,d){
  const s=f?.atual,l=s?.revisaoParalela,p=l?.participantes?.[papel],o=s?.ocorrencia
  exigirLote(f?.versao===1&&s?.fase==='REVISAR'&&s.sha===s.locaisSha&&l?.base===s.base&&l.sha===s.sha&&
    l.rodada===s.rodada&&o?.origem==='REVISAO'&&(!o.sha||o.sha===s.sha)&&(!o.papel||o.papel===papel)&&
    (o.tipo==='TRIAGEM'&&p?.estado==='BLOQUEADO'||o.tipo==='BLOQUEIO'&&p?.estado==='PAUSADO')&&
    [p.codigo,o.codigo].every(x=>!x||['HANDOFF_NAO_CONFIRMADO','LEITURA_NAO_CONFIRMADA'].includes(x)),
    'Tipo, causa ou papel da revisão divergente.')
  const rs=revisoesV5(s)
  exigirLote(rs.descartados===0&&rs.pendentes.length===1&&rs.pendentes[0]===papel&&
    Object.keys(l.participantes).length===rs.itens.length&&
    s.revisoes.every(x=>l.participantes[x.papel]?.estado===x.resultado&&
      (x.resultado!=='CORRIGIR'||x.resumo?.trim())),'O lote não corresponde aos pareceres.')
  const identidade=reconciliarRevisao({papeis:rs.itens.map(x=>x.papel),base:s.base,sha:s.sha,rodada:s.rodada,
    pendente:papel,pareceres:s.revisoes.map(registro=>({papel:registro.papel,sessao:registro.conversa,registro}))})
  const h=s.passagens?.coordenacao
  exigirLote(/^[a-f0-9-]{36}$/.test(h?.chave),'Falta a referência da coordenação.')
  const md=str(local(d,h.chave+'.md'))
  exigirLote(hash(md)===h.digest&&md.split(/\r?\n/).includes('- Leitura '+h.chave)&&
    classificarPausa(s,rs,md,'FILA_PAUSA').leitura,'A passagem anterior não confirma a mesma falha de leitura.')
  conferirCabecalhoLeitura(s,md,papel)
  const individual=s.passagens[papel]
  exigirLote(individual?individual.chave!==h.chave&&/^[a-f0-9-]{36}$/.test(individual.chave):p.trocas===0,
    'Falta a passagem individual depois de uma troca de sessão.')
  if(individual){
    const texto=str(local(d,individual.chave+'.md'))
    const leituras=texto.split(/\r?\n/).filter(x=>x.startsWith('- Leitura '))
    exigirLote(hash(texto)===individual.digest&&leituras.length===1&&leituras[0]==='- Leitura '+individual.chave,
      'A passagem do revisor contém leituras ambíguas.')
  }
  return {s,l,p,h,individual,identidade}
}
export function compararTentativaV5(estado,anterior,papel){
  const d=dirname(estado)
  const a=lote(anterior,papel,d),b=lote(json(estado),papel,d)
  exigirLote(a.s.n===b.s.n&&a.identidade.selo===b.identidade.selo&&
    JSON.stringify(a.individual)===JSON.stringify(b.individual)&&a.p.trocas===b.p.trocas,
    'Um parecer, o cartão, a candidata ou a passagem individual mudou.')
  const instante=Date.parse
  exigirLote(b.s.ocorrencia.tipo==='TRIAGEM'&&b.p.estado==='BLOQUEADO'&&a.h.chave!==b.h.chave&&
    instante(a.l.fimEm)<=instante(b.l.inicioEm)&&instante(b.l.inicioEm)<=instante(b.p.inicioEm)&&
    instante(b.p.inicioEm)<=instante(b.p.fimEm)&&instante(b.p.fimEm)<=instante(b.l.fimEm),
    'A última execução não comprova um novo turno completo do revisor.')
  return {...b.identidade,comPassagem:!!b.individual,base:b.s.base,digest:b.individual?.digest??null,
    estado:hash(str(estado)),pareceres:hash(JSON.stringify(b.s.revisoes))}
}
