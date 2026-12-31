import {RECIBO} from './revisao.mjs'
import {setTimeout as esperar,setImmediate as liberarEventos} from 'node:timers/promises'
import {ok} from '../base.mjs'
import {doctor,mostrar} from './index.mjs'
import {proxima} from './memoria.mjs'
export {chave,reservarEvento} from './memoria.mjs'

import {causas} from './politica.mjs'
export {causas,registro} from './politica.mjs'
const apto=r=>r.retomavel&&['REPARAVEL','LIMPO'].includes(r.status)
const igual=(a,b)=>a.snapshot===b.snapshot&&a.status===b.status&&a.tipo===b.tipo&&a.checkpoint===b.checkpoint&&
  (b.recuperacao==='SERVICO_PERFIL'||a.recuperacao===b.recuperacao&&JSON.stringify(a.exclusiva)===JSON.stringify(b.exclusiva))
const transiente=(r,regra)=>({...r,regra,recuperacao:'SERVICO_PERFIL'})

// Somente o chamador que recebeu a saída do próprio filho pode decidir uma retomada.
// O núcleo não conhece códigos de cartões, versões do controlador ou tecnologia do projeto.
export async function supervisionar({id,primeiro,executar,preparar,relatar=mostrar,diagnosticar=doctor,emitir=()=>{},
  registrar=()=>{},historico=()=>[],cancelado=()=>false,pausa=esperar}){
  let r=primeiro??await diagnosticar({id})
  const eventos=historico()
  const checar=()=>ok(!cancelado(),'Parada solicitada. Não haverá nova partida.')
  function bloquear(codigo,motivo,proxima){
    relatar({...r,status:'BLOQUEADO',retomavel:false,codigo,motivo,proxima})
    return 1
  }
  const mudou=()=>bloquear('MUDOU','O estado mudou durante a conferência ou a espera.','Confira a nova situação no Doctor. Nenhum executor foi iniciado nessa tentativa.')
  for(let vez=0;;vez++){
    checar()
    if(!apto(r)){relatar(r);return 2}
    const tipos=causas(r)
    if(vez&&!tipos.length)return 1
    let plano,fim
    if(tipos.length){
      try{plano=proxima(r,tipos,eventos)}catch(e){
        if(!e.codigo)throw e
        return bloquear(e.codigo,e.message,e.acao)
      }
      const {numero,limite,usados,orcamento,espera}=plano
      const detalhes={numero,limite,usados,orcamento,causa:tipos[0],tentativa:vez}
      const referencia=eventos.findLast(e=>e.tipos?.includes(tipos[0])&&['AVANCOU','ENCERROU'].includes(e.resultado))
      const nota=referencia?' A regra já permitiu avanço ou encerramento neste clone.':''
      emitir('INCIDENTE',r.pausaSolicitada?'Retomada autorizada para esta pausa. Conferindo o controlador.':
        'Recuperação '+numero+' de '+limite+' · '+tipos.join(' + ')+(r.incidente?' · '+r.incidente.codigo:'')+'.'+nota,detalhes)
      if(espera){
        emitir('ESPERA','Serviço temporariamente indisponível. Nova conferência em '+espera/1000+' s.',
          {...detalhes,ate:Date.now()+espera})
        await pausa(espera)
        checar()
      }
    }
    if(preparar||plano?.espera){
      const antes=r
      const atual=await diagnosticar({id})
      if(!apto(atual)){relatar(atual);return 2}
      if(!igual(atual,antes))return mudou()
      r=antes.recuperacao==='SERVICO_PERFIL'?transiente(atual,antes.regra):atual
      if(preparar)await preparar(r)
    }
    checar()
    try{
      if(plano){
        fim=registrar(r,tipos,undefined,plano)
        eventos.push({...plano,tipos})
        if(r.status==='REPARAVEL'){
          const antes=r
          emitir('REPARAR','Guardando '+r.arquivos+' arquivo(s) de cache e verificando as cópias.')
          r=await diagnosticar({id,fix:true,esperado:r.snapshot})
          relatar(r)
          if(r.status!=='REPARADO'){fim?.('REPARO_INTERROMPIDO');return 2}
          if(antes.exclusiva){
            if(antes.checkpoint!==r.checkpoint){fim?.('REPARO_INTERROMPIDO');return mudou()}
            r={...r,recuperacao:RECIBO,exclusiva:antes.exclusiva}
          }
          emitir('REPARADO',r.preservados+' arquivo(s) preservados. Git conferido.')
        }
        if(r.exclusiva?.leituras)emitir('SESSAO','Leituras independentes de '+r.revisao.pendentes.join(', ')+' · '+r.revisao.recebidos+' pareceres preservados.',
          {papeis:r.revisao.pendentes,recebidos:r.revisao.recebidos,alvo:r.tarefa,rodada:r.rodada,candidata:r.head.slice(0,12)})
        else if(r.exclusiva)emitir('SESSAO','Sessão exclusiva de '+r.exclusiva.papel+' · '+r.revisao.recebidos+' pareceres preservados. Aguardando leitura e parecer válidos.',
          {papel:r.exclusiva.papel,recebidos:r.revisao.recebidos,alvo:r.tarefa,rodada:r.rodada,candidata:r.head.slice(0,12)})
        else if(r.leitura)emitir('SESSAO','Solicitando nova leitura de '+r.revisao.pendentes[0]+'. Pareceres preservados para esta candidata.')
      }
      checar()
      emitir('EXECUTAR',vez?'Retomada automática '+vez+' nesta sessão.':'Conferindo a entrega ao executor do projeto.',{tentativa:vez})
      const saida=await executar(r)
      // O controlador síncrono pode ter recebido Ctrl+C antes de o supervisor
      // voltar a processar sinais. Dê prioridade ao cancelamento.
      await liberarEventos()
      const code=typeof saida==='number'?saida:saida.code
      if((code!==1&&!saida?.regra)||cancelado()){
        fim?.(code===0?'ENCERROU':'PAUSA')
        return code
      }
      emitir('RECONCILIAR','Executor encerrado. Conferindo se a pausa permite recuperação.')
      let novo=await diagnosticar({id,aposSaida:true})
      if(saida?.regra&&novo.tipo==='git'&&novo.status==='LIMPO'&&novo.snapshot===r.snapshot&&novo.checkpoint===r.checkpoint)
        novo=transiente(novo,saida.regra)
      const desfecho=novo.tarefa&&novo.tarefa!==r.tarefa&&apto(novo)?'AVANCOU':'PAUSA'
      fim?.(desfecho)
      if(plano)eventos.at(-1).resultado=desfecho
      fim=null
      // O diagnóstico anterior ainda via o nosso próprio recibo em aberto.
      // Depois de concluí-lo, reconferir apenas o checkpoint recém-observado.
      if(novo.codigo==='INCIDENTE_INCERTO'&&novo.snapshot&&(r.incidente||['LEITURA_REVISAO',RECIBO].includes(tipos[0]))){
        novo=await diagnosticar({id,esperado:novo.snapshot})
      }
      if(novo.retomavel&&novo.perfilHash!==r.perfilHash)
        return bloquear('PERFIL_MUDOU','O perfil mudou durante a execução.','Confira as novas regras antes de iniciar outra tentativa.')
      if(novo.pausaSolicitada||!apto(novo)||novo.tipo!==r.tipo||novo.sprint!==r.sprint||!causas(novo).length){
        relatar(novo)
        return code
      }
      r=novo
    }catch(e){
      // Interrupções do processo que não chegam aqui deixam o recibo em aberto.
      fim?.('INTERROMPIDA')
      throw e
    }
  }
}
