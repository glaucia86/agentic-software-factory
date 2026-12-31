import {exigir} from './erros.mjs'
import {chave,historico,copiaAnterior,tarefa,proxima,conferirLeituras} from './memoria.mjs'
import {RECIBO} from './revisao.mjs'
import {compararTentativaV5} from '../../compat/revisao-v5.mjs'

// A primeira releitura continua limitada a uma. Uma estratégia diferente exige
// uma tentativa encerrada, outra pausa comprovada e os mesmos pareceres.
export function estrategia(r,s){
  if(!r.leitura||r.pausaSolicitada)return r
  try{
    const eventos=historico(s.c.root).filter(a=>a.grupo===tarefa(r))
    const usos=codigo=>eventos.filter(a=>a.chaves.includes(chave(r,codigo)))
    const anteriores=usos('LEITURA_REVISAO')
    if(eventos.some(a=>a.leituras))conferirLeituras(r,eventos)
    if(r.recuperacao!==RECIBO&&(!anteriores.length||r.pausaLeitura))return r
    exigir(!eventos.some(e=>e.incompleto),'INCIDENTE_INCERTO','Uma recuperação ainda não tem encerramento confirmado.',
      'Confira a reserva do controlador e o histórico em I. Nenhuma sessão foi repetida.')
    exigir(!usos(RECIBO).length,'CIRCUITO_ABERTO','A sessão exclusiva já foi solicitada para esta candidata e este revisor.',
      'Confira o último resultado em I e a passagem da coordenação. Os pareceres continuam preservados.')
    proxima(r,r.status==='REPARAVEL'?[RECIBO,'CACHE']:[RECIBO],eventos)
    if(s.a.exclusiva?.leituras){
      const exclusiva=s.a.exclusiva
      return {...r,exclusiva,proxima:'Revisões independentes em leitura. Recuperar apenas '+exclusiva.pendentes.join(', ')+
        '. O controlador ainda precisa validar cada leitura e cada parecer.'}
    }
    const papel=r.revisao.pendentes[0]
    let exclusiva
    if(r.tipo==='v5'){
      const [a]=anteriores
      exigir(anteriores.length===1&&a.tipos[0]==='LEITURA_REVISAO'&&a.numero===1&&a.limite===1&&a.cartao===r.tarefa&&
        a.resultado==='PAUSA'&&a.checkpoint!==r.checkpoint,'CIRCUITO_ABERTO',
        'A tentativa anterior não comprova uma nova pausa de leitura.',
        'Confira I e H. Um evento de fim ou a reabertura do Doctor não autoriza repetir a revisão.')
      exclusiva=compararTentativaV5(s.a.estado,copiaAnterior(s.c,a),papel)
    }else if(r.tipo==='git'&&r.recuperacao===RECIBO){
      exclusiva=s.a.exclusiva
    }else if(r.tipo==='nativa'&&r.recuperacao===RECIBO){
      exclusiva={papel,comPassagem:true,recebidos:r.revisao.recebidos}
    }else return r
    return {...r,recuperacao:RECIBO,exclusiva,
      proxima:'Sessão exclusiva de '+papel+' em leitura. '+(exclusiva.comPassagem?'Passagem individual conferida.':'Sem passagem individual. Primeira leitura do papel.')+
        ' Só um parecer aceito pelo controlador completa o lote.'}
  }catch(e){
    return {...r,status:'BLOQUEADO',retomavel:false,codigo:e.codigo||'INCIDENTE_INCERTO',
      motivo:e.codigo?e.message:'O histórico ou a cópia da tentativa não pôde ser conferido.',
      proxima:e.acao||'Confira o histórico em I. A fila e os pareceres continuam preservados.'}
  }
}
