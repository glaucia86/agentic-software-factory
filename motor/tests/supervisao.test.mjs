import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {prepararLab,operarios} from '../lib/laboratorio.mjs'
import {executar} from '../lib/fluxo.mjs'
import {entrada,produzir,conferirInicio} from '../lib/doctor/entrada.mjs'
import {central} from '../lib/doctor/painel.mjs'
import {supervisionar} from '../lib/doctor/recuperacao.mjs'
import {vigia} from '../lib/doctor/vigia.mjs'
import {obj,git,ref,hash,ler} from '../lib/base.mjs'
import {dados} from '../lib/observacao.mjs'
import {previa} from '../lib/dashboard.mjs'
import {runInNewContext} from 'node:vm'
const review={
 aprovar:()=>true,entrevistar:assert.fail,
 documento:(_,fase,{spec})=>{assert.equal(fase,'PRD');return {markdown:spec,pendencias:[]}},
 pergunta:()=>({pergunta:'',recomendacao:'',motivo:''}),
}
async function planejarEIniciar(input,notify,options){
 const {cwd}=options
 if(!input.existente)await produzir(input,notify,{...review,...options,soPlano:true,iniciar:assert.fail})
 return produzir(entrada(cwd),notify,{...options,planejador:assert.fail})
}
function projeto(t){
 const tmp=mkdtempSync(join(tmpdir(),'especificação 033 '))
 t.after(()=>rmSync(tmp,{recursive:true,force:true}))
 const c=prepararLab(tmp)
 const p=obj(c.plano)
 delete p.verificacao
 for(const t of p.tarefas)t.provas=[{criterio:t.titulo,comando:t.redGreen,esperado:'pass 1'}]
 const spec=ler(c.spec)
 rmSync(join(tmp,'.factory'),{recursive:true})
 writeFileSync(join(tmp,'spec.md'),spec)
 return {tmp,p,spec,inicio:entrada(tmp)}
}
test('SPEC → três fatias, duas ondas, RED, GREEN, integração em branch local, aceite humano',async t=>{
 const {tmp,p,inicio,spec}=projeto(t),antes=ref(tmp,'HEAD'),eventos=[]
 const dir=join(tmp,'.factory/sprint-01')
 const metricas={ativos:0,max:0}
 await planejarEIniciar(inicio,k=>eventos.push(k),{cwd:tmp,
   planejador(c,d,b){assert.equal(d,spec);assert.equal(b,'main');return p},
   iniciar(c,op){
     assert.equal(op.repo,null)
     assert.ok(existsSync(join(dir,'implementation.md')))
     return executar(c,{...op,simulacao:true,fabrica:operarios({demora:60,metricas})})
   }})
 const md=ler(join(dir,'implementation.md'))
 assert.equal(ler(join(dir,'implementation-slices.md')),md)
 assert.match(ler(join(dir,'tickets/T01.md')),/Critérios de aceite/)
 assert.doesNotMatch(ler(join(dir,'tickets/T01.md')),/## T02/)
 assert.ok(existsSync(join(dir,'operacao/validacao.md')))
 assert.ok(existsSync(join(dir,'execucao/aceite-MODELO.md')))
 assert.equal(existsSync(join(dir,'preparar.mjs')),false)
 assert.match(ler(join(dir,'LEIA-ME.md')),/tickets\/T03.md/)
 assert.match(md,/Onda 1 · T01 e T02/);assert.match(md,/Onda 2 · T03/);assert.match(md,/Critérios de aceite/)
 assert.match(md,/Reversão/);assert.match(md,/T01, T02/)
 const s=obj(join(dir,'execucao/estado.json'))
 assert.equal(s.status,'AGUARDA_ACEITE');assert.equal(s.fila.length,3)
 assert.equal(ref(tmp,'HEAD'),antes);assert.notEqual(ref(tmp,'refs/heads/factory-local/01'),antes)
 assert.deepEqual(eventos,['PRD','GRILL','PLANEJAR','PLANO','PLANO','EXECUTAR'])
 assert.equal(ler(join(tmp,'spec.md')),spec)
 assert.equal(git(tmp,'status','--porcelain'),'?? spec.md')
 assert.equal(s.repo,null)
 assert.equal(existsSync(join(tmp,'.git/fabrica-afk.lock')),false)
})
test('SPEC alterada durante o planejamento não produz um plano nem inicia código',async t=>{
 const {tmp,p,inicio}=projeto(t)
 await assert.rejects(produzir(inicio,()=>{},{...review,cwd:tmp,soPlano:true,planejador:()=>{writeFileSync(join(tmp,'spec.md'),'Outra especificação com origem diferente.');return p},iniciar:assert.fail}),/mudou/)
 assert.ok(!existsSync(join(tmp,'.factory/sprint-01')))
})
test('Plano gerado com comando fora da política para antes da execução e não é refeito ou substituído',async t=>{
 const {tmp,p,inicio}=projeto(t)
 p.preparar=[['npm','ci']]
 const ops={cwd:tmp,planejador:()=>p,iniciar:assert.fail}
 await assert.rejects(planejarEIniciar(inicio,()=>{},ops),/comandos/)
 const pmd=join(tmp,'.factory/sprint-01/implementation.md'),base=hash(readFileSync(pmd))
 await assert.rejects(produzir(entrada(tmp),()=>{},{...ops,planejador:assert.fail}),/comandos/)
 assert.equal(hash(readFileSync(pmd)),base)
 writeFileSync(pmd,'uma nota minha')
 await assert.rejects(produzir(entrada(tmp),()=>{},{...ops,planejador:assert.fail}),/divergem/)
 assert.equal(ler(pmd),'uma nota minha')
})
test('Duas SPECs, alteração de produto e trava anterior impedem a seleção automática',t=>{
 const {tmp}=projeto(t)
 mkdirSync(join(tmp,'docs'));writeFileSync(join(tmp,'docs/SPEC.md'),'Segunda fonte')
 assert.throws(()=>entrada(tmp),/mais de uma/)
 rmSync(join(tmp,'docs/SPEC.md'));writeFileSync(join(tmp,'loja.mjs'),'conteúdo pessoal')
 assert.throws(()=>entrada(tmp),/trabalho fora/)
 writeFileSync(join(tmp,'.git/fabrica-afk.lock'),'anterior')
 assert.throws(()=>entrada(tmp),/reserva/);assert.equal(ler(join(tmp,'.git/fabrica-afk.lock')),'anterior')
})
test('Plano é recusado quando pede mudança na spec, tem comando não reconhecido ou base divergente',t=>{
 const {p,inicio}=projeto(t)
 for(const f of [x=>x.tarefas[0].arquivos.push('spec.md'),x=>x.base='other',x=>x.smoke=['node','--require','outro.js'],x=>x.smoke=['node','--test','../x.js']]){
   const plano=structuredClone(p);f(plano);assert.throws(()=>conferirInicio(plano,inicio.origem))
 }
})
test('Perfil sem ID usa a branch como identidade e respeita o limite do cartão',async()=>{
 let n=0,limite
 const base={tipo:'git',status:'LIMPO',retomavel:true}
 const code=await supervisionar({primeiro:base,executar:()=>{n++;return 1},relatar:r=>limite=r.codigo,
   diagnosticar:({fix})=>({...base,head:String(n),status:fix?'REPARADO':'REPARAVEL'})})
 assert.equal(code,1);assert.equal(n,7);assert.equal(limite,'ORCAMENTO_TAREFA')
})
test('Uma falha de leitura comprovada volta ao revisor uma vez e preserva o pedido de correção',async()=>{
 const base={tipo:'v5',status:'LIMPO',retomavel:true,tarefa:'T09',rodada:1,head:'abc'}
 const falha={...base,leitura:true,recuperacao:'LEITURA_REVISAO',revisao:{pendentes:['codigo'],corrigir:['limpeza']}}
 let n=0
 assert.equal(await supervisionar({primeiro:base,diagnosticar:()=>falha,relatar(){},executar:r=>{n++;if(n===2)assert.deepEqual(r.revisao,falha.revisao);return 1}}),1)
 assert.equal(n,2)
})
test('Vigia distingue o tempo de uma compilação longa, sinal perdido e pergunta no terminal',()=>{
 const ler=vigia(),r={fase:'EXECUTAR',fonte:'v5'}
 const d={legado:true,status:'RODANDO',sinal:{etapa:'EM_CURSO',em:new Date(0).toISOString(),recente:true}}
 assert.equal(ler(d,r,0).pedido,'');assert.equal(ler(d,r,200000).pedido,'')
 d.sinal.etapa='AGUARDAR_RESPOSTA'
 const v=ler(d,r,202000)
 assert.match(v.pedido,/resposta/);assert.equal(v.evento,ler(d,r,207000).evento)
 d.status='RESERVADA'
 assert.equal(ler(d,r,250000).pedido,'')
 assert.match(ler(d,r,340000).pedido,/sinal/)
 assert.equal(ler(d,{...r,fase:'REPARAR'},345000).pedido,'')
})
test('Servidor HTTP do Doctor · isolamento, consulta sem escrita, alertas deduplicados, transição para decisão humana',async t=>{
 let toques=0
 const app=await central({fonte:'git',raiz:process.cwd(),web:true,som:true},()=>{toques++})
 t.after(()=>app.fechar())
 const u=new URL(app.url),get=()=>fetch(u.origin+'/dados',{headers:{'x-fabrica':u.hash.slice(1)}})
 assert.equal((await fetch(u.origin+'/dados')).status,403)
 assert.equal((await fetch(u.origin+'/dados',{method:'POST'})).status,403)
 await app.mudar({fase:'REPARAR',mensagem:'Guardando arquivos'})
 let d=await (await get()).json()
 assert.equal(d.doctor.fase,'REPARAR');assert.equal(toques,0)
 for(let i=0;i<2;i++)await app.mudar({fase:'INTERVENCAO',mensagem:'Confira uma decisão de escopo.'})
 assert.equal(toques,1)
 d=await (await get()).json()
 assert.match(d.doctor.pedido,/escopo/)
 await app.mudar({fase:'CONCLUIDO',mensagem:'Fim'})
 assert.equal((await (await get()).json()).doctor.pedido,'');assert.equal(toques,1)
})
test('Painel exibe plano, temas e quatro diagramas com rótulos acessíveis, sem descartar o estado',t=>{
 const tmp=mkdtempSync(join(tmpdir(),'ui033-'))
 t.after(()=>rmSync(tmp,{recursive:true,force:true}))
 const c=prepararLab(tmp),d=dados(c,null,true)
 d.doctor={fase:'CONFERIR',tentativa:0,historico:[],projeto:'Papelaria'}
 const html=previa([{nome:'Exemplo',dados:d}])
 const dom={},document={documentElement:{setAttribute:(k,v)=>dom.tema=v},getElementById:id=>dom[id]??={value:'0',dataset:{},scrollTo(){}},querySelector(){return {offsetLeft:0,offsetTop:0}}}
 const clique=dataset=>dom.app.onclick({target:{closest:()=>({dataset})}})
 runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,location:{hash:''}})
 assert.match(dom.app.innerHTML,/data-view="kanban"[^>]*aria-pressed="true"/)
 clique({view:'overview'})
 for(const [map,titulo] of [['flow','fluxo'],['review','revisoes'],['doctor','supervisao'],['deps','dependencias']]){
  clique({map})
  assert.ok(dom.app.innerHTML.includes('aria-labelledby="'+titulo+'-title '+titulo+'-desc"'))
 }
 clique({tab:'plan'});assert.match(dom.app.innerHTML,/Origem na SPEC/);assert.match(dom.app.innerHTML,/Pedido T01/)
 dom.theme.onclick();assert.equal(dom.tema,'light')
 dom.theme.onclick();assert.equal(dom.tema,'dark')
})

