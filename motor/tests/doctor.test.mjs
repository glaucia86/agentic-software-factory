import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {join,dirname} from 'node:path'
import {spawnSync,execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {hash} from '../lib/base.mjs'
import {supervisionar} from '../lib/doctor/assistido.mjs'
import {grupo} from '../lib/doctor/regras.mjs'
const cli=fileURLToPath(new URL('../fabrica.mjs',import.meta.url))
const ler=p=>fs.readFileSync(p,'utf8')
const salvar=(p,v)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,typeof v==='object'&&!Buffer.isBuffer(v)?JSON.stringify(v):v)}
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',env:{...process.env,GIT_OPTIONAL_LOCKS:'0'}}).trimEnd()
const pastas=['ar','family','voice'].map(x=>'mobile/modules/lubbli-'+x+'/android/.gradle')
const arquivos=['9.8.1/checksums/checksums.lock','9.8.1/fileChanges/last-build.bin','9.8.1/fileHashes/fileHashes.bin',
 '9.8.1/fileHashes/fileHashes.lock','9.8.1/gc.properties','buildOutputCleanup/buildOutputCleanup.lock',
 'buildOutputCleanup/cache.properties','vcs-1/gc.properties']
function cache(d,n='9.8.1'){
  for(const nome of arquivos)salvar(join(d,nome.replace('9.8.1',n)),'cache '+nome)
  fs.mkdirSync(join(d,n,'expanded','vazio'),{recursive:true})
}
function repositorio(t){
 const td=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'factory doctor ç-')))
 t.after(()=>fs.rmSync(td,{recursive:true,force:true}))
 const root=join(td,'loja local'),home=join(td,'perfil'),env={...process.env,HOME:home,USERPROFILE:home,FACTORY_LANG:'pt-BR',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:join(home,'vazio')}
 fs.mkdirSync(root);fs.mkdirSync(home)
 git(root,'init','-q','-b','main')
 for(const [k,v] of Object.entries({'user.name':'Teste','user.email':'a@example.invalid','core.hooksPath':join(root,'.git','sem-hooks'),'commit.gpgsign':'false','core.autocrlf':'false'}))git(root,'config',k,v)
 salvar(join(root,'.gitignore'),'.factory/\n*.ignorado\n')
 salvar(join(root,'entrada.py'),'print(1)\n')
 salvar(join(root,'tsconfig.json'),'{}')
 git(root,'add','.');git(root,'commit','-qm','base')
 const base=git(root,'rev-parse','HEAD')
 const invoke=(args,opt={})=>spawnSync(process.execPath,[cli,...args],{cwd:root,env,encoding:'utf8',timeout:30000,...opt})
 const check=(...args)=>{
   const r=invoke(['doctor',...args,'--json'])
   const a=JSON.parse(r.stdout||'{}')
   assert.equal(r.status,({REPARAVEL:3,BLOQUEADO:2})[a.status]||0,r.stderr+' '+r.stdout)
   return a
 }
 return {root,home,td,env,base,invoke,check}
}
function legado(t){
 const {root,base,...p}=repositorio(t)
 const w=join(root,'.factory','wt','s06-t06'),e=join(root,'.factory','sprint-06','execucao'),d=join(e,'continuidade-04-22')
 git(root,'worktree','add','-q','-b','feat/s06-t06',w,base)
 salvar(join(w,'meu-produto.mjs'),'export const total = 15\n')
 git(w,'add','.');git(w,'commit','-qm','candidata')
 const head=git(w,'rev-parse','HEAD')
 const chave=randomUUID(),md='## agora · T06 · REVISAR · coordenacao\n- Leitura '+chave+'\n'+base+' '+head+'\n- Próximo passo Revisão incompleta · verificacao · Leitura da passagem não confirmada.\n'
 const state=join(d,'estado.json'),doc=join(d,chave+'.md')
 const s={n:6,rodada:1,base,sha:head,locaisSha:head,fase:'REVISAR',ocorrencia:{tipo:'TRIAGEM',origem:'REVISAO'},
   passagens:{coordenacao:{chave,digest:hash(md)}},revisaoParalela:{fimEm:new Date().toISOString(),sha:head,base,rodada:1,participantes:{verificacao:{trocas:0,estado:'BLOQUEADO'}}},
   revisoes:['codigo','limpeza','seguranca'].map(papel=>({papel,conversa:randomUUID(),base,sha:head,provasLocais:'OK',resultado:papel==='seguranca'?'CORRIGIR':'APROVADO',resumo:'Observação privada V03'}))}
 const f={versao:1,historico:[4,5].map(n=>({n,sha:base,estado:'POS_MERGE_OK'})),atual:s,filaFisica:{versao:1,itens:[{estado:'ADIADA',caso:'V03'}]}}
 salvar(state,f);salvar(doc,md);salvar(join(e,'HANDOFF-SESSION.md'),'início\n'+md);salvar(join(e,'fila.csv'),'tarefa,situacao\nT06,EM_EXECUCAO')
 salvar(join(d,'sinal.json'),{tarefa:'T06',etapa:'FILA_PAUSA'})
 for(const n of pastas)cache(join(w,n))
 return {root,...p,w,e,d,f,s,state,doc,head,base}
}
test('Caso do anexo · 3 módulos, 24 arquivos, expanded vazio, triagem e 3 pareceres preservados',t=>{
 const {root,home,w,d,state,doc,check,head}=legado(t)
 const original=ler(state),handoff=ler(doc)
 const a=check()
 assert.equal(a.status,'REPARAVEL',JSON.stringify(a));assert.equal(a.arquivos,24)
 assert.deepEqual(a.revisao,{recebidos:3,pendentes:['verificacao'],corrigir:['seguranca']})
 assert.equal(a.leitura,true)
 assert.equal(JSON.stringify(a).includes('Observação privada'),false)
 assert(!fs.existsSync(join(home,'.agentic-factory')))
 const b=check('--fix')
 assert.equal(b.status,'REPARADO',JSON.stringify(b));assert.equal(b.preservados,24)
 assert.equal(git(w,'status','--porcelain'),'')
 assert.equal(git(w,'rev-parse','HEAD'),head)
 for(const p of pastas){
   assert(!fs.existsSync(join(w,p)))
   for(const n of arquivos)assert.equal(ler(join(b.backup,'arquivos',p,n)),'cache '+n)
   assert(fs.statSync(join(b.backup,'arquivos',p,'9.8.1/expanded/vazio')).isDirectory())
 }
 assert.equal(ler(join(b.backup,'estado.json')),original)
 assert.equal(ler(state),original);assert.equal(ler(doc),handoff)
 assert.equal(check('--fix').status,'LIMPO')
 assert.equal(check('--restore',b.recibo).status,'RESTAURADO')
 assert.equal(git(w,'status','--porcelain','--untracked-files=all').split('\n').length,24)
 assert.equal(ler(state),original)
 assert(!fs.existsSync(join(root,'.git','fabrica-afk.lock')))
 assert(!fs.existsSync(join(dirname(d),'s06-auto.lock')))
})
const cenarios=[
 ['expanded com arquivo desconhecido',x=>salvar(join(x.w,pastas[1],'9.8.1/expanded/anotacao.txt'),'privado')],
 ['arquivo extra ignorado',x=>salvar(join(x.w,pastas[2],'extra.ignorado'),'privado')],
 ['arquivo versionado modificado',x=>salvar(join(x.w,'entrada.py'),'alterado')],
 ['arquivo de cache no stage',x=>git(x.w,'add','--',pastas[0]+'/'+arquivos[0])],
 ['reserva de outro executor',x=>salvar(join(x.root,'.git','fabrica-afk.lock'),'outra')],
 ['reserva da sprint',x=>salvar(join(x.e,'s06-auto.lock'),'outra')],
 ['pausa solicitada',x=>salvar(join(x.d,'PAUSAR'),'parar')],
 ['operação Git pendente',x=>salvar(join(git(x.w,'rev-parse','--absolute-git-dir'),'index.lock'),'ocupado')],
 ['HEAD avançou',x=>git(x.w,'commit','--allow-empty','-qm','mudou')],
 ['branch diferente',x=>git(x.w,'switch','-q','-c','experimental')],
 ['parecer duplicado',x=>x.s.revisoes[1].conversa=x.s.revisoes[0].conversa],
 ['parecer de outra versão',x=>x.s.revisoes[0].sha=x.base],
 ['passagem alterada',x=>salvar(x.doc,'alterada')],
 ['verificação sem passagem após troca de sessão',x=>x.s.revisaoParalela.participantes.verificacao.trocas=1],
 ['decisão humana',x=>x.s.ocorrencia.tipo='BLOQUEIO'],
 ['fila crítica',x=>x.f.filaFisica.itens.push({estado:'CRITICA'})],
 ['sinal ativo sem trava',x=>salvar(join(x.d,'sinal.json'),{tarefa:'T06',etapa:'EM_CURSO'})],
 ['lote ainda aberto',x=>delete x.s.revisaoParalela.fimEm],
 ['cache com link físico',x=>{
   const p=join(x.w,pastas[0],arquivos[0]);fs.unlinkSync(p);fs.linkSync(x.doc,p)
 }]
]
for(const [caso,preparar] of cenarios)test('Preserva tudo · '+caso,t=>{
 const x=legado(t);preparar(x);salvar(x.state,x.f)
 const antes=ler(x.state)
 const r=x.check('--fix')
 assert.equal(r.status,'BLOQUEADO',JSON.stringify(r))
 assert.equal(ler(x.state),antes)
 for(const p of pastas)assert(fs.existsSync(join(x.w,p,arquivos[0])))
 if(caso==='reserva de outro executor')assert.equal(ler(join(x.root,'.git','fabrica-afk.lock')),'outra')
 assert(!fs.existsSync(join(x.home,'.agentic-factory')))
})
test('Outro repositório · Gradle 8, Python e TypeScript na mesma transação',t=>{
 const {root,check}=repositorio(t)
 cache(join(root,'outro app','biblioteca','.gradle'),'8.12')
 const b=Buffer.alloc(23);b[2]=13;b[3]=10
 salvar(join(root,'__pycache__','entrada.cpython-312.pyc'),b)
 salvar(join(root,'tsconfig.tsbuildinfo'),{fileInfos:[],fileNames:[],version:'5.2.1'})
 const a=check()
 assert.equal(a.arquivos,10)
 assert.deepEqual(a.grupos.map(x=>x.regra).sort(),['gradle','python','typescript'])
 assert.equal(check('--fix').status,'REPARADO')
 assert.equal(git(root,'status','--porcelain'),'')
})
test('Restauração nunca sobrescreve um cache recriado',t=>{
 const {root,check}=repositorio(t),p=join(root,'a','.gradle')
 cache(p)
 const b=check('--fix')
 cache(p)
 salvar(join(p,arquivos[0]),'nova versão')
 assert.equal(check('--restore',b.recibo).codigo,'DESTINO_OCUPADO')
 assert.equal(ler(join(p,arquivos[0])),'nova versão')
 assert.equal(ler(join(b.backup,'arquivos/a/.gradle',arquivos[0])),'cache '+arquivos[0])
})
test('Recibo alterado impede a devolução de dados',t=>{
 const {root,check}=repositorio(t)
 cache(join(root,'a','.gradle'))
 const b=check('--fix')
 salvar(join(b.backup,'arquivos/a/.gradle',arquivos[0]),'mudou')
 assert.equal(check('--restore',b.recibo).status,'BLOQUEADO')
 assert(!fs.existsSync(join(root,'a','.gradle')))
})
test('Regras não reconhecem caminhos reservados, travessia, código ou cache arbitrário',()=>{
 for(const p of ['../.gradle/9.8.1/gc.properties','.git/sub/.gradle/vcs-1/gc.properties','.factory/a/__pycache__/x.cpython-312.pyc','out/.gradle/9.8.1/expanded/main.kt','node_modules/x/a.tsbuildinfo','.env.tsbuildinfo','app/credentials.txt'])assert.equal(grupo(p),null,p)
})
test('AFK supervisionado repete uma única vez após recuperação comprovada',async()=>{
 const pronto={tipo:'nativa',status:'LIMPO',retomavel:true}
 let n=0
 const code=await supervisionar({primeiro:pronto,relatar(){},executar:()=>++n===1?1:0,
  diagnosticar:({fix})=>({...pronto,status:fix?'REPARADO':'REPARAVEL'})})
 assert.equal(code,0);assert.equal(n,2)
})
test('Sem reparo comprovado ou com triagem nova, AFK não se repete',async()=>{
 for(const prox of [{status:'BLOQUEADO'},{status:'LIMPO'},{status:'REPARAVEL',leitura:true}]){
  let execucoes=0
  const r={tipo:'v5',retomavel:true,status:'LIMPO'}
  assert.equal(await supervisionar({primeiro:r,relatar(){},executar:()=>{execucoes++;return 1},diagnosticar:()=>({...r,...prox})}),1)
  assert.equal(execucoes,1)
 }
})
test('CLI real, AFK de perfil genérico, cache removido antes do check e apenas uma execução',t=>{
 const {root,invoke,home}=repositorio(t)
 const p=join(root,'.gradle')
 cache(p)
 const ver=join(home,'verificador.mjs')
 salvar(ver,"import fs from 'node:fs';if(fs.existsSync('.gradle'))process.exit(11);fs.appendFileSync("+JSON.stringify(join(home,'contagem'))+",'A')")
 assert.equal(invoke(['init','--','node',ver]).status,0)
 const r=invoke(['afk','--doctor'])
 assert.equal(r.status,0,r.stdout+r.stderr)
 assert.equal(ler(join(home,'contagem')),'A')
})
test('Fila nativa · encontra a sprint, confere o inventário limpo e mantém a passagem',t=>{
 const {root,base,check}=repositorio(t)
 const pasta=join(root,'.factory/sprint-loja'),e=join(pasta,'execucao'),w=join(root,'.factory/wt/sloja-t19')
 git(root,'worktree','add','-q','-b','feat/sloja-t19',w,base)
 salvar(join(w,'novo.ts'),'export const novo=true')
 git(w,'add','.');git(w,'commit','-qm','nova candidata')
 const head=git(w,'rev-parse','HEAD'),estado=join(e,'estado.json'),controle=join(root,'.factory/handoff.controle.json')
 const atual={id:'T19',w,etapa:'REVISAR',rodada:2,base,branch:'feat/sloja-t19',sha:head,prazo:Date.now()+60000,
   inventario:hash(JSON.stringify([head,[]])),revisoes:{codigo:{base,sha:head,thread:randomUUID()}}}
 const f={id:'loja',status:'PAUSADA',versao:4,execucao:randomUUID(),raiz:root,spec:hash('Pedido'),plano:hash('{}'),atual}
 salvar(estado,f);salvar(join(e,'HANDOFF-SESSION.md'),'Contexto')
 salvar(join(pasta,'spec.md'),'Pedido');salvar(join(pasta,'plano.json'),'{}')
 salvar(join(root,'.factory/handoff.md'),'Passagem')
 salvar(controle,{id:'loja',versao:4,execucao:f.execucao,raiz:root,hash:hash('Passagem')})
 cache(join(w,'service/.gradle'),'8.10.2')
 const r=check('--fix')
 assert.equal(r.status,'REPARADO',JSON.stringify(r))
 assert.equal(r.tarefa,'T19');assert.equal(r.sprint,'loja')
 assert.equal(ler(estado),JSON.stringify(f));assert.equal(ler(join(root,'.factory/handoff.md')),'Passagem')
 assert.equal(git(w,'status','--porcelain'),'')
 salvar(join(root,'.factory/handoff.md'),'trocada')
 assert.equal(check('loja','--fix').status,'BLOQUEADO')
})
test('Perfil V5 em triagem · sem opção explícita a decisão continua bloqueada',t=>{
 const {root,td,invoke,check}=legado(t)
 const f=join(td,'controlador-de-teste.mjs')
 salvar(f,"// s06-auto.lock fabrica-afk.lock continuidade-04-22 afk Ubuntu-24.04\nif(process.argv[2]!=='status')process.exit(77)")
 assert.equal(invoke(['vincular',f]).status,0)
 const status=()=>JSON.parse(invoke(['status','--json']).stdout)
 assert.match(status().blocked,/decisão/)
 assert.equal(check('--fix').status,'REPARADO')
 assert.match(status().blocked,/decisão/)
 const r=invoke(['afk','--doctor'])
 assert.notEqual(r.status,0)
 assert.notEqual(r.status,77)
 assert.match(r.stderr,/Windows|V5.2.3/)
 assert.equal(git(root,'status','--porcelain'),'')
})
test('Falha de movimentação no segundo módulo devolve o primeiro sem perder dados',t=>{
 const {home,root,w,td,invoke}=legado(t)
 const patch=join(td,'interrupcao.cjs')
 salvar(patch,"const fs=require('fs'),fn=fs.renameSync;fs.renameSync=(a,b)=>{if(a.includes('lubbli-family'))throw Object.assign(Error('Sincronizando'),{code:'EBUSY'});return fn(a,b)}")
 const res=invoke(['doctor','--fix','--json'],{env:{...process.env,HOME:home,USERPROFILE:home,NODE_OPTIONS:'--require '+JSON.stringify(patch)}})
 const r=JSON.parse(res.stdout)
 assert.equal(r.codigo,'EBUSY',res.stdout+res.stderr)
 assert.equal(git(w,'status','--porcelain','-uall').split('\n').length,24)
 for(const n of pastas)for(const item of arquivos)assert.equal(ler(join(w,n,item)),'cache '+item)
 assert(!fs.existsSync(join(root,'.git','agentic-factory.lock')))
})
test('Uma reserva surgida após o diagnóstico impede a gravação',t=>{
 const {root,home,check}=repositorio(t)
 cache(join(root,'.gradle'))
 assert.equal(check().status,'REPARAVEL')
 const lock=join(root,'.git/agentic-factory.lock')
 salvar(lock,'ativo')
 assert.equal(check('--fix').codigo,'OCUPADO')
 assert.equal(ler(lock),'ativo');assert(!fs.existsSync(join(home,'.agentic-factory')))
})
test('Agente externo mantém arquivos ativos e faz o Doctor recusar o segundo controlador',t=>{
 const {root,invoke}=repositorio(t)
 const r=invoke(['init','--','node','--version'])
 assert.equal(r.status,0)
 salvar(join(root,'.git/fabrica-afk.lock'),'executor ativo')
 const afk=invoke(['afk','--doctor'])
 assert.equal(afk.status,2,afk.stdout+afk.stderr)
 assert.equal(ler(join(root,'.git/fabrica-afk.lock')),'executor ativo')
})
test('Assistente de console permite recuperar sem comandos',t=>{
 const {root,invoke}=repositorio(t)
 cache(join(root,'cache/.gradle'))
 const r=invoke(['assistente',root],{input:'R\n'})
 assert.match(r.stdout,/REPARADO/)
 assert.equal(git(root,'status','--porcelain'),'')
})
test('AFK de ponta a ponta · pausa, cache novo, recuperação e uma única retomada sem novo comando',t=>{
 const {root,invoke,home}=repositorio(t)
 const programa=join(home,'controle.mjs')
 const log=join(home,'rodadas')
 salvar(programa,`import fs from 'node:fs'
const log=${JSON.stringify(log)}
if(fs.existsSync(log)){
  if(fs.existsSync('loja de livros/.gradle'))process.exit(78)
  fs.appendFileSync(log,'B')
}else{
  fs.writeFileSync(log,'A')
  const cache=${cache.toString()}
  const arquivos=${JSON.stringify(arquivos)}
  const join=(...x)=>x.join('/')
  const dirname=x=>x.slice(0,x.lastIndexOf('/'))
  const salvar=${salvar.toString()}
  cache('loja de livros/.gradle')
  process.exit(1)
}`)
 const setup=invoke(['init','--json','--','node','--version'])
 const perfil=JSON.parse(setup.stdout).profile
 const p=JSON.parse(ler(perfil))
 salvar(join(root,'.factory','tarefa.json'),{stage:'ready',id:'pedidos'})
 Object.assign(p,{state:'.factory/tarefa.json',locks:['.factory/processo.lock'],resume:{stages:['ready'],argv:['node',programa]}})
 salvar(perfil,p)
 const r=invoke(['afk','--doctor'])
 assert.equal(r.status,0,r.stdout+r.stderr)
 assert.equal(ler(log),'AB')
 assert.equal(git(root,'status','--porcelain'),'')
 assert.match(r.stdout,/REPARADO/)
 assert.equal(fs.readdirSync(join(dirname(perfil),'runs')).length,2)
})
test('Dois Doctors simultâneos produzem um único backup',async t=>{
 const {root,home,env}=repositorio(t)
 cache(join(root,'site','.gradle'))
 const {spawn}=await import('node:child_process')
 const invocar=()=>new Promise((resolve,reject)=>{
   const p=spawn(process.execPath,[cli,'doctor','--fix','--json'],{cwd:root,env})
   let saida=''
   p.stdout.on('data',v=>saida+=v)
   p.on('error',reject);p.on('close',()=>{try{resolve(JSON.parse(saida))}catch(e){reject(e)}})
 })
 const r=await Promise.all([invocar(),invocar()])
 assert.equal(r.filter(x=>x.status==='REPARADO').length,1,JSON.stringify(r))
 const dir=join(home,'.agentic-factory/projects')
 assert.equal(fs.readdirSync(join(dir,fs.readdirSync(dir)[0],'doctor')).length,1)
 assert(!fs.existsSync(join(root,'.git/agentic-factory.lock')))
})

