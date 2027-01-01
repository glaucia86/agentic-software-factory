import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {runInNewContext} from 'node:vm'
import {webcrypto,createHash} from 'node:crypto'
import {git,hash,ler,salvar,ref} from '../lib/base.mjs'
import {inventarioSkills} from '../lib/inventario-skills.mjs'
import {servir} from '../lib/dashboard.mjs'
import {gerarHTML} from '../lib/portatil.mjs'
import {lerV5} from '../compat/v5-leitura.mjs'
import {contextoMonitorV5,dadosMonitorV5} from '../compat/v5-monitor.mjs'

const instante=()=>new Date().toISOString()
const cli=fileURLToPath(new URL('../fabrica.mjs',import.meta.url))
const passo='00000000-1234-1234-aaaa-123456789abc'
const segredo='passagem que não pode sair do disco'
function preparar(t){
 const r=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'Lubbli somente leitura ç-')))
 t.after(()=>fs.rmSync(r,{force:true,recursive:true}))
 const g=join(r,'.git'),e=join(r,'.factory','sprint-06','execucao'),d=join(e,'continuidade-04-22'),w=join(r,'.factory','wt','s06-t06')
 git(r,'init','-q','-b','main')
 for(const [key,val] of Object.entries({'user.name':'Testes','user.email':'local@example.invalid','commit.gpgsign':'false','core.hooksPath':join(g,'sem-hooks'),'core.autocrlf':'false'}))git(r,'config',key,val)
 salvar(join(r,'.gitignore'),'.factory/\n.agents/\n')
 salvar(join(r,'mobile','FamilyStart.tsx'),'export const valor = 0\n')
 git(r,'add','.');git(r,'commit','-qm','Original')
 const base=ref(r,'HEAD')
 git(r,'worktree','add','--no-track','-b','feat/s06-t06',w,base)
 salvar(join(w,'mobile','FamilyStart.tsx'),'export const valor = 1\nconst password = "ocultar-isto"\n')
 salvar(join(w,'.env'),'API_KEY=ocultar-isto')
 git(w,'add','mobile/FamilyStart.tsx','.env')
 git(w,'commit','-qm','Candidata')
 const sha=ref(w,'HEAD')
 const t0=instante()
 const s={n:6,fase:'REVISAR',rodada:1,base,sha,locaisSha:sha,ocorrencia:{tipo:'TRIAGEM',origem:'REVISAO'},
   passagens:{coordenacao:{chave:passo,digest:hash(segredo)}},
   revisaoParalela:{base,sha,rodada:1,participantes:{verificacao:{estado:'BLOQUEADO',pct:34.2},codigo:{estado:'APROVADO'}}},
   revisoes:['codigo','limpeza','seguranca'].map(papel=>({papel,conversa:'conversa-'+papel,base,sha,provasLocais:'OK',
     motivoBloqueio:'NENHUM',resultado:papel==='seguranca'?'CORRIGIR':'APROVADO',resumo:papel==='seguranca'?'V03 · Voltar sem descartar o rascunho.':'Conferido.'}))}
 const f={versao:1,atual:s,historico:[4,5].map(n=>({n,sha:base,estado:'POS_MERGE_OK'})),filaFisica:{versao:1,itens:[{estado:'ADIADA',caso:'V03'}]}}
 const gravar=()=>salvar(join(d,'estado.json'),f)
 gravar()
 salvar(join(e,'fila.csv'),'id;Título;fase\r\nT06;"Entrada; família";ativa\r\n')
 salvar(join(e,'HANDOFF-SESSION.md'),'permanente')
 salvar(join(d,passo+'.md'),'\uFEFF'+segredo)
 salvar(join(d,'eventos.jsonl'),JSON.stringify({tarefa:'T06',tipo:'fluxo',etapa:'FILA_PAUSA',quando:t0,papel:'coordenacao',chave:passo})+'\n{"parcial":')
 salvar(join(d,'sinal.json'),{versao:1,tarefa:'T06',etapa:'FILA_PAUSA',quando:t0})
 const c=contextoMonitorV5(r)
 const ocupar=()=>{
   const dono={id:'06',pid:57,inicio:instante(),executor:'s06-continuar',reserva:'teste'}
   salvar(join(g,'fabrica-afk.lock'),dono)
   salvar(join(e,'s06-auto.lock'),dono)
   salvar(join(d,'sinal.json'),{versao:1,pid:dono.pid,tarefa:'T06',inicio:dono.inicio,quando:instante(),etapa:'EM_CURSO'})
 }
 return {r,c,g,e,d,w,sha,base,s,f,gravar,ocupar}
}
function retrato(p){
 const arquivos={}
 for(const nome of fs.readdirSync(p,{recursive:true}).sort()){
   const arq=join(p,nome),st=fs.lstatSync(arq)
   arquivos[nome]=[st.mtimeMs,st.mode,st.isFile()?hash(fs.readFileSync(arq)):null]
 }
 return arquivos
}
test('A pausa em REVISAR não vira aprovação. O Git mostra o commit com worktree limpo',async t=>{
 const {r,c,w}=preparar(t)
 assert.equal(git(w,'status','--porcelain'),'')
 const inicio=retrato(r)
 const x=await dadosMonitorV5(c)
 assert.deepEqual(retrato(r),inicio)
 assert.equal(x.status,'PAUSADA')
 assert.equal(x.revisao.recebidos,3)
 assert.deepEqual(x.revisao.correcao,['seguranca'])
 assert.deepEqual(x.revisao.pendentes,['verificacao'])
 assert.equal(x.passagens[0].estado,'Íntegra')
 assert.equal(x.itens.length,19);assert.equal(x.itens.filter(i=>i.estado==='INTEGRADA').length,2)
 const item=x.itens.find(i=>i.id===x.foco)
 assert.equal(item.titulo,'Entrada; família')
 assert.equal(item.gitEstado,'HEAD e branch conferem')
 assert.equal(item.arquivos.length,1)
 assert.match(JSON.stringify(item.arquivos),/valor = 1/)
 assert.equal(item.omitidos,1)
 assert.equal(item.revisoes.filter(x=>x.resultado==='APROVADO').length,2)
 for(const valor of [segredo,passo,'ocultar-isto',r,'conversa-codigo'])assert.ok(!JSON.stringify(x).includes(valor))
})
test('Reservas e heartbeat iguais indicam atividade. Reservas antigas ou em conflito não a comprovam',async t=>{
 const {r,c,e,g,d,ocupar}=preparar(t)
 ocupar()
 const antes=retrato(r)
 assert.equal((await dadosMonitorV5(c)).status,'RODANDO')
 assert.deepEqual(retrato(r),antes)
 const sinal=JSON.parse(ler(join(d,'sinal.json')))
 sinal.quando=new Date(Date.now()-120000).toISOString()
 salvar(join(d,'sinal.json'),sinal)
 assert.equal((await dadosMonitorV5(c)).status,'RESERVADA')
 salvar(join(g,'fabrica-afk.lock'),'de outro processo')
 assert.equal((await dadosMonitorV5(c)).status,'RESERVADA')
 salvar(join(d,'PAUSAR'),'solicitada')
 assert.equal((await dadosMonitorV5(c)).status,'PAUSA_SOLICITADA')
 assert.equal(ler(join(g,'fabrica-afk.lock')),'de outro processo')
 assert.ok(fs.existsSync(join(e,'s06-auto.lock')))
})
test('Desconsidera pareceres de outro SHA, papéis duplicados, conversas repetidas e fim sem recibo',async t=>{
 const {c,s,d,gravar}=preparar(t)
 s.revisoes[1].sha='f'.repeat(40)
 s.revisoes[0].conversa=s.revisoes[2].conversa
 s.revisaoParalela.participantes.verificacao.estado='APROVADO'
 gravar()
 salvar(join(d,'eventos.jsonl'),JSON.stringify({tipo:'fim',tarefa:'T06',resultado:'APROVADO',quando:instante()})+'\n')
 const view=await dadosMonitorV5(c)
 assert.equal(view.revisao.recebidos,0)
 assert.equal(view.revisao.descartados,3)
 assert.equal(view.itens.find(x=>x.id===view.atual).revisoes[0].resultado,'PENDENTE')
 s.revisoes[0].conversa='terceira';s.revisoes.push({...s.revisoes[0],conversa:'quarta'});gravar()
 assert.equal((await dadosMonitorV5(c)).revisao.recebidos,1)
})
test('Uma passagem alterada fica intacta. O observador ignora chaves não válidas',async t=>{
 const {c,s,d,gravar}=preparar(t)
 const path=join(d,passo+'.md')
 salvar(path,'conteúdo posterior')
 s.passagens.codigo={chave:'../outros',digest:hash('teste')};gravar()
 const resp=await dadosMonitorV5(c)
 assert.deepEqual(resp.passagens.map(x=>x.estado),['Divergente','Referência inválida'])
 assert.equal(ler(path),'conteúdo posterior')
 fs.unlinkSync(path)
 assert.equal((await dadosMonitorV5(c)).passagens[0].estado,'Ausente')
})
test('O servidor acompanha novas gravações sem mudar o estado, a fila, o Git ou as reservas',async t=>{
 const {c,r,s,ocupar,gravar}=preparar(t)
 const app=await servir(c,dadosMonitorV5)
 t.after(app.fechar)
 const u=new URL(app.url),headers={'X-Fabrica':u.hash.slice(1)},api=u.origin+'/dados'
 const get=async path=>(await fetch(api+path,{headers})).json()
 assert.equal((await fetch(api)).status,403)
 assert.equal((await fetch(api,{headers,method:'POST'})).status,403)
 assert.equal((await fetch(api+'?id=T99',{headers})).status,409)
 assert.equal((await get('')).status,'PAUSADA')
 ocupar()
 s.revisoes.push({...s.revisoes[0],papel:'verificacao',conversa:'unica'});gravar()
 const antes=retrato(r)
 const x=await get('')
 assert.equal(x.status,'RODANDO')
 assert.equal(x.revisao.recebidos,4)
 assert.equal((await get('?id=T04')).atual,'T04')
 assert.deepEqual(retrato(r),antes)
})
test('Em CONSTRUIR o diff cobre as alterações não commitadas e arquivos novos sem executar filtros',async t=>{
 const {r,c,w,s,gravar}=preparar(t)
 delete s.sha;s.revisoes=[];s.fase='CONSTRUIR';gravar()
 salvar(join(w,'novo.test.mjs'),'console.log(42)\n')
 salvar(join(w,'mobile','FamilyStart.tsx'),'export const valor = 2\n')
 salvar(join(w,'.gitattributes'),'*.tsx filter=teste\n')
 git(w,'config','filter.teste.clean','exit 74')
 git(w,'config','filter.teste.required','true')
 const antes=retrato(r)
 const view=await dadosMonitorV5(c)
 const item=view.itens.find(x=>x.id==='T06')
 assert.ok(item.arquivos.some(x=>x.path==='novo.test.mjs'))
 assert.match(JSON.stringify(item.arquivos),/valor = 2/)
 assert.deepEqual(retrato(r),antes)
})
test('A CLI observa mesmo com reservas. Recusa opções de execução e o perfil afk fica de fora',t=>{
 const {r,ocupar}=preparar(t)
 ocupar()
 const antes=retrato(r)
 const chamada=args=>spawnSync(process.execPath,[cli,'dashboard','06',...args],{cwd:r,encoding:'utf8',timeout:5000})
 const a=chamada(['--uma-vez','--sem-diff'])
 assert.equal(a.status,0,a.stderr)
 assert.match(a.stdout,/RODANDO.*3\/4/)
 assert.equal(chamada(['--uma-vez','--push']).status,1)
 assert.equal(chamada(['--uma-vez','afk']).status,1)
 assert.deepEqual(retrato(r),antes)
})
test('Uma troca de estado durante a consulta impede combinar dois cartões',async()=>{
 let n=0
 await assert.rejects(lerV5({ler:nome=>nome==='estado.json'?JSON.stringify({versao:1,atual:{n:4+n++,fase:'REVISAR'},historico:[]}):null,
   reservas:()=>({sprint:null,git:null,extra:null})}),/Transição/)
})
test('Inventário distingue o usuário da raiz e dos arquivos do worktree, sem replicar ou instalar',t=>{
 const {r,w}=preparar(t)
 const home=join(r,'outro')
 for(const [raiz,nome] of [[r,'ponytail-review'],[w,'ponytail'],[home,'code-review']])salvar(join(raiz,'.agents','skills',nome,'SKILL.md'),'---\nname: '+nome+'\n---\nExemplo')
 const antes=retrato(r),v=inventarioSkills(r,home)
 assert.deepEqual(v.find(x=>x.local==='Usuário').nomes,['code-review'])
 assert.deepEqual(v.find(x=>x.local==='Raiz').nomes,['ponytail-review'])
 assert.deepEqual(v.find(x=>x.local==='s06-t06').nomes,['ponytail'])
 assert.deepEqual(retrato(r),antes)
})