test('entrevista → PRD → SPEC → fatias → DAG congelado antes do primeiro escritor',async t=>{
 const {tmp,p,spec}=projeto(t)
 const nome='respostas-grill-me.md'
 rmSync(join(tmp,'spec.md'));writeFileSync(join(tmp,nome),spec)
 const etapas=[]
 const dir=join(tmp,'.factory','sprint-01')
 const docs=['# Requisitos do carrinho\n\nFrete pelo total do pedido.','# Critérios públicos da loja\n\nA compra mostra o valor final.']
 await planejarEIniciar(entrada(tmp),()=>{},{cwd:tmp,
   documento:async(c,fase,fonte)=>{
     assert.equal(fonte,etapas.length?docs[0]:spec)
     etapas.push(fase)
     return {markdown:docs[etapas.length-1],pendencias:[]}
   },
   planejador:async(c,d)=>{assert.equal(d,docs[1]);return p},
   iniciar:async c=>{
     etapas.push('iniciar')
     assert.equal(ler(join(c.dir,'PRD.md')),docs[0])
     assert.equal(ler(c.spec),docs[1])
     assert.deepEqual(obj(join(c.dir,'dependencias.json')).ondas,[['T01','T02'],['T03']])
     assert.match(ler(join(c.dir,'implementation-slices.md')),/T01 e T02/)
     assert.equal(ler(join(tmp,nome)),spec)
   }})
 assert.deepEqual(etapas,['PRD','SPEC','iniciar'])
 writeFileSync(join(dir,'implementation-slices.md'),'alteração humana')
 await assert.rejects(produzir(entrada(tmp),()=>{},{cwd:tmp,documento:assert.fail,planejador:assert.fail,iniciar:assert.fail}),/divergem/)
})
test('um PRD pronto pula a entrevista e uma decisão pendente impede implementação',async t=>{
 const {tmp,spec}=projeto(t)
 rmSync(join(tmp,'spec.md'));writeFileSync(join(tmp,'PRD.md'),spec)
 await assert.rejects(produzir(entrada(tmp),()=>{},{...review,soPlano:true,cwd:tmp,planejador:assert.fail,iniciar:assert.fail,
   documento:async(c,fase)=>{assert.equal(fase,'SPEC');return {markdown:'',pendencias:['Qual limite de frete?']}}}),/limite de frete/)
 assert.ok(!existsSync(join(tmp,'.factory/sprint-01/plano.json')))
 assert.equal(ler(join(tmp,'PRD.md')),spec)
})

