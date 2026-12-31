import {ok} from './base.mjs'
import {orientacao} from './handoff.mjs'
export function canal(env=process.env){
  const root=env.FABRICA_NTFY_URL,topic=env.FABRICA_NTFY_TOPIC,token=env.FABRICA_NTFY_TOKEN
  ok(root&&topic&&token,'Configure URL HTTPS, tópico privado e token do ntfy antes de usar --push.')
  const url=new URL(root)
  ok(url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname==='/'&&/^[A-Za-z0-9_-]{1,64}$/.test(topic),'URL ou tópico inválido. Use a raiz HTTPS do ntfy.')
  return async (f,enviar=fetch)=>{
    if(f.simulacao||!['PAUSADA','BLOQUEADA'].includes(f.status))return
    const id=/^T\d{2,3}$/.test(f.cartaoParado)?f.cartaoParado:'Fila'
    const conselho=orientacao({...f,id:'<id>',diagnostico:String(f.diagnostico||'').replace(/simulação local/gi,'')})
    const res=await enviar(url.href,{method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify({topic,title:id+' · '+f.status,priority:4,message:conselho})})
    ok(res.ok,'O serviço de notificação não confirmou a entrega.')
  }
}