function passagemDaPausa(x,linha){
 const base=ler(x.doc).split('- Próximo passo')[0]
 const conteudo=base+'- Próximo passo '+linha+'\r\n'
 x.s.passagens.coordenacao.digest=hash(conteudo)
 salvar(x.doc,conteudo);salvar(join(x.e,'HANDOFF-SESSION.md'),'histórico\n'+conteudo)
 salvar(x.state,x.f)
}
test('Triagem de leitura usa a identidade do revisor e aceita acentuação, espaços e pontuação diferentes',t=>{
 const x=legado(t)
 passagemDaPausa(x,'Revisao  incompleta — verificação: LEITURA DA PASSAGEM NAO CONFIRMADA. Confira os arquivos locais antes de retomar.')
 const r=x.check()
 assert.equal(r.recuperacao,'LEITURA_REVISAO');assert.equal(r.arquivos,24)
 assert.deepEqual(r.revisao.corrigir,['seguranca'])
 const anterior=ler(x.state)
 assert.equal(x.check('--fix').status,'REPARADO');assert.equal(ler(x.state),anterior)
})
test('Triagem desconhecida mantém A em modo observador, fornece a causa e não delega',t=>{
 const x=legado(t)
 passagemDaPausa(x,'Revisão incompleta · verificacao · dados de outra candidata.')
 const r=x.check()
 assert.equal(r.codigo,'TRIAGEM_REVISAO')
 const antes=ler(x.state)
 const proc=x.invoke(['assistente',x.root],{input:'A\n'})
 assert.equal(proc.status,2,proc.stderr)
 assert.match(proc.stdout,/A   Abrir painel/)
 assert.match(proc.stdout,/INTERVENCAO/);assert.match(proc.stdout,/3\/4/)
 assert.equal(ler(x.state),antes);assert.equal(git(x.w,'status','--porcelain','-uall').split('\n').length,24)
})
test('Distingue sinal, papel, versão e decisão explícita mesmo com texto reconhecido',t=>{
 const x=legado(t)
 passagemDaPausa(x,'Revisão incompleta · limpeza · Leitura da passagem não confirmada.')
 assert.equal(x.check().codigo,'TRIAGEM_REVISAO')
 passagemDaPausa(x,'Revisão incompleta · verificacao · Leitura da passagem não confirmada. Não retomar.')
 assert.equal(x.check().codigo,'TRIAGEM_REVISAO')
 x.s.ocorrencia.sha=x.base;salvar(x.state,x.f);assert.equal(x.check().codigo,'VERSAO_V5')
 x.s.ocorrencia.sha=x.head;x.s.ocorrencia.tipo='BLOQUEIO'
 passagemDaPausa(x,'Revisão incompleta · verificacao · Leitura da passagem não confirmada.')
 assert.equal(x.check('--fix').codigo,'DECISAO_V5')
 x.s.ocorrencia.tipo='TRIAGEM';salvar(x.state,x.f)
 fs.unlinkSync(join(x.d,'sinal.json'))
 assert.equal(x.check().codigo,'PARTICIPANTE_V5')
})
test('Serviço Codex interrompido só habilita a repetição quando o revisor pendente registrou a falha',t=>{
 const x=legado(t)
 x.s.ocorrencia={tipo:'INFRAESTRUTURA',origem:'CODEX',sha:x.head}
 salvar(x.state,x.f);assert.equal(x.check().recuperacao,undefined)
 x.s.revisaoParalela.participantes.verificacao.estado='INFRAESTRUTURA';salvar(x.state,x.f)
 assert.equal(x.check().recuperacao,'SERVICO_REVISAO')
})
test('Um perfil privado pode autorizar preparo apenas para código de saída específico e com contraprova',t=>{
 const {invoke,home,root}=repositorio(t)
 const marker=join(home,'sinal'),programa=join(home,'preparo.mjs')
 salvar(programa,"import fs from 'node:fs'; const p="+JSON.stringify(marker)+";if(process.argv[2]==='fix')fs.writeFileSync(p,'OK');else if(!fs.existsSync(p))process.exit(75);else fs.appendFileSync(p,'!')")
 const perfil=JSON.parse(invoke(['init','--json','--','node',programa]).stdout).profile,p=json(perfil)
 function json(path){return JSON.parse(ler(path))}
 p.checks[0].prepare={argv:['node',programa,'fix'],onExit:[75]};salvar(perfil,p)
 assert.notEqual(invoke(['afk','--doctor']).status,0);assert.ok(!fs.existsSync(marker))
 p.checks[0].prepare.automatic=true;salvar(perfil,p)
 const res=invoke(['afk','--doctor'])
 assert.equal(res.status,0,res.stderr);assert.equal(ler(marker),'OK!');assert.equal(git(root,'status','--porcelain'),'')
})

