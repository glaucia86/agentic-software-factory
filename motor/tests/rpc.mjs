import {createInterface} from 'node:readline'
let i=0,a,turn
const enviar=o=>console.log(JSON.stringify(o))
const notificar=(method,p)=>enviar({method,params:{threadId:a,turnId:turn,...p}})
for await(const l of createInterface({input:process.stdin})){
  const {id,method,params:p}=JSON.parse(l)
  if(!id)continue
  const r=result=>enviar({id,result})
  if(method==='initialize')r({userAgent:'servidor de teste'})
  else if(method==='skills/list')r({data:p.cwds.map(cwd=>({cwd,skills:['code-review','code-review-and-quality','clean-code','ponytail'].map(name=>({name,path:cwd+'/'+name+'/SKILL.md',enabled:true}))}))})
  else if(method==='thread/start'){a='sessao-'+(++i);r({thread:{id:a},model:'simulado',sandbox:{type:p.sandbox==='read-only'?'readOnly':'workspaceWrite'}})}
  else if(method==='thread/loaded/list')r({data:[a]})
  else if(method==='thread/read')r({thread:{status:{type:'idle'}}})
  else if(method==='thread/unsubscribe')r({status:'unsubscribed'})
  else if(method==='turn/start'){
    turn='turno-'+i
    r({turn:{id:turn}})
    if(p.input.length>1){
      notificar('turn/diff/updated',{diff:'diff --git a/a b/a\n--- a/a\n+++ b/a\n@@ -1 +1 @@\n-antigo\n+texto-confidencial'})
      notificar('item/completed',{item:{type:'agentMessage',text:JSON.stringify({resultado:'OK',nomes:p.input.slice(1).map(x=>x.name),prompt:p.input[0].text})}})
      notificar('turn/completed',{turn:{id:turn,status:'completed'}})
      continue
    }
    const n=Number(p.input[0].text)
    if(n)notificar('thread/tokenUsage/updated',{tokenUsage:{last:{totalTokens:n},modelContextWindow:100}})
    if(n<60){notificar('item/completed',{item:{type:'agentMessage',text:JSON.stringify({resultado:'OK'})}});notificar('turn/completed',{turn:{id:turn,status:'completed'}})}
  }
  else if(method==='turn/steer'){
    r({turnId:turn})
    notificar('item/completed',{item:{type:'agentMessage',text:JSON.stringify({resultado:'HANDOFF'})}})
    notificar('turn/completed',{turn:{id:turn,status:'completed'}})
  }
  else if(method==='turn/interrupt'){r({});notificar('turn/completed',{turn:{id:turn,status:'interrupted'}})}
  else throw Error(method)
}
