import {RECIBO,reconciliarPendencias} from '../lib/doctor/revisao.mjs'
// O texto só identifica o subtipo dentro de uma triagem já autenticada
// pelo estado e pela passagem. Nunca concede uma leitura ou aprovação.
import {exigir} from '../lib/doctor/erros.mjs'
const normalizar=s=>String(s??'').replace(/Â·|┬À/g,' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/[^a-z0-9]+/g,' ').trim()
const token=x=>/^[A-Z_]{1,32}$/.test(x)?x:'?'
// A V5 grava o motivo da interrupção e, depois do separador, a instrução
// anterior. A segunda frase não reinicia o lote nem substitui um parecer.
const pedido='Pausa solicitada. Para continuar, execute novamente o mesmo comando quando a pausa estiver encerrada.'
const revisao='Controlador convocar quatro revisões independentes, somente leitura, sobre a base e o SHA informados.'
const linhaSolicitada='- Próximo passo '+pedido+' · '+revisao
export const exigeEscolhaV5=r=>r?.pausaLeitura===true||r?.pausaSolicitada===true
// Uma interrupção no fim do lote pode produzir BLOQUEIO/PAUSADO. Só
// apresentamos a opção interativa se a própria passagem identificar a causa.
function conferirPausa(s,revisoes,md,sinal,recusar){
  const l=s.revisaoParalela,o=s.ocorrencia
  const {recebidos,pendentes}=revisoes,papel=pendentes[0]
  const p=l?.participantes?.[papel]
  const negar=msg=>recusar('DECISAO_V5',msg,'Use H para consultar o próximo passo da coordenação neste terminal. A fila permanece pausada.')
  if(s.fase!=='REVISAR'||o.origem!=='REVISAO'||recebidos!==3||pendentes.length!==1||p?.estado!=='PAUSADO')
    negar('O controlador registrou um bloqueio sem uma única revisão pausada.')
  if(sinal!=='FILA_PAUSA'||o.sha!==s.sha||!Number.isFinite(Date.parse(l.fimEm))||!Number.isFinite(Date.parse(p.fimEm)))
    negar('Falta confirmar o encerramento do lote e do revisor na mesma candidata.')
  if(o.papel&&o.papel!==papel||[o.codigo,p.codigo].some(x=>x&&!['HANDOFF_NAO_CONFIRMADO','LEITURA_NAO_CONFIRMADA'].includes(x)))
    negar('A ocorrência informa outra causa ou outro papel.')
  if(!s.revisoes.every(v=>l.participantes?.[v.papel]?.estado===v.resultado))
    negar('Os três pareceres precisam coincidir com os resultados registrados no lote.')
  const etapas=cabecalho(s,md,negar)
  if(etapas.length===1&&md.split(/\r?\n/).some(x=>x.trim().normalize('NFC')===linhaSolicitada)){
    if(s.proxima!=null&&(typeof s.proxima!=='string'||s.proxima.trim().normalize('NFC')!==revisao))
      negar('O passo anterior da coordenação diverge da instrução de revisão salva.')
    return {pausaSolicitada:true,recuperacao:'RETOMADA_SOLICITADA'}
  }
  falhaLeitura(s,md,papel,etapas,negar)
  return {leitura:true,pausaLeitura:true,recuperacao:'LEITURA_REVISAO'}
}
export function classificarPausa(s,revisoes,principal,sinal){
  const o=s.ocorrencia
  if(!o)return {}
  const {recebidos,pendentes}=revisoes
  const revisando=s.fase==='REVISAR'
  const falta=revisando&&pendentes.length===1?pendentes[0]:undefined
  const p=falta?s.revisaoParalela?.participantes?.[falta]:undefined
  const cartao=Number.isInteger(s.n)?'T'+String(s.n).padStart(2,'0'):'Cartão'
  const fase=[cartao,token(s.fase),'rodada '+s.rodada+'/3']
  const lote=revisando?[recebidos+'/4',falta,p&&token(p.estado)]:fase
  const referencia=[token(o.tipo),token(o.origem),...lote].filter(Boolean).join(' · ')
  const recusar=(codigo,causa,acao)=>exigir(false,codigo,referencia+' · '+causa,acao)
  if(o.requerHumano||s.aguardaDecisao||s.pausaManual||s.requerHumano||p?.requerHumano||o.pausaManual)
    recusar('DECISAO_V5','Bloqueio explícito do controlador.','Veja o próximo passo na passagem de coordenação. Resolva a decisão no controlador original antes da retomada.')
  if(o.tipo==='BLOQUEIO'){
    if(o.origem==='PRODUTO'){
      const contexto=s.fase==='CONSTRUIR'&&!s.sha?'Ainda não há candidata para esta rodada. A revisão não começou.':
        'A coordenação registrou uma pendência de produto.'
      recusar('PRODUTO_V5',contexto,'Consulte o resumo e as provas do cartão. No terminal do Doctor, H mostra a orientação da coordenação. A fila permanece pausada.')
    }
    if(!revisando||o.origem!=='REVISAO')
      recusar('DECISAO_V5','A coordenação interrompeu esta etapa.','Consulte a orientação no terminal do Doctor com H. A fila permanece pausada.')
    return conferirPausa(s,revisoes,principal,sinal,recusar)
  }
  if(!['TRIAGEM','INFRAESTRUTURA','CODIGO'].includes(o.tipo))
    recusar('OCORRENCIA_V5','Categoria sem regra de recuperação.','Consulte a ocorrência e o próximo passo da coordenação. Preserve a fila.')
  if(o.sha&&o.sha!==(s.sha||s.base))recusar('VERSAO_V5','Ocorrência de outra versão.','Confira o SHA da ocorrência e da candidata no controlador.')
  if(o.tipo!=='TRIAGEM'){
    const servico=o.tipo==='INFRAESTRUTURA'&&o.origem==='CODEX'&&s.fase==='REVISAR'&&
      sinal==='FILA_PAUSA'&&pendentes.length>0&&pendentes.every(k=>s.revisaoParalela?.participantes?.[k]?.estado==='INFRAESTRUTURA')
    return servico?{recuperacao:'SERVICO_REVISAO'}:{}
  }
  if(revisando&&o.origem==='REVISAO'&&pendentes.length>1)
    return conferirLeituras(s,revisoes,principal,sinal,recusar)
  if(s.fase!=='REVISAR'||o.origem!=='REVISAO'||pendentes.length!==1||!p)
    recusar('TRIAGEM_V5','Não há uma única leitura pendente identificada.','Confira o motivo registrado pelo coordenador. Uma triagem de produto exige avaliação.')
  if(!['BLOQUEADO','PAUSADO','HANDOFF','BLOQUEADA'].includes(p.estado)||sinal!=='FILA_PAUSA')
    recusar('PARTICIPANTE_V5','Encerramento do revisor sem comprovação.','Confira o sinal de pausa da fila e o último evento desse revisor. Mantenha as reservas.')
  if(!principal.includes(s.sha)||!principal.includes(s.base))
    recusar('PASSAGEM_V5','Faltam as referências completas da revisão.','Compare base e candidata da passagem com o cartão. O Doctor não reescreve passagens.')
  // A V5 pode variar os separadores, pontuação, acentos, prefixo e espaços do diagnóstico.
  // Só o próximo passo da última passagem é relevante, nunca o histórico acumulado.
  const cabecalho=normalizar(principal.split('\n')[0])
  const tarefa='t'+String(s.n).padStart(2,'0')
  if(!cabecalho.endsWith(tarefa+' revisar coordenacao'))
    recusar('PASSAGEM_V5','Passagem de outro cartão ou etapa.','Confirme o título da última passagem de coordenação no controlador.')
  const linhas=principal.split(/\r?\n/).map(normalizar).filter(x=>x.startsWith('proximo passo '))
  const motivo=linhas.at(-1)?.slice('proximo passo '.length)||''
  const codigo=o.codigo||p.codigo
  const marcado=['HANDOFF_NAO_CONFIRMADO','LEITURA_NAO_CONFIRMADA'].includes(codigo)&&o.papel===falta&&o.sha===s.sha
  const erro=new RegExp('^(?:revisao incompleta (?:revisor )?)?'+falta+' (?:leitura (?:da )?(?:passagem|handoff) nao confirmada|handoff sem confirmacao de leitura)(?: |$)')
  if(!(marcado||erro.test(motivo))||/decisao humana|autorizacao humana|aguarda aceite|pausa manual|nao retomar/.test(motivo))
    recusar('TRIAGEM_REVISAO','A passagem não comprova falha isolada de leitura.','Abra Passagens e consulte a linha “Próximo passo” da coordenação. Preserve o pedido de correção e a revisão pendente.')
  return {leitura:true,recuperacao:'LEITURA_REVISAO'}
}

// O próximo passo reúne as falhas atuais e a instrução ANTERIOR do controlador.
// Esta instrução só pode especificar a revisão seguida de uma condição futura.
// Não remover palavras de parada ou alterar a passagem gravada.
function regraDeParadaFutura(texto){
  if(typeof texto!=='string'||texto.length>850)return false
  const partes=texto.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[ \t]+/g,' ').split(/\. +se +/)
  if(partes.length!==2)return false
  const [ordem,se]=partes
  const revisar=/^controlador (?:convocar|solicitar|acionar) (?:as )?(?:(?:quatro|4) )?revisoes independentes (?:do|para o) (?:novo |mesmo )?sha(?: e (?:verificar|conferir) (?:o )?ci e (?:as )?regras de integracao)?$/
  const fim=se.match(/^([^.!?;]+), parar sem rodada extra\.?$/)
  if(!revisar.test(ordem)||!fim)return false
  const condicoes=fim[1].split(/, | ou /)
  const futuras=new Set(['persistir a causa','faltar prova','surgir outra decisao'])
  return condicoes.length>0&&condicoes.every(c=>futuras.delete(c))
}