// O controlador usa PAUSADO quando o lote termina durante uma interrupção.
// Reproduz o formato das passagens nativas, inclusive a instrução anterior.
function pausaDeLeitura(t){
 const x=legado(t),s=x.s,l=s.revisaoParalela
 const hora=new Date().toISOString()
 s.ocorrencia={tipo:'BLOQUEIO',origem:'REVISAO',sha:x.head,quando:hora}
 Object.assign(l.participantes.verificacao,{estado:'PAUSADO',fimEm:hora})
 for(const v of s.revisoes)l.participantes[v.papel]={estado:v.resultado,fimEm:hora}
 s.proxima='Conferir os quatro pareceres da candidata.'
 const chave=s.passagens.coordenacao.chave
 const md=['## '+hora+' · T06 · REVISAR · coordenacao','- Leitura '+chave,
  '- Origem controlador · PAUSA · uso indisponível',
  '- Fluxo FLUXO-S06-T04-T22.md · registro execucao/T06.md · rodada 1',
  '- Branch feat/s06-t06 · worktree .factory/wt/s06-t06 · base '+x.base,
  '- HEAD '+x.head+' · alterações pendentes 24 arquivos, consultar git status',
  '- SHA revisado ou candidato '+x.head+' · PR a conferir',
  '- Integração pendente · pareceres recebidos 3 · provas locais',
  '- Próximo passo Revisão incompleta · verificacao · Leitura da passagem não confirmada. Confira os arquivos locais antes de retomar. · '+s.proxima,
  '- Conferir ações com efeito incerto antes de repetir. Nenhuma autorização expirada é renovada.',''].join('\n')
 const gravar=(doc=md)=>{
   s.passagens.coordenacao.digest=hash(doc)
   salvar(x.doc,doc);salvar(join(x.e,'HANDOFF-SESSION.md'),'passagem antiga\n'+doc);salvar(x.state,x.f)
 }
 gravar()
 return {...x,gravar,md}
}

test('V5 pausada · BLOQUEIO + REVISAO + PAUSADO permite oferecer A para uma releitura, sem disparar por CLI',t=>{
 const x=pausaDeLeitura(t),antes=ler(x.state)
 const r=x.check()
 assert.equal(r.codigo,'RELEITURA_V5',JSON.stringify(r))
 assert.equal(r.status,'BLOQUEADO');assert.equal(r.retomavel,false)
 assert.equal(r.arquivos,24)
 assert.deepEqual(r.revisao,{recebidos:3,pendentes:['verificacao'],corrigir:['seguranca']})
 assert.equal(x.check('--fix').codigo,'RELEITURA_V5')
 for(const args of [['afk','--doctor'],['assistente',x.root]]){
   const p=x.invoke(args,{input:'A\n'})
   assert.equal(p.status,2,p.stdout)
   assert.match(p.stdout,/RELEITURA_V5/)
   assert.doesNotMatch(p.stdout,/Iniciando o controlador/)
 }
 assert.equal(ler(x.state),antes)
 assert.equal(ler(x.doc),x.md)
 assert.equal(git(x.w,'status','--porcelain','-uall').split('\n').length,24)
 assert.ok(!fs.existsSync(join(x.home,'.agentic-factory')))
})

test('V5 pausada · decisão, impedimento diferente, SHA, rodada ou pausa manual nunca recebem a exceção',t=>{
 const x=pausaDeLeitura(t)
 const negar=()=>{
   const r=x.check('--fix')
   assert.equal(r.status,'BLOQUEADO',JSON.stringify(r));assert.notEqual(r.codigo,'RELEITURA_V5')
 }
 for(const [a,b] of [['verificacao · Leitura','limpeza · Leitura'],['rodada 1','rodada 2'],
  ['Leitura da passagem não confirmada.','Aprovação do responsável pendente.'],
  [' · PAUSA · ',' · aguarda decisão · '],['. Confira os arquivos','. Não retomar. Confira os arquivos'],
  ['antes de retomar.','antes de retomar. · codigo · BLOCKED'],['- Próximo passo','- Próximo passo pedir confirmação\n- Próximo passo']]){
   x.gravar(x.md.replace(a,b));negar()
 }
 x.s.pausaManual=true;x.gravar();negar();delete x.s.pausaManual
 x.s.ocorrencia.requerHumano=true;x.gravar();negar();delete x.s.ocorrencia.requerHumano
 x.s.ocorrencia.sha=x.base;x.gravar();negar();x.s.ocorrencia.sha=x.head
 x.s.revisaoParalela.participantes.verificacao.estado='BLOQUEADO';x.gravar();negar()
 x.s.revisaoParalela.participantes.verificacao.estado='PAUSADO';x.gravar()
 salvar(join(x.d,'PAUSAR'),'aguardar');negar()
 assert.equal(git(x.w,'status','--porcelain','-uall').split('\n').length,24)
})

test('V5 pausada · recibo associado à escolha, movimentação reversível e mesmas decisões na entrega',async t=>{
 const x=pausaDeLeitura(t)
 const mod=new URL('../lib/doctor/index.mjs',import.meta.url).href
 const consultar=(fn,args)=>{
   const code="import {doctor,validarEntrega} from "+JSON.stringify(mod)+";const a=JSON.parse(process.argv[1]);console.log(JSON.stringify(await "+fn+"(...a)))"
   return JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',code,JSON.stringify(args)],{cwd:x.root,env:x.env,encoding:'utf8',stdio:['ignore','pipe','pipe']}))
 }
 const doctor=op=>consultar('doctor',[op])
 const validarEntrega=(cwd,r)=>consultar('validarEntrega',[cwd,r])
 const r=await doctor({cwd:x.root})
 assert.equal(r.codigo,'RELEITURA_V5')
 const arquivos=[x.state,x.doc,join(x.e,'HANDOFF-SESSION.md'),join(x.e,'fila.csv')],antes=arquivos.map(ler)
 const confirmar=async op=>doctor({cwd:x.root,confirmacaoPausa:r.checkpoint,...op})
 const liberado=await confirmar({esperado:r.snapshot})
 assert.equal(liberado.status,'REPARAVEL')
 assert.throws(()=>validarEntrega(x.root,r))
 const pos=await confirmar({fix:true,esperado:r.snapshot})
 assert.equal(pos.status,'REPARADO',JSON.stringify(pos));assert.equal(pos.preservados,24)
 assert.deepEqual(arquivos.map(ler),antes)
 assert.equal(ler(join(pos.backup,'estado.json')),antes[0])
 assert.equal(git(x.w,'status','--porcelain'), '')
 assert.throws(()=>validarEntrega(x.root,pos))
 const v=validarEntrega(x.root,{...pos,confirmacaoPausa:r.checkpoint})
 assert.equal(v.pausaLeitura,true)
 assert.equal(v.revisao.recebidos,3);assert.deepEqual(v.revisao.corrigir,['seguranca'])
 x.s.ocorrencia.quando='2026-12-30T20:00:00.000Z';x.gravar()
 assert.equal((await confirmar({})).status,'BLOQUEADO')
 assert.throws(()=>validarEntrega(x.root,{...pos,confirmacaoPausa:r.checkpoint}))
})

test('V5 pausada · status da mesma tarefa, candidata, revisão e comando, com as duas formas conhecidas',async()=>{
 const {confirmarStatusPausaV5}=await import('../compat/pausa-v5.mjs')
 const r={tarefa:'T06',etapa:'REVISAR',rodada:1,head:'a'.repeat(40),revisao:{recebidos:3,pendentes:['verificacao']}}
 const acao='Após conferir o trabalho salvo e resolver eventuais bloqueios · afk Ubuntu-24.04'
 const log=['T06 · REVISAR · rodada 1/3','Reservas · sprint livre · Git livre','Ocorrência · BLOQUEIO · REVISAO',
 '3/4 pareceres salvos · '+r.head.slice(0,12),'  verificacao · PAUSADO · 180 s','Sem reserva do controlador.',
 'Fila física · ADIADA V01, V03',acao].join('\r\n')
 const conferir=txt=>confirmarStatusPausaV5(txt,r)
 assert.doesNotThrow(()=>conferir(log))
 assert.doesNotThrow(()=>conferir(log.replace(acao,'Próxima ação · afk Ubuntu-24.04')))
 for(const [a,b] of [['T06','T07'],['3/4','2/4'],['aaaa','bbba'],['Git livre','Git presente'],
 ['Sem reserva','Com reserva'],['PAUSADO','EM_ANALISE'],['verificacao','seguranca'],['24.04','24.04 --outra-opcao'],
 [acao,'Aguardar decisão'],[acao,acao+'\nPAUSAR'],[acao,acao+'\n'+acao]]){
   assert.throws(()=>conferir(log.replace(a,b)),/status da V5/)
 }
})

