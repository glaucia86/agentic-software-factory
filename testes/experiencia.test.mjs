import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import fs from 'node:fs'
import {EventEmitter} from 'node:events'
import {stripVTControlCharacters as semCores} from 'node:util'
import {git} from '../motor/lib/base.mjs'
import {prepararLab} from '../motor/lib/laboratorio.mjs'
import {doctor} from '../motor/lib/doctor/index.mjs'
import {entrada,produzir} from '../motor/lib/doctor/entrada.mjs'
import {visual} from '../motor/lib/doctor/visual.mjs'

// Simulated review of the existing local lab specification. No model calls.
const review={
  aprovar:()=>true,entrevistar:assert.fail,
  documento:(_,fase,{spec})=>{assert.equal(fase,'PRD');return {markdown:spec,pendencias:[]}},
  pergunta:()=>({pergunta:'',recomendacao:'',motivo:''}),
}
function projeto(t){
  const dir=fs.mkdtempSync(join(tmpdir(),'sprint nova '))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const root=join(dir,'projeto'),arq=join(dir,'Autenticação simples.md')
  fs.mkdirSync(root)
  const c=prepararLab(root),p=JSON.parse(fs.readFileSync(c.plano))
  fs.copyFileSync(c.spec,arq)
  fs.rmSync(join(root,'.factory'),{recursive:true})
  delete p.verificacao
  for(const t of p.tarefas)t.provas=[{criterio:t.titulo,comando:t.redGreen,esperado:'pass 1'}]
  return {root,arq,p}
}
test('C copia a SPEC para a área local e G planeja sem iniciar. A reutiliza o mesmo plano',async t=>{
  const {anexar,podeAnexar}=await import('../motor/lib/doctor/anexo.mjs')
  const {root,arq,p}=projeto(t),r=await doctor({cwd:root})
  const base=git(root,'rev-parse','HEAD')
  assert.equal(podeAnexar(r,root),true)
  const inicio=await anexar(arq,r,root)
  assert.equal(inicio.origem.fonte,'.factory/spec.md')
  assert.equal(podeAnexar(r,root),false)
  assert.equal(inicio.spec,fs.readFileSync(arq,'utf8'))
  const dir=join(root,'.factory/sprint-01'),eventos=[]
  const plano=await produzir(inicio,(k,m)=>eventos.push([k,m]),{...review,cwd:root,soPlano:true,planejador:()=>p,iniciar:assert.fail})
  assert.equal(plano.tarefas.length,3)
  assert.equal(eventos.at(-1)[0],'PLANO')
  for(const path of ['tickets/T01.md','tickets/T02.md','tickets/T03.md','implementation.md','implementation-slices.md','plano.json','dependencias.json','contexto.json'])assert.ok(fs.existsSync(join(dir,path)),path)
  assert.match(fs.readFileSync(join(dir,'tickets/T01.md'),'utf8'),/60%.*65%/)
  assert.equal(fs.existsSync(join(dir,'execucao/estado.json')),false)
  assert.equal(git(root,'status','--porcelain'),'')
  assert.equal(git(root,'rev-parse','HEAD'),base)
  assert.equal(git(root,'branch','--list','factory-local/*'),'')
  let vezes=0
  await produzir(entrada(root),()=>{},{cwd:root,planejador:assert.fail,iniciar(c,o){vezes++;assert.equal(o.repo,null)}})
  assert.equal(vezes,1)
})
test('Anexo recusa reserva, arquivo inválido, concorrência e outra fila sem sobrescrever',async t=>{
  const {anexar}=await import('../motor/lib/doctor/anexo.mjs')
  const {root,arq}=projeto(t),r=await doctor({cwd:root})
  const fab=join(root,'.factory'),lock=join(root,'.git/fabrica-afk.lock')
  fs.writeFileSync(lock,'outro')
  await assert.rejects(anexar(arq,r,root))
  assert.equal(fs.readFileSync(lock,'utf8'),'outro')
  fs.unlinkSync(lock)
  for(const v of ['curto','x'.repeat(72001),'x'.repeat(30)+'\0',Buffer.alloc(40,255)]){
    fs.writeFileSync(arq,v)
    await assert.rejects(anexar(arq,r,root))
  }
  assert.equal(fs.existsSync(fab),false)
  fs.writeFileSync(arq,'Entregar uma funcionalidade por sessão.')
  fs.writeFileSync(join(root,'spec.md'),'Arquivo que apareceu no projeto.')
  await assert.rejects(anexar(arq,r,root))
  assert.equal(fs.existsSync(fab),false)
  fs.unlinkSync(join(root,'spec.md'))
  fs.mkdirSync(join(fab,'sprint-04'),{recursive:true})
  await assert.rejects(anexar(arq,r,root))
  assert.ok(!fs.existsSync(join(fab,'spec.md')))
})
test('Abertura interativa consome a tecla de pulo, restaura cursor e aceita cancelamento',async ()=>{
  const {abertura,quadro}=await import('../motor/lib/doctor/abertura.mjs')
  assert.notDeepEqual(quadro(0),quadro(1))
  assert.match(semCores(quadro(1).join('\n')),/Agentic Software Factory/)
  for(const motivo of ['A','\x03','resize','fim']){
    const entrada=Object.assign(new EventEmitter(),{isTTY:true,isRaw:false,setRawMode(v){this.isRaw=v},resume(){},pause(){}})
    let log=''
    const saida=Object.assign(new EventEmitter(),{isTTY:true,columns:90,rows:30,write(v){log+=v}})
    for(const env of [{NO_COLOR:''},{CI:'1'},{TERM:'dumb'},{FACTORY_MOTION:'0'}])assert.equal(await abertura({entrada,saida,env:{...env,WT_SESSION:'wt'}}),true)
    assert.equal(await abertura({entrada,saida:{...saida,isTTY:false},env:{WT_SESSION:'wt'}}),true)
    assert.equal(log,'')
    const r=abertura({entrada,saida,env:{WT_SESSION:'wt'},duracao:32})
    if(motivo==='resize')saida.emit('resize')
    else if(motivo!=='fim')entrada.emit('data',Buffer.from(motivo))
    assert.equal(await r,motivo!=='\x03')
    assert.equal(entrada.isRaw,false)
    assert.equal(entrada.listenerCount('data')+saida.listenerCount('resize'),0)
    assert.ok(log.includes('\x1b[?1049h')&&log.endsWith('\x1b[?25h\x1b[?1049l'))
  }
})
test('Eventos por horário, tarefa, agente e decisão. Sem controles de terminal ou links privados de terceiros',()=>{
  for(const columns of [32,42,60,75,88,117]){
    const t=visual({isTTY:true,columns},{NO_COLOR:'1'})
    const s=t.linha({t:'T03',papel:'verificacao',fase:'CORRIGIR',info:'\x1b[33mTeste pendente. token=valorprivado http://127.0.0.1:1234/#segredo '+('ab'.repeat(85))})
    assert.match(s,/\d\d:\d\d:\d\d/)
    assert.match(s,/T03/)
    assert.match(s,/Verificação/)
    assert.match(s,/CORRIGIR/)
    assert.doesNotMatch(s,/\x1b|valorprivado|segredo/)
    assert.ok(s.split('\n').every(l=>l.length<columns),s)
  }
})
test('O planejamento solicita to-tickets só com uma instalação habilitada e registra a escolha',async t=>{
  const {Codex}=await import('../motor/lib/codex.mjs')
  const disponivel={name:'to-tickets',path:join(tmpdir(),'to-tickets','SKILL.md'),enabled:true}
  let catalogo,p
  for(const nome of ['conectar','fechar'])t.mock.method(Codex.prototype,nome,async()=>{})
  t.mock.method(Codex.prototype,'listarSkills',async()=>catalogo)
  t.mock.method(Codex.prototype,'nova',async({escrita})=>{assert.equal(escrita,false);return {}})
  t.mock.method(Codex.prototype,'turno',async(ctx,{skills,prompt})=>{
    assert.match(prompt,/antes dos 60%/)
    assert.match(prompt,/65% interrupção/)
    assert.equal(skills.length,catalogo.length===1?1:0)
    if(skills.length)assert.equal(skills[0].path,disponivel.path)
    return {saida:p}
  })
  for(catalogo of [[disponivel],[],[disponivel,disponivel]]){
    const lab=projeto(t)
    p=lab.p
    let nota=''
    fs.copyFileSync(lab.arq,join(lab.root,'spec.md'))
    const planned=await produzir(entrada(lab.root),(k,m)=>{if(k==='PLANO')nota=m},{...review,cwd:lab.root,soPlano:true,iniciar:assert.fail})
    const dados=JSON.parse(fs.readFileSync(join(lab.root,'.factory/sprint-01/contexto.json')))
    const interna=catalogo.length!==1
    assert.equal(dados.etapas.at(-1).orientacaoInterna,interna)
    assert.equal(planned.planningMethod,interna?'internal':'requested')
    const recovered=await produzir(entrada(lab.root),()=>{},{...review,cwd:lab.root,soPlano:true,planejador:assert.fail,iniciar:assert.fail})
    assert.equal(recovered.planningMethod,planned.planningMethod)
    assert.match(nota,interna?/Planejamento interno/:/to-tickets solicitado/)
  }
})
test('C e G são condicionais. Não são oferecidos ao observar uma fila existente',()=>{
  const v=visual({isTTY:true,columns:84},{NO_COLOR:'1'})
  assert.match(v.menu({tipo:'git'},{anexo:true}),/C   Carregar/)
  assert.match(v.menu({tipo:'git'},{novo:{}}),/G   Gerar/)
  for(const tipo of ['v5','nativa']){
    assert.doesNotMatch(v.menu({tipo},{afk:true}),/\b[CG]   /)
  }
})
test('O adaptador conserva integralmente uma fonte desconhecida ou incompleta',async()=>{
  const {apresentarV5}=await import('../motor/compat/terminal-v5.mjs')
  const parcial="if(livre)console.log(nome(),'·',s.fase,'·',papel)"
  assert.equal(apresentarV5(parcial),parcial)
})
test('Abertura cresce com a janela e centraliza a marca acima do título',async()=>{
  const {quadro}=await import('../motor/lib/doctor/abertura.mjs')
  const pronto=quadro(1,40).join('\n')
  assert.match(pronto,/;255;223;0[;m]/,'fachada amarela')
  assert.match(pronto,/;249;249;249[;m]/,'chaminé e quadrados brancos')
  const grande=quadro(1,40).map(semCores)
  const logo=grande.findIndex(l=>l.includes('▀'))
  const nome=grande.findIndex(l=>l.includes('Agentic Software Factory'))
  assert.ok(logo===0&&nome>=20)
  assert.equal(grande[nome].indexOf('Agentic'),8)
  assert.ok(grande.every(l=>l.length<=40))
})
test('A descrição aproveita a largura da tela sem partir o caminho ou ficar solta sob a coluna de status',()=>{
  const valor='O plano está em .factory/sprint-01/implementation-slices.md.'
  const t=visual({isTTY:true,columns:80},{NO_COLOR:'1'})
  const [cab,detalhe,...resto]=t.linha({t:'T01',fase:'PLANEJAR',papel:'coordenacao',info:valor}).split('\n')
  assert.match(cab,/Coordenação.*PLANEJAR/)
  assert.equal(detalhe?.trim(),valor)
  assert.equal(resto.length,0)
})
test('A preparação preserva arquivos rastreados e protege automaticamente .factory já existente',async t=>{
  const {criarRaiz}=await import('../motor/lib/doctor/estrutura.mjs')
  const {contexto}=await import('../motor/lib/base.mjs')
  const {root}=projeto(t),c=contexto(root,'01')
  fs.writeFileSync(join(root,'.git/info/exclude'),'# configuração da pessoa\n')
  const d=join(root,'.factory')
  fs.mkdirSync(d)
  fs.writeFileSync(join(d,'memoria.md'),'Local')
  criarRaiz(c)
  assert.match(fs.readFileSync(join(root,'.git/info/exclude'),'utf8'),/^# configuração da pessoa/)
  assert.equal(git(root,'status','--porcelain'),'')
  git(root,'add','-f','.factory/memoria.md')
  assert.throws(()=>criarRaiz(c),/rastreados/)
  assert.equal(git(root,'ls-files','.factory'),'.factory/memoria.md')
})
test('O plano inclui um mapa do contexto e um roteiro de provas por stack sem editar instruções ou transmitir conteúdo privado',async t=>{
  const {root,arq,p}=projeto(t)
  fs.mkdirSync(join(root,'docs'))
  fs.writeFileSync(join(root,'AGENTS.md'),'# Entrada\nLeia [a visão](docs/rules.md) quando necessário.\n')
  fs.writeFileSync(join(root,'docs/rules.md'),'Dado interno de demonstração 812937')
  fs.writeFileSync(join(root,'pyproject.toml'),'[project]\nname = "busca"\n')
  git(root,'add','AGENTS.md','docs','pyproject.toml')
  git(root,'commit','-qm','Mapa local')
  fs.writeFileSync(join(root,'spec.md'),fs.readFileSync(arq,'utf8')+'\nIntegração RAG e protocolo MCP.')
  await produzir(entrada(root),()=>{},{...review,cwd:root,soPlano:true,planejador:()=>p})
  const ler=n=>fs.readFileSync(join(root,'.factory/sprint-01',n),'utf8')
  const meta=JSON.parse(ler('contexto.json'))
  assert.ok(meta.preparacao?.stacks.includes('Python'))
  assert.equal(meta.preparacao.guias[0].links,1)
  for(const arquitetura of ['MCP','RAG'])assert.ok(meta.preparacao.indicios.includes(arquitetura))
  assert.match(ler('operacao/contexto.md'),/AGENTS.md/)
  assert.match(ler('operacao/harness.md'),/T03/)
  assert.doesNotMatch(ler('contexto.json')+ler('operacao/contexto.md'),/812937/)
  assert.equal(git(root,'status','--porcelain'),'?? spec.md'.trimEnd())
})
test('A reservation recommends observation without promising progress or a second executor',()=>{
  for(const columns of [42,80,120]){
    const view=visual({isTTY:true,columns},{NO_COLOR:'1'})
    const report={tipo:'v5',codigo:'OCUPADO',status:'BLOQUEADO',motivo:'Há uma reserva de execução.',proxima:'Preserve as travas.'}
    const title=view.diagnostico(report)
    const menu=view.menu(report,{painel:'01',persistente:true})
    assert.match(title,/RESERVA DETECTADA/)
    assert.match(title,/Preserve as travas/)
    assert.doesNotMatch(title,/Em execução|BLOQUEADO/)
    assert.equal((menu.match(/\bP   /g)||[]).length,1)
    assert.match(menu.replace(/\s+/g,' '),/P Acompanhar em leitura/)
    assert.doesNotMatch(menu,/supervisionar em AFK/)
    assert.ok((title+menu).split('\n').every(line=>line.length<columns))
    assert.equal(report.status,'BLOQUEADO')
    assert.doesNotMatch(view.menu(report,{}),/\bP   /)
    assert.match(view.diagnostico({...report,codigo:'LIMITE_V5'}),/DECISÃO NECESSÁRIA/)
  }
})
const windowsTerminal=process.platform==='win32'&&process.env.FACTORY_TEST_CONPTY==='1'
async function runTerminal(root){
  const {execFileSync}=await import('node:child_process')
  const args=['-B',join(import.meta.dirname,'terminal_session.py'),process.execPath]
  if(root)args.push(root)
  execFileSync(windowsTerminal?'python':'python3',args,{timeout:windowsTerminal?110000:45000,stdio:'pipe',encoding:'utf8'})
}
if(process.platform==='linux'||windowsTerminal){
  test('Guided setup on a real terminal shows one copy of each event and cancels safely',async()=>{
    await runTerminal()
  })
}
test('guided choices fit narrow windows and keep Enter and help next to the authorization',()=>{
  for(const columns of [24,36,52,80,120]){
    const view=visual({isTTY:true,columns},{NO_COLOR:'1'})
    const text=view.decisao('  A autoriza Codex, escrita em branches locais e testes · Enter mantém o plano > ')
    assert.ok(text.split('\n').every(line=>line.length<columns),text)
    assert.match(text.replace(/\s+/g,' '),/A autoriza Codex/)
    assert.match(text.replace(/\s+/g,' '),/Enter mantém o plano/)
    assert.match(text,/\?\s+Ajuda/)
    assert.ok(text.endsWith(' > '))
  }
})
test('task and evidence events use the ID column and stay aligned for three-digit cards',()=>{
  const view=visual({isTTY:true,columns:108},{NO_COLOR:'1'})
  const head=view.cabecalhoEventos().split('\n')[0]
  for(const [stage,caption] of [['T01','CARTÃO'],['PROVA T123','PROVA']]){
    const line=view.evento(stage,'Revise a evidência.')
    assert.equal(line.indexOf(stage.split(' ').at(-1)),head.indexOf('ID'))
    assert.equal(line.indexOf('Planejamento'),head.indexOf('Agente'))
    assert.equal(line.indexOf(caption),head.indexOf('Etapa'))
    assert.equal(line.indexOf('Revise'),head.indexOf('Descrição'))
  }
})
test('Wide terminal events align wrapped descriptions below their own heading, including in color',()=>{
  for(const columns of [96,104,119,140]){
    for(const env of [{NO_COLOR:'1'},{COLORTERM:'truecolor'}]){
      const t=visual({isTTY:true,columns},env)
      const message='Aguardando a confirmação de leitura da passagem para continuar esta revisão com a mesma candidata e preservar os demais pareceres.'
      const header=semCores(t.cabecalhoEventos())
      const start=header.indexOf('Descrição')
      assert.ok(start>0)
      for(const event of [{papel:'verificacao',t:'T01',fase:'REVISAR'},{fase:'AÇÃO NECESSÁRIA'}]){
        const rows=semCores(t.linha({...event,info:message})).split('\n')
        assert.ok(rows.length>=2)
        assert.equal(rows[0].indexOf('Aguardando'),start)
        assert.equal(rows[0].indexOf(event.fase),header.indexOf('Etapa'))
        assert.equal(rows.map(line=>line.slice(start).trim()).join(' '),message)
        for(const row of rows.slice(1))assert.equal(row.search(/\S/),start)
        assert.ok(rows.every(line=>line.length<columns))
      }
    }
  }
})

async function savedProject(t,manual=false){
  const {anexar}=await import('../motor/lib/doctor/anexo.mjs')
  const {root,arq,p}=projeto(t)
  if(manual)p.preparar=[['npm','ci']]
  const input=await anexar(arq,await doctor({cwd:root}),root)
  const plan=async start=>produzir(start,()=>{},{...review,cwd:root,soPlano:true,planejador:assert.fail,iniciar:assert.fail})
  await produzir(input,()=>{},{...review,cwd:root,soPlano:true,planejador:()=>p,iniciar:assert.fail})
  return {root,input,p,plan,dir:join(root,'.factory/sprint-01')}
}

test('the dashboard hides a pending authorization on the first read after a manual pause',async t=>{
  const {central}=await import('../motor/lib/doctor/painel.mjs')
  const {renderPreparation}=await import('../src/ui/preparation.mts')
  const {root,dir}=await savedProject(t)
  const viewer=await central({fonte:'nativa',id:'01',raiz:root,web:false,som:false,push:false})
  t.after(()=>viewer.fechar())
  const preparation={step:'review',context:'Teste',guides:'',checks:'',skills:''}
  await viewer.mudar({fase:'REVISAR_PLANO',mensagem:'Provas',preparation})
  const html=async()=>{
    const {doctor}=await viewer.pagina()
    return renderPreparation(doctor.preparation,String,doctor)
  }
  for(const marker of [join(root,'.factory/PAUSAR'),join(dir,'execucao/PAUSAR')]){
    assert.match(await html(),/<kbd>A<\/kbd>/)
    fs.writeFileSync(marker,'preservar')
    const stopped=await html()
    assert.doesNotMatch(stopped,/<kbd>A/)
    assert.match(stopped,/Confirmação suspensa/)
    assert.equal(fs.readFileSync(marker,'utf8'),'preservar')
    fs.unlinkSync(marker)
  }
})

test('saved review refuses a different valid plan for the same source and base',async t=>{
  const {guideSetup}=await import('../motor/lib/doctor/setup.mjs')
  const {central}=await import('../motor/lib/doctor/painel.mjs')
  const {root,dir,p,plan}=await savedProject(t)
  const viewer=await central({fonte:'nativa',id:'01',raiz:root,web:false,som:false,push:false})
  t.after(()=>viewer.fechar())
  const updates=[],screens=[]
  let starts=0
  const actions={
    inspect:()=>({context:'Example',guides:'Local',checks:'Tests',skills:'Local'}),
    notify:(fase,mensagem,extra)=>updates.push(viewer.mudar({fase,mensagem,...extra})),
    plan,attach:assert.fail,
    ask:async()=>{
      await Promise.all(updates)
      const page=await viewer.pagina()
      screens.push(page.doctor.preparation.step)
      assert.equal(page.itens.length,3)
      if(screens.length===1)return ''
      fs.renameSync(dir,join(root,'.factory/earlier'))
      p.tarefas[0].titulo='Another option'
      await produzir(entrada(root),()=>{},{...review,cwd:root,soPlano:true,planejador:()=>p,iniciar:assert.fail})
      return 'A'
    },
    implement:async reviewed=>produzir(reviewed,()=>{},{cwd:root,planejador:assert.fail,iniciar(){starts++}})
  }
  await guideSetup(actions,entrada(root))
  await Promise.all(updates)
  assert.equal((await viewer.pagina()).doctor.preparation.step,'saved')
  await assert.rejects(guideSetup(actions,entrada(root)),/mudou/)
  await Promise.all(updates)
  assert.deepEqual(screens,['review','review'])
  assert.equal(starts,0)
  const final=(await viewer.pagina()).doctor.preparation
  assert.equal(final.step,'error')
  assert.equal(final.groups,undefined)
  assert.equal(fs.existsSync(join(dir,'execucao/estado.json')),false)
  assert.equal((await plan(entrada(root))).tarefas[0].titulo,'Another option')
})

test('saved plan removed before confirmation cannot trigger a fresh planning turn',async t=>{
  const {root,dir}=await savedProject(t)
  const selected=entrada(root)
  fs.renameSync(dir,join(root,'.factory/earlier'))
  let calls=0
  await assert.rejects(produzir(selected,()=>{},{cwd:root,planejador(){calls++},iniciar:assert.fail}),/mudou/)
  assert.equal(calls,0)
  assert.equal(fs.existsSync(dir),false)
})

test('manual plan shows cards but offers no implementation in the wizard, menu or dashboard',async t=>{
  const {guideSetup}=await import('../motor/lib/doctor/setup.mjs')
  const {renderPreparation}=await import('../src/ui/preparation.mts')
  const {root,plan}=await savedProject(t,true)
  const input=entrada(root)
  const messages=[]
  await guideSetup({
    ask:assert.fail,plan,implement:assert.fail,attach:assert.fail,
    notify:(stage,text,data)=>messages.push({stage,text,data}),
    inspect:()=>({context:'Example',guides:'Local',checks:'Tests',skills:'Local'})
  },input)
  const last=messages.at(-1)
  assert.equal(last.data.preparation.step,'manual')
  assert.ok(messages.some(m=>m.stage==='T03'))
  assert.match(last.text,/plano.json/)
  const html=renderPreparation(last.data.preparation,String)
  assert.match(html,/plano.json/)
  assert.doesNotMatch(html,/<kbd>A/)
  const menu=visual({columns:96,isTTY:true},{NO_COLOR:'1'}).menu({tipo:'git'},{novo:input,persistente:true})
  assert.match(menu,/plano.json/)
  assert.doesNotMatch(menu,/^\s*A\s+/m)
})

if(process.platform==='linux'||windowsTerminal){
  test('a pause at the decision prompt invalidates A and the same terminal reopens the saved plan',async t=>{
    const {root}=await savedProject(t)
    // The isolated terminal uses the parent as its home. Exercise review with a synthetic AFK grant.
    const {projectStore,configureProvider}=await import('../motor/lib/connections.mjs')
    projectStore(root,join(root,'..')).update('0',p=>configureProvider(p,{
      id:'codex',model:'fixture',identity:'a'.repeat(64),scope:'both'
    }))
    await runTerminal(root)
    assert.equal(git(root,'branch','--list','factory-local/*'),'')
    assert.equal(git(root,'status','--porcelain'),'')
  })
}

test('new and reopened plans each require their own decision and share the same local revision',async t=>{
  const {guideSetup}=await import('../motor/lib/doctor/setup.mjs')
  const {anexar}=await import('../motor/lib/doctor/anexo.mjs')
  const {root,arq,p}=projeto(t)
  const fresh=await anexar(arq,await doctor({cwd:root}),root)
  const options=['G','','A']
  let plans=0,starts=0
  const actions={
    ask:async()=>options.shift()??assert.fail('Unexpected question'),
    notify:()=>{},attach:assert.fail,
    inspect:()=>({context:'Example',guides:'Local',checks:'Tests',skills:'Local'}),
    plan:input=>produzir(input,()=>{},{...review,cwd:root,soPlano:true,planejador:()=>{plans++;return p},iniciar:assert.fail}),
    implement:input=>produzir(input,()=>{},{cwd:root,planejador:assert.fail,iniciar(){starts++}})
  }
  await guideSetup(actions,fresh)
  assert.equal(starts,0)
  const saved=entrada(root)
  await guideSetup(actions,saved)
  assert.equal(entrada(root).planVersion,saved.planVersion)
  assert.deepEqual([plans,starts,options.length],[1,1,0])
})

test('the public wizard counts only guides on card paths and refreshes them without invoking a planner',async t=>{
  const {guideSetup}=await import('../motor/lib/doctor/setup.mjs')
  const {inspectProject,preparationReport}=await import('../motor/lib/project-context.mjs')
  const {root,arq,p}=projeto(t)
  const marker='private_fixture_value'
  for(const dir of ['accounts','accounts/billing','other']){
    fs.mkdirSync(join(root,dir),{recursive:true})
    fs.writeFileSync(join(root,dir,'AGENTS.md'),marker)
  }
  if(process.platform!=='win32')fs.symlinkSync(join(root,'other'),join(root,'alias'),'dir')
  git(root,'add','.')
  git(root,'commit','-qm','Add scoped guide fixtures')
  fs.copyFileSync(arq,join(root,'spec.md'))
  p.tarefas[0].arquivos=['accounts/billing/total.ts','accounts/billing/format.ts']
  p.tarefas[1].arquivos=['accounts/pricing.py']
  if(process.platform!=='win32')p.tarefas[2].arquivos=['alias/entry.go']
  const screens=[],events=[]
  let plans=0
  const actions={
    inspect:spec=>preparationReport(inspectProject(root,[],spec),[]),
    notify:(stage,message,data)=>{
      events.push(message)
      if(stage==='REVISAR_PLANO')screens.push(data.preparation.readiness)
    },
    attach:assert.fail,implement:assert.fail,
    ask:async prompt=>prompt.includes('G autoriza')?'G':'',
    plan:input=>produzir(input,()=>{},{...review,cwd:root,soPlano:true,planejador:()=>{plans++;return p},iniciar:assert.fail})
  }
  for (let n=0;n<2;n++)await guideSetup(actions,entrada(root))
  assert.equal(plans,1)
  assert.deepEqual(screens[0],screens[1])
  const [a,b,c]=screens[0].cards
  assert.match(a.context,/2 guias no escopo/)
  assert.match(b.context,/1 guia no escopo/)
  if(process.platform!=='win32'){
    assert.match(c.context,/guias a confirmar/)
    assert.doesNotMatch(c.context,/1 guia/)
  }
  assert.ok(events.some(line=>line.includes('2 guias no escopo')))
  assert.doesNotMatch(JSON.stringify([screens,events]),/private_fixture_value|accounts|billing|alias\/entry/)
  assert.equal(fs.readFileSync(join(root,'accounts','AGENTS.md'),'utf8'),marker)
  assert.equal(fs.existsSync(join(root,'.factory/sprint-01/execucao/estado.json')),false)
})
