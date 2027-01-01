import {painelAntigo} from '../compat/v5.mjs'
import fs from 'node:fs'
import {basename,join} from 'node:path'
import {antigo,ler,obj,pausa,texto,ok} from './base.mjs'
import {provaDestino,resumoDestino} from './destino.mjs'
import {appearance} from './doctor/visual.mjs'
const cor=(tom,s)=>process.stdout.isTTY&&!process.env.NO_COLOR?'\x1b['+tom+'m'+s+'\x1b[0m':s
const curto=(s,n)=>texto(s,n).padEnd(n)
function eventos(c){
 if(!fs.existsSync(c.log))return []
 const fd=fs.openSync(c.log,'r')
 try{
  const n=fs.fstatSync(fd).size,l=Math.min(n,512*1024),b=Buffer.alloc(l)
  fs.readSync(fd,b,0,l,n-l)
  return b.toString().split('\n').map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean)
 }finally{fs.closeSync(fd)}
}
function provaFinal(c,f){
 return f.status==='AGUARDA_ACEITE'?provaDestino(c,obj(c.plano),f):undefined
}
export function relatorio(c,f=obj(c.estado),target=provaFinal(c,f)){
 const parte=f.fila.filter(x=>x.integrada)
 const iniciadas=f.fila.filter(x=>x.inicio).length
 const a=f.atual
 return [f.nome+'   /   '+basename(c.r)+'   /   '+c.id+'   ·   '+f.status,
    f.destino+'   ·   '+(f.repo||'somente local')+'   ·   '+f.ponta.slice(0,12),
    parte.length+'/'+f.fila.length+' entregas   ·   '+iniciadas+' iniciadas   ·   '+f.intervencoes+' retomadas manuais   ·   '+f.sessoes+' conversas',
    a?a.id+'   '+a.titulo+'   ·   '+a.etapa+'   ·   rodada '+a.rodada+'/3'+(a.pr?'   ·   PR #'+a.pr:''):'',
    f.previa?'Em paralelo   '+f.previa.id+'   '+f.previa.titulo+'   ·   '+f.previa.etapa+'   ·   rodada '+f.previa.rodada+'/3':'',
    ...resumoDestino(target,appearance.language),
    ...f.fila.map(x=>[x.id,x.estado,x.risco,x.pr?'PR #'+x.pr:'',x.integrada?.slice(0,12)].filter(Boolean).join(' · ')),
    f.diagnostico||''].filter(Boolean)
}
export function tela(c){
 const f=obj(c.estado),target=provaFinal(c,f),res=relatorio(c,f,target),a=f.atual
 const ativos=new Map()
 if(a)for(const e of eventos(c).filter(e=>e.t===a.id&&e.thread)){
    const prev=ativos.get(e.papel)||{}
    ativos.set(e.papel,{...prev,...e,ultimo:e.evento==='uso'?(prev.ultimo||'Executando'):e.resultado||e.tipo||e.evento})
 }
 const linhas=[cor('1;96',texto(res[0],110)),texto(res[1]),texto(res[2]),'']
 if(a){
    linhas.push(cor('1;97',texto(res[3],105)),'')
    if(f.previa)linhas.push(cor('1;96',texto(res[4],105)),'')
    if(a.operacao)linhas.push('GitHub · '+texto(a.operacao))
    linhas.push(cor(90,'AGENTE             ÚLTIMO EVENTO          CONTEXTO     JANELA      HORA UTC'))
    for(const [k,x] of ativos){
      const uso=x.pct!=null?x.pct.toFixed(1)+'%':'—'
      linhas.push(cor(x.pct>=60?93:x.resultado==='APROVADO'?92:97,curto(k,19)+curto(x.ultimo,23)+curto(uso,13)+curto(x.thread.slice(-8),12)+texto(x.em.slice(11,19))))
    }
 }else linhas.push(...res.slice(3,17))
 if(f.diagnostico)linhas.push('',cor(93,texto(f.diagnostico,155)))
 if(f.status==='AGUARDA_ACEITE'&&!target)linhas.push('',cor(92,'Candidata preparada. Aguardando decisão humana.'))
 linhas.push('',cor(90,'Uso estimado   ·   50% checkpoint   /   60% handoff   /   65% corte'),
   cor(90,'Últimos eventos registrados   ·   Só leitura   ·   Ctrl+C fecha apenas o painel'))
 return linhas.join('\n')
}
export async function painel(c,uma){
  if(antigo(c))return painelAntigo(c,uma)
  ok(fs.existsSync(c.plano),'Sprint não encontrada neste projeto.')
  if(uma){console.log(tela(c));return}
  const tty=process.stdout.isTTY
  if(tty){
    process.stdout.write('\x1b[?1049h\x1b[?25l')
    process.on('exit',()=>process.stdout.write('\x1b[?25h\x1b[?1049l'))
  }
  process.on('SIGINT',()=>process.exit(0))
  let antigoTexto
  for(;;){
    let proximo
    try{proximo=tela(c)}catch{proximo='Aguardando o primeiro estado da execução. Ctrl+C fecha só o painel.'}
    if(proximo!==antigoTexto){console.log((tty?'\x1b[2J\x1b[H':'')+proximo);antigoTexto=proximo}
    await pausa(1500)
  }
}