test('V5 pausada · H mostra apenas a linha local da passagem conferida e oculta endereços',async t=>{
 const x=pausaDeLeitura(t)
 const {passoLocalV5}=await import('../compat/doctor-v5.mjs')
 assert.match(passoLocalV5(x.root),/^Revisão incompleta/)
 x.gravar(x.md.replace('Leitura da passagem','https://exemplo.test/#privado contato@exemplo.test Leitura da passagem'))
 assert.doesNotMatch(passoLocalV5(x.root),/exemplo|privado|^##|Leitura [a-f0-9-]{36}/)
 salvar(x.doc,x.md)
 assert.throws(()=>passoLocalV5(x.root),/diverge/)
})

test('V5 pausada · recolher os caches não dá direito a uma segunda tentativa do mesmo checkpoint',t=>{
 const x=pausaDeLeitura(t),r=x.check()
 const mod=new URL('../lib/doctor/recuperacao.mjs',import.meta.url).href
 const script='import {reservarEvento} from '+JSON.stringify(mod)+';const [r,t]=JSON.parse(process.argv[1]);reservarEvento(r,t)("teste")'
 const tentar=(s,tipos)=>spawnSync(process.execPath,['--input-type=module','-e',script,JSON.stringify([s,tipos])],
    {cwd:x.root,env:x.env,encoding:'utf8'})
 const antes=tentar(r,['LEITURA_REVISAO','CACHE'])
 assert.equal(antes.status,0,antes.stderr)
 const deNovo=tentar({...r,snapshot:'outro'},['LEITURA_REVISAO'])
 assert.notEqual(deNovo.status,0);assert.match(deNovo.stderr,/mesmo checkpoint/)
})

function pausaSolicitada(t){
 const x=pausaDeLeitura(t)
 const pedido='Pausa solicitada. Para continuar, execute novamente o mesmo comando quando a pausa estiver encerrada.'
 x.s.proxima='Controlador convocar quatro revisões independentes, somente leitura, sobre a base e o SHA informados.'
 const passo=pedido+' · '+x.s.proxima
 const md=x.md.replace(/^- Próximo passo .*$/m,'- Próximo passo '+passo)
 const gravar=(doc=md)=>x.gravar(doc)
 gravar()
 return {...x,passo,md,gravar}
}
test('Pausa solicitada · H corresponde à coordenação, só uma escolha interativa pode devolver o lote',async t=>{
 const x=pausaSolicitada(t),antes=ler(x.state)
 const {passoLocalV5}=await import('../compat/doctor-v5.mjs')
 assert.equal(passoLocalV5(x.root),x.passo)
 const r=x.check()
 assert.equal(r.codigo,'RETOMAR_V5')
 assert.equal(r.status,'BLOQUEADO')
 assert.equal(r.retomavel,false)
 assert.equal(r.pausaSolicitada,true)
 assert.equal(r.leitura,false)
 assert.ok(!r.pausaLeitura)
 assert.equal(r.arquivos,24)
 assert.deepEqual(r.revisao,{recebidos:3,pendentes:['verificacao'],corrigir:['seguranca']})
 assert.equal(x.check('--fix').codigo,'RETOMAR_V5')
 for(const args of [['afk','--doctor'],['assistente',x.root]]){
   const p=x.invoke(args,{input:'A\n'})
   assert.equal(p.status,2,p.stdout)
   assert.match(p.stdout,/RETOMAR_V5/)
   assert.doesNotMatch(p.stdout,/Iniciando o controlador|RELEITURA_V5/)
 }
 assert.equal(ler(x.state),antes)
 assert.equal(ler(x.doc),x.md)
 assert.equal(git(x.w,'status','--porcelain','-uall').split('\n').length,24)
 assert.ok(!fs.existsSync(join(x.home,'.agentic-factory')))
})
test('Pausa solicitada · decisões, documentos divergentes ou PAUSAR prevalecem sobre o texto',t=>{
 const x=pausaSolicitada(t)
 const impedir=(codigo)=>{
   const r=x.check('--fix')
   assert.equal(r.status,'BLOQUEADO',JSON.stringify(r))
   assert.notEqual(r.codigo,'RETOMAR_V5')
   assert.notEqual(r.codigo,'RELEITURA_V5')
   if(codigo)assert.equal(r.codigo,codigo)
 }
 for(const [a,b] of [['Pausa solicitada.','Pausa solicitada. Aguardar aprovação humana.'],
 ['o mesmo comando','outro comando'],['somente leitura','com escrita'],['rodada 1','rodada 2'],
 ['- Próximo passo','- Próximo passo Suspender\n- Próximo passo'],[x.s.proxima,x.s.proxima+' Não retomar.'],
 ['- HEAD '+x.head,'- HEAD '+x.base]]){
   x.gravar(x.md.replace(a,b));impedir()
 }
 const proxima=x.s.proxima
 x.s.proxima='Aguardar decisão humana.';x.gravar();impedir();x.s.proxima=proxima
 for(const [o,chave] of [[x.s,'pausaManual'],[x.s,'aguardaDecisao'],[x.s.ocorrencia,'requerHumano'],
   [x.s.revisaoParalela.participantes.verificacao,'requerHumano']]){
   o[chave]=true;x.gravar();impedir();delete o[chave]
 }
 x.gravar()
 salvar(x.doc,x.md+'\n');impedir();x.gravar()
 for(const p of [join(x.d,'PAUSAR'),join(x.e,'PAUSAR'),join(x.root,'.factory','PAUSAR'),
  join(x.e,'s06-auto.lock'),join(x.root,'.git','fabrica-afk.lock'),join(x.root,'.git','agentic-factory.lock')]){
   salvar(p,'ativa');impedir(p.endsWith('PAUSAR')?'PAUSA_MANUAL':'OCUPADO')
   assert.equal(ler(p),'ativa');fs.unlinkSync(p)
 }
 assert.equal(git(x.w,'status','--porcelain','-uall').split('\n').length,24)
})
test('Pausa solicitada · escolha vale para uma única candidata e preserva os três pareceres e o CORRIGIR',async t=>{
 const x=pausaSolicitada(t)
 const mod=new URL('../lib/doctor/index.mjs',import.meta.url).href
 const chamar=(fn,...args)=>{
   const code="import {doctor,validarEntrega} from "+JSON.stringify(mod)+";const a=JSON.parse(process.argv[1]);console.log(JSON.stringify(await "+fn+"(...a)))"
   return JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',code,JSON.stringify(args)],{cwd:x.root,env:x.env,encoding:'utf8',stdio:['ignore','pipe','pipe']}))
 }
 const r=x.check()
 const docs=[x.state,x.doc,join(x.e,'HANDOFF-SESSION.md'),join(x.e,'fila.csv')],antes=docs.map(ler)
 const op={esperado:r.snapshot,fix:true,confirmacaoPausa:r.checkpoint}
 assert.equal(chamar('doctor',{...op,confirmacaoPausa:'incorreto'}).status,'BLOQUEADO')
 const pos=chamar('doctor',op)
 assert.equal(pos.status,'REPARADO')
 assert.equal(pos.preservados,24)
 assert.deepEqual(docs.map(ler),antes)
 assert.equal(ler(join(pos.backup,'estado.json')),antes[0])
 assert.equal(git(x.w,'status','--porcelain'),'')
 const entrega={...pos,confirmacaoPausa:r.checkpoint}
 assert.throws(()=>chamar('validarEntrega',x.root,pos))
 assert.throws(()=>chamar('validarEntrega',x.root,{...entrega,pausaSolicitada:false,pausaLeitura:true}))
 const v=chamar('validarEntrega',x.root,entrega)
 assert.equal(v.pausaSolicitada,true)
 assert.deepEqual(v.revisao,{recebidos:3,pendentes:['verificacao'],corrigir:['seguranca']})
 salvar(join(x.d,'PAUSAR'),'parar')
 assert.throws(()=>chamar('validarEntrega',x.root,entrega))
 fs.unlinkSync(join(x.d,'PAUSAR'))
 x.s.ocorrencia.quando='2026-12-29T16:00:00.000Z';x.gravar()
 assert.equal(chamar('doctor',{confirmacaoPausa:r.checkpoint}).status,'BLOQUEADO')
 assert.throws(()=>chamar('validarEntrega',x.root,entrega))
})

test('Pausa solicitada · mesmo um segundo checkpoint elegível exige outra escolha',async()=>{
 const base={tipo:'v5',sprint:'06',etapa:'REVISAR',tarefa:'T06',rodada:1,head:'f'.repeat(40),checkpoint:'primeiro',
  status:'LIMPO',snapshot:'igual',pausaSolicitada:true,retomavel:true,recuperacao:'RETOMADA_SOLICITADA',
  revisao:{recebidos:3,pendentes:['verificacao'],corrigir:['seguranca']}}
 let chamadas=0,ultimo
 const segundo={...base,checkpoint:'outro',tarefa:'T07'}
 const code=await supervisionar({primeiro:base,executar(){chamadas++;return 1},diagnosticar:()=>segundo,relatar:x=>{ultimo=x}})
 assert.equal(code,1);assert.equal(chamadas,1);assert.equal(ultimo,segundo)
 const {causas}=await import('../lib/doctor/recuperacao.mjs')
 const {proxima}=await import('../lib/doctor/memoria.mjs')
 assert.deepEqual(causas({...base,retomavel:false,status:'BLOQUEADO'}),[])
 const tipos=causas(base)
 assert.deepEqual(tipos,['RETOMADA_SOLICITADA'])
 const historico=[proxima(base,tipos,[])]
 assert.throws(()=>proxima({...base,snapshot:'outro'},tipos,historico),/esgotadas/)
 assert.equal(proxima({...base,checkpoint:'novo'},tipos,historico).numero,1)
})
test('Pausa solicitada · status contraditório bloqueia a entrega antes de mover os caches',async()=>{
 const {confirmarStatusPausaV5}=await import('../compat/pausa-v5.mjs')
 const r={tarefa:'T06',etapa:'REVISAR',rodada:1,pausaSolicitada:true,head:'a'.repeat(40),
  revisao:{recebidos:3,pendentes:['verificacao'],corrigir:['seguranca']}}
 const log=['T06 · REVISAR · rodada 1/3','Reservas · sprint livre · Git livre','Ocorrência · BLOQUEIO · REVISAO',
 '3/4 pareceres salvos · '+r.head.slice(0,12),'  verificacao · PAUSADO · 180 s · contexto 58.1%',
 '  codigo · APROVADO · 130 s','  seguranca · CORRIGIR · 150 s','  limpeza · APROVADO · 100 s',
 'Sem reserva do controlador.','Fila física · ADIADA V01, V03','Após conferir o trabalho salvo e resolver eventuais bloqueios · afk Ubuntu-24.04'].join('\r\n')
 const conferir=txt=>confirmarStatusPausaV5(txt,r)
 assert.doesNotThrow(()=>conferir(log))
 for(const conflito of ['PAUSAR está presente.','Reservas · sprint presente · Git livre','Ocorrência · BLOQUEIO · PRODUTO',
   'T07 · CONSTRUIR · rodada 0/3','verificacao · EM_ANALISE','2/4 pareceres salvos · '+r.head.slice(0,12),
   'Aguardar decisão humana.','Não retomar.']){
   assert.throws(()=>conferir(conflito+'\n'+log),/status da V5/,conflito)
 }
 assert.throws(()=>conferir(log.replace('CORRIGIR','APROVADO')),/pareceres salvos ou do revisor pausado/)
 assert.throws(()=>conferir(log.replace('Git livre','Git presente')),/sprint, o Git e o controlador/)
 assert.throws(()=>conferir(log.replace('3/4','2/4')),/três pareceres para o SHA/)
 assert.throws(()=>conferir(log.replace('Ubuntu-24.04','Ubuntu-22.04')),/retomada por AFK/)
 assert.throws(()=>conferir(log.replace('rodada 1','rodada 2')),/cartão, da etapa ou da rodada/)
})

const memoriaURL=new URL('../lib/doctor/memoria.mjs',import.meta.url).href
function lancarEmTeste(x,script,...args){
 const p=spawnSync(process.execPath,['--input-type=module','-e',script,...args],{cwd:x.root,env:x.env,encoding:'utf8'})
 assert.equal(p.status,0,p.stderr+' '+p.stdout)
 return JSON.parse(p.stdout)
}
function loteRepetido(t,{falta='limpeza',semFim=false,semExecutar=false}={}){
 const x=pausaDeLeitura(t),{s,head,doc,state,e,d}=x
 for(const nome of pastas)fs.rmSync(join(x.w,nome),{recursive:true})
 const l=s.revisaoParalela
 s.rodada=l.rodada=2
 s.ocorrencia.tipo='TRIAGEM'
 s.revisoes=['verificacao','codigo','seguranca','limpeza'].filter(k=>k!==falta).map(papel=>({
   papel,conversa:randomUUID(),base:s.base,sha:head,provasLocais:'OK',resultado:['verificacao','codigo'].includes(papel)?'CORRIGIR':'APROVADO',resumo:'Privado '+papel}))
 const inicio=Date.now()-300000
 function pausa(i){
   const tempo=deslocamento=>new Date(inicio+i*60000+deslocamento).toISOString()
   const chave=i?randomUUID():s.passagens.coordenacao.chave
   const md=x.md.replace(s.passagens.coordenacao.chave,chave).replace('rodada 1','rodada 2')
     .replace('verificacao · Leitura',falta+' · Leitura').replace('24 arquivos, consultar git status','nenhuma identificada')
   s.passagens.coordenacao={chave,digest:hash(md)}
   s.ocorrencia.quando=tempo(3001)
   l.inicioEm=tempo(0);l.fimEm=tempo(3000)
   l.participantes=Object.fromEntries(s.revisoes.map(v=>[v.papel,{estado:v.resultado,fimEm:tempo(-10000)}]))
   l.participantes[falta]={estado:'BLOQUEADO',trocas:0,inicioEm:tempo(50),fimEm:tempo(2999)}
   salvar(join(d,chave+'.md'),md)
   salvar(join(e,'HANDOFF-SESSION.md'),(i?ler(join(e,'HANDOFF-SESSION.md')):'início')+'\n'+md)
   salvar(state,x.f)
 }
 pausa(0)
 const anterior=x.check()
 assert.equal(anterior.recuperacao,'LEITURA_REVISAO')
 const recibo=lancarEmTeste(x,`import {reservarEvento,historico} from '${memoriaURL}'
    const fim=reservarEvento(JSON.parse(process.argv[1]),['LEITURA_REVISAO'])
    if(!${semFim})fim('PAUSA')
    console.log(JSON.stringify(historico()[0]))`,JSON.stringify(anterior))
 if(!semExecutar)pausa(1)
 return {...x,recibo,pausa,falta}
}
test('Circuito antigo → diagnóstico de leitura exclusiva e apenas a revisão faltante',async t=>{
 const x=loteRepetido(t),antes=ler(x.state)
 const r=x.check()
 assert.equal(r.recuperacao,'RECIBO_REVISAO',JSON.stringify(r))
 assert.deepEqual(r.revisao,{recebidos:3,pendentes:['limpeza'],corrigir:['verificacao','codigo']})
 assert.equal(r.exclusiva.papel,'limpeza')
 assert.equal(r.exclusiva.comPassagem,false)
 assert.ok(!JSON.stringify(r).includes('Privado'))
 assert.equal(ler(x.state),antes)
})

test('A consulta oficial precisa confirmar quem falta, quem pediu correção e a reserva livre',async()=>{
 const {confirmarStatusPausaV5}=await import('../compat/pausa-v5.mjs')
 const r={tarefa:'T18',etapa:'REVISAR',rodada:2,head:'b'.repeat(40),recuperacao:'RECIBO_REVISAO',
   revisao:{recebidos:3,pendentes:['codigo'],corrigir:['verificacao','limpeza']}}
 const log=['T18 · REVISAR · rodada 2/3','Reservas · sprint livre · Git livre','Ocorrência · TRIAGEM · REVISAO',
   '3/4 pareceres salvos · '+r.head.slice(0,12),'verificacao · CORRIGIR','codigo · BLOQUEADO · 2 s','limpeza · CORRIGIR',
   'seguranca · APROVADO','Sem reserva do controlador.','Após conferir o trabalho salvo e resolver eventuais bloqueios · afk Ubuntu-24.04'].join('\r\n')
 const conferir=txt=>confirmarStatusPausaV5(txt,r)
 assert.doesNotThrow(()=>conferir(log))
 for(const [a,b] of [['T18','T19'],['TRIAGEM','BLOQUEIO'],['codigo','limpeza'],['BLOQUEADO','PAUSADO'],['Git livre','Git presente'],
   ['CORRIGIR','APROVADO'],['seguranca · APROVADO',''],['3/4','4/4'],['bb','aa'],['Sem reserva','Com reserva']]){
   assert.throws(()=>conferir(log.replace(a,b)),/status da V5/)
 }
})

const doctorURL=new URL('../lib/doctor/index.mjs',import.meta.url).href
const supervisorURL=new URL('../lib/doctor/recuperacao.mjs',import.meta.url).href
test('O histórico persiste entre partidas e até uma terceira pausa não ganha outro orçamento',t=>{
 const x=loteRepetido(t,{falta:'seguranca'})
 const antes=ler(x.state)
 const teste=`import {doctor,validarEntrega} from '${doctorURL}'
 import {historico,reservarEvento} from '${memoriaURL}'
 import {supervisionar} from '${supervisorURL}'
 const chamados=[]
 let fim
 await supervisionar({historico,registrar:reservarEvento,preparar:()=>{},relatar:r=>fim=r,
   executar:r=>{validarEntrega(process.cwd(),r);chamados.push(r.exclusiva.papel);return 1}})
 console.log(JSON.stringify({chamados,fim,tipos:historico().map(x=>x.tipos)}))`
 const a=lancarEmTeste(x,teste)
 assert.deepEqual(a.chamados,['seguranca'])
 assert.equal(a.fim.codigo,'CIRCUITO_ABERTO')
 assert.deepEqual(a.tipos,[['LEITURA_REVISAO'],['RECIBO_REVISAO']])
 assert.equal(ler(x.state),antes)
 assert.deepEqual(lancarEmTeste(x,teste).chamados,[])
 x.pausa(2)
 assert.deepEqual(lancarEmTeste(x,teste).chamados,[])
})
test('Na mesma supervisão, releitura comum falha e a sessão exclusiva é acionada só uma vez',t=>{
 const x=loteRepetido(t)
 const backup=join(x.home,'.agentic-factory/projects',fs.readdirSync(join(x.home,'.agentic-factory/projects'))[0],'incidentes',x.recibo.id+'.estado.json')
 // Fixture com dois checkpoints de uma execução do controlador, sem histórico no novo perfil.
 const retorno=ler(x.state),passagem=ler(join(x.e,'HANDOFF-SESSION.md'))
 salvar(x.state,ler(backup))
 salvar(join(x.e,'HANDOFF-SESSION.md'),'início\n'+ler(x.doc))
 const home=join(x.td,'segundo');fs.mkdirSync(home)
 const y={...x,env:{...x.env,HOME:home,USERPROFILE:home}}
 const res=lancarEmTeste(y,`import {supervisionar} from '${supervisorURL}'
 import {historico,reservarEvento} from '${memoriaURL}'
 import fs from 'node:fs'
 const chamados=[]
 const code=await supervisionar({historico,registrar:reservarEvento,preparar:()=>{},relatar:()=>{},executar:r=>{
   chamados.push(r.recuperacao)
   if(chamados.length===1){
    fs.writeFileSync(process.argv[1],process.argv[2])
    fs.writeFileSync(process.argv[3],process.argv[4])
    return 1
   }
   return 0
 }})
 console.log(JSON.stringify({code,chamados}))`,x.state,retorno,join(x.e,'HANDOFF-SESSION.md'),passagem)
 assert.deepEqual(res,{code:0,chamados:['LEITURA_REVISAO','RECIBO_REVISAO']})
})

function perfilRevisor(t,{ausente=false,semProva=false}={}){
 const x=repositorio(t),{root,home,base,invoke}=x
 salvar(join(root,'entrada.py'),'print(2)\n')
 git(root,'add','.');git(root,'commit','-qm','outra candidata')
 const sha=git(root,'rev-parse','HEAD'),estado=join(root,'.factory','caso.json'),contador=join(home,'chamados')
 const a=invoke(['init','--','node','--version'])
 assert.equal(a.status,0,a.stderr)
 const perfil=join(home,'.agentic-factory/projects',fs.readdirSync(join(home,'.agentic-factory/projects'))[0],'project.json')
 const bloqueado=['node','-e','process.exit(42)']
 const revisor=join(home,'revisar.mjs')
 const rr={status:'READ_RECEIPT_MISSING',pending:'journey',handoff:null,saved:{
   mobile:{base,sha,round:4,session:'s1',result:'CHANGES_REQUESTED'},
   dados:{base,sha,round:4,session:'s2',result:'APPROVED'}}}
 const f={id:'feature-870',stage:'review',base,sha,proofsSha:sha,branch:'main',round:4,reviewRecovery:rr}
 salvar(estado,f)
 salvar(revisor,`import fs from 'node:fs'
 const p='.factory/caso.json',s=JSON.parse(fs.readFileSync(p)),r=s.reviewRecovery
 fs.appendFileSync(${JSON.stringify(contador)},process.argv[2])
 if(${semProva})process.exit(0)
 r.saved.journey={base:s.base,sha:s.sha,round:s.round,session:'s3',result:'APPROVED'}
 r.status='COMPLETE';r.pending=null
 fs.writeFileSync(p,JSON.stringify(s))`)
 const perfilAtual=JSON.parse(ler(perfil))
 salvar(perfil,{...perfilAtual,state:'.factory/caso.json',locks:['.factory/projeto.lock'],
   resume:{stages:['review'],argv:bloqueado},
   reviewRoles:ausente?undefined:{dados:bloqueado,mobile:bloqueado,journey:['node',revisor,'journey']}})
 return {...x,perfil,estado,f,contador,rodar:()=>invoke(['afk','--doctor','--sem-painel'])}
}
test('Perfil externo · três papéis, um comando cadastrado para o ausente e recibo novo',t=>{
 const x=perfilRevisor(t),r=x.check()
 assert.deepEqual(r.revisao,{recebidos:2,pendentes:['journey'],corrigir:['mobile']})
 const saida=x.rodar()
 assert.equal(saida.status,0,saida.stdout+saida.stderr)
 assert.equal(ler(x.contador),'journey')
 const resultados=JSON.parse(ler(x.estado)).reviewRecovery.saved
 for(const [k,v] of Object.entries(x.f.reviewRecovery.saved))assert.deepEqual(resultados[k],v)
 assert.equal(resultados.journey.session,'s3')
 assert.equal(x.check().status,'BLOQUEADO')
})
test('Perfil externo sem seleção explícita por papel não usa resume geral',t=>{
 const x=perfilRevisor(t,{ausente:true})
 assert.equal(x.check().codigo,'SEM_SELECAO')
 assert.equal(x.rodar().status,2)
 assert.ok(!fs.existsSync(x.contador))
})
test('Saída zero do executor externo sem parecer novo mantém o bloqueio',t=>{
 const x=perfilRevisor(t,{semProva:true})
 assert.notEqual(x.rodar().status,0)
 assert.equal(ler(x.contador),'journey')
 assert.equal(x.check().codigo,'CIRCUITO_ABERTO')
 assert.equal(x.rodar().status,2)
 assert.equal(ler(x.contador),'journey')
})

test('Sem execução nova, recibo incompleto ou cópia perdida não há tentativa extra',t=>{
 for(const op of [{semExecutar:true},{semFim:true},{}]){
   const x=loteRepetido(t,op)
   if(!Object.keys(op).length){
     const dirs=join(x.home,'.agentic-factory/projects')
     fs.unlinkSync(join(dirs,fs.readdirSync(dirs)[0],'incidentes',x.recibo.id+'.estado.json'))
   }
   const r=x.check()
   assert.equal(r.status,'BLOQUEADO')
   assert.equal(r.codigo,op.semFim?'INCIDENTE_INCERTO':op.semExecutar?'CIRCUITO_ABERTO':'SEM_COPIA')
 }
})
test('Parecer adulterado, decisão humana, lote divergente e bloqueio manual são preservados',t=>{
 const x=loteRepetido(t)
 const arquivo=join(x.d,x.s.passagens.coordenacao.chave+'.md')
 const mesmo=ler(x.state),md=ler(arquivo)
 for(const alterar of [
   s=>s.revisoes[1].resumo='opinião alterada',
   s=>s.revisoes[1].conversa=s.revisoes[0].conversa,
   s=>s.revisaoParalela.participantes.limpeza.trocas=1,
   s=>s.revisaoParalela.participantes.seguranca.estado='CORRIGIR',
   s=>s.ocorrencia.requerHumano=true,
   s=>s.ocorrencia.papel='codigo',
   s=>s.proxima='Aguardar decisão humana.',
   s=>s.revisaoParalela.participantes.limpeza.inicioEm='',
   s=>s.revisaoParalela.participantes.limpeza.estado='EM_ANALISE',
   s=>s.mergePedido=true]){
   const f=JSON.parse(mesmo)
   alterar(f.atual);salvar(x.state,f)
   const r=x.check()
   assert.equal(r.status,'BLOQUEADO',JSON.stringify(r))
   assert.equal(ler(x.state),JSON.stringify(f))
 }
 salvar(x.state,mesmo)
 for(const p of [join(x.d,'PAUSAR'),join(x.e,'s06-auto.lock'),join(x.root,'.git/fabrica-afk.lock')]){
   salvar(p,'ocupado');assert.equal(x.check().status,'BLOQUEADO');assert.equal(ler(p),'ocupado')
   fs.unlinkSync(p)
 }
 salvar(arquivo,md+'!')
 assert.equal(x.check().status,'BLOQUEADO')
 assert.equal(ler(arquivo),md+'!')
})
test('Perfil externo recusa duplicação, prova vencida, ID não cadastrado e troca de versão',t=>{
 const x=perfilRevisor(t)
 for(const adulterar of [s=>s.proofsSha=x.base,s=>s.reviewRecovery.pending='desconhecido',
   s=>s.reviewRecovery.saved.mobile.session='s2',s=>s.reviewRecovery.saved.dados.round--,
   s=>s.reviewRecovery.saved.mobile.result='PENDING',s=>s.reviewRecovery.requiresHuman=true,
   s=>s.reviewRecovery.handoff={path:'../../nao-autorizado'},s=>s.reviewRecovery.saved.dados.sha=x.base]){
   const f=structuredClone(x.f);adulterar(f);salvar(x.estado,f)
   assert.equal(x.check().status,'BLOQUEADO')
 }
 assert.ok(!fs.existsSync(x.contador))
})

// Uma rodada de construção sem nova candidata ainda não tem um lote de revisão.
function pausaProduto(t){
 const x=pausaDeLeitura(t)
 const {s}=x
 Object.assign(s,{fase:'CONSTRUIR',rodada:3,revisoes:[],ocorrencia:{tipo:'BLOQUEIO',origem:'PRODUTO'},
   resumo:'O retorno deve descartar a edição. Nenhum escritor foi convocado.',proxima:'Conferir a regra de recorrência.'})
 delete s.sha;delete s.revisaoParalela
 const md=x.md.replace('REVISAR','CONSTRUIR').replace('rodada 1','rodada 3')
   .replace('pareceres recebidos 3','pareceres recebidos 0').replace('ou candidato '+x.head,'ou candidato pendente')
   .replace(/^- Próximo passo .*$/m,'- Próximo passo Consultar a decisão de produto. token=teste-privado')
 x.gravar(md)
 return {...x,md}
}
test('Produto em CONSTRUIR 3/3 não é um revisor pendente. A e --fix preservam o estado',t=>{
 const x=pausaProduto(t),antes=[x.state,x.doc,join(x.e,'HANDOFF-SESSION.md')].map(ler)
 for(const r of [x.check(),x.check('--fix')]){
   assert.equal(r.status,'BLOQUEADO')
   assert.equal(r.codigo,'PRODUTO_V5')
   assert.match(r.motivo,/T06.*CONSTRUIR.*3\/3/)
   assert.doesNotMatch(JSON.stringify(r),/0\/4|verificacao|única revisão pausada|teste-privado|Consultar a decisão de produto/)
   assert.ok(!r.retomavel)
 }
 const saida=x.invoke(['assistente',x.root],{input:'A\n'})
 assert.equal(saida.status,2,saida.stdout)
 assert.doesNotMatch(saida.stdout,/Iniciando o controlador|teste-privado|0\/4|verificacao/)
 assert.equal(git(x.w,'status','--porcelain','-uall').split('\n').length,24)
 assert.deepEqual([x.state,x.doc,join(x.e,'HANDOFF-SESSION.md')].map(ler),antes)
})
test('H no menu lê a decisão sem acionar uma execução e oculta valores privados',t=>{
 const x=pausaProduto(t)
 const a=x.invoke(['assistente',x.root],{input:'H\n\n'})
 assert.equal(a.status,0)
 assert.match(a.stdout,/Próximo passo · Consultar a decisão de produto\./)
 assert.doesNotMatch(a.stdout,/teste-privado|0\/4|verificacao|Iniciando o controlador/)
})
test('H após A mantém o painel, recusa outra execução e revalida o documento ao consultar',async t=>{
 const {aguardarPainel}=await import('../lib/doctor/terminal.mjs')
 const x=pausaProduto(t),teclas=['H','A','H',''],log=[]
 const frase='Controlador obter decisão explícita sobre exceção à regra de parada da T06.'
 x.gravar(x.md.replace(/^- Próximo passo .*$/m,'- Próximo passo BLOQUEADA · '+frase+' · '+frase))
 await aguardarPainel({language:'pt-BR',fonte:'v5',raiz:x.root,escrever:s=>log.push(s),ler:async rotulo=>{
   assert.match(rotulo,/H.*Enter/)
   if(teclas.length===2)salvar(x.doc,'Outra passagem')
   return teclas.shift()
 }})
 assert.equal(teclas.length,0)
 assert.equal(log.join('').split(frase).length,2)
 assert.match(log[0],/Próximo passo · BLOQUEADA/)
 assert.match(log[1],/somente leitura/i)
 assert.match(log[2],/indisponível/)
 assert.doesNotMatch(log.join(''),/Iniciando o controlador|Outra passagem/)
})
test('Consulta genérica e entrada redirecionada não divulgam a passagem',async t=>{
 const {aguardarPainel}=await import('../lib/doctor/terminal.mjs')
 const x=pausaProduto(t),teclas=['H',''],log=[]
 await aguardarPainel({fonte:'git',raiz:x.root,escrever:s=>log.push(s),ler:async()=>teclas.shift()})
 assert.doesNotMatch(log.join(''),/decisão de produto/)
 const a=x.invoke(['assistente',x.root],{input:'\n'})
 assert.doesNotMatch(a.stdout,/decisão de produto|teste-privado|Iniciando o controlador/)
})

const instrucao='Controlador obter decisão explícita de Glaucia sobre exceção à regra de parada da T06 antes de delegar nova construção.'
function paradaR3(t){
 const x=pausaProduto(t),{s,base,head}=x
 for(const n of pastas)fs.rmSync(join(x.w,n),{recursive:true})
 const md=x.md.replace('24 arquivos, consultar git status','nenhuma identificada')
   .replace(/^- Próximo passo .*$/m,'- Próximo passo BLOQUEADA · '+instrucao+' · '+instrucao)
 Object.assign(s,{proxima:instrucao,resumo:'V03 · dois defeitos no Voltar. Nenhum escritor foi convocado.',evidencias:'Lacunas de contraprova e reversão V13.',
   achados:['verificacao','codigo'].map(papel=>({papel,sha:head,base,conversa:randomUUID(),resultado:'CORRIGIR',resumo:'V03 · ajuste necessário.'}))})
 x.gravar(md)
 return {...x,md}
}
test('Exceção · escopo confere o HEAD histórico e nunca transforma a pausa em autorização de A',async t=>{
 const {conferirPedido}=await import('../compat/decisao-v5.mjs')
 const {contextoDoctor}=await import('../lib/doctor/alvo.mjs')
 const x=paradaR3(t),{head,base,md,s}=x
 const regra={tarefa:'T06',rodada:3,base,anterior:head.slice(0,12),pedido:instrucao}
 const ler=()=>contextoDoctor(x.root,'06',new Map(),(s,md,sinal)=>conferirPedido(s,md,sinal,regra))
 assert.equal(ler().a.head,head)
 assert.equal(ler().a.retomavel,false)
 assert.equal(x.check().codigo,'PRODUTO_V5')
 const automatico=x.invoke(['assistente',x.root],{input:'A\n'})
 assert.equal(automatico.status,2)
 assert.doesNotMatch(automatico.stdout,/Iniciando o controlador|AUTORIZO/)
 for(const alterar of [s=>s.rodada=2,s=>s.n=8,s=>s.sha=head,s=>s.proxima='Outra decisão',s=>s.pr=43,
     s=>s.validacaoPendente={},s=>s.fase='LIMITE',s=>s.pausaManual=true,s=>s.achados[0].sha=base,
     s=>s.ocorrencia.origem='REVISAO',s=>s.ocorrencia.sha=base,s=>s.revisoes=[{}],s=>s.revisaoParalela={}]){
   const z=structuredClone(x.f);alterar(z.atual);salvar(x.state,z)
   assert.throws(ler)
 }
 x.gravar(md)
 for(const remover of [join(x.d,'PAUSAR'),join(x.root,'.git','fabrica-afk.lock'),join(x.e,'s06-auto.lock')]){
   salvar(remover,'outro');assert.throws(ler);assert.equal(lerArquivo(remover),'outro');fs.unlinkSync(remover)
 }
 function lerArquivo(p){return fs.readFileSync(p,'utf8')}
 for(const outro of [md.replace(head,base),md+'- Próximo passo '+instrucao+'\n',md.replace('nenhuma identificada','um arquivo'),md.replace('BLOQUEADA','AUTORIZADA')]){
   x.gravar(outro);assert.throws(ler)
 }
 assert.throws(()=>conferirPedido(s,md,'EM_CURSO',regra))
 assert.throws(()=>conferirPedido(s,md,'FILA_PAUSA',{...regra,base:head}))
 assert.throws(()=>conferirPedido(s,md,'FILA_PAUSA',{...regra,anterior:'0'.repeat(12)}))
})
test('Exceção · só o status livre sem outra restrição permite exibir a confirmação',async()=>{
 const {conferirStatus}=await import('../compat/decisao-v5.mjs')
 const l='T06 · CONSTRUIR · rodada 3/3\nReservas · sprint livre · Git livre\nOcorrência · BLOQUEIO · PRODUTO\nSem reserva do controlador.\nFila física · ADIADA V01, V03\nApós conferir o trabalho salvo e resolver eventuais bloqueios · afk Ubuntu-24.04\n'
 const a={tarefa:'T06',rodada:3}
 conferirStatus(l,a)
 for(const alt of ['T06','CONSTRUIR','3/3','Git livre','PRODUTO','Sem reserva','ADIADA','Ubuntu-24.04'])assert.throws(()=>conferirStatus(l.replace(alt,'X'),a))
 for(const alt of [l,'Não retomar','PAUSAR','T07 · CONSTRUIR · rodada 3/3','afk Ubuntu-24.04'])assert.throws(()=>conferirStatus(l+alt,a))
})
test('Exceção · recibo único por clone, cartão e rodada, reabrir ou trocar SHA não renova a decisão',async t=>{
 const {apresentar,consumir,registro}=await import('../lib/doctor/decisao.mjs')
 const x=paradaR3(t),ctx={dir:x.home,root:x.root}
 const oferta={sprint:'06',tarefa:'T06',rodada:3,base:x.base,head:x.head,escopo:'Correção única.',selo:hash('abc'),estado:x.state}
 const texto=apresentar(oferta)
 assert.match(texto,/T06.*3/);assert.match(texto,/Correção única/)
 for(const dado of ['A','','SIM','AUTORIZO T06 R4'])assert.throws(()=>consumir(ctx,oferta,dado))
 assert.equal(fs.existsSync(registro(ctx,oferta)),false)
 consumir(ctx,oferta,'AUTORIZO T06 R3')
 assert.ok(fs.existsSync(registro(ctx,oferta)))
 assert.equal(JSON.parse(ler(registro(ctx,oferta))).head,x.head)
 assert.throws(()=>consumir(ctx,{...oferta,head:x.base},'AUTORIZO T06 R3'))
})

test('Decisão da coordenação só aparece no primeiro turno do mesmo escopo. Repetição, versão e PR divergentes param.',async t=>{
 const {comporDecisao}=await import('../compat/turno-decisao-v5.mjs')
 const {runInNewContext}=await import('node:vm')
 const x=paradaR3(t)
 const fonte=`function declaracoes(){ validarCandidata();revisoresPendentes(s);fase('LIMITE') }
 async function simular(){
   const bruto=lerSeguro(c.arquivo),estado=json(bruto),s=estado.atual
   function iniciarCartao(pedido){
     const base=c.atualizar(),anterior=estado.historico.at(-1)
     const p=c.localizar(branch())
   }
   iniciarCartao()
   async function turno(papel){
     const h=s.passagens[papel],md=h?lerSeguro(c.md):'',coord=papel==='coordenacao',nova=true,interrompido=false,ctx={}
     const pedido=[
       'restrições originais'
     ].join('\\n')
     const r=await cliente.turno(ctx,{cwd:c.r,papel,prompt:pedido,schema:{}})
     const a=r.saida
     if(coord&&!interrompido){
       validarCandidata()
     }
   }
   await turno('coordenacao')
   if(!repetir)s.fase='REVISAR'
   await turno(repetir?'coordenacao':'limpeza')
 }
 simular()`
 const dados={tarefa:'T06',rodada:3,head:x.head,base:x.base,branch:'feat/s06-t06',escopo:'Corrigir e provar.',passagem:hash(x.md),
   estadoHash:hash(ler(x.state)),handHash:hash(ler(join(x.e,'HANDOFF-SESSION.md'))),filaHash:hash(ler(join(x.e,'fila.csv'))),
   recibo:join(x.home,'decisao.json'),reciboHash:hash('confirmacao-local')}
 salvar(dados.recibo,'confirmacao-local')
 function rodar({repetir=false,pr=null,sha='9'.repeat(40),head=x.head,alterar={}}={}){
   const codigo=comporDecisao(fonte,{...dados,...alterar})
   const ctx={fs,join,hash,json:JSON.parse,ref:()=>mensagens.length?sha:head,lerSeguro:arq=>arq==='lock'?'dono':ler(arq),
     c:{arquivo:x.state,hand:join(x.e,'HANDOFF-SESSION.md'),fila:join(x.e,'fila.csv'),atualizar:()=>x.base,localizar:()=>pr,md:x.doc,f:x.d,trava:'lock',segunda:'lock'},
     dono:'dono',repetir,ok:assert.ok,branch:()=>dados.branch,git:()=>dados.branch,work:()=>x.w,estadoGit:()=>'',garantir:()=>{},validarCandidata:()=>{},
     cliente:{turno:async(ctx,a)=>{mensagens.push(a.prompt);return {saida:{resultado:'OK',sha,rodada:3}}}}}
   return runInNewContext(codigo,ctx)
 }
 const mensagens=[]
 await rodar()
 assert.equal(mensagens.length,2)
 assert.match(mensagens[0],/Corrigir e provar.*\nrestrições originais/);assert.equal(mensagens[1],'restrições originais')
 await assert.rejects(rodar(),/EEXIST/)
 const unico=async(opts,re,n)=>{
   fs.unlinkSync(dados.recibo+'.uso')
   mensagens.length=0;await assert.rejects(rodar(opts),re);assert.equal(mensagens.length,n)
 }
 await unico({repetir:true},/tentativa de construção já foi usada/,1)
 await unico({head:x.base},/fora do escopo/,0)
 await unico({pr:{}},/PR mudou/,0)
 await unico({sha:x.head},/novo SHA/,1)
 await unico({alterar:{estadoHash:hash('mudou')}},/fila mudou/,0)
 assert.throws(()=>comporDecisao(fonte+fonte,dados),/contrato/)
})

const quatro=['verificacao','codigo','seguranca','limpeza']
const falhaDupla='Leitura da passagem não confirmada. Confira os arquivos locais antes de retomar.'
function leiturasPendentes(t,pendentes=['verificacao','seguranca'],comCache=false){
 const x=pausaDeLeitura(t),{s,head}=x,l=s.revisaoParalela
 if(!comCache)for(const nome of pastas)fs.rmSync(join(x.w,nome),{recursive:true})
 const quando=new Date().toISOString()
 s.rodada=l.rodada=3
 s.ocorrencia={tipo:'TRIAGEM',origem:'REVISAO',sha:head,quando}
 l.inicioEm=l.fimEm=quando
 s.revisoes=quatro.filter(k=>!pendentes.includes(k)).map(papel=>({papel,conversa:randomUUID(),base:s.base,sha:head,
   resultado:'APROVADO',provasLocais:'OK',resumo:'Parecer privado '+papel}))
 l.participantes=Object.fromEntries(quatro.map(k=>[k,{estado:pendentes.includes(k)?'BLOQUEADO':'APROVADO',
   trocas:0,inicioEm:quando,fimEm:quando}]))
 s.proxima='Controlador convocar quatro revisões independentes, somente leitura, sobre a base e o SHA informados.'
 const md=x.md.replace('rodada 1','rodada 3').replace('recebidos 3','recebidos '+s.revisoes.length)
   .replace('24 arquivos, consultar git status',comCache?'24 arquivos, consultar git status':'nenhuma identificada')
   .replace(/Revisão incompleta .+/,['Revisão incompleta',...pendentes.flatMap(k=>[k,falhaDupla]),s.proxima].join(' · '))
 x.gravar(md)
 const status=()=>['T06 · REVISAR · rodada 3/3','Reservas · sprint livre · Git livre','Ocorrência · TRIAGEM · REVISAO',
   s.revisoes.length+'/4 pareceres salvos · '+head.slice(0,12),...quatro.map(k=>'  '+k+' · '+l.participantes[k].estado+' · 90 s · contexto 32.2%'),
   'Sem reserva do controlador.','Fila física · ADIADA V01, V03','Após conferir o trabalho salvo e resolver eventuais bloqueios · afk Ubuntu-24.04'].join('\r\n')
 return {...x,l,md,status,pendentes}
}
test('Leituras simultâneas · T06 R3 preserva exatamente dois pareceres e exige status coerente',async t=>{
 const {confirmarStatusPausaV5}=await import('../compat/pausa-v5.mjs')
 const {causas}=await import('../lib/doctor/recuperacao.mjs')
 const x=leiturasPendentes(t),antes=ler(x.state)
 const r=x.check(),log=x.status()
 assert.equal(r.status,'LIMPO',JSON.stringify(r))
 assert.deepEqual(r.revisao,{recebidos:2,pendentes:x.pendentes,corrigir:[]})
 assert.deepEqual(r.exclusiva.leituras.map(l=>[l.papel,l.comPassagem]),[['verificacao',false],['seguranca',false]])
 assert.deepEqual(causas(r),['RECIBO_REVISAO'])
 assert.ok(!JSON.stringify(r).includes('Parecer privado'))
 assert.equal(ler(x.state),antes)
 assert.doesNotThrow(()=>confirmarStatusPausaV5(log,r))
 for(const [a,b] of [['verificacao','seguranca'],['seguranca','codigo'],['BLOQUEADO','PAUSADO'],['APROVADO','CORRIGIR'],
    ['2/4','3/4'],['Git livre','Git ocupado'],['TRIAGEM','BLOQUEIO'],['T06','T07'],['rodada 3','rodada 2'],
    [x.head.slice(0,12),'f'.repeat(12)],['Sem reserva','Com reserva'],['afk','pausa manual afk']])
    assert.throws(()=>confirmarStatusPausaV5(log.replace(a,b),r),/status da V5/)
})
test('Leituras simultâneas · seleção pelo conjunto comprovado, independente da ordem ou do tamanho',t=>{
 for(const papeis of [['limpeza','codigo'],['limpeza','verificacao','seguranca'],[...quatro].reverse()]){
   const x=leiturasPendentes(t,papeis),r=x.check()
   assert.equal(r.recuperacao,'RECIBO_REVISAO',JSON.stringify(r))
   assert.deepEqual(r.revisao.pendentes,quatro.filter(k=>papeis.includes(k)))
   assert.equal(r.revisao.recebidos,4-papeis.length)
 }
})

test('Leituras simultâneas · seleções variáveis, inclusive parecer CORRIGIR, sem acoplar a um par',async t=>{
 const {confirmarStatusPausaV5}=await import('../compat/pausa-v5.mjs')
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
   const x=leiturasPendentes(t,[quatro[i],quatro[j]]),v=x.s.revisoes[0]
   v.resultado=x.l.participantes[v.papel].estado='CORRIGIR'
   x.gravar(x.md)
   const r=x.check()
   assert.equal(r.recuperacao,'RECIBO_REVISAO',JSON.stringify(r))
   assert.deepEqual(r.revisao.corrigir,[v.papel])
   assert.deepEqual(r.revisao.pendentes,x.pendentes)
   assert.doesNotThrow(()=>confirmarStatusPausaV5(x.status(),r))
 }
})
test('Leituras simultâneas · pare quando a passagem, a etapa ou o participante não confirmar a mesma causa',t=>{
 const x=leiturasPendentes(t),{md,l}=x
 for(const trecho of [md.replace('seguranca','verificacao'),md.replace('seguranca','limpeza'),
   md.replace('seguranca · '+falhaDupla,'seguranca · Prova de produto pendente.'),md.replace('verificacao · '+falhaDupla+' · ',''),
   md.replace('rodada 3','rodada 2'),md.replace('recebidos 2','recebidos 3'),md.replace('· PAUSA','· PARCIAL'),
   md.replace('· Controlador','· Aguardar autorização humana. · Controlador'),md+'- Próximo passo Outra causa.\n']){
   x.gravar(trecho);assert.equal(x.check().status,'BLOQUEADO')
 }
 const v=l.participantes.verificacao
 for(const [alvo,k,valor] of [[x.s.ocorrencia,'sha',x.base],[x.s.ocorrencia,'origem','PRODUTO'],[x.s.ocorrencia,'papel','seguranca'],
   [v,'estado','INFRAESTRUTURA'],[v,'requerHumano',true],[v,'fimEm',null],[v,'trocas',1],[v,'codigo','PRODUTO'],
   [l.participantes.codigo,'estado','CORRIGIR'],[x.s,'fase','CONSTRUIR'],[x.s,'pr',10],[x.s,'pausaManual',true],
   [x.s.revisoes[0],'conversa',x.s.revisoes[1].conversa],[x.f.filaFisica.itens[0],'estado','CRITICA']]){
   const antes=alvo[k];alvo[k]=valor;x.gravar(md);assert.equal(x.check().status,'BLOQUEADO',k);alvo[k]=antes
 }
 x.gravar(md)
 salvar(join(x.d,'PAUSAR'),'');assert.equal(x.check().codigo,'PAUSA_MANUAL')
})

