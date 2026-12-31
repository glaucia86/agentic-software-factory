// Ferramenta do responsável pelas releases. Nunca é chamada pelo Doctor.
import {homedir} from 'node:os'
import {createPrivateKey} from 'node:crypto'
import {abs,local,requireThat as exigir} from '../perfil-io.mjs'
import base from '../iniciar.cjs'
import {assinar,publica,arquivo} from './canal.mjs'
try{
  const [, ,origem,destino]=process.argv
  exigir(origem,'Indique a pasta motor já revisada e com manifesto.')
  const perfil=local(abs(homedir()),'.agentic-factory')
  const chave=createPrivateKey(base.ler(local(perfil,'editor'),'assinatura.pem'))
  const pasta=destino?abs(destino):local(perfil,'receber')
  const bytes=assinar(abs(origem),chave)
  base.gravar(pasta,arquivo,bytes)
  console.log('Release assinada em '+pasta+' · '+arquivo+'\nChave pública do editor · '+publica(chave))
}catch(e){console.error('Publicação interrompida · '+e.message);process.exitCode=1}
