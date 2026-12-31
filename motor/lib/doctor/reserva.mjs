// O bloqueio é mantido pelo SO durante a sessão, inclusive no intervalo entre
// processos. Uma queda do Doctor libera só esta reserva. A fila mantém as suas.
import {basename} from 'node:path'
import {homedir} from 'node:os'
import {abs,environment,local,exists,mkdir,normal} from '../perfil-io.mjs'
export async function reservarSupervisao(cwd=process.cwd()){
  const c=environment(cwd)
  const dir=local(abs(homedir()),'.agentic-factory/projects/'+basename(c.dir))
  mkdir(dir)
  const p=local(dir,'supervisao.sqlite')
  if(exists(p))normal(p)
  const {DatabaseSync}=await import('node:sqlite')
  const db=new DatabaseSync(p)
  try{
    db.exec('PRAGMA busy_timeout=0; BEGIN IMMEDIATE')
    return ()=>db.close()
  }catch(e){
    db.close()
    if(e.errcode===5||e.errcode===6)return null
    throw e
  }
}