test('Leituras simultâneas · um resultado parcial não restaura orçamento quando a lista diminui',t=>{
 const x=leiturasPendentes(t),{s}=x,original=ler(x.state)
 const codigo=`import {validarEntrega} from '${doctorURL}'
 import {historico,reservarEvento} from '${memoriaURL}'
 import {supervisionar} from '${supervisorURL}'
 let tentativas=0,bloqueio,solicitados
 await supervisionar({historico,registrar:reservarEvento,preparar:()=>{},relatar:r=>bloqueio=r.codigo,
  emitir:(etapa,texto,dados)=>{if(etapa==='SESSAO')solicitados=dados.papeis},
  executar:r=>{validarEntrega(process.cwd(),r);tentativas++;return 1}})
 console.log(JSON.stringify({tentativas,bloqueio,solicitados,eventos:historico().length}))`
 assert.deepEqual(lancarEmTeste(x,codigo),{tentativas:1,bloqueio:'CIRCUITO_ABERTO',solicitados:x.pendentes,eventos:1})
 assert.equal(ler(x.state),original)
 assert.equal(lancarEmTeste(x,codigo).tentativas,0)
 s.revisoes.push({...s.revisoes[0],papel:'seguranca',conversa:randomUUID()})
 x.l.participantes.seguranca.estado='APROVADO'
 x.gravar(x.md.replace('recebidos 2','recebidos 3').replace(' · seguranca · '+falhaDupla,''))
 const novo=x.check()
 assert.equal(novo.codigo,'CIRCUITO_ABERTO')
 assert.deepEqual(novo.revisao.pendentes,['verificacao'])
 assert.equal(lancarEmTeste(x,codigo).tentativas,0)
})
test('Leituras simultâneas · controle de alterações, reserva, backup e passagem individual',t=>{
 const x=leiturasPendentes(t)
 const h=randomUUID(),individual='## hoje · T06 · REVISAR · seguranca\n- Leitura '+h+'\n'+x.base+' '+x.head+'\n'
 x.s.passagens.seguranca={chave:h,digest:hash(individual)}
 x.l.participantes.seguranca.trocas=1
 salvar(join(x.d,h+'.md'),individual)
 x.gravar(x.md)
 const r=x.check()
 assert.equal(r.exclusiva.leituras[1].comPassagem,true)
 const sim=`import {validarEntrega} from '${doctorURL}'
   import {reservarEvento,historico} from '${memoriaURL}'
   import fs from 'node:fs'
   import assert from 'node:assert/strict'
   import {environment} from '${new URL('../lib/perfil-io.mjs',import.meta.url).href}'
   const r=JSON.parse(process.argv[1])
   validarEntrega(process.cwd(),r)
   for(const novo of [{...r,exclusiva:null},{...r,revisao:{...r.revisao,pendentes:['limpeza','seguranca']}}])
     assert.throws(()=>validarEntrega(process.cwd(),novo))
   reservarEvento(r,['RECIBO_REVISAO'])('PAUSA')
   const [e]=historico()
   const p=environment(process.cwd()).dir+'/incidentes/'+e.id+'.estado.json'
   console.log(JSON.stringify({estado:fs.readFileSync(p,'utf8'),leituras:e.leituras.length}))`
 assert.deepEqual(lancarEmTeste(x,sim,JSON.stringify(r)),{estado:ler(x.state),leituras:2})
 salvar(join(x.d,h+'.md'),individual+'alterada')
 assert.equal(x.check().codigo,'V5_DIVERGENTE')
 salvar(join(x.e,'s06-auto.lock'),'em uso')
 assert.equal(x.check().codigo,'OCUPADO')
})
test('Leituras simultâneas · uma intervenção de cache não perde o grupo nem reaplica a construção',t=>{
 const x=leiturasPendentes(t,['verificacao','seguranca'],true),original=ler(x.state)
 const teste=`import {validarEntrega} from '${doctorURL}'
 import {historico,reservarEvento} from '${memoriaURL}'
 import {supervisionar} from '${supervisorURL}'
 const pedidos=[]
 await supervisionar({historico,registrar:reservarEvento,preparar:()=>{},relatar:()=>{},
   executar:r=>{validarEntrega(process.cwd(),r);pedidos.push(r.exclusiva.pendentes);return 0}})
 console.log(JSON.stringify({pedidos,tipos:historico().map(e=>e.tipos)}))`
 assert.deepEqual(lancarEmTeste(x,teste),{pedidos:[x.pendentes],tipos:[['RECIBO_REVISAO','CACHE']]})
 assert.equal(ler(x.state),original)
})