function pastaLeitura(local,log){
 const verificar=(nome,op)=>{
   assert.equal(op.create,false)
   assert.ok(!/[\\/]/.test(nome)&&nome!=='..')
   log.push(nome)
   const path=join(local,nome)
   if(!fs.existsSync(path))throw Object.assign(Error('ausente'),{name:'NotFoundError'})
   return path
 }
 return {name:local.split(/[\\/]/).at(-1),
   async getDirectoryHandle(nome,op){return pastaLeitura(verificar(nome,op),log)},
   async getFileHandle(nome,op){const path=verificar(nome,op);return {getFile:async()=>new Blob([fs.readFileSync(path)])}}
 }
}
function executarHTML(h,raiz){
 const script=h.split('<script>')[1].split('</script>')[0]
 const controles={},log=[],animacao=[]
 const document={getElementById(id){return controles[id]??={value:'0',dataset:{},scrollTo(){},setAttribute(name,value){this[name]=value}}},querySelector(){return {offsetLeft:0,offsetTop:0}}}
 const window={isSecureContext:true,showDirectoryPicker:async op=>{assert.equal(op.mode,'read');return pastaLeitura(raiz,log)}}
 runInNewContext(script,{crypto:webcrypto,TextEncoder,document,window,location:{hash:''},setInterval(fn,ms){assert.equal(ms,2000);animacao.push(fn)}})
 const clique=dataset=>controles.app.onclick({target:{closest:()=>({dataset})}})
 return {el:controles,clique,log,animacao}
}
test('HTML sem servidor pede só leitura e acompanha mudança da V5 sem rede, chaves ou aprovações inventadas',async t=>{
 const {r,ocupar}=preparar(t)
 const pagina=gerarHTML()
 assert.ok(!/fetch\(|createWritable\(|writeFile|localStorage|sendBeacon|XMLHttpRequest/.test(pagina))
 for(const tag of ['script','style']){
    const bloco=pagina.split('<'+tag+'>')[1].split('</'+tag+'>')[0]
    assert.ok(pagina.includes('sha256-'+createHash('sha256').update(bloco).digest('base64')))
 }
 assert.ok(pagina.includes("connect-src 'none'"))
 const antes=retrato(r)
 const {el,clique,log,animacao}=executarHTML(pagina,r)
 assert.match(el.app.innerHTML,/Abrir pasta/)
 await el.escolher.onclick()
 assert.equal(el.notify['aria-pressed'],'false')
 assert.equal(el.notify['aria-label'],'Ativar alertas')
 assert.match(el.app.innerHTML,/3 de 4 pareceres/)
 assert.match(el.app.innerHTML,/2 aprovações · 1 pedido de correção · 1 pendente/)
 assert.match(el.app.innerHTML,/V03 · Voltar/)
 assert.match(el.connection.innerHTML,/Em pausa/)
 clique({tab:'pass'});assert.match(el.app.innerHTML,/Íntegra/)
 assert.ok(!el.app.innerHTML.includes(passo)&&!el.app.innerHTML.includes(segredo))
 clique({tab:'code'});assert.match(el.app.innerHTML,/versão local com Node/)
 clique({tab:'prove'});assert.match(el.app.innerHTML,/ADIADA · V03/)
 assert.deepEqual(retrato(r),antes)
 assert.ok(!log.includes('HANDOFF-SESSION.md')&&!log.includes('sessions'))
 ocupar();await animacao[0]()
 assert.match(el.connection.innerHTML,/Em execução/)
 assert.equal(animacao.length,1)
})
test('Pasta execucao sem acesso ao Git mantém a limitação visível e não confirma execução',async t=>{
 const {e,ocupar}=preparar(t)
 ocupar()
 const {el,log}=executarHTML(gerarHTML(),e)
 await el.escolher.onclick()
 assert.match(el.app.innerHTML,/Git não consultado/)
 assert.match(el.connection.innerHTML,/Reserva presente/)
 assert.equal(log.includes('.git'),false)
})
test('Uma consulta normal sem diff não executa comandos do controlador nem escreve no diretório',async t=>{
 const {r,d}=preparar(t)
 const c=contextoMonitorV5(r,{semDiff:true})
 const antes=retrato(r)
 const v=await dadosMonitorV5(c)
 assert.equal(v.itens.find(i=>i.id===v.atual).arquivos.length,0)
 assert.deepEqual(retrato(r),antes)
 salvar(join(d,'estado.json'),{versao:2,atual:null,historico:[]})
 await assert.rejects(dadosMonitorV5(c),/Formato/)
})

test('Uma sessão nova não herda consumo antigo e só exibe medições do agente correto',async t=>{
 const {s,c,d,gravar,ocupar}=preparar(t)
 ocupar()
 const p=s.revisaoParalela.participantes.verificacao
 const agora=Date.now(),em=seg=>new Date(agora+seg*1000).toISOString()
 Object.assign(p,{estado:'EM_ANALISE',pct:64.9,quando:em(-6)})
 const thread='abcde123-1234-1234-1234-001122334455'
 const log=join(d,'eventos.jsonl'),reg=(tipo,dt,dados={})=>JSON.stringify({tarefa:'T06',papel:'verificacao',quando:em(dt),tipo,thread,...dados})+'\n'
 salvar(log,reg('uso',-6,{pct:64.9})+reg('nova_sessao',-4)+reg('inicio',-3))
 gravar()
 const medir=async()=> (await dadosMonitorV5(c)).agentes.find(a=>a.papel==='verificacao')
 assert.equal((await medir()).pct,null)
 p.pct=58.4;p.quando=em(-2);gravar()
 let a=await medir()
 assert.equal(a.pct,58.4);assert.equal(a.ativo,true);assert.equal(a.medidaEm,p.quando)
 fs.appendFileSync(log,reg('preparar_handoff',-1,{pct:60.3}))
 a=await medir();assert.equal(a.pct,60.3);assert.equal(a.marco,'preparar_handoff')
 fs.appendFileSync(log,reg('corte',0,{pct:65.2})+reg('fim',1,{pct:65.2}))
 a=await medir();assert.equal(a.ativo,false);assert.equal(a.marco,'corte')
 assert.ok(!JSON.stringify(a).includes(thread))
})
test('Entrega da V5 distingue PR, CI, pedido de merge, integração, pós-merge e histórico',async t=>{
 const {s,f,c,base,sha,gravar}=preparar(t)
 const item=async()=>{gravar();return (await dadosMonitorV5(c,'T06')).itens.find(x=>x.id==='T06')}
 Object.assign(s,{fase:'ACOMPANHAR',pr:45,remoto:'ci'})
 let x=await item()
 assert.equal(x.pr,45);assert.equal(x.entrega.remoto,'ci');assert.equal(x.entrega.integrada,null)
 s.mergePedido=true;s.remoto='liberada';x=await item()
 assert.equal(x.entrega.pedido,true);assert.equal(x.entrega.integrada,null)
 s.merge='f'.repeat(40);s.fase='POS_MERGE';x=await item()
 assert.equal(x.entrega.integrada,'f'.repeat(12))
 f.historico.push({n:6,estado:'POS_MERGE_OK',sha:s.merge,origemFisica:sha,pr:s.pr})
 f.atual={n:7,fase:'ISOLAR',base,rodada:0}
 x=await item();assert.equal(x.entrega.integrada,'f'.repeat(12));assert.equal(x.sha,sha.slice(0,12))
})
test('Leitura do worktree separa HEAD diferente da base e branch divergente na rodada seguinte',async t=>{
 const {c,s,gravar}=preparar(t)
 Object.assign(s,{fase:'CONSTRUIR',rodada:2,revisoes:[]})
 delete s.sha;delete s.revisaoParalela
 gravar()
 const a=(await dadosMonitorV5(c)).itens.find(x=>x.id==='T06')
 assert.equal(a.gitEstado,'HEAD diferente da base · sem candidata registrada')
 assert.equal(a.recebidos,0)
 assert.equal(a.sha,null)
})
test('Painel acompanha uma única revisão, pausa as setas sem sinal e segue o PR até a próxima tarefa',async t=>{
 const {r,d,s,f,sha,gravar,ocupar}=preparar(t)
 ocupar()
 const sinal=join(d,'sinal.json'),sinalOk=JSON.parse(fs.readFileSync(sinal,'utf8'))
 const p=s.revisaoParalela.participantes.verificacao
 Object.assign(p,{estado:'EM_ANALISE',pct:58.4,quando:instante()})
 gravar()
 const antes=retrato(r)
 const {el,clique,animacao}=executarHTML(gerarHTML(),r)
 await el.escolher.onclick()
 clique({view:'overview'})
 const html=()=>el.app.innerHTML
 const ver=texto=>assert.ok(html().includes(texto),'Esperava '+texto)
 const ativas=()=> (html().match(/class="wire live"/g)||[]).length
 const passoAtual=()=>html().match(/data-step="([^"]+)" title="[^"]+" aria-current="step"/)?.[1]
 assert.equal(passoAtual(),'review')
 assert.equal(ativas(),1)
 ver('3 de 4 pareceres recebidos');ver('Falta o parecer de Verificação. Segurança pediu correção.')
 ver('58,4%');ver('Faltam 1,6 p.p.');ver('60% · Handoff');ver('65% · Troca')
 clique({map:'delivery'});ver('Etapas da entrega');ver('Automático')
 clique({map:'auto'});assert.equal(ativas(),1)
 assert.deepEqual(antes,retrato(r))
 const tick=async()=>{gravar();await animacao[0]()}
 p.pct=60;await tick();ver('Faixa de preparação do handoff')
 p.pct=65;await tick();ver('Limiar de troca atingido')
 salvar(sinal,{...sinalOk,quando:new Date(Date.now()-60000).toISOString()})
 await tick();assert.equal(ativas(),0);assert.ok(!html().includes('station at animada'))
 salvar(sinal,sinalOk)
 Object.assign(s,{fase:'CONSTRUIR',rodada:2,revisoes:[]})
 delete s.sha;delete s.revisaoParalela
 await tick();assert.equal(passoAtual(),'build');ver('Rodada 2 sem candidata registrada')
 assert.equal(ativas(),1)
 Object.assign(s,{fase:'PUBLICAR',sha})
 await tick();assert.equal(passoAtual(),'pr');ver('Etapas da entrega')
 Object.assign(s,{fase:'ACOMPANHAR',pr:42,remoto:'ci'})
 await tick();assert.equal(passoAtual(),'ci');ver('PR #42');ver('Em andamento')
 Object.assign(s,{remoto:'liberada',mergePedido:true})
 await tick();assert.equal(passoAtual(),'merge');ver('Solicitado');assert.ok(!html().includes('Commit integrado'))
 Object.assign(s,{fase:'POS_MERGE',merge:'f'.repeat(40)})
 await tick();assert.equal(passoAtual(),'smoke');ver('Commit integrado · ffffffffffff')
 f.historico.push({n:6,estado:'POS_MERGE_OK',pr:42,sha:s.merge,origemFisica:sha})
 f.atual={n:7,fase:'ISOLAR',rodada:0,base:s.merge}
 salvar(sinal,{...sinalOk,quando:instante(),tarefa:'T07'})
 await tick();assert.equal(passoAtual(),'base');ver('T06 · PR #42 concluída');ver('title-id">T07')
 clique({id:'T06'});await animacao[0]();ver('Seguir T07');assert.equal(ativas(),0)
 assert.ok(!html().includes('station at animada'))
})
test('O aceite da T22 não se confunde com integração automática e não anima uma ação humana',async t=>{
 const {r,d,f,base,ocupar,gravar}=preparar(t)
 ocupar()
 const sinal=join(d,'sinal.json')
 salvar(sinal,{...JSON.parse(fs.readFileSync(sinal,'utf8')),tarefa:'T22'})
 for(let n=6;n<=21;n++)f.historico.push({n,sha:base,estado:n===21?'QUALIFICADA':'POS_MERGE_OK'})
 f.atual={n:22,fase:'ACEITE',rodada:0,base}
 gravar()
 const {el}=executarHTML(gerarHTML(),r)
 await el.escolher.onclick()
 assert.match(el.app.innerHTML,/Aceite humano/)
 assert.match(el.app.innerHTML,/aceite final depende de uma pessoa/)
 assert.doesNotMatch(el.app.innerHTML,/data-step="(?:pr|merge|ci|next)"|station at animada|wire live/)
})
test('Leitura da passagem só aparece com recibo da sessão certa, sem carregar percentual de outra origem',async t=>{
 const {r,d,s,gravar,ocupar}=preparar(t)
 ocupar()
 const p=s.revisaoParalela.participantes.verificacao
 delete p.pct;p.estado='EM_ANALISE';gravar()
 const log=join(d,'eventos.jsonl')
 const anterior='aaaabbbb-0123-4578-1111-0123456789aa',thread='bbbbcccc-0123-4578-1111-0123456789bb'
 const evento=(tipo,campos)=>JSON.stringify({tarefa:'T06',papel:'verificacao',quando:instante(),tipo,...campos})+'\n'
 salvar(log,evento('nova_sessao',{thread})+evento('inicio',{thread})+evento('handoff',{origem:anterior,uso:65.1})+evento('handoff_lido',{destino:anterior}))
 const {el,clique,animacao}=executarHTML(gerarHTML(),r)
 await el.escolher.onclick()
 clique({view:'overview'})
 assert.doesNotMatch(el.app.innerHTML,/class="ctx-receipt"|65,1%/)
 fs.appendFileSync(log,evento('handoff_lido',{destino:thread})+evento('handoff',{origem:thread,uso:42.7}))
 await animacao[0]()
 assert.match(el.app.innerHTML,/Leitura da passagem confirmada · /)
 assert.match(el.app.innerHTML,/class="value">42,7%/)
 fs.appendFileSync(log,evento('nova_sessao',{thread:anterior})+evento('inicio',{thread:anterior}))
 await animacao[0]()
 assert.doesNotMatch(el.app.innerHTML,/class="ctx-receipt"|42,7%/)
})

test('Pausa de produto em construção mostra o relato e H no painel em leitura, sem lote ou passagem privada',async t=>{
 const {previa}=await import('../lib/dashboard.mjs')
 const {c,s,gravar}=preparar(t)
 Object.assign(s,{fase:'CONSTRUIR',rodada:3,revisoes:[],ocorrencia:{tipo:'BLOQUEIO',origem:'PRODUTO'},
   resumo:'Voltar em V03. <elemento> Nenhum escritor foi convocado.',evidencias:'Prova de V13 pendente.',proxima:segredo})
 delete s.sha;delete s.revisaoParalela
 gravar()
 const d=await dadosMonitorV5(c)
 assert.equal(d.status,'PAUSADA')
 assert.deepEqual(d.revisao.pendentes,[])
 assert.deepEqual(d.itens.find(t=>t.id===d.foco).revisoes,[])
 assert.doesNotMatch(JSON.stringify(d),new RegExp(segredo))
 d.doctor={fase:'INTERVENCAO',tentativa:0,historico:[],codigo:'PRODUTO_V5',pedido:'Pausa de produto.'}
 const html=previa([{nome:'Pausa',dados:d}])
 const dom={},eventos={},document={documentElement:{setAttribute(){}},getElementById:id=>dom[id]??={value:'0',dataset:{},scrollTo(){}},
   addEventListener:(tipo,fn)=>eventos[tipo]=fn,querySelector(){}}
 runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,location:{hash:''}})
 const clique=dataset=>dom.app.onclick({target:{closest:()=>({dataset})}})
 assert.match(dom.app.innerHTML,/Pausa de produto · T06/)
 assert.match(dom.app.innerHTML,/Sem lote/)
 assert.doesNotMatch(dom.app.innerHTML,/0\/4|0 de 4|<elemento>/)
 eventos.keydown({key:'h',ctrlKey:true})
 assert.doesNotMatch(dom.app.innerHTML,/aria-expanded="true"/)
 eventos.keydown({key:'h'})
 assert.match(dom.app.innerHTML,/aria-expanded="true"/)
 assert.match(dom.app.innerHTML,/Prova de V13 pendente/)
 assert.match(dom.app.innerHTML,/terminal do Doctor/)
 clique({ajuda:'pausa'})
 assert.doesNotMatch(dom.app.innerHTML,/aria-expanded="true"/)
 clique({map:'review'});clique({tab:'review'})
 assert.match(dom.app.innerHTML,/Sem candidata/)
 assert.doesNotMatch(dom.app.innerHTML,/0 de 4|0\/4|Aguardando 4|passagem que não pode sair/)
})

