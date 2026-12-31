import fs from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash,randomUUID} from 'node:crypto'
import {execFileSync,spawnSync,spawn} from 'node:child_process'
import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const cli=fileURLToPath(new URL('../fabrica.mjs',import.meta.url))
const real=process.env.TEST_V5_SOURCE
const r=fs.mkdtempSync(join(tmpdir(),'factory check ç-'))
const home=join(r,'pessoa com espaço'),gradle=join(home,'.gradle')
const jhome=join(r,'JDK'),trace=join(r,'calls'),env={...process.env,HOME:home,USERPROFILE:home,JAVA_HOME:jhome,GRADLE_USER_HOME:gradle,TRACE:trace,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:join(r,'gitignore-empty')}
const git=(root,...a)=>execFileSync('git',a,{cwd:root,env,encoding:'utf8'}).trimEnd()
const hash=b=>createHash('sha256').update(b).digest('hex')
const write=(p,content)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,typeof content==='string'?content:JSON.stringify(content))}
const read=p=>fs.readFileSync(p,'utf8')
const json=p=>JSON.parse(read(p))
function repo(n){
 const root=join(r,n);fs.mkdirSync(root);git(root,'init','-b','main','-q')
 git(root,'config','core.autocrlf','false');git(root,'config','user.name','Fixture');git(root,'config','user.email','noreply@example.org')
 write(join(root,'.gitignore'),'.factory/\nmobile/android/\n.local/\nfactory/jobs/\n')
 return root
}
function commit(c){git(c,'add','.');git(c,'commit','-qm','init');return git(c,'rev-parse','HEAD')}
function run(c,args,code=0,extra={}){
 write(join(r,'test-mode'),extra.MODE||'')
 const res=spawnSync(process.execPath,[cli,...args],{cwd:c,env:{...env,...extra},encoding:'utf8',timeout:20000})
 const msg=(res.stdout||'')+'\n'+(res.stderr||'')
 assert.equal(res.status,code,args.join(' ')+' '+msg)
 return msg
}
const j=(c,...args)=>JSON.parse(run(c,[...args,'--json']))
const source=real||join(r,'controle de teste.mjs')
if(!real) write(source,`// Contrato V5 do teste. s06-auto.lock fabrica-afk.lock continuidade-04-22
if(process.argv[2]!=='status')process.exit(97)
console.log('T06 · CONSTRUIR · rodada 0/3\\nPróxima ação · afk Ubuntu-24.04')`)
const a=repo('app A'),wt=join(a,'.factory','wt','s06-t06'),d=join(a,'.factory','sprint-06','execucao'),details=join(d,'continuidade-04-22')
const state=join(details,'estado.json'),handoff=join(d,'HANDOFF-SESSION.md'),key=randomUUID()
const lock1=join(d,'s06-auto.lock'),lock2=join(a,'.git','fabrica-afk.lock'),lock3=join(a,'.git','agentic-factory.lock')
const pause=join(details,'PAUSAR')
const wrapper=join(wt,'mobile','android','gradle','wrapper')
const verify=join(a,'scripts','ci_android.py')
write(verify,'import sys\nassert sys.argv[1]=="wrapper"\n')
for(let i=0;i<12;i++)write(join(a,'tarefa '+i+'.ts'),'inicial\n')
const head=commit(a)
git(a,'worktree','add','-q','-b','feat/s06-t06',wt,'HEAD')
for(let i=0;i<12;i++)write(join(wt,'tarefa '+i+'.ts'),'alterado\n')
write(handoff,'T06 passagens\n')
write(join(d,'fila.csv'),'T06,EM_EXECUCAO\n')
const snapshot={versao:1,historico:[],atual:{n:6,fase:'CONSTRUIR',base:head,rodada:0,ocorrencia:{tipo:'INFRAESTRUTURA',origem:'PRODUTO'},passagens:{coordenacao:{chave:key,digest:hash('ultima')}}},
 filaFisica:{versao:1,destino:'T21',candidata:null,itens:['V01','V03','V04','V06','V08','V09','V13'].map(caso=>({tarefa:'T05',caso,estado:'ADIADA',sha:head,motivo:'NENHUM'}))}}
