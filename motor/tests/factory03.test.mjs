import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {git,contexto,exclusivo,salvarNovo,ler,obj,ref,validar,hash} from '../lib/base.mjs'
import {executar} from '../lib/fluxo.mjs'
import {linhas,apresentacao} from '../lib/paralelo.mjs'
import {inspecionarSkills} from '../lib/revisores.mjs'
import {verificarJornada} from '../lib/jornada.mjs'
import {prepararLab,operarios} from '../lib/laboratorio.mjs'

function projeto(t,opts={}){
 const r=fs.mkdtempSync(join(tmpdir(),'projeto 03 ç-'))
 t.after(()=>fs.rmSync(r,{recursive:true,force:true}))
 return prepararLab(r,opts)
}
test('Plano precisa declarar independência de arquivos, dados e recursos',t=>{
 const c=projeto(t),p=obj(c.plano)
 assert.deepEqual(linhas(p),[['T01','T02'],['T03']])
 assert.match(apresentacao(p),/T01.*T02/)
 const [a,b]=p.tarefas
 b.recursos=['porta:8080'];a.recursos=['PORTA:8080']
 assert.deepEqual(linhas(p),[['T01'],['T02'],['T03']])
 a.recursos=[];b.arquivos=[a.arquivos[0].toUpperCase()]
 assert.equal(linhas(p).length,3)
 b.arquivos=['outro.mjs'];delete b.recursos
 assert.equal(linhas(p).length,3)
 b.recursos=[];b.risco='alto';assert.equal(linhas(p).length,3)
 p.tarefasParalelas=3;assert.throws(()=>validar(p))
})
test('Dois autores simultâneos, só uma integração por vez e RED refeito sobre a nova base',async t=>{
 const c=projeto(t),main=ref(c.r,'main'),metricas={ativos:0,max:0}
 const f=await exclusivo(c,()=>executar(c,{simulacao:true,fabrica:operarios({demora:20,metricas})}))
 assert.equal(metricas.max,2)
 assert.equal(f.status,'AGUARDA_ACEITE')
 assert.equal(ref(c.r,'main'),main)
 assert.equal(f.fila.length,3)
 const [a,b,z]=f.fila.map(x=>obj(join(c.e,x.id,'resultado.json')))
 assert.ok(b.preparadaEm===main&&b.base===a.integrada&&z.base===b.integrada)
 assert.notEqual(b.sha,b.previaSha)
 for(const row of [a,b,z]){
  assert.ok(row.provas.every(pr=>pr.sha===row.sha&&pr.base===row.base))
  assert.ok(row.provas.some(r=>r.tipo==='RED'&&r.codigo!==0))
  assert.equal(Object.values(row.revisoes).filter(v=>v.sha===row.sha).length,4)
  assert.equal(row.smoke.resultado,'PASS')
 }
 const hist=ler(c.log)
 assert.match(hist,/reaplicar/)
 assert.ok(!hist.includes('export function'))
})
test('Skills de revisão obrigatórias distinguem ausentes, desabilitadas e duplicadas',()=>{
 const skills=['code-review','code-review-and-quality','clean-code','ponytail'].map(name=>({name,enabled:true,path:join(tmpdir(),name,'SKILL.md')}))
 assert.equal(inspecionarSkills(skills,true).codigo.length,2)
 skills[0].enabled=false;assert.throws(()=>inspecionarSkills(skills,true),/code-review/)
 skills[0].enabled=true;skills.push({...skills[3],path:join(tmpdir(),'outro','SKILL.md')})
 assert.throws(()=>inspecionarSkills(skills,true),/ponytail/)
 assert.equal(inspecionarSkills([],false).limpeza.length,0)
})
test('Uma prova pública falha, há registro, a limpeza é executada e não há aprovação',t=>{
 const c=projeto(t),s={id:'T01',sha:'a'.repeat(40),base:'b'.repeat(40),w:c.r,rodada:1},seq=[]
 const cmd=nome=>['node',nome]
 const v={iniciar:cmd('launch'),prontidao:cmd('doctor'),encerrar:cmd('cleanup')}
 const tarefa={provas:[{comando:cmd('drive'),criterio:'compra',esperado:'compra OK'}]}
 assert.throws(()=>verificarJornada(c,s,tarefa,v,(tipo,comando)=>{
   seq.push(comando[1])
   if(comando[1]==='drive')throw Error('Erro no fluxo')
   return {tipo,resultado:'PASS'}
 }),/Erro no fluxo/)
 assert.deepEqual(seq,['launch','doctor','drive','cleanup'])
 const arquivo=fs.readdirSync(join(c.e,'T01')).find(x=>x.startsWith('jornada-'))
 assert.equal(obj(join(c.e,'T01',arquivo)).resultado,'FAIL')
})