test('Painel · distingue dois pareceres preservados e os novos, ocultando o aviso quando muda o SHA',async t=>{
 const {previa}=await import('../lib/dashboard.mjs')
 const {c,s,gravar}=preparar(t)
 const faltam=['verificacao','seguranca']
 s.revisoes=s.revisoes.filter(v=>!faltam.includes(v.papel))
 gravar()
 const d=await dadosMonitorV5(c),atual=d.itens.find(x=>x.id===d.foco)
 d.doctor={fase:'EXECUTAR',tentativa:1,causa:'RECIBO_REVISAO',historico:[],
   exclusiva:{papeis:faltam,recebidos:2,alvo:d.foco,candidata:atual.sha,rodada:atual.rodada}}
 const tela=()=>{
   const html=previa([{nome:'Revisão',dados:d}])
   const dom={},document={documentElement:{setAttribute(){}},getElementById:id=>dom[id]??={value:'0',dataset:{},scrollTo(){}},querySelector(){}}
   runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,location:{hash:''}})
   return dom.app.innerHTML
 }
 assert.match(tela(),/2 pareceres preservados · 0 de 2 novos pareceres recebidos/)
 for(const [i,papel] of faltam.entries()){
   Object.assign(atual.revisoes.find(x=>x.papel===papel),{recebida:true,resultado:i?'CORRIGIR':'APROVADO'})
   assert.match(tela(),new RegExp((i+1)+' de 2 novos pareceres recebidos'))
 }
 d.doctor.exclusiva.candidata='0'.repeat(12)
 assert.doesNotMatch(tela(),/2 novos pareceres recebidos/)
})
test('An exceptional round stays legible through construction and hands off to the normal next task',async t=>{
 const {r,g,d,f,s,base,gravar,ocupar}=preparar(t)
 ocupar()
 salvar(join(g,'agentic-factory.lock'),{executor:'agentic-factory-preflight',pid:61})
 Object.assign(s,{fase:'CONSTRUIR',rodada:4,revisoes:[]})
 delete s.sha;delete s.revisaoParalela
 gravar()
 const before=retrato(r)
 const {el,animacao}=executarHTML(gerarHTML(),r)
 await el.escolher.onclick()
 assert.match(el.app.innerHTML,/Rodada 4 · excepcional/)
 assert.doesNotMatch(el.app.innerHTML,/Rodada 4\/3/)
 assert.match(el.app.innerHTML,/Sem lote/)
 assert.deepEqual(retrato(r),before)
 f.historico.push({n:6,estado:'POS_MERGE_OK',sha:base})
 f.atual={n:7,fase:'CONSTRUIR',rodada:1,base,revisoes:[]}
 salvar(join(d,'sinal.json'),{...JSON.parse(ler(join(d,'sinal.json'))),tarefa:'T07',quando:instante()})
 gravar()
 await animacao[0]()
 assert.match(el.app.innerHTML,/Rodada 1\/3/)
 assert.doesNotMatch(el.app.innerHTML,/Rodada 4 · excepcional/)
})
test('A live controller waiting for input stops the flow, never rewrites project data and drops stale requests',async t=>{
 const {r,c,d,ocupar}=preparar(t)
 ocupar()
 const path=join(d,'sinal.json')
 const pulse=JSON.parse(ler(path))
 const {el,animacao}=executarHTML(gerarHTML(),r)
 await el.escolher.onclick()
 assert.match(el.connection.innerHTML,/Em execução/)
 const update=async(etapa,offset=0)=>{
   salvar(path,{...pulse,etapa,quando:new Date(Date.now()+offset).toISOString()})
   const before=retrato(r)
   await animacao[0]()
   const status=await dadosMonitorV5(c)
   assert.deepEqual(retrato(r),before)
   return status
 }
 const waiting=await update('AGUARDAR_RESPOSTA')
 assert.match(el.connection.innerHTML,/Aguardando resposta/)
 assert.match(el.app.innerHTML,/terminal original/)
 assert.doesNotMatch(el.app.innerHTML,/station at animada|wire live/)
 assert.equal(waiting.status,'AGUARDA_RESPOSTA')
 const retry=await update('ENTRADA_INVALIDA',1000)
 assert.equal(retry.notificacao,waiting.notificacao)
 assert.match(el.connection.innerHTML,/Aguardando resposta/)
 const expired=await update('AGUARDAR_RESPOSTA',-60000)
 assert.equal(expired.status,'RESERVADA')
 assert.doesNotMatch(el.connection.innerHTML,/Aguardando resposta|Em execução/)
 assert.match(el.app.innerHTML,/Preserve as reservas/)
 await update('EM_CURSO')
 assert.match(el.connection.innerHTML,/Em execução/)
 assert.doesNotMatch(el.app.innerHTML,/Responda no terminal original/)
})