function perfilComVarios(t,modo){
 const x=perfilRevisor(t),perfil=JSON.parse(ler(x.perfil))
 const script=join(x.home,'prova-multipla.mjs')
 salvar(script,`import fs from 'node:fs'
 const p='.factory/caso.json',s=JSON.parse(fs.readFileSync(p)),r=s.reviewRecovery
 const papel=process.argv[2]
 fs.appendFileSync(${JSON.stringify(x.contador)},papel+' ')
 r.saved[papel]={base:s.base,sha:s.sha,round:s.round,session:'sessao-'+papel,result:papel==='busca'?'CHANGES_REQUESTED':'APPROVED'}
 if('${modo}'==='adulterar')r.saved.mobile.result='APPROVED'
 if('${modo}'==='trocar')r.handoffs.ferramentas={role:'invasor'}
 if('${modo}'==='pausar')s.paused=true
 r.pending=r.pending.filter(k=>k!==papel)
 delete r.handoffs[papel]
 if(!r.pending.length){r.status='COMPLETE';r.pending=null}
 fs.writeFileSync(p,JSON.stringify(s))`)
 delete perfil.reviewRoles.journey
 for(const k of ['busca','ferramentas'])perfil.reviewRoles[k]=['node',script,k]
 salvar(x.perfil,perfil)
 const a=x.f.reviewRecovery
 delete a.handoff
 Object.assign(a,{pending:['ferramentas','busca'],handoffs:{busca:null,ferramentas:null}})
 salvar(x.estado,x.f)
 return x
}
test('Executor externo · recupera busca e ferramentas na ordem do perfil e preserva dados e mobile',t=>{
 const x=perfilComVarios(t,'ok'),r=x.check()
 assert.deepEqual(r.revisao?.pendentes,['busca','ferramentas'],JSON.stringify(r))
 const a=x.rodar()
 assert.equal(a.status,0,a.stdout+a.stderr)
 assert.equal(ler(x.contador),'busca ferramentas ')
 const salvo=JSON.parse(ler(x.estado)).reviewRecovery
 assert.equal(salvo.status,'COMPLETE')
 assert.deepEqual(salvo.saved.mobile,x.f.reviewRecovery.saved.mobile)
 assert.equal(salvo.saved.busca.result,'CHANGES_REQUESTED')
})
test('Executor externo · se mudar um parecer, passagem ou pausa, não chama o próximo papel',t=>{
 for(const modo of ['adulterar','trocar','pausar']){
   const x=perfilComVarios(t,modo),a=x.rodar()
   assert.notEqual(a.status,0,a.stdout+a.stderr)
   assert.equal(ler(x.contador),'busca ')
   assert.notEqual(x.rodar().status,0)
   assert.equal(ler(x.contador),'busca ')
 }
})

