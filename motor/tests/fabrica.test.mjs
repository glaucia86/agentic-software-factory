import test from 'node:test'
import a from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {join} from 'node:path'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {demo} from '../lib/demo.mjs'
import {Codex,limiar} from '../lib/codex.mjs'
import {validar,risco,git,obj,exclusivo,caminho,ler} from '../lib/base.mjs'
import {avaliar,nomeRemoto} from '../lib/github.mjs'
import {falhou} from '../lib/fluxo.mjs'
import {aprovacoes,prova} from '../lib/provas.mjs'
import {papeis} from '../lib/pedidos.mjs'
import {tela} from '../lib/painel.mjs'
const exemplo=fileURLToPath(new URL('../exemplo/',import.meta.url))
const plano=()=>obj(join(exemplo,'plano.json'))
const sha='a'.repeat(40),base='b'.repeat(40),repo='ana/exemplo',target='sprint/08'
const s={id:'T01',sha,base,branch:'feat/s08-t01',risco:'baixo'}
function pr(){
  return {headRepository:{nameWithOwner:repo},baseRepository:{nameWithOwner:repo},headRefName:s.branch,baseRefName:target,
   author:{login:'ana'},headRefOid:sha,baseRefOid:base,state:'OPEN',isDraft:false,mergeable:'MERGEABLE',mergeStateStatus:'CLEAN',reviewDecision:null,
   commits:{nodes:[{commit:{oid:sha,statusCheckRollup:{state:'SUCCESS',contexts:{nodes:[{__typename:'CheckRun',status:'COMPLETED',conclusion:'SUCCESS',name:'testes'}],pageInfo:{hasNextPage:false}}}}}]},
   reviewThreads:{pageInfo:{},nodes:[]},latestReviews:{pageInfo:{},nodes:[]}}
}
function gate(r,risco='baixo',auto=false){return avaliar(r,{...s,risco},{checks:['testes'],responsaveis:['luz']},repo,target,auto)}
function aprovar(pr,nome='luz'){pr.latestReviews.nodes.push({author:{__typename:'User',login:nome},state:'APPROVED',commit:{oid:sha}})}
test('um caminho de código não pode alcançar as políticas',()=>{for(const p of ['../test.js','.factory/test','D:/foo','src/.env','-f','src/../../app'])a.ok(!caminho(p))})
test('escolhe os encadeados e separa o avulso',()=>{const p=plano();p.tarefas.push({...p.tarefas[0],id:'T03'});p.escopo='SEQUENCIAIS';a.equal(validar(p).length,2);p.escopo='TODOS_EM_SERIE';a.equal(validar(p).length,3)})
test('rejeita ciclo e pré-requisito ausente',()=>{let p=plano();p.escopo=['T02'];a.throws(()=>validar(p));p=plano();p.tarefas[0].depende=['T02'];a.throws(()=>validar(p))})
test('risco escala por tamanho, remoção de testes e autenticação',()=>{
 for(const r of [[5,0,'src/login.ts'],[1,1,'teste.js'],[401,0,'a.md'],['-','-','x.bin']])a.equal(risco('baixo',[r]),'alto')
 a.equal(risco('baixo',[[1,0,'Cor.css']]),'baixo')
 a.equal(risco('baixo',[[1,0,'a.js']]),'medio')
})
test('limiares incluem salto e telemetria nula',()=>{a.deepEqual([49,50,60,65,68].map(n=>limiar(n,100).nivel),[0,50,60,65,65]);a.equal(limiar(3,null).pct,null)})
test('servidor simulado por stdio, IDs novos, handoff e interrupção',async()=>{
 const trace=[],client=new Codex(exemplo,(_,k)=>trace.push(k))
 const child=spawn(process.execPath,[fileURLToPath(new URL('./rpc.mjs',import.meta.url))],{stdio:'pipe'})
 try{
  await client.conectar(child)
  for(const n of [49,50,60,65,68,0]){
    const ctx=await client.nova({cwd:exemplo})
    const r=await client.turno(ctx,{cwd:exemplo,papel:'teste',prompt:String(n),schema:{},minutos:0.05})
    a.equal(r.trocar,n>=60||!n)
    a.equal(r.saida.resultado,n>=60?'HANDOFF':'OK')
    await client.repouso();await client.soltar(ctx)
  }
  a.equal(client.ids.size,6);a.equal(trace.filter(x=>x==='corte').length,2)
 }finally{await client.fechar()}
})
test('a mesma causa bloqueia na segunda ocorrência',()=>{
 const s={falhas:[],rodada:1};a.equal(falhou(s,'a','a'),'');a.match(falhou(s,'a','a'),/duas/);a.equal(s.rodada,2)
})
test('três causas diferentes esgotam a rodada',()=>{const s={falhas:[],rodada:1};falhou(s,'a','a');falhou(s,'b','b');a.match(falhou(s,'c','c'),/Três/)})
test('só o remoto GitHub correspondente é reconhecido',()=>{a.equal(nomeRemoto('git@github.com:Ana/exemplo.git'),repo);a.equal(nomeRemoto('https://github.com.evil.invalid/ana/exemplo'),undefined)})
test('PR consistente de baixo risco',()=>a.equal(gate(pr()),'liberada'))
test('base, destino e head não são intercambiáveis',()=>{for(const k of ['headRefOid','baseRefOid','baseRefName','headRefName']){const r=pr();r[k]='main';a.throws(()=>gate(r))}})
test('CI incompleta, thread aberta e fila não liberam merge',()=>{
 let r=pr();r.commits.nodes[0].commit.statusCheckRollup.contexts.nodes=[];a.equal(gate(r),'ci')
 r=pr();r.reviewThreads.nodes.push({isResolved:false});a.equal(gate(r),'discussao')
 r=pr();r.mergeQueueEntry={id:'fila'};a.equal(gate(r),'fila')
})
test('risco médio, autorização por execução e proteção externa',()=>{const r=pr();a.equal(gate(r,'medio'),'humana');a.equal(gate(r,'medio',true),'liberada');r.reviewDecision='REVIEW_REQUIRED';a.equal(gate(r,'medio',true),'humana')})
test('alto risco exige responsável, SHA vigente e pessoa diferente',()=>{
 const r=pr();aprovar(r,'ana');a.equal(gate(r,'alto',true),'humana');aprovar(r,'bia');a.equal(gate(r,'alto'),'humana');aprovar(r);a.equal(gate(r,'alto'),'liberada');r.latestReviews.nodes[2].commit.oid=base;a.equal(gate(r,'alto'),'humana')
})
test('a confirmação remota depende de SHA de merge',()=>{
 const r=pr();r.state='MERGED';a.throws(()=>gate(r));r.mergeCommit={oid:'c'.repeat(40)};a.equal(gate(r),'integrada')
})
test('quatro revisores distintos e alheios ao autor',()=>{
 const r={...s,autor:'escritor',revisoes:{}}
 for(const k of Object.keys(papeis))r.revisoes[k]={thread:k,resultado:'APROVADO',nota:5,sha,base,bloqueios:[]}
 a.ok(aprovacoes(r,papeis));r.revisoes.codigo.thread='escritor';a.ok(!aprovacoes(r,papeis));r.revisoes.codigo.thread='limpeza';a.ok(!aprovacoes(r,papeis))
})
test('recusa um falso positivo e um vermelho pelo motivo errado',()=>{
 a.throws(()=>prova(exemplo,'RED',['node','base.test.mjs'],'cinco',true))
 a.throws(()=>prova(exemplo,'RED',['node','arquivo_ausente.mjs'],'MODULE_NOT_FOUND',true))
 a.throws(()=>prova(exemplo,'negativo',['node','cliente.mjs','2'],'Total R$ 10.00'))
})
test('a segunda execução não pode tomar a trava',async()=>{
 const r=fs.mkdtempSync(join(tmpdir(),'fabrica-lock-')),c={r,id:'ensaio',lock:join(r,'lock')}
 await exclusivo(c,async()=>a.rejects(exclusivo(c,async()=>{}),/Trava/))
 a.ok(!fs.existsSync(c.lock))
})
test('piloto em Git real, handoff, reversões, smoke e main preservada',async()=>{
 const {c,f}=await demo()
 a.equal(f.fila.length,2);a.equal(f.fila[0].rodadas,1);a.equal(f.sessoes,11)
 a.notEqual(obj(join(c.e,"T01","resultado.json")).autor,obj(join(c.e,"T02","resultado.json")).autor)
 a.match(tela(c),/AGUARDA_ACEITE/)
 a.equal(git(c.r,'rev-parse','main'),f.origem);a.match(ler(c.handoff),/aceite/)
 for(const t of f.fila){
  const r=obj(join(c.e,t.id,'resultado.json'))
  a.equal(r.provas[0].tipo,'RED');a.notEqual(r.provas[0].codigo,0)
  a.equal(r.provas[1].tipo,'GREEN');a.equal(r.provas[1].codigo,0)
  a.ok(r.provas.some(x=>x.tipo==='reversao-git'));a.equal(r.smoke.resultado,'PASS')
 }
})


