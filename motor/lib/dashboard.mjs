import {displayValue,childEnvironment} from './privacy.mjs'
import http from 'node:http'
import {spawn,fork} from 'node:child_process'
import {randomBytes,createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {ler,contexto} from './base.mjs'
import {dados} from './observacao.mjs'

const modelo=ler(new URL('../ui/painel.html',import.meta.url))
const digest=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'"
const csp="default-src 'none'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; img-src data:; font-src data:; style-src "+digest(modelo.match(/<style>([\s\S]*?)<\/style>/)[1])+"; script-src "+digest(modelo.match(/<script>([\s\S]*?)<\/script>/)[1])
export function previa(frames){
  return modelo.replace('/*GRAVACAO*/null',()=>JSON.stringify(frames,displayValue).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026'))
}
export async function servir(c,leitura=dados){
  const segredo=randomBytes(28).toString('hex')
  let host,encerrando=false,leituraFinal
  const server=http.createServer(async (req,res)=>{
    const json=(status,obj)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(obj,displayValue))
    }
    res.setHeader('Content-Security-Policy',csp)
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    if(req.headers.host!==host||req.method!=='GET'||(req.headers.origin&&req.headers.origin!=='http://'+host))return json(403,{})
    if(req.url==='/'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(modelo)
    }
    if(req.headers['x-fabrica']!==segredo)return json(403,{})
    const m=req.url.match(/^\/dados(?:\?id=(T\d{2,3}))?$/)
    if(!m)return json(404,{})
    try{
      if(encerrando){
        leituraFinal??=await leitura(c,undefined,true)
        const atual=m[1]||leituraFinal.foco
        if(!leituraFinal.itens.some(t=>t.id===atual))return json(404,{})
        return json(200,{...leituraFinal,atual,encerrando:true})
      }
      json(200,await leitura(c,m[1]))
    }catch{json(409,{erro:'Aguardando uma leitura consistente do estado.'})}
  })
  server.requestTimeout=5000
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
  host='127.0.0.1:'+server.address().port
  return {url:'http://'+host+'/#'+segredo,finalizar:()=>{encerrando=true},fechar:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections()})}
}
export function abrir(url){
  if(process.env.FACTORY_BROWSER==='0')return
  const bin=process.platform==='win32'?'explorer.exe':process.platform==='darwin'?'open':'xdg-open'
  if(bin==='xdg-open'&&!process.env.DISPLAY&&!process.env.WAYLAND_DISPLAY)return
  const p=spawn(bin,[url],{env:childEnvironment('browser'),stdio:'ignore',windowsHide:true})
  p.on('error',()=>console.warn('Abra a URL local no navegador.'));p.unref()
}
export async function painelWeb(c,auto=true,leitura=dados){
  const app=await servir(c,leitura)
  console.log('Painel local · somente leitura · mantenha o link privado\n'+app.url)
  if(auto)abrir(app.url)
  return app
}
// Processo de leitura separado para manter o painel responsivo durante builds síncronos.
export function observar(c,auto=true){
  return new Promise((resolve,reject)=>{
    const p=fork(fileURLToPath(import.meta.url),[c.r,c.id],{env:childEnvironment('display'),stdio:['ignore','inherit','inherit','ipc'],windowsHide:true,execArgv:[]})
    const timeout=setTimeout(()=>{p.kill();reject(Error('Painel não respondeu.'))},10000)
    const falhou=()=>{clearTimeout(timeout);reject(Error('Falha ao abrir o painel.'))}
    p.once('error',falhou)
    p.once('exit',falhou)
    p.once('message',url=>{
      clearTimeout(timeout)
      console.log('Painel local · somente leitura · mantenha o link privado\n'+url)
      if(auto)abrir(url)
      resolve(()=>{if(p.connected)p.send('terminar',()=>{})})
    })
  })
}
if(process.send&&process.argv[1]===fileURLToPath(import.meta.url)){
  const app=await servir(contexto(process.argv[2],process.argv[3]))
  process.send(app.url)
  let fim=false
  const sair=async()=>{if(fim)return;fim=true;await app.fechar();if(process.connected)process.disconnect()}
  process.on('disconnect',sair)
  process.on('message',()=>{app.finalizar();setTimeout(sair,4800)})
  process.on('SIGTERM',sair)
  process.on('SIGINT',()=>{})
}