const ordemDeRevisao='Controlador convocar quatro revisões independentes do novo SHA e verificar CI e regras de integração.'
const condicaoDeParada='Se persistir a causa, faltar prova ou surgir outra decisão, parar sem rodada extra.'
function comOrientacao(x,orientacao,anexo=orientacao){
 const anterior=x.md.split(' · ').at(-1).split('\n')[0]
 assert.ok(anterior.startsWith('Controlador convocar'))
 x.s.proxima=orientacao
 x.gravar(x.md.replace(anterior,anexo))
 return x.check()
}
test('Condição futura · a instrução registrada após as duas falhas não ordena parar agora',async t=>{
 const x=leiturasPendentes(t),texto=ordemDeRevisao+' '+condicaoDeParada
 const r=comOrientacao(x,texto)
 assert.equal(r.status,'LIMPO',JSON.stringify(r))
 assert.equal(r.recuperacao,'RECIBO_REVISAO')
 assert.equal(r.rodada,3)
 assert.deepEqual(r.revisao,{recebidos:2,pendentes:['verificacao','seguranca'],corrigir:[]})
 assert.equal(JSON.parse(ler(x.state)).atual.proxima,texto)
 assert.ok(ler(x.doc).includes('verificacao · '+falhaDupla+' · seguranca · '+falhaDupla+' · '+texto))
 const {confirmarStatusPausaV5}=await import('../compat/pausa-v5.mjs')
 assert.doesNotThrow(()=>confirmarStatusPausaV5(x.status(),r))
 assert.throws(()=>confirmarStatusPausaV5(x.status().replace('TRIAGEM','BLOQUEIO'),r))
})
test('Condição futura · troca de papéis, ordem das condições e acentos não alteram a classificação',t=>{
 const x=leiturasPendentes(t,['limpeza','codigo'])
 for(const texto of [ordemDeRevisao+' Se faltar prova, parar sem rodada extra.',
    ordemDeRevisao+' SE SURGIR OUTRA DECISAO OU PERSISTIR A CAUSA, PARAR SEM RODADA EXTRA.',
    'Controlador solicitar as revisões independentes do mesmo SHA. Se faltar prova, parar sem rodada extra.']){
   const r=comOrientacao(x,texto)
   assert.equal(r.recuperacao,'RECIBO_REVISAO',JSON.stringify(r))
   assert.deepEqual(r.revisao.pendentes,['codigo','limpeza'])
 }
})
test('Condição futura · ordem atual, texto não confirmado ou restrição de produto mantêm a pausa',t=>{
 const x=leiturasPendentes(t),texto=ordemDeRevisao+' '+condicaoDeParada
 for(const perigo of ['Parar agora. '+texto,'Aguardar decisão. '+texto,'Não retomar. '+texto,
   'Controlador aguardar autorização para convocar revisões. '+condicaoDeParada,
   'Controlador convocar quatro revisões independentes do novo SHA e interromper agora. '+condicaoDeParada,
   'Não iniciar o revisor. '+condicaoDeParada,condicaoDeParada,texto+' Pausa manual.',
   texto+' Não retomar.',ordemDeRevisao+' Parar sem rodada extra.',
   ordemDeRevisao+' Se a causa persistiu, parar agora.',
   ordemDeRevisao+' Se faltar prova, parar sem rodada extra. Sem prova.',
   ordemDeRevisao+' Se faltar prova ou cancelar a revisão, parar sem rodada extra.'])
   assert.equal(comOrientacao(x,perigo).status,'BLOQUEADO',perigo)
 for(const a of [ordemDeRevisao,'',texto+' Aguardar.'])assert.equal(comOrientacao(x,texto,a).status,'BLOQUEADO')
 for(const [obj,k,val] of [[x.s,'aguardaDecisao',true],[x.s,'validacaoPendente',true],[x.s,'falhaValidacao',true],
   [x.s.ocorrencia,'requerHumano',true],[x.s.ocorrencia,'tipo','BLOQUEIO'],
   [x.l.participantes.seguranca,'pausaManual',true],[x.s,'locaisSha',x.base]]){
   const antigo=obj[k];obj[k]=val
   assert.equal(comOrientacao(x,texto).status,'BLOQUEADO',k);obj[k]=antigo
 }
 const v=x.s.revisoes[0]
 v.resultado=x.l.participantes[v.papel].estado='CORRIGIR'
 assert.equal(comOrientacao(x,texto).status,'BLOQUEADO')
})
function filaNoLimite(t,rodada=3){
 const x=legado(t)
 const {s,head,base,doc,e,state,f}=x
 const chave=s.passagens.coordenacao.chave
 Object.assign(s,{fase:'LIMITE',rodada,causas:Array.from({length:rodada},(_,i)=>hash(rodada<3?'repetida':'causa'+i)),
   ocorrencia:{tipo:'CODIGO',origem:'REVISAO',sha:head}})
 delete s.revisaoParalela
 s.revisoes.push({papel:'verificacao',conversa:randomUUID(),base,sha:head,provasLocais:'OK',resultado:'APROVADO'})
 const md='## agora · T06 · LIMITE · coordenacao\n- Leitura '+chave+'\n'+base+' '+head+
   '\n- Próximo passo Limite da tarefa atingido. Preserve a rodada e as evidências. · Decisão de teste-privado sobre a construção.\n'
 s.passagens.coordenacao.digest=hash(md)
 salvar(doc,md);salvar(join(e,'HANDOFF-SESSION.md'),'histórico\n'+md);salvar(state,f)
 return x
}
test('Limite da V5 é uma parada do controlador. O diagnóstico diferencia três rodadas de causa recorrente e preserva a fila',t=>{
 for(const rodada of [2,3,4]){
  const x=filaNoLimite(t,rodada)
  const antes=[x.state,x.doc].map(ler)
  for(const r of [x.check(),x.check('--fix')]){
   assert.equal(r.status,'BLOQUEADO')
   assert.equal(r.codigo,'LIMITE_V5')
   assert.equal(r.tarefa,'T06')
   assert.equal(r.rodada,rodada)
   assert.equal(r.retomavel,false)
   assert.match(r.motivo,rodada===2?/repeti/ : rodada===3?/3 de 3/:/4.*excepcional/)
   assert.doesNotMatch(JSON.stringify(r),/teste-privado|Observação privada|0\/4|autorizar pelo painel/)
  }
  assert.deepEqual([x.state,x.doc].map(ler),antes)
  assert.equal(git(x.w,'status','--porcelain','-uall').split('\n').length,24)
  salvar(x.doc,'outra passagem')
  assert.equal(x.check().codigo,'V5_DIVERGENTE')
  salvar(join(x.e,'s06-auto.lock'),'ocupado')
  assert.equal(x.check().codigo,'OCUPADO')
 }
})
test('Terminal da fila em limite mostra uma decisão única e o efeito verdadeiro da tecla A',t=>{
 const x=filaNoLimite(t)
 const a=x.invoke(['assistente',x.root],{input:'A\n',env:{...x.env,NO_COLOR:'1'}})
 assert.equal(a.status,2,a.stderr)
 assert.match(a.stdout,/DECISÃO NECESSÁRIA/)
 assert.match(a.stdout,/A\s+Abrir painel em leitura/)
 assert.match(a.stdout,/H\s+Ler a passagem/)
 assert.match(a.stdout,/Enter\s+Sair/)
 assert.doesNotMatch(a.stdout,/exceção automática|supervisionar em AFK|Iniciando o controlador|teste-privado|\x1b\[|Escolha recebida/)
 assert.equal(a.stdout.match(/Limite atingido na rodada/g)?.length,1,a.stdout)
 assert.equal(a.stdout.match(/LIMITE_V5/g)?.length,1,a.stdout)
 assert.ok(!fs.existsSync(join(x.home,'.agentic-factory','projects')))
})
test('S encerra só a consulta do painel, mesmo quando a passagem está disponível',async()=>{
 const {aguardarPainel}=await import('../lib/doctor/terminal.mjs')
 const teclas=['S','A',''],mensagens=[]
 await aguardarPainel({language:'pt-BR',fonte:'v5',ler:async rotulo=>{assert.match(rotulo,/Enter ou S/);return teclas.shift()},escrever:s=>mensagens.push(s)})
 assert.deepEqual(mensagens,[])
 assert.deepEqual(teclas,['A',''])
})
test('Terminal compacto preserva os atalhos, limita linhas e só usa cores em console com suporte',async()=>{
 const {visual}=await import('../lib/doctor/visual.mjs')
 const {stripVTControlCharacters:limpo}=await import('node:util')
 const dados={status:'BLOQUEADO',codigo:'LIMITE_V5',motivo:'\x1b[34mUma condição repetida.\x1b[0m',proxima:'Preserve a fila.'}
 for(const columns of [40,65,80,140])for(const env of [{},{COLORTERM:'truecolor'},{WT_SESSION:'ativo'},{NO_COLOR:'1'},{TERM:'dumb'}])for(const isTTY of [true,false]){
   const v=visual({isTTY,columns},env)
   const tela=[v.titulo(),v.projeto('C:\\Projetos\\'+'exemplo'.repeat(13)),v.diagnostico(dados),v.menu(dados,{painel:true,temPasso:true,instalado:true,som:true})].join('\n')
   assert.equal(limpo(tela)!==tela,isTTY&&!env.NO_COLOR&&!env.TERM)
   assert.ok(!tela.includes('\x1b[34m'))
   for(const linha of limpo(tela).split('\n'))assert.ok(linha.length<columns,linha)
   for(const tecla of ['A','H','P','I','F','D','E','U','M','Enter'])assert.match(limpo(tela),new RegExp('\\b'+tecla+'   '))
   assert.doesNotMatch(limpo(tela),/\bX   /)
 }
})
test('L revela só o link do próprio painel durante a consulta',async()=>{
 const {aguardarPainel}=await import('../lib/doctor/terminal.mjs')
 const valido='http://127.0.0.1:5050/#'+'a'.repeat(56)
 for(const url of [valido,'https://example.test/',valido+'\x1b[31m']){
   const teclas=['L','S'],log=[]
   await aguardarPainel({fonte:'git',url,ler:async()=>teclas.shift(),escrever:s=>log.push(s)})
   assert.equal(log.length,1)
   assert.equal(log[0].includes(url),url===valido)
 }
})

test('An exhausted exceptional round offers consultation only, without requesting another decision',t=>{
 const x=filaNoLimite(t,4)
 const before=[x.state,x.doc].map(ler)
 const result=x.invoke(['assistente',x.root],{input:'A\n',env:{...x.env,NO_COLOR:'1'}})
 assert.equal(result.status,2,result.stderr)
 assert.match(result.stdout,/LIMITE ATINGIDO/)
 assert.match(result.stdout,/Não repita a construção/)
 assert.match(result.stdout,/H\s+Ler a passagem/)
 assert.doesNotMatch(result.stdout,/DECISÃO NECESSÁRIA|decisão solicitada|supervisionar em AFK|Iniciando o controlador/)
 assert.deepEqual([x.state,x.doc].map(ler),before)
 assert.ok(!fs.existsSync(join(x.home,'.agentic-factory','projects')))
})
