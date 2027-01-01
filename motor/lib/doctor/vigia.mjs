// Relógio independente do modelo. O monitor não mata processos nem concede retomada.
import {mensagemDestino} from '../destino.mjs'
const segundos=(quando,agora)=>Number.isFinite(Date.parse(quando))?Math.max(0,Math.floor((agora-Date.parse(quando))/1000)):null
export function vigia(){
  let marca='',mudou,ausente,anterior='',versao=0
  return (d,r,tempo=Date.now())=>{
    const t=d?.itens?.find(t=>t.id===d.foco)
    const sinal=d?.sinal
    const assinatura=JSON.stringify([r.fase,d?.foco,t?.etapa,t?.sha,t?.rodada,t?.recebidos,d?.atualizado,d?.pulso,r.hora])
    if(assinatura!==marca){mudou=tempo;marca=assinatura}
    const lendo=r.fase==='EXECUTAR'||r.fase==='OBSERVAR'
    const semDados=lendo&&r.fonte!=='git'&&!d
    const espera=d?.legado&&['AGUARDAR_RESPOSTA','ENTRADA_INVALIDA'].includes(sinal?.etapa)&&sinal.recente&&['RODANDO','AGUARDA_RESPOSTA'].includes(d.status)
    const pausa=d?.legado&&['PAUSADA','SEM_RESERVA'].includes(d.status)
    const atraso=segundos(sinal?.em,tempo)
    const semSinal=lendo&&d?.legado&&d.status==='RESERVADA'&&(atraso===null||atraso>35)
    const perdido=semDados||semSinal
    if(perdido)ausente??=tempo
    else ausente=undefined
    const ocupado=['CHECK','PREPARAR','RETESTE','PLANEJAR','PRD','SPEC','EXECUTAR'].includes(r.fase)
    const inativo=ocupado&&tempo-mudou>=(r.limiteInatividade||2700)*1000
    let pedido='',pedidoDestino=false
    if(r.fase==='INTERVENCAO')pedido=r.mensagem
    else if(lendo&&espera)pedido='O controlador está esperando sua resposta. Veja a pergunta no terminal original.'
    else if((lendo||r.fase==='CONCLUIDO')&&d?.status==='AGUARDA_ACEITE'){
      pedido=t?.destino?(t.destino.situacao==='ACEITA'?'':mensagemDestino(t.destino)):'Revise a candidata e registre o aceite humano antes de publicar.'
      pedidoDestino=!!(t?.destino&&pedido)
    }
    else if(r.fase==='OBSERVAR'&&d?.legado&&d.status==='PAUSADA'&&t?.etapa==='LIMITE')
      pedido=t.excepcional?'Rodada excepcional encerrada. Não repita a construção. Preserve as evidências.':'Limite de rodadas atingido. Consulte a passagem no terminal original.'
    else if(r.fase==='OBSERVAR'&&(pausa||['PAUSADA','BLOQUEADA'].includes(d?.status)))pedido='O executor observado pausou. Confira a passagem e o terminal original.'
    else if(perdido&&tempo-ausente>=90000&&tempo-mudou>=90000)pedido='O monitor perdeu o sinal da execução. Confira o terminal original. Nenhuma trava foi removida.'
    else if(inativo)pedido='Sem progresso registrado no prazo previsto. Confira o terminal e o processo ativo. Não inicie outro executor.'
    const chave=pedido?[d?.foco,t?.rodada,t?.sha,pedido].join('|'):''
    if(chave!==anterior){anterior=chave;versao++}
    return {pedido,pedidoDestino,evento:pedido?'acao-'+versao:'',sinal:atraso,semProgresso:Math.floor((tempo-mudou)/1000),instavel:!!perdido||inativo}
  }
}