// Uma falha por papel, nenhuma inferência a partir de uma contagem parcial.
// A ordem em que os revisores encerram as sessões não determina quem falta.
function conferirLeituras(s,rs,md,sinal,recusar){
  const l=s.revisaoParalela,o=s.ocorrencia
  const negar=msg=>recusar('TRIAGEM_REVISAO',msg,'Consulte H no terminal. Apenas falhas de leitura confirmadas para todos os pendentes permitem retomar o lote.')
  const papeis=rs.itens.map(v=>v.papel)
  if(sinal!=='FILA_PAUSA'||o.sha!==s.sha||o.papel||!l||l.base!==s.base||l.sha!==s.sha||l.rodada!==s.rodada||
      Object.keys(l.participantes||{}).length!==papeis.length||!s.revisoes.every(v=>l.participantes[v.papel]?.estado===v.resultado))
    negar('O lote encerrado e os pareceres não conferem com a candidata.')
  const pendentes=rs.pendentes
  const permitido=c=>!c||['HANDOFF_NAO_CONFIRMADO','LEITURA_NAO_CONFIRMADA'].includes(c)
  const tempo=Date.parse
  for(const papel of pendentes){
    const p=l.participantes[papel]
    if(p?.estado!=='BLOQUEADO'||p.pausaManual||p.requerHumano||!permitido(p.codigo)||!permitido(o.codigo)||
       !(tempo(l.inicioEm)<=tempo(p.inicioEm)&&tempo(p.inicioEm)<=tempo(p.fimEm)&&tempo(p.fimEm)<=tempo(l.fimEm)))
      negar('O encerramento de '+papel+' não comprova uma interrupção técnica de leitura.')
  }
  const etapas=cabecalho(s,md,negar,rs.recebidos)
  const erro=' leitura da passagem nao confirmada confira os arquivos locais antes de retomar'
  const inicio='proximo passo revisao incompleta '
  let causa=etapas.length===1&&etapas[0].startsWith(inicio)?etapas[0].slice(inicio.length):''
  const semCausa=new Set(pendentes)
  while(causa&&semCausa.size){
    const papel=causa.split(' ',1)[0],parte=papel+erro
    if(!semCausa.delete(papel)||!(causa===parte||causa.startsWith(parte+' ')))
      negar('A passagem contém uma causa diferente ou um papel inesperado.')
    causa=causa.slice(parte.length).trim()
  }
  // O sufixo é o passo anterior guardado pelo controlador, nunca um comando livre.
  const anterior=normalizar(s.proxima||'Reconciliar estado local e GitHub antes de continuar.')
  if(semCausa.size||!anterior||causa&&causa!==anterior)
    negar('As falhas ou a instrução anterior não correspondem à passagem salva.')
  const condicional=regraDeParadaFutura(s.proxima)
  if(condicional){
    const unica=md.split(/\r?\n/).filter(x=>normalizar(x).startsWith('proximo passo '))
    if(causa!==anterior||unica.length!==1||!unica[0].trimEnd().normalize('NFC').endsWith(' · '+s.proxima.trim().normalize('NFC')))
      negar('A condição de parada não confere integralmente com a instrução anterior.')
    if(rs.correcao.length||s.locaisSha!==s.sha||s.falhaValidacao||s.validacaoPendente||s.reconciliarValidacao)
      negar('Há uma correção ou prova pendente para a candidata. Mantida a regra de parada.')
  }else if(/\b(?:nao (?:retomar|prosseguir|continuar|executar|convocar|iniciar|autorizad[oa])|aguarde|autorizacao|autorizar|aceite|humano|humana|bloqueio|bloqueada|decisao|manual|pausa|parar|limite|excecao|construir|liberacao)\b/.test(anterior))
    negar('A instrução da coordenação contém uma restrição ou uma decisão ainda não esclarecida.')
  const identidade=reconciliarPendencias({papeis,pendentes,base:s.base,sha:s.sha,rodada:s.rodada,
    pareceres:s.revisoes.map(registro=>({papel:registro.papel,sessao:registro.conversa,registro}))})
  const leituras=identidade.pendentes.map(papel=>{
    const h=s.passagens[papel]
    if(!h&&l.participantes[papel].trocas!==0)negar('Falta a passagem individual de '+papel+'.')
    return {papel,comPassagem:!!h,digest:h?.digest??null}
  })
  return {leitura:true,recuperacao:RECIBO,exclusiva:{...identidade,base:s.base,leituras}}
}