test('segundo projeto em outra stack, com outra sprint e mesma fábrica',async t=>{
 const {processo,salvarNovo,contexto}=await import('../lib/base.mjs')
 const {executar}=await import('../lib/fluxo.mjs')
 const d=fs.mkdtempSync(join(tmpdir(),'outra equipe '))
 let exe=process.platform==='win32'?'python':'python3'
 try{if(processo(d,[exe,'--version']).code!==0)return t.skip('Python ausente')}catch{return t.skip('Python ausente')}
 git(d,'init','-q','-b','trunk')
 git(d,'config','user.name','QA');git(d,'config','user.email','test@example.invalid')
 git(d,'config','commit.gpgsign','false');git(d,'config','core.hooksPath',join(d,'.git','sem-hooks'))
 fs.writeFileSync(join(d,'mensagem.py'),"def saudacao(nome): return 'Oi'\n")
 fs.writeFileSync(join(d,'cliente.py'),"from mensagem import saudacao\nprint(saudacao('Sol'))\n")
 git(d,'add','--','mensagem.py','cliente.py');git(d,'commit','-qm','Início')
 const c=contexto(d,'api-42')
 const p=plano(),cmd=[exe,'-B','prova.py']
 p.base='trunk';p.suite=[cmd];p.smoke=cmd
 p.tarefas=[{...p.tarefas[0],titulo:'Chamar pelo nome',antes:'Olá genérico',depois:'Saudação nominal',teste:'prova.py',arquivos:['mensagem.py'],redGreen:cmd,falha:'falta o nome da pessoa',provas:[{criterio:'Saudação observável',comando:[exe,'-B','cliente.py'],esperado:'Oi Sol'}]}]
 salvarNovo(c,p,'A CLI deve chamar a pessoa pelo nome.')
 let id=0
 const fabrica=()=>({
  async conectar(){return 'simulado'},async fechar(){},async repouso(){},async soltar(){},async nova(){return {id:'s'+(++id)}},
  async turno(ctx,{cwd,prompt,papel}){
   const data=JSON.parse(prompt.split('\n').at(-1))
   if(papel==='implementador'){
    if(data.etapa==='RED')fs.writeFileSync(join(cwd,'prova.py'),"from mensagem import saudacao\nassert saudacao('Sol') == 'Oi Sol', 'falta o nome da pessoa'\n")
    else fs.writeFileSync(join(cwd,'mensagem.py'),"def saudacao(nome): return 'Oi ' + nome\n")
    return {saida:{resultado:'OK'}}
   }
   return {saida:{resultado:'APROVADO',nota:5,resumo:'Demonstração',sha:data.sha,base:data.base,bloqueios:[]}}
  }
 })
 const f=await exclusivo(c,()=>executar(c,{fabrica,simulacao:true}))
 a.equal(f.status,'AGUARDA_ACEITE');a.equal(f.fila[0].estado,'VERIFICADA_LOCAL');a.equal(git(d,'branch','--show-current'),'trunk')
})


