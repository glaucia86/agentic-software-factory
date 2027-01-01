import {studioWorker} from './studio-worker.mjs'
import {createMcpManager} from './mcp.mjs'
import {projectStore,changeAccess,viewPolicy} from './connections.mjs'
import {removeAccessKey} from './provider-access.mjs'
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
export async function servir(c,leitura=dados,privacy=leitura===dados?c?.r:undefined,mcpOptions,studioPath=typeof privacy==='string'?privacy:c?.studioRoot){
  let store
  try{store=typeof privacy==='string'?projectStore(privacy):privacy}catch{ /* no project, no control */ }
  const segredo=randomBytes(28).toString('hex')
  const mcp=store&&createMcpManager(store,mcpOptions)
  let studio
  let host,encerrando=false,leituraFinal
  const server=http.createServer(async (req,res)=>{
    const json=(status,obj)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(obj,displayValue))
    }
    res.setHeader('Content-Security-Policy',csp)
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), display-capture=(), usb=(), payment=()')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    const origin='http://'+host
    if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!==origin))return json(403,{})
    if(req.url==='/studio'){
      if(req.headers['x-fabrica']!==segredo||encerrando)return json(403,{})
      if(!studioPath)return json(404,{})
      try{
        studio??=typeof studioPath==='string'?studioWorker(studioPath):studioPath
        if(req.method==='GET')return json(200,await studio.view())
        if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json(403,{})
        const size=Number(req.headers['content-length'])
        if(!Number.isInteger(size)||size<2||size>12288)return json(413,{})
        const chunks=[]
        for await(const chunk of req)chunks.push(chunk)
        if(encerrando)return json(403,{})
        const reply=await studio.request(JSON.parse(Buffer.concat(chunks).toString('utf8')))
        return json(200,reply)
      }catch(e){
        const code=/^STUDIO_(STALE|ROOT|FILE|LIMIT|BUSY|PROVIDER|QUEUED|EXISTS|LOCAL_FIRST|EXPIRED|INPUT)$/.test(e?.message)?e.message:'STUDIO_UNAVAILABLE'
        return json(['STUDIO_STALE','STUDIO_ROOT'].includes(code)?409:400,{code})
      }
    }
    const mcpRoute=req.url==='/connections/mcp'
    if(req.url==='/connections'||mcpRoute){
      if(req.headers['x-fabrica']!==segredo||encerrando)return json(403,{})
      if(!store)return json(404,{})
      try{
        if(req.method==='GET'&&!mcpRoute)return json(200,{...viewPolicy(store.read()),last:store.last()})
        if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json(403,{})
        const size=Number(req.headers['content-length'])
        if(!Number.isInteger(size)||size<2||size>(mcpRoute?8192:512))return json(413,{})
        const chunks=[]
        for await(const chunk of req)chunks.push(chunk)
        let body
        try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return json(400,{})}
        if(mcpRoute){
          if(encerrando)return json(403,{})
          if(!body||typeof body.revision!=='string')return json(400,{})
          if(body.revision!==store.read().revision)return json(409,{})
          try{
            const reply=await mcp.request(body)
            return json(200,{...viewPolicy(store.read()),last:store.last(),...reply})
          }catch(error){
            const code=['MCP_LOCAL','MCP_CHANGED','MCP_EXPIRED','MCP_STALE','MCP_INPUT','MCP_BUSY'].includes(error.message)?error.message:'MCP_REFUSED'
            return json(['MCP_CHANGED','MCP_STALE'].includes(code)?409:400,{code})
          }
        }
        const {revision,action,id}=body||{}
        const target=action==='select'||action==='revoke'
        if(typeof revision!=='string'||(target?typeof id!=='string':!['local','limit','disconnect'].includes(action))||
          Object.keys(body).sort().join()!==(target?'action,id,revision':'action,revision'))return json(400,{})
        if(encerrando)return json(403,{})
        const policy=store.read()
        if(revision!==policy.revision)return json(409,{})
        let proposal
        try{proposal=changeAccess(policy,action,id)}catch{return json(400,{})}
        const result={...viewPolicy(store.update(revision,()=>proposal)),last:store.last()}
        if(action==='revoke'){
          try{removeAccessKey(store,policy.providers.find(v=>v.id===id))}
          catch{return json(200,{...result,cleanupPending:true})}
        }
        return json(200,result)
      }catch{return json(409,{})}
    }
    if(req.method!=='GET')return json(403,{})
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
  return {url:'http://'+host+'/#'+segredo,finalizar:()=>{encerrando=true;mcp?.close();studio?.close()},fechar:()=>new Promise(resolve=>{encerrando=true;mcp?.close();studio?.close();server.close(resolve);server.closeAllConnections()})}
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
  console.log('Painel local · acesso às conexões · mantenha o link privado\n'+app.url)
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
      console.log('Painel local · acesso às conexões · mantenha o link privado\n'+url)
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