import {eventoHook,conectarHooks,criarPassagem} from '../lib/handoff.mjs'
import {salvar} from '../lib/base.mjs'
function emPausa(c){
 const f={id:c.id,status:'PAUSADA',raiz:c.r,execucao:'simulacao',versao:1,destino:'teste',spec:hash(ler(c.spec)),plano:hash(ler(c.plano)),diagnostico:'Token=xxxxxx'}
 salvar(c.estado,f)
 return f
}
test('O próximo contexto recebe a passagem uma vez, Stop da sessão certa retira só a cópia temporária',async t=>{
  const c=projeto(t),f=emPausa(c)
  const h=criarPassagem(c,f),hooks=conectarHooks(c)
  assert.equal(conectarHooks(c),hooks)
  assert.ok(obj(hooks).hooks.SessionStart.length)
  salvar(c.handoff,'registro durável')
  const e={cwd:c.r,hook_event_name:'SessionStart',session_id:'nova',source:'startup'}
  assert.deepEqual(await eventoHook({...e,source:'resume'}),{})
  const x=await eventoHook(e)
  assert.match(x.hookSpecificOutput.additionalContext,/PAUSADA/)
  assert.doesNotMatch(x.hookSpecificOutput.additionalContext,/xxxxxx/)
  assert.deepEqual(await eventoHook(e),{})
  await eventoHook({...e,hook_event_name:'Stop',session_id:'outra'})
  assert.ok(fs.existsSync(h))
  await eventoHook({...e,hook_event_name:'Stop'})
  assert.equal(fs.existsSync(h),false)
  assert.equal(ler(c.handoff),'registro durável')
  assert.ok(fs.existsSync(criarPassagem(c,f)))
  await eventoHook({...e,hook_event_name:'Stop'})
  assert.ok(fs.existsSync(h))
})
test('Uma passagem editada pelo usuário e uma configuração anterior de hooks ficam intactas',async t=>{
  const c=projeto(t),f=emPausa(c),h=criarPassagem(c,f)
  const e={cwd:c.r,hook_event_name:'SessionStart',session_id:'nova',source:'clear'}
  await eventoHook(e)
  fs.appendFileSync(h,'minha edição')
  await eventoHook({...e,hook_event_name:'Stop'})
  assert.match(ler(h),/minha edição/)
  const alvo=join(c.r,'.codex','hooks.json')
  salvar(alvo,'original')
  assert.throws(()=>conectarHooks(c))
  assert.equal(ler(alvo),'original')
})
test('Falha na segunda tarefa guarda os dois inventários e retoma sem repetir a escrita concluída',async t=>{
  const c=projeto(t)
  let caiu=false,contagem=0
  const fabrica=operarios({interceptar:({r,t})=>{
    if(t.id==='T01'&&r.etapa==='CONSTRUIR')contagem++
    if(!caiu&&t.id==='T02'&&r.etapa==='CONSTRUIR'){caiu=true;throw Error('interrupção de teste')}
  }})
  const ir=retomar=>exclusivo(c,()=>executar(c,{simulacao:true,fabrica,retomar}))
  await assert.rejects(ir(false),/interrupção/)
  const f=obj(c.estado)
  assert.ok(f.atual.inventario&&f.previa.inventario)
  assert.equal(f.cartaoParado,'T02')
  assert.match(ler(join(c.r,'.factory','handoff.md')),/T02 · Oferecer/)
  const arq=join(f.previa.w,'frete.mjs'),original=ler(arq)
  fs.appendFileSync(arq,'// Edição externa')
  await assert.rejects(ir(true),/Conteúdo alterado/)
  fs.writeFileSync(arq,original)
  assert.equal((await ir(true)).status,'AGUARDA_ACEITE')
  assert.equal(contagem,1)
})