// O status é uma segunda confirmação, depois do estado, hash da passagem,
// reservas, processo, Git e revisão. Um texto sozinho não autoriza a execução.
export function confirmarStatusPausaV5(log,r){
  const exclusiva=r.recuperacao===RECIBO
  const ls=log.split(/\r?\n/).map(normalizar).filter(Boolean)
  const tem=x=>ls.filter(l=>l===x).length===1
  const tarefas=ls.filter(l=>/^t\d+ /.test(l))
  const acao=ls.filter(l=>/\bafk\b/.test(l))
  const aceitas=['proxima acao afk ubuntu 24 04','apos conferir o trabalho salvo e resolver eventuais bloqueios afk ubuntu 24 04']
  const faltam=r.revisao?.pendentes??[],n=r.revisao?.recebidos
  const impedimento=ls.some(l=>/\b(?:pausar|pausa manual|nao (?:retomar|prosseguir|continuar|executar)|decisao humana|aguardando autorizacao)\b/.test(l))
  const unicos=[/^reservas /,/^ocorrencia /,/^\d+ \d+ pareceres salvos /].every(re=>ls.filter(l=>re.test(l)).length===1)
  const participantes=ls.filter(l=>/^(?:verificacao|codigo|limpeza|seguranca) /.test(l))
  const nomes=participantes.map(l=>l.split(' ')[0])
  const coerentes=(!exclusiva||nomes.length===4)&&faltam.every(p=>nomes.includes(p))&&new Set(nomes).size===nomes.length&&participantes.every(l=>{
    const [papel,resultado]=l.split(' ')
    const esperado=faltam.includes(papel)?(exclusiva?'bloqueado':'pausado'):r.revisao.corrigir?.includes(papel)?'corrigir':'aprovado'
    return resultado===esperado
  })
  // Informar a divergência sem reproduzir a saída privada da V5 no painel.
  const conferir=(ok,motivo,acao)=>exigir(ok,'STATUS_PAUSA_V5','O status da V5 '+motivo,
    acao||'Confira o registro do controlador original. Os pareceres continuam válidos apenas para a candidata registrada.')
  conferir(!impedimento,'indica uma pausa ativa ou outra restrição.','Aguarde a liberação no controlador. Não remova arquivos de pausa.')
  conferir(tem('reservas sprint livre git livre')&&tem('sem reserva do controlador'),
    'não confirmou que a sprint, o Git e o controlador estão livres.','Aguarde o executor atual e preserve as reservas.')
  conferir(r.etapa==='REVISAR'&&tarefas.length===1&&tarefas[0]===normalizar(r.tarefa)+' revisar rodada '+r.rodada+' 3',
    'diverge do cartão, da etapa ou da rodada exibida.','Reabra o Doctor para obter o estado atualizado.')
  conferir(tem(exclusiva?'ocorrencia triagem revisao':'ocorrencia bloqueio revisao')&&unicos,'não confirmou uma única ocorrência e um único lote de revisão.')
  const multi=exclusiva&&faltam.length>1&&JSON.stringify(r.exclusiva?.leituras?.map(v=>v.papel))===JSON.stringify(faltam)
  conferir((multi||faltam.length===1)&&new Set(faltam).size===faltam.length&&n===4-faltam.length&&tem(n+' 4 pareceres salvos '+r.head.slice(0,12)),
    multi?'não confirmou a quantidade de pareceres para este SHA.':'não confirmou os três pareceres para o SHA exibido.')
  conferir(coerentes,'diverge dos pareceres salvos ou do revisor pausado.')
  conferir(acao.length===1&&aceitas.includes(acao[0])&&ls.at(-1)===acao[0],
    'não indicou uma única retomada por AFK no Ubuntu-24.04.','Verifique a ação indicada pelo controlador original antes de tentar novamente.')
}

