import {createInterface} from 'node:readline/promises'
import {passoLocalV5} from '../../compat/doctor-v5.mjs'
import {texto} from '../base.mjs'
export async function perguntar(rotulo){
  const rl=createInterface({input:process.stdin,output:process.stdout})
  try{return (await rl.question(rotulo)).trim().replace(/^"(.*)"$/,'$1')}finally{rl.close()}
}
export async function opcao(rotulo='Escolha > '){
  const input=process.stdin
  if(!input.isTTY||!input.setRawMode)return (await perguntar(rotulo)).toUpperCase()
  process.stdout.write(rotulo)
  const raw=input.isRaw
  try{
    input.setRawMode(true);input.resume()
    const b=await new Promise(resolve=>input.once('data',resolve))
    const tecla=String(b).replace(/[\r\n]+$/,'').toUpperCase()
    const valor=tecla==='\x03'?'':/^[APDEVRSMHFIXU]?$/.test(tecla)?tecla:'?'
    console.log(valor)
    return valor
  }finally{input.setRawMode(!!raw);input.pause()}
}
// A V5 concatena motivo e ação. Remover apenas segmentos consecutivos iguais
// da exibição. O documento e o digest originais nunca mudam.
export function mostrarPassagem(raiz=process.cwd(),escrever=console.log){
  try{
    const partes=passoLocalV5(raiz).split(/\s+·\s+/).map(s=>s.trim())
    const linha=partes.filter((s,i)=>s!==partes[i-1]).join(' · ')
    escrever('\nPassagem conferida · somente leitura · conteúdo local\nPróximo passo · '+texto(linha,810)+'\n')
  }catch(e){escrever('Passagem indisponível · '+texto(e.message,240))}
}
// Só entra após a devolução do terminal pelo executor. Não captura teclas
// durante a execução nem contém um caminho para iniciar outro AFK.
export async function aguardarPainel({fonte,raiz,ler=opcao,escrever=console.log}){
  const v5=fonte==='v5'
  for(;;){
    const tecla=await ler('\nPainel aberto. '+(v5?'H consulta a passagem. ':'')+'Enter encerra apenas a supervisão > ')
    if(!tecla)return
    if(tecla==='H'&&v5)mostrarPassagem(raiz,escrever)
    else escrever('Somente leitura. '+(v5?'Use H para consultar. ':'')+'Enter fecha a supervisão.')
  }
}
