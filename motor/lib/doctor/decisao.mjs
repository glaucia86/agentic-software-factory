// Uma confirmação interativa vincula um escopo a uma versão exata. O recibo
// impede novas partidas e nunca dá permissão a outra sessão.
import {hash,exists,local,mkdir,read,encode,newFile,now,fileId,requireThat} from '../perfil-io.mjs'
export const confirmacao=r=>'AUTORIZO '+r.tarefa+' R'+r.rodada
export const registro=(c,r)=>local(c.dir,'decisoes/'+hash(JSON.stringify([c.root,r.sprint,r.tarefa,r.rodada]))+'.json')
export function apresentar(r){
  return ['Decisão pendente · '+r.tarefa+' · rodada '+r.rodada,
   'Base '+r.base+'\nVersão anterior '+r.head,r.escopo,
   'Escopo de uso único. A decisão fica registrada neste clone antes da partida.',
   'Se a tentativa for interrompida, confira os registros antes de tomar outra decisão.'].join('\n')
}
export function documento(r,quando){
  const {sprint,tarefa,rodada,base,head,selo,escopo,estadoId:digest}=r
  return encode({quando,sprint,tarefa,rodada,base,head,selo,escopo,digest,decisao:'UMA_TENTATIVA'})
}
export function consumir(c,r,frase,quando=now()){
  requireThat(frase===confirmacao(r),'Faltou a confirmação exata. A fila continua pausada.')
  const arquivo=registro(c,r)
  requireThat(!exists(arquivo),'Já existe uma decisão para esta rodada. Preserve o recibo e confira o cartão.')
  const estado=read(r.estado),digest=hash(estado)
  requireThat(!r.estadoId||digest===r.estadoId,'Estado divergente antes da confirmação.')
  mkdir(local(c.dir,'decisoes'))
  // O backup e o recibo usam criação exclusiva. Uma falha não libera outra tentativa.
  const copia=arquivo+'.estado'
  newFile(copia,estado)
  requireThat(fileId(copia)===digest,'Não foi possível confirmar a cópia de segurança.')
  newFile(arquivo,documento({...r,estadoId:digest},quando))
  return arquivo
}