import {canal} from '../lib/avisos.mjs'
import {servir,previa} from '../lib/dashboard.mjs'
import {filtrarLinha,dados} from '../lib/observacao.mjs'
import {Codex} from '../lib/codex.mjs'
import {spawn} from 'node:child_process'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
test('Painel em loopback exige chave por processo, aceita somente GET e conserva a árvore',async t=>{
 const c=projeto(t),app=await servir(c)
 t.after(app.fechar)
 const uri=new URL(app.url),url=uri.origin+'/dados',headers={'X-Fabrica':uri.hash.slice(1)}
 const resp=await fetch(uri),html=await resp.text(),politica=resp.headers.get('content-security-policy')
 for(const tag of ['style','script']){
    const bloco=html.split('<'+tag+'>')[1].split('</'+tag+'>')[0]
    assert.ok(politica.includes('sha256-'+createHash('sha256').update(bloco).digest('base64')))
 }
 assert.equal((await fetch(url)).status,403)
 assert.equal((await fetch(url,{headers:{...headers,Origin:'http://exemplo.invalid'}})).status,403)
 assert.equal((await fetch(url,{headers,method:'POST'})).status,403)
 assert.equal((await fetch(url+'?id=nao-autorizado',{headers})).status,404)
 const info=await (await fetch(url,{headers})).json()
 assert.equal(info.itens.length,3)
 assert.equal(info.status,'PRONTA')
 assert.equal(fs.existsSync(c.estado),false)
 assert.equal(git(c.r,'status','--porcelain'),'')
 assert.equal(fs.existsSync(c.lock),false)
})
test('Push opt-in usa somente a ação e o identificador do cartão, sem causa crua nem chamada em laboratório',async()=>{
 const avisos=[]
 const registrar=async(url,options)=>{avisos.push({url,body:options.body});return {ok:true}}
 assert.throws(()=>canal({}))
 const enviar=canal({FABRICA_NTFY_URL:'https://exemplo.invalid/',FABRICA_NTFY_TOPIC:'privado',FABRICA_NTFY_TOKEN:'teste-local'})
 const f={id:'confidencial',cartaoParado:'T09',status:'PAUSADA',diagnostico:'Falha no cache do projeto confidencial'}
 await enviar({...f,simulacao:true},registrar)
 await enviar({...f,status:'RODANDO'},registrar)
 await enviar(f,registrar)
 assert.equal(avisos.length,1)
 assert.match(avisos[0].body,/T09.*cache/)
 assert.doesNotMatch(avisos[0].body,/confidencial|teste-local/)
})
test('Codex recebe as skills declaradas e o diff de turno vira contagem sem código nos eventos',async t=>{
 const c=projeto(t),eventos=[]
 const cliente=new Codex(c.r,(_,k,v)=>eventos.push({k,v}))
 const child=spawn(process.execPath,[fileURLToPath(new URL('./rpc.mjs',import.meta.url))],{stdio:'pipe'})
 try{
   await cliente.conectar(child)
   const linha=await cliente.listarSkills(c.r)
   const skills=inspecionarSkills(linha,true).codigo
   const ctx=await cliente.nova({cwd:c.r,escrita:true})
   const {saida}=await cliente.turno(ctx,{cwd:c.r,prompt:'teste de skill',papel:'teste',schema:{},minutos:0.05,skills})
   assert.deepEqual(saida.nomes,['code-review','code-review-and-quality'])
   assert.match(saida.prompt,/^\$code-review \$code-review-and-quality/)
   const mudanca=eventos.find(e=>e.k==='alteracao')
   assert.equal(mudanca.v.adicoes,1)
   assert.equal(mudanca.v.remocoes,1)
   assert.doesNotMatch(JSON.stringify(eventos),/texto-confidencial/)
 }finally{await cliente.fechar()}
})
test('Exigir skills em ambiente sem catálogo pausa antes da entrega e preserva o candidato',async t=>{
 const c=projeto(t,{ajustar:p=>{p.exigirSkills=true;p.tarefas=p.tarefas.slice(0,1)}})
 await assert.rejects(exclusivo(c,()=>executar(c,{simulacao:true,fabrica:operarios()})),/code-review/)
 const f=obj(c.estado)
 assert.equal(f.atual.etapa,'REVISAR')
 assert.equal(f.status,'PAUSADA')
 assert.equal(f.ponta,f.origem)
 const v=dados(c)
 assert.deepEqual(v.itens[0].arquivos.map(x=>x.path),['desconto.mjs','desconto.test.mjs'])
 assert.match(v.itens[0].arquivos[0].linhas.find(x=>x.op==='+').v,/if \(itens/)
 assert.match(v.proxima,/skills/)
})
test('A prévia interativa alterna código, provas, pareceres e alerta sem acesso à rede',async t=>{
 const c=projeto(t)
 const d=dados(c,null,true)
 d.itens[0].titulo='</script><img src=x>'
 d.itens[0].arquivos=[{path:'app.mjs',linhas:[{op:'+',v:'<teste>'}],add:1,del:0}]
 d.itens[0].provas=[{tipo:'GREEN',resultado:'PASS',observado:'1 teste'}]
 d.itens[0].revisoes=[{papel:'codigo',nota:5,resultado:'APROVADO',skills:[]}]
 const html=previa([{nome:'Real',dados:d},{nome:'Pausa',dados:{...d,status:'PAUSADA',proxima:'Resolver pendência'}}])
 assert.equal(html.split('</script>').length,2)
 const dom={}
 const document={getElementById(id){return dom[id]??={value:'0',dataset:{},scrollTo(){}}},querySelector(){return {offsetLeft:0,offsetTop:0}}}
 const code=html.split('<script>')[1].split('</script>')[0]
 runInNewContext(code,{document,location:{hash:''}})
 assert.match(dom.app.innerHTML,/app.mjs/)
 assert.match(dom.app.innerHTML,/&lt;teste&gt;/)
 assert.doesNotMatch(dom.app.innerHTML,/<img/)
 const clique=dataset=>dom.app.onclick({target:{closest:()=>({dataset})}})
 clique({tab:'prove'});assert.match(dom.app.innerHTML,/1 teste/)
 clique({tab:'review'});assert.match(dom.app.innerHTML,/Código e qualidade/)
 dom.scene.value='1';dom.scene.onchange();assert.match(dom.app.innerHTML,/Resolver pendência/)
 clique({id:'T02'});assert.match(dom.app.innerHTML,/<h1><span class="title-id">T02<\/span>Oferecer frete grátis<\/h1>/)
 assert.equal(filtrarLinha("const password = 'abcd'"),'[conteúdo omitido]')
})

test('Conexão do Codex por stdin reconhece apenas o checkout e a revisão da passagem',t=>{
 const c=projeto(t),f=emPausa(c),path=criarPassagem(c,f)
 const cli=fileURLToPath(new URL('../fabrica.mjs',import.meta.url))
 const e={session_id:'janela-nova',cwd:c.r,source:'startup',hook_event_name:'SessionStart'}
 const run=msg=>{
   const r=spawnSync(process.execPath,[cli,'hook'],{input:JSON.stringify(msg),cwd:c.r,encoding:'utf8'})
   assert.equal(r.status,0)
   return JSON.parse(r.stdout)
 }
 assert.deepEqual(run({...e,cwd:join(c.r,'.git')}),{})
 assert.equal(run(e).hookSpecificOutput.hookEventName,'SessionStart')
 assert.deepEqual(run({...e,hook_event_name:'Stop'}),{})
 assert.ok(!fs.existsSync(path))
})
test('Prévia em andamento mostra o novo teste ainda sem commit e omite linhas privadas',t=>{
 const c=projeto(t),w=join(c.r,'.factory','wt','spiloto-t01'),branch='feat/spiloto-t01',base=ref(c.r,'main')
 git(c.r,'worktree','add','-b',branch,w,base)
 fs.writeFileSync(join(w,'desconto.test.mjs'),"const segredo = 1000\nconst api_key = 'exemplo-omitido'\n")
 fs.writeFileSync(join(w,'fora-do-plano.txt'),'privado')
 const f=emPausa(c)
 Object.assign(f,{status:'RODANDO',atual:{id:'T01',w,branch,base,etapa:'RED'},fila:[{id:'T01',estado:'EM_EXECUCAO'}]})
 salvar(c.estado,f)
 const l=dados(c).itens[0].arquivos
 assert.equal(l.length,1);assert.equal(l[0].add,2)
 assert.match(JSON.stringify(l),/1000/);assert.doesNotMatch(JSON.stringify(l),/exemplo-omitido|privado/)
 assert.match(git(w,'status','--porcelain'),/\?\? desconto.test.mjs/)
})
test('Uma falha na limpeza mantém o cartão sem entrega e a evidência da jornada em FAIL',async t=>{
 const c=projeto(t,{ajustar:p=>{p.tarefas=p.tarefas.slice(0,1);p.verificacao.encerrar=['node','arquivo-ausente.mjs']}})
 await assert.rejects(exclusivo(c,()=>executar(c,{simulacao:true,fabrica:operarios()})),/encerrar/)
 const f=obj(c.estado)
 assert.equal(f.status,'PAUSADA')
 assert.equal(f.ponta,f.origem)
 assert.equal(f.atual.rodada,1)
 const pasta=join(c.e,'T01')
 const j=obj(join(pasta,fs.readdirSync(pasta).find(x=>x.startsWith('jornada-'))))
 assert.equal(j.resultado,'FAIL')
 assert.equal(j.etapas.at(-1).tipo,'encerrar')
 assert.ok(j.etapas.some(x=>x.tipo==='criterio-1'&&x.resultado==='PASS'))
})

test('O painel nativo distingue integração local, CI remota e o uso da sessão ativa',t=>{
 const c=projeto(t),d=dados(c,null,true)
 const primeiro=d.itens[0]
 Object.assign(d,{status:'RODANDO',foco:primeiro.id,atual:primeiro.id,agentes:[
   {papel:'implementador',ativo:false,pct:63.2,id:'encerrada'},
   {papel:'verificacao',ativo:true,pct:34.2,id:'em_curso'},
   {papel:'codigo',ativo:true,pct:56.9,id:'outro'}
 ]})
 Object.assign(primeiro,{etapa:'REVISAR',rodada:1,estado:'EM_EXECUCAO',entrega:{remota:false}})
 const remoto=structuredClone(d)
 Object.assign(remoto.itens[0],{etapa:'ENTREGAR',entrega:{remota:true,pr:3,remoto:'ci'}})
 remoto.agentes=[]
 const html=previa([{nome:'Local',dados:d},{nome:'Remoto',dados:remoto}])
 const dom={}
 const document={getElementById(id){return dom[id]??={value:'0',dataset:{},scrollTo(){}}},querySelector(){return {offsetLeft:0,offsetTop:0}}}
 runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,location:{hash:''}})
 const painel=()=>dom.app.innerHTML
 const clique=dataset=>dom.app.onclick({target:{closest:()=>({dataset})}})
 assert.match(painel(),/data-view="kanban"[^>]*aria-pressed="true"/)
 assert.match(painel(),/data-lane="2"[^]*?data-card="T01"/)
 clique({view:'pipeline'})
 assert.match(painel(),/data-job="codigo" class="job phase-active"/)
 assert.doesNotMatch(painel(),/data-job="ci"/)
 clique({view:'overview'})
 assert.doesNotMatch(painel(),/data-step="(?:pr|ci)"/)
 assert.match(painel(),/Maior uso ativo/)
 assert.match(painel(),/class="value">56,9%/)
 assert.equal((painel().match(/class="wire live"/g)||[]).length,2)
 dom.scene.value='1';dom.scene.onchange()
 assert.match(painel(),/data-step="ci" title="CI · Etapa atual" aria-current="step"/)
 assert.match(painel(),/PR #3/)
 assert.doesNotMatch(painel(),/class="value">56,9%/)
 clique({view:'pipeline'})
 assert.match(painel(),/data-job="ci" class="job phase-active"/)
 assert.match(painel(),/data-job="merge" class="job phase-waiting"/)
})