write(join(details,key+'.md'),'ultima')
write(state,snapshot)
const url='https://services.gradle.org/distributions/gradle-9.4.1-bin.zip'
const gid=BigInt('0x'+createHash('md5').update(url).digest('hex')).toString(36)
const cache=join(gradle,'wrapper','dists','gradle-9.4.1-bin',gid)
write(join(wrapper,'gradle-wrapper.jar'),'fixture')
write(join(wrapper,'gradle-wrapper.properties'),'distributionUrl='+url.replace(':','\\:')+'\ndistributionSha256Sum='+'a'.repeat(64)+'\n')
write(join(cache,'gradle-9.4.1-bin.zip.ok'),'')
write(join(cache,'gradle-9.4.1','bin','gradle'),'fake launch marker')
const java=join(jhome,'bin','java')
write(java,`#!/usr/bin/env node
const fs=require('node:fs')
if(process.env.TRACE!==undefined||process.env.MODE!==undefined)process.exit(97)
const mode=fs.readFileSync(${JSON.stringify(join(r,'test-mode'))},'utf8')
const offline=process.argv.includes('--offline')
const log=fs.readFileSync(${JSON.stringify(trace)},'utf8')
fs.appendFileSync(${JSON.stringify(trace)},offline?'L':'R')
if(!fs.existsSync(${JSON.stringify(lock1)})||!fs.existsSync(${JSON.stringify(lock2)}))process.exit(99)
if(!process.argv.includes('help')) process.exit(98)
if(mode==='write')fs.writeFileSync('../../tarefa 2.ts','externo')
if(mode==='config'){console.error('broken build.gradle');process.exit(1)}
if(mode==='fail'||(mode==='missing'&&offline&&!log.includes('R'))){
 console.error("Plugin [id: 'org.gradle.toolchains.foojay-resolver-convention', version: '1.0.0'] was not found in any of the following sources:")
 process.exit(1)
}
`)
fs.chmodSync(java,0o700)
const noLocks=()=>{for(const p of [lock1,lock2,lock3])assert(!fs.existsSync(p),p)}
const gateTest=process.platform==='win32'?test.skip:test
const checkCalls=(mode,argv,code,calls)=>{
 write(trace,'');const text=run(a,argv,code,{MODE:mode})
 assert.equal(read(trace),calls,text);noLocks();return text
}
const before=git(wt,'diff','HEAD')
let pa
test('Vínculo com caminho contendo espaço preserva bytes e estado',()=>{
 pa=j(a,'vincular',source).profile
 assert.equal(json(pa).controllerHash,hash(fs.readFileSync(source)))
 assert.equal(git(a,'status','--porcelain'),'')
 assert.deepEqual(json(state),snapshot)
 assert.equal(read(join(dirname(pa),json(pa).controller)),read(source))
})
test('Idempotência da instalação',()=>{assert.equal(j(a,'vincular',source).profile,pa)})
test('T06 • 0/3, worktree real com 12 alterações e sete adiamentos',()=>{
 const info=j(a,'status');assert.equal(info.round,0);assert.equal(info.stage,'CONSTRUIR')
 assert.equal(info.changes,12);assert.equal(info.modified,12);assert.equal(info.deferred.length,7);assert.equal(info.busy,false);assert.equal(info.blocked,null)
})
test('Consulta do controlador somente em leitura',()=>{
 const status=execFileSync(process.execPath,[source,'status'],{env,cwd:a,encoding:'utf8'})
 assert.match(status,/Próxima ação/);assert.match(status,/T06 .*CONSTRUIR/)
})
for (const [name,path] of [['reserva Git',lock2],['reserva da sprint',lock1],['reserva do lançador',lock3],['PAUSAR',pause]])test(name+' bloqueia sem apagar',()=>{
 write(path,'pre-existente')
 try{assert.ok(j(a,'status').blocked);assert.match(run(a,['afk'],1),/Reserva|Pausa/);assert.equal(read(path),'pre-existente')}
 finally{fs.unlinkSync(path)}
})
test('Recusa passagem alterada e preserva o arquivo',()=>{
 const p=join(details,key+'.md');write(p,'outra');assert.match(run(a,['gate'],1),/Passagem divergente/);assert.equal(read(p),'outra');write(p,'ultima')
})
test('Mudança na contagem é observada sem fixar o número de arquivos no código',()=>{
 write(join(wt,'nova.ts'),'file');assert.equal(j(a,'status').changes,13);fs.unlinkSync(join(wt,'nova.ts'))
})
test('Crítica física suspende o fluxo',()=>{
 const x=structuredClone(snapshot);x.filaFisica.itens[0].estado='CRITICA';write(state,x)
 assert.match(run(a,['afk'],1),/Prova física/);write(state,snapshot)
})
gateTest('Gate offline com Gradle simulado • não usa rede com cache quente',()=>{checkCalls('ok',['gate','--online'],0,'L')})
gateTest('Gate sem --online não prepara em caso de cache ausente',()=>{
 assert.match(checkCalls('missing',['gate'],1,'L'),/--online/)
})
gateTest('Cache indisponível • falha offline, prepara uma vez e exige novo teste offline',()=>{
 assert.match(checkCalls('missing',['gate','--online'],0,'LRL'),/CHECKS_OK/)
})
gateTest('Cache continua incompleto • sem repetição infinita',()=>checkCalls('fail',['gate','--online'],1,'LR'))
gateTest('Erro de configuração não aciona preparo',()=>checkCalls('config',['gate','--online'],1,'L'))
gateTest('Sem distribuição o wrapper não roda no modo local',()=>{
 const f=join(cache,'gradle-9.4.1-bin.zip.ok');fs.unlinkSync(f);checkCalls('ok',['gate'],1,'');write(f,'')
})
gateTest('Edição concorrente do mesmo arquivo impede retomada, mesmo com 12 mudanças',()=>{
 assert.match(checkCalls('write',['gate'],1,'L'),/mudaram/);write(join(wt,'tarefa 2.ts'),'alterado\n')
})
test('Integridade de índice lógico, handoff, estado, fila e alterações originais',()=>{
 assert.equal(git(wt,'diff','HEAD'),before);assert.deepEqual(json(state),snapshot);assert.equal(read(handoff),'T06 passagens\n');assert.equal(read(join(d,'fila.csv')),'T06,EM_EXECUCAO\n')
})
gateTest('Mudanças de frase e de codificação no status não afetam decisão',()=>{
 const altered=read(source).replaceAll('Próxima ação · afk','Ap├│s conferir o trabalho salvo e resolver eventuais bloqueios ┬À afk')
 const controller=join(r,'outro.mjs');write(controller,altered)
 const b=join(r,'otherHome')
 const extra={HOME:b,USERPROFILE:b}
 run(a,['vincular',controller],0,extra)
 write(trace,'')
 const ok=spawnSync(process.execPath,[cli,'gate'],{cwd:a,env:{...env,...extra},encoding:'utf8'})
 assert.equal(ok.status,0,ok.stdout+ok.stderr);assert.equal(read(trace),'L')
})
test('Reconciliação recusa snapshot anterior a uma edição entre status e AFK',()=>{
 const before=j(a,'status')
 const path=join(wt,'tarefa 4.ts')
 const content=read(path)
 try{
   write(path,'alterado após consulta')
   assert.match(run(a,['afk','--online','--snapshot',before.snapshot],1),/estado mudou/)
   noLocks()
 }finally{write(path,content)}
 assert.equal(j(a,'status').snapshot,before.snapshot)
})
gateTest('O mesmo snapshot autoriza a prova depois da consulta',()=>{
 const view=j(a,'status')
 assert.match(checkCalls('ok',['gate','--snapshot',view.snapshot],0,'L'),/CHECKS_OK/)
})
test('Controlador divergente não é executado',()=>{
 const path=join(dirname(pa),json(pa).controller)
 const safe=fs.readFileSync(path);fs.appendFileSync(path,'\n')
 assert.match(run(a,['gate'],1),/controlador mudou/);write(path,safe.toString('utf8'))
})
test('Um ID de sprint não instala o motor genérico sobre o kit V5',()=>{
 assert.match(run(a,['afk','06'],1),/V5 detectada/)
})
test('Dois perfis isolados. Comando npm real. JSON sem parse de terminal.',()=>{
 const b=repo('b');write(join(b,'package.json'),{scripts:{test:'node check.cjs'}})
 write(join(b,'check.cjs'),"console.log('OK')");commit(b)
 const pb=j(b,'init');assert.notEqual(pb.profile,pa)
 assert.deepEqual(pb.checks,['test'])
 assert.match(run(b,['afk']),/CHECKS_OK/)
 assert.equal(j(a,'status').task,'T06')
})
test('Job externo em worktree do mesmo projeto executa a regra da raiz sem editar job.json',()=>{
 const b=repo('repo job')
 write(join(b,'check.cjs'),"require('assert').equal(process.cwd(),process.env.FACTORY_WORKTREE)")
 commit(b)
 const work=join(r,'work b')
 git(b,'worktree','add','-q','-b','factory/demo',work,'HEAD')
 const job=join(b,'factory/jobs/demo/job.json')
 write(job,{id:'demo',stage:'gate',round:1,worktree:work,branch:'factory/demo'})
 const old=read(job)
 run(b,['init','--','node',join(b,'check.cjs')])
 assert.equal(j(b,'gate','--job','demo').result,'CHECKS_OK')
 assert.equal(read(job),old)
 write(job,{...json(job),stage:'needs-human'})
 assert.match(run(b,['gate','--job','demo'],1),/exige espera/)
})
test('Dois comandos concorrentes não disparam outro processo',async()=>{
 const b=repo('concorrencia')
 write(join(b,'wait.cjs'),"require('fs').writeFileSync("+JSON.stringify(trace)+",'1');setTimeout(()=>{},1350)")
 commit(b);run(b,['init','--','node','wait.cjs']);write(trace,'')
 const child=spawn(process.execPath,[cli,'gate'],{cwd:b,env})
 const exited=new Promise(ok=>child.once('close',ok))
 for(let i=0;i<100&&!read(trace);i++)await new Promise(ok=>setTimeout(ok,50))
 assert.equal(read(trace),'1')
 assert.match(run(b,['gate'],1),/Reserva/)
 assert.equal(await exited,0)
 assert.equal(j(b,'status').busy,false)
})
test('Controle externo só recebe delegação depois do check e da etapa autorizada',()=>{
 const b=repo('delegado'),f=join(b,'.local/job.json')
 write(join(b,'ok.cjs'),"process.exit(0)")
 write(join(b,'controller.cjs'),"require('fs').appendFileSync(process.env.TRACE,'r')")
 commit(b)
 const cfg=j(b,'init').profile
 write(cfg,{...json(cfg),checks:[{name:'check',argv:['node','ok.cjs']}],state:'.local/job.json',locks:['.local/worker.lock'],resume:{stages:['ready'],argv:['node','controller.cjs']}})
 write(trace,'');write(f,{stage:'paused'});run(b,['afk'],1);assert.equal(read(trace),'')
 write(f,{stage:'ready'});run(b,['afk']);assert.equal(read(trace),'r')
})
after(()=>{fs.rmSync(r,{recursive:true,force:true})})
