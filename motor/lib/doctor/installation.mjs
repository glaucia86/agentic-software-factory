import {dirname,join,sep} from 'node:path'
import {homedir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {exists} from '../perfil-io.mjs'
import {tela} from './visual.mjs'

export async function getLauncher(){
  const launcher=join(homedir(),'.agentic-factory','app','iniciar.cjs')
  const installed=exists(launcher)&&fileURLToPath(import.meta.url).startsWith(join(homedir(),'.agentic-factory','app')+sep)
  if(installed&&process.platform==='win32'&&process.stdin.isTTY&&process.stdout.isTTY){
    try{
      const {primeiroInicio}=await import('../atalhos.mjs')
      const shortcuts=primeiroInicio(dirname(launcher),fileURLToPath(new URL('../../ui/agentic-factory.ico',import.meta.url)))
      if(shortcuts?.menu)console.log(tela.corpo('Menu Iniciar · procure por Agentic Factory'))
      if(shortcuts?.backup)console.log(tela.corpo('Atalho anterior guardado em '+shortcuts.backup))
    }catch{console.warn('O Windows não confirmou o novo ícone. Continue usando o atalho atual.')}
  }
  return installed?launcher:undefined
}
