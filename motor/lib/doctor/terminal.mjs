import {tela,appearance} from './visual.mjs'
import {translate} from './locale.mjs'
import {createInterface} from 'node:readline/promises'
import {passoLocalV5} from '../../compat/doctor-v5.mjs'
import {texto} from '../base.mjs'
export async function perguntar(rotulo){
  const rl=createInterface({input:process.stdin,output:process.stdout})
  try{return (await rl.question(rotulo)).trim().replace(/^"(.*)"$/,'$1')}finally{rl.close()}
}
export async function opcao(rotulo=tela.tecla('  Escolha > '),navegar=false,commands=false){
  const input=process.stdin
  const render=()=>typeof rotulo==='function'?rotulo():rotulo
  if(!input.isTTY||!input.setRawMode){const s=await perguntar(render());return commands&&s.startsWith('/')?s.toLowerCase():s.toUpperCase()}
  const raw=input.isRaw
  const redraw=()=>process.stdout.write(render())
  try{
    input.setRawMode(true);input.resume()
    if(typeof rotulo==='function')process.stdout.on('resize',redraw)
    redraw()
    const b=await new Promise(resolve=>input.once('data',resolve))
    const tecla=String(b).replace(/[\r\n]+$/,'').toUpperCase()
    if(commands&&/^\/[A-Z-]*$/.test(tecla))return tecla.toLowerCase()
    if(navegar&&/^(?:[1-9]|\t|\x1b\[[ABCD])$/.test(tecla))return tecla
    const valor=tecla==='\x03'?'':/^[APDEVRSMHFIXULCGNBOK]?$/.test(tecla)?tecla:'?'
    if(navegar&&typeof rotulo==='string')console.log(valor)
    if(!navegar)console.log(valor)
    return valor
  }finally{process.stdout.off('resize',redraw);input.setRawMode(!!raw);input.pause()}
}
// A V5 concatena motivo e ação. Remover apenas segmentos consecutivos iguais
// da exibição. O documento e o digest originais nunca mudam.
export function mostrarPassagem(raiz=process.cwd(),escrever=console.log,language=appearance.language){
  const tr=s=>translate(language,s)
  try{
    const partes=passoLocalV5(raiz).split(/\s+·\s+/).map(s=>s.trim())
    const linha=partes.filter((s,i)=>s!==partes[i-1]).join(' · ')
    escrever('\n'+tela.tecla(tela.corpo(tr('Passagem conferida · somente leitura · conteúdo local')))+'\n'+(process.stdout.isTTY?tela.corpo(tr('Próximo passo')+' · '+texto(linha,810)):tr('Próximo passo')+' · '+texto(linha,810))+'\n')
  }catch(e){escrever(tr('Passagem indisponível')+' · '+tr(texto(e.message,240)))}
}
// Só entra após a devolução do terminal pelo executor. Não captura teclas
// durante a execução nem contém um caminho para iniciar outro AFK.
export const linkPainel=url=>typeof url==='string'&&/^http:\/\/127\.0\.0\.1:\d{1,5}\/#[0-9a-f]{56}$/i.test(url)
export async function aguardarPainel({fonte,raiz,url,ler=opcao,escrever=console.log,language=appearance.language}){
  const tr=s=>translate(language,s)
  const v5=fonte==='v5'
  const link=linkPainel(url)
  for(;;){
    const tecla=await ler('\n'+tela.tecla(tela.corpo([tr('Painel aberto'),fonte==='workspace'&&(language==='en'?'I · Instruction studio':'I · Ateliê de instruções'),v5&&tr('H consulta a passagem'),link&&tr('L mostra o link'),tr('Enter ou S volta ao menu')].filter(Boolean).join(' · ')))+' > ')
    if(!tecla||tecla==='S')return
    if(tecla==='I'&&fonte==='workspace'){
      const {studioMenu}=await import('./studio.mjs')
      await studioMenu(raiz,{language})
    }else if(tecla==='H'&&v5)mostrarPassagem(raiz,escrever,language)
    else if(tecla==='L'&&link)escrever(tr('Link privado do painel local')+'\n'+url)
    else escrever(tr('Somente leitura. ')+(v5?tr('Use H para consultar. '):'')+tr('Enter volta ao menu.'))
  }
}
