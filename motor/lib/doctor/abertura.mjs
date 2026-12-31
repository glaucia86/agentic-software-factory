import pacote from '../../package.json' with {type:'json'}

// Uma célula de terminal representa dois pontos da marca. A cena é só visual.
const cor=(a,b,u)=>a.map((v,i)=>Math.round(v+(b[i]-v)*Math.max(0,Math.min(1,u))))
const gelo=[151,226,255],branco=[248,251,255]
function ponto(x,y,t){
  const curva=Math.hypot(Math.max(0,Math.abs(x-11.5)-7),Math.max(0,Math.abs(y-11.5)-7))
  if(curva>4.6)return null
  let rgb=cor([8,36,145],[27,103,226],(x-y+18)/42)
  if(curva>3.6)rgb=cor(rgb,gelo,0.36)
  if(x+y<10)rgb=cor(rgb,gelo,0.46-0.032*(x+y))
  const janela=(x>=4&&x<=6&&y>=9&&y<=14)||[0,1,2].some(i=>
    x>=6+3*i&&x<=7+3*i&&y>=6-2*i&&y<=7-2*i&&t>=.33+i*.095)
  const fabrica=x>=4&&x<=19&&y<=20&&y>=Math.round(x<13?13-(x-4)*.55:12-(x-13)*.58)
  if(janela||fabrica)rgb=cor(rgb,fabrica?branco:gelo,(t-.034*(20-y)-.006*x)*11)
  const reflexo=Math.max(0,1-Math.abs(x+.42*y-((t-.49)*89-5))/4)
  return cor(rgb,branco,reflexo*.49)
}
function celula(a,b){
  if(!a&&!b)return '\x1b[0m '
  return '\x1b['+(a?'38;2;'+a.join(';'):'39')+';'+(b?'48;2;'+b.join(';'):'49')+'m▀'
}
export function quadro(t){
  const nome='Agentic Software Factory'
  const letras=Array.from(nome,(letra,i)=>{
    const brilho=Math.max(0,1-Math.abs(i-(t-.37)*58)/5)
    return '\x1b[38;2;'+cor([115,182,255],branco,brilho).join(';')+'m'+letra
  }).join('')
  const textos={4:'\x1b[1m'+letras,6:'\x1b[38;2;156;185;217mv'+pacote.version+'   ·   Ambiente local',9:'\x1b[90mEspaço para pular'}
  return Array.from({length:12},(_,i)=>{
    let l=''
    for(let x=0;x<24;x++)l+=celula(ponto(x,i*2,t),ponto(x,i*2+1,t))
    return l+'\x1b[0m    '+(textos[i]||'')+'\x1b[0m'
  })
}

export async function abertura({entrada=process.stdin,saida=process.stdout,env=process.env,duracao=1180}={}){
  if(!entrada.isTTY||!saida.isTTY||!entrada.setRawMode||!(saida.columns>=58&&saida.rows>=15)||
     env.FACTORY_MOTION==='0'||env.CI||env.TERM==='dumb'||'NO_COLOR' in env||env.FORCE_COLOR==='0'||
     !(env.WT_SESSION||/^(truecolor|24bit)$/.test(env.COLORTERM)||saida.getColorDepth?.()===24))return true
  const raw=!!entrada.isRaw,fluindo=entrada.readableFlowing===true
  const y=Math.floor((saida.rows-12)/2)+1,x=Math.floor((saida.columns-52)/2)+1
  let timer,terminar
  const tecla=b=>terminar(!String(b).includes('\x03'))
  const pular=()=>terminar(true)
  const cancelar=()=>terminar(false)
  try{
    entrada.setRawMode(true)
    saida.write('\x1b[?1049h\x1b[?25l\x1b[2J')
    return await new Promise(resolve=>{
      terminar=resolve
      entrada.once('data',tecla)
      entrada.once('end',cancelar)
      saida.once('resize',pular)
      entrada.resume()
      const inicio=performance.now()
      function desenhar(){
        const t=Math.min(1,(performance.now()-inicio)/duracao)
        if(t>=1)return pular()
        try{
          saida.write(quadro(t).map((l,i)=>'\x1b['+(y+i)+';'+x+'H'+l).join(''))
        }catch{return pular()}
        timer=setTimeout(desenhar,42)
      }
      desenhar()
    })
  }finally{
    clearTimeout(timer)
    entrada.off('data',tecla)
    entrada.off('end',cancelar)
    saida.off('resize',pular)
    try{
      if(!fluindo)entrada.pause()
      entrada.setRawMode(raw)
    }finally{saida.write('\x1b[0m\x1b[?25h\x1b[?1049l')}
  }
}