test('A confirmed limit preserves the verdicts, prioritizes corrections and clears on a new state',async t=>{
 const {r,s,c,gravar,ocupar}=preparar(t)
 Object.assign(s,{fase:'LIMITE',rodada:4,ocorrencia:{tipo:'CODIGO',origem:'REVISAO'}})
 s.revisoes=['verificacao','codigo','limpeza','seguranca'].map((papel,i)=>({
   papel,base:s.base,sha:s.sha,rodada:s.rodada,conversa:'sample-'+i,provasLocais:'OK',
   resultado:i%2?'CORRIGIR':'APROVADO',resumo:i%2?'Rever cálculo da tarifa.':'Tarifa aprovada.'
 }))
 s.revisoes.push({...s.revisoes[0],rodada:3,resultado:'CORRIGIR',resumo:'Dado de outra rodada'})
 gravar()
 const before=retrato(r)
 const {el,animacao,clique}=executarHTML(gerarHTML(),r)
 await el.escolher.onclick()
 const snapshot=await dadosMonitorV5(c)
 assert.match(snapshot.proxima,/Não repita a construção/)
 assert.match(snapshot.proxima,/código, segurança/)
 assert.doesNotMatch(snapshot.proxima,/tarifa|verificação|último diagnóstico/)
 const html=el.app.innerHTML
 assert.match(html,/Limite de rodadas atingido/)
 assert.match(html,/Não repita a construção/)
 assert.match(html,/4 de 4 pareceres recebidos/)
 assert.match(html,/2 pedidos de correção/)
 assert.match(html,/Rever cálculo da tarifa\.[\s\S]*Tarifa aprovada\./)
 assert.doesNotMatch(html,/Aguardando o início desta tarefa|Dado de outra rodada|[ "]animada"|disponíveis para consolidação/)
 await clique({map:'flow'})
 assert.match(el.app.innerHTML,/Sem nova construção/)
 assert.doesNotMatch(el.app.innerHTML,/pode devolver a candidata|Sem etapa ativa neste cartão/)
 await clique({map:'delivery'})
 assert.match(el.app.innerHTML,/Entrega suspensa/)
 assert.doesNotMatch(el.app.innerHTML,/Depois · T07|aparecerá quando/)
 assert.deepEqual(retrato(r),before)
 ocupar()
 await animacao[0]()
 assert.doesNotMatch(el.app.innerHTML,/Limite de rodadas atingido|Não repita a construção/)
})

test('read-only supervision emits one generic notice per stop and releases it on a change of state',async t=>{
 const {central}=await import('../lib/doctor/painel.mjs')
 const {r,s,gravar,ocupar}=preparar(t)
 Object.assign(s,{fase:'LIMITE',rodada:4,ocorrencia:{tipo:'CODIGO',origem:'REVISAO'}})
 s.revisoes=[]
 gravar()
 const before=retrato(r)
 let alerts=0
 const viewer=await central({fonte:'v5',raiz:r,id:'06',web:false,push:false,som:true},()=>{alerts++})
 t.after(()=>viewer.fechar())
 const observe=async()=>{
   await viewer.mudar({fase:'OBSERVAR',mensagem:'Consulta'})
   return (await viewer.pagina()).doctor
 }
 const first=await observe()
 assert.match(first.pedido,/Não repita a construção/)
 assert.ok(!first.pedido.includes(segredo))
 assert.equal((await observe()).evento,first.evento)
 assert.equal(alerts,1)
 assert.deepEqual(retrato(r),before)
 ocupar()
 assert.equal((await observe()).pedido,'')
 assert.equal(alerts,1)
})