for(const confirma of [false,true])test('nova sessão com confirmação '+confirma+' · handoff transitório só expira após leitura',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'sessao033-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const c=prepararLab(dir),plano=obj(c.plano)
 plano.tarefas=plano.tarefas.slice(0,1)
 writeFileSync(c.plano,JSON.stringify(plano))
 const passagem=join(c.e,'T01','implementador','handoff.md')
 let primeiro,recebido=false
 const fabrica=log=>{
   const f=operarios()(log),turno=f.turno
   f.turno=async(ctx,x)=>{
     if(!primeiro){primeiro=ctx.id;return {trocar:true,saida:{resultado:'HANDOFF',resumo:'Retomar TDD',proxima:'Escrever o teste novo'}}}
     if(x.papel==='passagem'){
       assert.notEqual(ctx.id,primeiro);assert.equal(ctx.escrita,false)
       assert.match(ler(passagem),/Escrever o teste novo/)
       recebido=true
       return {saida:{leitura:confirma?ler(passagem).match(/Leitura ([\da-f-]{36})/)[1]:'outra'}}
     }
     assert.ok(recebido&&!existsSync(passagem))
     return turno(ctx,x)
   }
   return f
 }
 const rodar=()=>executar(c,{simulacao:true,fabrica})
 if(confirma)await rodar();else await assert.rejects(rodar(),/confirmou a leitura/)
 assert.ok(recebido);assert.equal(existsSync(passagem),!confirma)
 assert.equal(obj(c.estado).status,confirma?'AGUARDA_ACEITE':'PAUSADA')
 assert.ok(existsSync(c.handoff))
})