function cabecalho(s,md,negar,n=3){
  const linhas=md.split(/\r?\n/).map(normalizar)
  const t='t'+String(s.n).padStart(2,'0')
  if(!linhas[0].endsWith(t+' revisar coordenacao')||
     !linhas.some(x=>x.startsWith('origem ')&&x.includes(' pausa uso '))||
     !linhas.some(x=>x.startsWith('fluxo ')&&x.endsWith(' rodada '+s.rodada))||
     !linhas.some(x=>x.startsWith('branch ')&&x.endsWith(' base '+s.base))||
     !linhas.some(x=>x.startsWith('head '+s.sha+' '))||
     !linhas.some(x=>x.startsWith('sha revisado ou candidato '+s.sha+' '))||
     !linhas.some(x=>x.startsWith('integracao ')&&x.includes(' pareceres recebidos '+n+' ')))
    negar('O cabeçalho da pausa não confirma a etapa, a rodada, os pareceres ou os SHAs.')
  const etapas=linhas.filter(x=>x==='proximo passo'||x.startsWith('proximo passo '))
  return etapas
}
function falhaLeitura(s,md,papel,etapas,negar){
  const inicio='proximo passo revisao incompleta '+papel+' leitura da passagem nao confirmada confira os arquivos locais antes de retomar'
  const anterior=normalizar(s.proxima||'Reconciliar estado local e GitHub antes de continuar.')
  const passo=etapas[0]||''
  // O controlador pode anexar a instrução anterior e truncar a linha em 780 caracteres.
  const completo=inicio+' '+anterior
  const longo=md.split(/\r?\n/).some(x=>normalizar(x)===passo&&x.length>=780)
  if(etapas.length!==1||!(passo===inicio||passo===completo||longo&&passo.startsWith(inicio+' ')&&completo.startsWith(passo)))
    negar('A passagem não corresponde a uma pausa de revisão conhecida ou a uma falha isolada de leitura.')
  if(/\b(?:nao (?:retomar|prosseguir|continuar|executar)|pausa manual|aguard(?:ar|a|ando) (?:decisao|aceite|aval|autorizacao|aprovacao)|(?:decisao|intervencao|aprovacao|autorizacao|validacao|revisao) human[oa]|bloqueio explicito|limite esgotado|nao autorizado)\b/.test(anterior))
    negar('Há outra restrição ou decisão na instrução da coordenação.')
}
export function conferirCabecalhoLeitura(s,md,papel){
  const negar=motivo=>exigir(false,'PASSAGEM_V5',motivo,'Consulte H para conferir a última passagem.')
  falhaLeitura(s,md,papel,cabecalho(s,md,negar),negar)
}