test('fechamento zipfs isolado não identifica a falha original',async()=>{
 const {diagnosticar}=await import('../lib/provas.mjs')
 const a1=diagnosticar('Suppressed: java.io.IOException closing zipfs\n at jdk.zipfs.ZipFileSystem.close')
 a.ok(a1.inconclusivo)
 const b=diagnosticar('Caused by: java.nio.file.AccessDeniedException: arquivo.jar\n Suppressed: error closing zipfs')
 a.ok(!b.inconclusivo)
 a.match(b.assinatura,/AccessDenied/)
 a.equal(b.secundarias.length,1)
})

test('erro esperado com acesso negado no fechamento não comprova RED',()=>{
 const log='Sonda.java:152: error: assinatura esperada\njava.nio.file.AccessDeniedException: android.jar\n at jdk.zipfs.ZipFileSystem.close(ZipFileSystem.java:529)'
 a.throws(()=>prova(tmpdir(),'RED',[process.execPath,'-e','console.error('+JSON.stringify(log)+');process.exitCode=1'],'assinatura esperada',true),e=>{
  a.ok(e.infra)
  a.ok(e.prova.diagnostico.acessoNegado)
  a.equal(e.prova.diagnostico.errosJava.length,1)
  a.equal(e.prova.resultado,'FAIL')
  return true
 })
})
test('publicação recusa PR inesperado, base diferente e alteração externa',async()=>{
 const {conferirAntesDoEnvio:checar}=await import('../lib/github.mjs')
 const p={...pr(),number:12}
 a.throws(()=>checar(p,s,repo,target))
 checar(p,{...s,aberturaIncerta:true},repo,target)
 checar(p,{...s,pr:12},repo,target)
 for(const divergente of [{number:14},{headRefOid:base},{baseRefName:'main'},{baseRefOid:sha},{state:'CLOSED'},{isDraft:true},{mergeQueueEntry:{id:43}}])a.throws(()=>checar({...p,...divergente},{...s,pr:12},repo,target))
 a.equal(risco('baixo',[[1,0,'src/contest.ts']]),'medio')
})

