import {projectStore,authorize,pinCodex} from './connections.mjs'
import {assertSafeDocument} from './privacy.mjs'
import {cachedInput} from './telemetria.mjs'
import {childEnvironment} from './privacy.mjs'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {ok,pausa,texto,json} from './base.mjs'
export const limiar=(usado,janela)=>{
  if(!Number.isFinite(usado)||!Number.isFinite(janela)||usado<=0||janela<=0)return {pct:null,nivel:0}
  const pct=100*usado/janela
  return {pct,nivel:pct>=65?65:pct>=60?60:pct>=50?50:0}
}
const adiar=()=>{
  let resolve,reject
  const done=new Promise((a,b)=>{resolve=a;reject=b})
  done.catch(()=>{})
  return {done,resolve,reject}
}
export function ambiente(){return childEnvironment('codex')}
export class Codex{
  constructor(cwd,notificar=()=>{},parar=()=>false,options={}){
    this.options=options
    this.cwd=cwd;this.emit=notificar;this.pausado=parar
    this.ids=new Set();this.ativos=new Map();this.rpcMap=new Map();this.seq=0
  }
  async identidade(){
    const {account}=await this.rpc('account/read',{refreshToken:false})
    const {config}=await this.rpc('config/read',{cwd:this.cwd,includeLayers:false})
    return {identity:pinCodex(account,config),model:config.model,account}
  }
  // Provisioning only performs metadata calls. No prompts, skills or threads.
  static async inspect(root){
    const client=new Codex(root)
    try{
      await client.#start()
      const {identity,model,account}=await client.identidade()
      return {identity,model,label:texto(account.email.replace(/^(.).*?@/,'$1•••@'),80)}
    }finally{await client.fechar()}
  }
  approved(){
    const policy=this.store.read()
    ok(policy.revision===this.revision,'Authorization changed · A autorização mudou. Reabra K.')
    const grant=authorize(policy,this.options.purpose||'afk')
    ok(grant.id==='codex','Codex is not selected · Codex não selecionado.')
    return grant
  }
  async verify(){
    if(!this.store)return
    const grant=this.approved()
    const {identity}=await this.identidade()
    ok(identity===grant.identity,'Codex account changed · A conta mudou. Reabra K.')
    return this.approved()
  }
  async conectar(fixture){
    if(!fixture){
      this.store=projectStore(this.cwd)
      this.revision=this.options.revision??this.store.read().revision
      this.approved()
    }
    const result=await this.#start(fixture)
    await this.verify()
    return result
  }
  async #start(fixture){
    const win=process.platform==='win32'
    const child=this.p=fixture||spawn(win?(process.env.ComSpec||'cmd.exe'):'codex',win?['/d','/s','/c','codex app-server --listen stdio://']:['app-server','--listen','stdio://'],{cwd:this.cwd,env:ambiente(),windowsHide:true,stdio:['pipe','pipe','pipe']})
    this.exit=adiar()
    child.stderr.on('data',b=>{this.aviso=texto(b.toString().trim(),230)})
    child.on('error',e=>this.falha(e))
    child.on('close',codigo=>{this.exit.resolve(codigo);if(!this.fechando)this.falha(Error('Servidor indisponível. '+(this.aviso||'')))})
    child.stdin.on('error',e=>{if(!this.fechando)this.falha(e)})
    createInterface({input:child.stdout,crlfDelay:Infinity}).on('line',l=>{
      try{if(l.trim())this.receber(json(l))}catch(e){this.falha(e)}
    })
    const r=await this.rpc('initialize',{clientInfo:{name:'fabrica_afk',title:'Fábrica AFK',version:'0.5.0'},capabilities:{experimentalApi:false}})
    this.send({method:'initialized',params:{}})
    return r.userAgent
  }
  falha(e){
    this.erro??=e
    for(const v of [...this.rpcMap.values(),...this.ativos.values()])v.reject(e)
  }
  send(o){this.p.stdin.write(JSON.stringify(o)+'\n')}
  async rpc(method,params,ms=45000){
    if(this.erro)throw this.erro
    const d=adiar(),id=++this.seq
    if(method==='turn/start')d.ativo=this.ativos.get(params.threadId)
    this.rpcMap.set(id,d)
    const t=setTimeout(()=>d.reject(Error('Sem resposta a '+method)),ms)
    try{this.send({id,method,params});return await d.done}
    finally{clearTimeout(t);this.rpcMap.delete(id)}
  }
  receber(o){
    const m=o.method,p=o.params||{}
    if(o.id!=null){
      if(m){
        if(['item/commandExecution/requestApproval','item/fileChange/requestApproval'].includes(m))this.send({id:o.id,result:{decision:'decline'}})
        else if(m==='item/permissions/requestApproval')this.send({id:o.id,result:{permissions:{},scope:'turn'}})
        else this.send({id:o.id,error:{code:-32601,message:'Intervenção humana necessária'}})
        this.falha(Error('Pedido interativo do Codex. Nenhuma aprovação presumida. '+texto(m)))
      }else{
        const r=this.rpcMap.get(o.id)
        if(o.error)r?.reject(Error('Codex · '+texto(o.error.message)))
        else {
          // A resposta e os primeiros eventos podem ser entregues no mesmo bloco de stdout.
          if(r?.ativo&&!r.ativo.turno&&o.result?.turn?.id)r.ativo.turno=o.result.turn.id
          r?.resolve(o.result)
        }
      }
      return
    }
    const a=this.ativos.get(p.threadId),id=p.turnId||p.turn?.id
    if(!a||!id||a.ctx.encerrados.has(id)||a.fim)return
    if(!a.turno&&m==='turn/started')a.turno=id
    if(id!==a.turno)return
    const info=(evento,extra={})=>this.emit(a.papel,evento,{thread:p.threadId,turno:id,...extra})
    // Only record elapsed time to the first nonempty text delta of this turn.
    if(m==='item/agentMessage/delta'){
      if(typeof p.delta==='string'&&p.delta.length)a.primeiroTextoMs??=Math.round(performance.now()-a.inicio)
      return
    }
    if(m==='turn/diff/updated'&&typeof p.diff==='string'&&a.ctx.escrita){
      const linhas=p.diff.split('\n')
      info('alteracao',{arquivos:linhas.filter(x=>x.startsWith('diff --git ')).length,adicoes:linhas.filter(x=>/^\+(?!\+\+ )/.test(x)).length,remocoes:linhas.filter(x=>/^-(?!-- )/.test(x)).length})
    }
    if(m==='turn/completed'){a.fim=true;a.resolve(p.turn);return}
    if(m==='thread/tokenUsage/updated'){
      const {pct,nivel}=limiar(p.tokenUsage?.last?.totalTokens,p.tokenUsage?.modelContextWindow)
      if(pct===null)return
      a.pct=a.ctx.pct=pct
      const {inputTokens,cachedInputTokens}=p.tokenUsage.last
      a.cache=cachedInput(inputTokens,cachedInputTokens,p.tokenUsage.last.totalTokens)
      info('uso',{pct,janela:p.tokenUsage.modelContextWindow,tokens:p.tokenUsage.last.totalTokens,entrada:inputTokens,cache:a.cache})
      if(nivel>=50&&!a.ctx.check){
        a.ctx.check=true
        info('checkpoint',{pct})
      }
      if(nivel===65){info('corte',{pct});this.cortar(a,'contexto');return}
      if(nivel===60&&!a.pedido&&!a.corte){
        a.pedido=true;info('preparar_handoff',{pct})
        this.rpc('turn/steer',{threadId:p.threadId,expectedTurnId:id,input:[{type:'text',text:'Consolide a etapa atual. Encerre agora sem outra ação longa. Se incompleta, use o resultado HANDOFF e indique o próximo passo, sem inventar aprovação.'}]},12000).catch(()=>{})
      }
    }
    if(m==='item/started'||m==='item/completed'){
      const tipo=p.item?.type
      if(m==='item/completed'&&tipo==='agentMessage')a.msg=p.item.text||''
      if(['commandExecution','fileChange','mcpToolCall','collabAgentToolCall','subAgentActivity','plan'].includes(tipo))
        info(m==='item/started'?'atividade':'retorno',{tipo,status:texto(p.item.status,32)})
    }
  }
  cortar(a,motivo){
    if(!a.turno||a.fim||a.corte)return
    a.corte=motivo
    this.rpc('turn/interrupt',{threadId:a.ctx.id,turnId:a.turno},15000).catch(()=>{})
    a.limite=setTimeout(()=>a.reject(Error('O Codex não confirmou a interrupção.')),30000)
  }
  interromper(){for(const t of this.ativos.values())this.cortar(t,'pausa')}
  async nova({cwd,escrita=false,modelo,efemera=false}){
    const grant=await this.verify()
    if(grant){
      ok(!escrita||grant.scope==='both','No AFK access · Autorize a implementação em K.')
      ok(!modelo||modelo===grant.model,'Model not authorized · Modelo fora da autorização.')
      modelo=grant.model
    }
    const x=await this.rpc('thread/start',{cwd,ephemeral:efemera,sandbox:escrita?'workspace-write':'read-only',...(modelo?{model: modelo}:{})})
    if(grant)ok(x?.model===grant.model&&(x.modelProvider??x.thread?.modelProvider)==='openai','Codex model or provider changed · Modelo ou provedor divergente.')
    const id=x?.thread?.id
    ok(id&&!this.ids.has(id),'O Codex não abriu uma conversa nova.')
    ok(x.sandbox?.type===(escrita?'workspaceWrite':'readOnly'),'Perfil de acesso do Codex divergente.')
    this.ids.add(id)
    return {id,escrita,pct:null,encerrados:new Set(),check:false,modelo:x.model}
  }
  async listarSkills(cwd){
    await this.verify()
    const r=await this.rpc('skills/list',{cwds:[cwd],forceReload:true})
    const d=r?.data?.find(x=>x.cwd===cwd)??(r?.data?.length===1?r.data[0]:null)
    ok(Array.isArray(d?.skills),'Não foi possível consultar skills neste worktree.')
    return d.skills
  }
  async turno(ctx,{cwd,papel,prompt,schema,minutos=30,skills=[]}){
    ok(!this.pausado()&&!this.ativos.has(ctx.id),'Pausa solicitada ou turno já em execução.')
    const grant=await this.verify()
    if(grant){
      assertSafeDocument(prompt)
      ok(!ctx.escrita||grant.scope==='both','No AFK access · Autorize a implementação em K.')
      ok(grant.model===ctx.modelo,'Model changed · O modelo mudou.')
      ok(!this.pausado()&&!this.ativos.has(ctx.id),'Pausa solicitada ou turno já em execução.')
    }
    const a={...adiar(),inicio:performance.now(),ctx,papel,msg:'',turno:null,pct:null}
    a.done.catch(()=>{})
    this.ativos.set(ctx.id,a)
    const timer=setTimeout(()=>this.cortar(a,'prazo'),minutos*60000)
    const ouvir=setInterval(()=>{
      if(this.store)try{this.approved()}catch{a.denied=true;this.cortar(a,'pausa')}
      if(this.pausado())this.cortar(a,'pausa')
    },1000)
    const sandboxPolicy=ctx.escrita?{type:'workspaceWrite',writableRoots:[cwd],networkAccess:false,excludeTmpdirEnvVar:true,excludeSlashTmp:true}:{type:'readOnly',networkAccess:false}
    try{
      this.emit(papel,'inicio',{thread:ctx.id,modelo:ctx.modelo,pct:ctx.pct})
      if(this.store){
        this.store.record(this.revision,this.options.purpose||'afk',Buffer.byteLength(prompt))
        this.approved()
      }
      const r=await this.rpc('turn/start',{threadId:ctx.id,cwd,sandboxPolicy,input:[{type:'text',text:(skills.length?skills.map(x=>'$'+x.name).join(' ')+'\n':'')+prompt},...skills],outputSchema:schema})
      ok(r.turn?.id&&(!a.turno||r.turn.id===a.turno),'Turno inesperado.')
      a.turno=r.turn.id
      if(a.denied)this.cortar(a,'pausa')
      const t=await a.done
      if(this.store)this.approved()
      ctx.encerrados.add(t.id)
      ok(t.id===a.turno,'Fim de outro turno.')
      if(a.corte&&a.corte!=='contexto'){
        const erro=Error(a.corte==='pausa'?'Pausa solicitada.':'Tempo do turno esgotado.')
        if(a.corte==='prazo'&&!ctx.escrita&&t.status==='interrupted')erro.revisaoTransitoria=true
        throw erro
      }
      const trocar=!!a.corte||!!a.pedido||!a.pct||a.pct>=60
      const interrompido=t.status==='interrupted'&&a.corte==='contexto'
      ok(t.status==='completed'||interrompido,'Codex encerrou com '+t.status+' · '+texto(t.error?.message))
      let saida
      if(!interrompido)try{saida=json(a.msg)}catch{ok(a.corte,'Resposta do Codex sem JSON válido.')}
      if(!saida)saida={resultado:'HANDOFF',resumo:'Corte observado. Reconciliar o diff antes de continuar.'}
      this.emit(papel,'fim',{thread:ctx.id,turno:t.id,pct:a.pct,cache:a.cache??null,duracaoMs:Math.round(performance.now()-a.inicio),primeiroTextoMs:a.primeiroTextoMs??null,resultado:texto(saida.resultado,30)})
      return {saida,trocar}
    }finally{clearTimeout(timer);clearTimeout(a.limite);clearInterval(ouvir);this.ativos.delete(ctx.id)}
  }
  async repouso(){
    ok(this.ativos.size===0,'Há turnos da fábrica em curso.')
    for(let i=0;i<16;i++){
      const p=await this.rpc('thread/loaded/list',{limit:100},15000)
      ok(Array.isArray(p.data)&&!p.nextCursor,'Não foi possível verificar os agentes.')
      let livre=true
      for(const id of p.data){
        const x=await this.rpc('thread/read',{threadId:id,includeTurns:false},15000)
        if(!['idle','notLoaded'].includes(x.thread?.status?.type))livre=false
      }
      if(livre)return
      await pausa(900)
    }
    throw Error('O servidor ainda tem agentes ativos. Nenhum novo escritor foi iniciado.')
  }
  async soltar(ctx){
    if(!ctx)return
    const r=await this.rpc('thread/unsubscribe',{threadId:ctx.id})
    ok(['unsubscribed','notLoaded','notSubscribed'].includes(r.status),'Assinatura sem término confirmado.')
  }
  async fechar(){
    if(!this.p)return
    this.fechando=true
    this.p.stdin.end()
    let t
    try{
      const r=await Promise.race([this.exit.done,new Promise(res=>{t=setTimeout(()=>res('pendente'),45000)})])
      if(r==='pendente'){
        this.p.unref();this.p.stdout.destroy();this.p.stdin.destroy();this.p.stderr.destroy()
        const e=Error('O servidor não confirmou saída. Verifique o processo antes de retomar.')
        e.preservar=true;throw e
      }
      ok(r===0,'Servidor encerrado com código '+r+'.')
    }finally{clearTimeout(t)}
  }
}