test('workspace com Git real · dependências, contratos, ciclos, conteúdo local e worktrees repetidos',async t=>{
 const {mapear,visao}=await import('../lib/workspace.mjs')
 const dir=mkdtempSync(join(tmpdir(),'ws033-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const repositorios=['servico','app','site'].map(id=>({id,pasta:id,depende:[],recursos:[]}))
 for(const {id} of repositorios){
   mkdirSync(join(dir,id));const c=prepararLab(join(dir,id))
   rmSync(join(c.r,'.factory'),{recursive:true})
 }
 repositorios[1].depende=['servico']
 const guardar=()=>writeFileSync(join(dir,'factory.workspace.json'),JSON.stringify({versao:1,repositorios}))
 guardar()
 const a=mapear(dir,true)
 assert.deepEqual(a.ondas,[['servico','site'],['app']]);assert.equal(a.somenteLeitura,true)
 assert.equal(visao(a,'T02').itens[1].depende[0],'T01')
 assert.ok(existsSync(join(dir,'.factory',a.arquivo)))
 for(const {id} of repositorios)assert.equal(git(join(dir,id),'status','--porcelain'),'')
 repositorios[0].recursos=['cliente'];repositorios[2].recursos=['Cliente'];guardar()
 assert.deepEqual(mapear(dir).ondas,[['servico'],['app','site']])
 repositorios[0].depende=['app'];guardar();assert.throws(()=>mapear(dir),/ciclo/i)
 repositorios[0].depende=[];repositorios[2].pasta='../outra';guardar();assert.throws(()=>mapear(dir),/pasta/i)
 repositorios[2].pasta='app';guardar();assert.throws(()=>mapear(dir),/repetid/i)
 repositorios[2].pasta='site';guardar()
 writeFileSync(join(dir,'servico','mudanca.md'),'minha anotação')
 const b=mapear(dir)
 assert.equal(b.repositorios[0].situacao,'ALTERACOES')
 assert.equal(ler(join(dir,'servico','mudanca.md')),'minha anotação')
})

test('aquecimento do controlador e espera por outro processo não pedem intervenção',()=>{
 const avaliar=vigia(),r={fase:'EXECUTAR',fonte:'v5'}
 for(const etapa of ['TRIAGEM','CODEX_INICIO','AGUARDAR_ANDROID','EM_CURSO'])
   assert.equal(avaliar({status:'RODANDO',legado:true,sinal:{etapa,recente:true}},r,1000).pedido,'')
})
test('recomendação de stack não executa scripts e o catálogo respeita o papel',async t=>{
 const {recomendar,escolher}=await import('../lib/produto.mjs')
 const dir=mkdtempSync(join(tmpdir(),'catalogo-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 mkdirSync(join(dir,'web'))
 writeFileSync(join(dir,'web','package.json'),'{}')
 writeFileSync(join(dir,'pyproject.toml'),'')
 assert.deepEqual(recomendar(dir).map(x=>x.stack),['Python','JavaScript ou TypeScript'])
 const catalogo=['tdd','to-spec','to-tickets','handoff'].map(name=>({name,path:join(dir,name,'SKILL.md'),enabled:true}))
 assert.equal(escolher(catalogo,'SLICES')[0].name,'to-tickets')
 assert.equal(escolher(catalogo,'RED')[0].name,'tdd')
 assert.equal(escolher(catalogo,'HANDOFF')[0].name,'handoff')
 assert.equal(escolher(catalogo,'PRD').length,0)
 catalogo[0].enabled=false
 assert.equal(escolher(catalogo,'RED').length,0)
 catalogo.push({...catalogo[1]})
 assert.equal(escolher(catalogo,'SPEC').length,0)
})

test('Antecipação · revisor descobre fronteira nova, teste falha no SHA antigo e passa antes e depois do commit',async t=>{
 const {tmp,p,inicio}=projeto(t)
 p.tarefas=p.tarefas.slice(0,1);p.tarefasParalelas=1
 p.validacoesFinais=['Confirmar o fluxo integrado no equipamento selecionado']
 let versao,red=0,aprovacoes=0
 const fabrica=log=>{
   const mod=operarios()(log),turno=mod.turno
   mod.turno=async(ctx,op)=>{
     const {papel,prompt,cwd}=op
     const r=JSON.parse(prompt.split('\n').at(-1))
     if(papel==='implementador'&&r.rodada===2&&r.etapa==='RED'){
       assert.match(r.pendencia,/três itens/)
       assert.equal(ref(cwd,'HEAD'),versao);red++
       const teste=r.pedido.teste
       assert.notEqual(teste,p.tarefas[0].teste)
       writeFileSync(join(cwd,teste),"import {strictEqual} from 'node:assert'\nimport {desconto} from './desconto.mjs'\nstrictEqual(desconto(2500,3),750,"+JSON.stringify(r.pedido.falha)+")\n")
       return {saida:{resultado:'OK',resumo:'Contraprova de fronteira.'}}
     }
     const a=await turno(ctx,op)
     if(papel==='implementador'&&r.rodada===1&&r.etapa==='CONSTRUIR'){
       const arq=join(cwd,'desconto.mjs')
       writeFileSync(arq,ler(arq).replace('itens < 3','itens <= 3'))
     }else if(papel==='verificacao'&&!versao){
       versao=r.sha
       Object.assign(a.saida,{nota:2,resultado:'REPROVADO',bloqueios:[{reproducao:'Exatamente três itens devem dar desconto',correcao:'Verificar limite'}]})
     }
     if(papel!=='implementador')aprovacoes++
     return a
   }
   return mod
 }
 await planejarEIniciar(inicio,()=>{},{cwd:tmp,planejador:()=>p,iniciar:(c,op)=>executar(c,{...op,simulacao:true,fabrica})})
 const pasta=join(tmp,'.factory/sprint-01/execucao')
 const r=obj(join(pasta,'T01/resultado.json'))
 assert.equal(red,1);assert.equal(aprovacoes,8)
 assert.equal(r.rodada,2)
 assert.ok(r.antecipadas.length>=2)
 assert.equal(r.antecipadas.at(-1).origem,versao)
 assert.notEqual(versao,r.sha)
 assert.ok(r.provas.some(x=>x.tipo==='regressao-2-red'&&x.origem===versao&&x.codigo!==0))
 assert.ok(r.provas.some(x=>x.tipo==='regressao-2-green'&&x.sha===r.sha&&x.codigo===0))
 assert.match(ler(join(pasta,'CANDIDATA.md')),/Confirmar o fluxo integrado no equipamento selecionado/)
 assert.ok(existsSync(join(pasta,'T01/revisao-'+versao+'.json')))
 const {contexto}=await import('../lib/base.mjs')
 const visao=dados(contexto(tmp,'01'))
 assert.equal(visao.validacoesFinais.length,1)
 assert.ok(visao.itens[0].provas.some(x=>x.tipo==='Pré-commit'))
 assert.ok(visao.itens[0].arquivos.some(x=>x.path.includes('r2_')))
})
test('Antecipação · falha de critério não gera candidato e não chega aos revisores',async t=>{
 const {tmp,p,inicio}=projeto(t)
 p.tarefas=p.tarefas.slice(0,1);p.tarefasParalelas=1
 p.tarefas[0].provas[0].esperado='resultado público ausente'
 const origem=ref(tmp,'HEAD')
 let revisores=0
 const fabrica=log=>{
   const mod=operarios()(log),turno=mod.turno
   mod.turno=(ctx,op)=>{if(!ctx.escrita)revisores++;return turno(ctx,op)}
   return mod
 }
 await assert.rejects(planejarEIniciar(inicio,()=>{},{cwd:tmp,planejador:()=>p,iniciar:(c,op)=>executar(c,{...op,simulacao:true,fabrica})}))
 const r=obj(join(tmp,'.factory/sprint-01/execucao/estado.json')).atual
 assert.equal(revisores,0)
 assert.equal(ref(r.w,'HEAD'),origem);assert.ok(!r.sha)
 assert.equal(r.antecipadas.at(-1).resultado,'FAIL')
 assert.equal(r.antecipadas.length,2)
 assert.equal(r.falhas[0].causa,r.falhas[1].causa)
})
test('A read-only observer alerts once per question and clears it when work resumes',()=>{
 const observe=vigia()
 const mode={fase:'OBSERVAR',fonte:'v5'}
 const view={legado:true,status:'AGUARDA_RESPOSTA',sinal:{etapa:'AGUARDAR_RESPOSTA',em:new Date(1000).toISOString(),recente:true}}
 const first=observe(view,mode,1000)
 assert.match(first.pedido,/terminal original/)
 view.sinal.etapa='ENTRADA_INVALIDA'
 assert.equal(observe(view,mode,2000).evento,first.evento)
 assert.equal(observe({...view,status:'RODANDO',sinal:{...view.sinal,etapa:'EM_CURSO'}},mode,3000).pedido,'')
 const next=observe(view,mode,4000)
 assert.ok(next.evento&&next.evento!==first.evento)
 assert.equal(observe({...view,status:'RESERVADA'},mode,5000).pedido,'')
})

test('AFK · whitespace reported by Git returns to the writer before any commit or review',async t=>{
 const {tmp,p,inicio}=projeto(t)
 p.tarefas=p.tarefas.slice(0,1);p.tarefasParalelas=1
 const origem=ref(tmp,'HEAD')
 const builds=[],reviews=[]
 const fabrica=log=>{
   const mod=operarios()(log),turno=mod.turno
   mod.turno=async(ctx,op)=>{
     const r=JSON.parse(op.prompt.split('\n').at(-1))
     const out=await turno(ctx,op)
     if(op.papel==='implementador'&&r.etapa==='CONSTRUIR'){
       builds.push(ref(op.cwd,'HEAD'))
       const path=join(op.cwd,'desconto.mjs')
       if(r.rodada===1)writeFileSync(path,ler(path).replace('return 0\n','return 0  \n'))
       else{
         assert.match(r.pendencia,/desconto\.mjs:2/)
         assert.doesNotMatch(r.pendencia,/return 0/)
       }
     }else if(op.papel!=='implementador')reviews.push(r.sha)
     return out
   }
   return mod
 }
 await planejarEIniciar(inicio,()=>{},{cwd:tmp,planejador:()=>p,iniciar:(c,op)=>executar(c,{...op,simulacao:true,fabrica})})
 const r=obj(join(tmp,'.factory/sprint-01/execucao/T01/resultado.json'))
 assert.deepEqual(builds,[origem,origem])
 assert.equal(r.rodada,2)
 assert.deepEqual(reviews,Array(4).fill(r.sha))
 assert.equal(git(tmp,'rev-parse',r.sha+'^'),origem)
 assert.equal(git(tmp,'diff','--check',origem,r.sha),'')
})

test('AFK · repeated whitespace blocks before commit and preserves the original test',async t=>{
 const {tmp,p,inicio}=projeto(t)
 p.tarefas=p.tarefas.slice(0,1);p.tarefasParalelas=1
 const origem=ref(tmp,'HEAD')
 const fabrica=log=>{
   const mod=operarios()(log),turno=mod.turno
   mod.turno=async(ctx,op)=>{
     const r=JSON.parse(op.prompt.split('\n').at(-1))
     const out=await turno(ctx,op)
     if(op.papel==='implementador'&&r.etapa==='CONSTRUIR'){
       const path=join(op.cwd,'desconto.mjs')
       writeFileSync(path,'\n'.repeat(r.rodada)+ler(path).replace('return 0\n','return 0  \n'))
     }
     return out
   }
   return mod
 }
 await assert.rejects(planejarEIniciar(inicio,()=>{},{cwd:tmp,planejador:()=>p,iniciar:(c,op)=>executar(c,{...op,simulacao:true,fabrica})}),/Mesma causa/)
 const state=obj(join(tmp,'.factory/sprint-01/execucao/estado.json'))
 assert.equal(state.status,'BLOQUEADA')
 assert.equal(state.atual.falhas.length,2)
 assert.equal(ref(state.atual.w,'HEAD'),origem)
 assert.equal(hash(readFileSync(join(state.atual.w,p.tarefas[0].teste))),state.atual.digestTeste)
})
