#!/usr/bin/env node
/**
 * Lubbli · Painel local da Sprint 06. Node.js 22+. Sem instalação, rede ou dependências.
 * node Lubbli-S06-Painel.mjs [--uma-vez] [--projeto CAMINHO]
 * Somente leitura. Lê o registro do AFK e a telemetria JSONL do Codex.
 * Não executa o Codex, não altera a fábrica e não imprime conteúdo de mensagens ou comandos.
 * A referência de exibição da TUI é o Codex CLI 0.180.0, codex-rs/tui/src/token_usage.rs.
 */
import {openSync,closeSync,readSync,fstatSync,lstatSync,readdirSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {stripVTControlCharacters} from 'node:util'

const idx=process.argv.indexOf('--projeto')
const projeto=resolve(idx>=2 && process.argv[idx+1] || (process.platform==='win32'?'C:\\Labs\\lubbli':process.cwd()))
const exec=join(projeto,'.factory','sprint-06','execucao')
const arquivo=join(exec,'s06-auto.jsonl')
const sessions=join(process.env.CODEX_HOME||join(homedir(),'.codex'),'sessions')
const once=process.argv.includes('--uma-vez')
const vivo=process.stdout.isTTY&&!once
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const identificador=s=>typeof s==='string'&&uuid.test(s)?s.toLowerCase():''
const numero=x=>Number.isFinite(x)&&x>0
const relogio=new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const hora=x=>x?relogio.format(x):'--:--:--'
const tipo=s=>typeof s==='string'?s.toLowerCase().replace(/[^a-z]/g,''):''
const horario=s=>Date.parse(s)||0
const valido=s=>typeof s==='string'&&/^[\p{L}\p{M}\d _./:-]{1,85}$/u.test(s)&&!/\d{6}/.test(s)
const nome=s=>valido(s)?s.trim().replace(/^\/?root\//,'').slice(0,60):''
function lerArquivo(path,ler) {
  if(!lstatSync(path).isFile())throw Error('Indisponível')
  const fd=openSync(path,'r')
  try{return ler(fd,fstatSync(fd))}finally{closeSync(fd)}
}
function trecho(fd,pos,limite){
  const b=Buffer.allocUnsafe(limite)
  return b.subarray(0,readSync(fd,b,0,limite,pos))
}
function controle(){
  const dados=lerArquivo(arquivo,(fd,st)=>{
    const n=Math.min(st.size,512*1024)
    return trecho(fd,st.size-n,n).toString('utf8').split('\n')
  })
  dados.pop() // O AFK acrescenta a quebra de linha no final de cada registro.
  const itens=[]
  for(const s of dados){try{const r=JSON.parse(s.replace(/^\uFEFF/,''));if(r?.evento)itens.push(r)}catch{}}
  const i=itens.findLastIndex(r=>r.evento==='inicio'||r.evento==='servidor')
  if(i<0)return null
  const r=itens[i], id=identificador(r.thread)
  if(!id||!/^T(?:0[1-9]|1\d|2[0-2])$/.test(r.t))return null
  const seq=itens.slice(i).filter(x=>x.thread===r.thread)
  const last=seq.at(-1), rodada=String(r.rodada??'')
  return {id,t:r.t,desde:horario(r.data),rodada:/^[0-3](?:\/3)?$/.test(rodada)?rodada.split('/')[0]:'',
    fim:seq.some(x=>x.evento==='fim'),trava:existsSync(join(exec,'s06-auto.lock')),
    etapa:({HANDOFF:'Handoff',INTEGRADA:'Integrada',CANDIDATA_PRONTA:'Candidata pronta',BLOQUEADA:'Bloqueada',
      JA_ATENDIDA:'Já atendida',sinal_recebido:'Conferindo o resultado',controle_validado:'Resultado validado'})[last?.evento]||'',
    salvo:seq.findLast(x=>x.evento==='controle_validado'&&numero(x.contexto))}
}
let chave='',raiz, agentes=new Map(), fontes=new Map(), outros=new Set(), achados=new Map()
let ultimoInventario=0, parcial=false, atraso=false
function agente(id,label=''){
  if(!id||(!agentes.has(id)&&agentes.size>=160))return
  if(!agentes.has(id))agentes.set(id,{id,label:'',fase:'',quando:0,ultimo:0,acao:'',uso:null})
  const a=agentes.get(id)
  const apelido=nome(label)
  if(apelido&&id!==raiz?.id&&(!a.label||String(label).includes('/')))a.label=apelido
  return a
}
function iniciar(c){
  chave=c.id+'|'+c.t+'|'+c.desde
  agentes.clear();fontes.clear();outros.clear();achados.clear()
  ultimoInventario=0; parcial=false
  raiz=agente(c.id)
  raiz.label='Orquestrador'
}
function evento(a,ts,fase,acao){
  if(!a||!ts)return
  if(fase&&ts>=a.quando){a.fase=fase;a.quando=ts}
  if(acao&&ts>=a.ultimo){a.ultimo=ts;a.acao=acao}
}
function uso(a,ts,info){
  const n=info?.last_token_usage?.total_tokens??info?.last?.totalTokens
  const w=info?.model_context_window??info?.modelContextWindow
  if(!numero(n)||!numero(w)||!ts||ts<(a.uso?.ts||0))return
  // O AFK usa a fração bruta. A TUI 0.180 desconta a reserva fixa do numerador e denominador.
  const livre=w>12000?Math.round(100*Math.max(0,w-Math.max(n,12000))/(w-12000)):null
  a.uso={ts,n,w,afk:100*n/w,livre}
}
function mudarFilho(a,id,label,kind,ts,acao=''){
  id=identificador(id)
  if(!id||id===a.id||id===raiz.id)return
  const f=agente(id,label)
  if(!f)return
  let k=tipo(typeof kind==='object'&&kind?Object.keys(kind)[0]:kind)
  const estado=({started:'Iniciado',running:'Em execução',pendinginit:'Preparando',completed:'Concluído',
    interrupted:'Interrompido',closed:'Encerrado',shutdown:'Encerrado',errored:'Erro',failed:'Erro',interacted:'Interação'})[k]
  evento(f,ts,estado,acao||({started:'Início',interacted:'Interação',completed:'Conclusão',interrupted:'Interrupção'})[k])
}
function atividade(a,o,ts){
  const tipoItem=tipo(o?.type)
  if(tipoItem==='subagentactivity'){
    mudarFilho(a,o.agent_thread_id??o.agentThreadId,o.agent_path??o.agentPath,o.kind,ts)
    return
  }
  if(tipoItem==='collabagenttoolcall'||tipoItem==='collabwaitingend'){
    const estados=o.agents_states??o.agentsStates??o.statuses??{}
    for(const ref of o.receiver_agents||[])mudarFilho(a,ref.thread_id,ref.agent_nickname||ref.agent_role,null,ts)
    const ids=o.receiver_thread_ids??o.receiverThreadIds??[]
    for(const id of new Set([...ids,...Object.keys(estados)]))
      mudarFilho(a,id,'',estados[id]||(tipo(o.tool)==='spawnagent'?'started':''),ts)
  }else if(tipoItem==='collabagentspawnend'){
    mudarFilho(a,o.new_thread_id,o.new_agent_nickname||o.new_agent_role,o.status||'started',ts)
  }else if(['collabagentinteractionend','collabcloseend','collabresumeend'].includes(tipoItem)){
    mudarFilho(a,o.receiver_thread_id,o.receiver_agent_nickname,o.status||(tipoItem==='collabcloseend'?'closed':'interacted'),ts)
  }
}
function categoria(item){
  const t=tipo(item?.type), op=tipo(item?.name)
  if(t==='commandexecution'||t==='execcommandend'||['execcommand','shell','shellcommand','writestdin'].includes(op)){
    // Somente o nome genérico da operação vai à tela.
    const s=String(item.command||item.arguments||'').slice(0,1800)
    if(/\b(playwright|pytest|vitest|jest|test|verify|unittest)\b/i.test(s))return 'Testes'
    if(/\b(gradlew|gradle|assembleDebug|assembleRelease)\b/i.test(s))return 'Build Android'
    if(/\b(git|gh)(\.exe)?\b/i.test(s))return 'Git / GitHub'
    return 'Terminal'
  }
  if(['filechange','patchapplyend'].includes(t)||op==='applypatch')return 'Edição'
  if(['functioncall','customtoolcall','mcptoolcall','dynamictoolcall'].includes(t))
    return ['spawnagent','waitagent','sendmessage','followuptask','closeagent'].includes(op)?'Coordenação':'Ferramenta'
  if(['functioncalloutput','customtoolcalloutput'].includes(t))return 'Retorno de ferramenta'
  return ({agentmessage:'Mensagem',plan:'Plano',websearch:'Pesquisa',collabagenttoolcall:'Coordenação',contextcompacted:'Compactação'})[t]
}
function processar(a,r,c){
  const p=r?.payload,ts=horario(r?.timestamp),t=tipo(r?.type)
  if(!p||!ts||t==='sessionmeta')return
  if(p.thread_id&&identificador(p.thread_id)!==a.id)return
  const e=tipo(p.type)
  // O mesmo orquestrador pode atravessar vários cartões. Preserve o último uso da janela.
  if(t==='eventmsg'&&e==='tokencount'&&(a===raiz||ts>=c.desde))uso(a,ts,p.info)
  if(ts<c.desde)return
  if(t==='responseitem'){
    evento(a,ts,'',categoria(p))
    return
  }
  if(t!=='eventmsg')return
  if(['taskstarted','turnstarted'].includes(e))evento(a,ts,'Em execução','Início do turno')
  else if(['taskcomplete','turncomplete','turncompleted'].includes(e))evento(a,ts,p.error?'Erro':'Turno concluído','Fim do turno')
  else if(['turnaborted','taskaborted'].includes(e))evento(a,ts,'Interrompido','Interrupção')
  else if(e==='error')evento(a,ts,'Erro','Erro registrado')
  else if(e==='tokencount'){if(!a.ultimo&&a.uso)evento(a,ts,'','Telemetria')}
  else{
    const item=['itemcompleted','itemstarted'].includes(e)?p.item:p
    atividade(a,item,ts)
    evento(a,ts,'',categoria(item))
  }
}

// Lê apenas metadados no início dos arquivos da data. O corpo só é lido após confirmar a relação.
// IDs não vêm de mensagens de agentes ou de linhas de comando.
function pastas(c){
  const dias=new Set()
  const ms=c.id[14]==='7'?parseInt(c.id.replaceAll('-','').slice(0,12),16):0
  const agora=Date.now()
  for(const data of [c.desde,ms,agora])if(data&&data>1500000000000&&data<agora+86400000*4)
    for(const d of [-1,0,1])dias.add(new Date(data+d*86400000).toISOString().slice(0,10))
  return [...dias].map(d=>join(sessions,...d.split('-')))
}
function metadata(file){
  return lerArquivo(file,(fd,s)=>{
    const b=trecho(fd,0,Math.min(s.size,8192))
    const i=b.indexOf(10)
    const header=b.subarray(0,i<0?b.length:i).toString('utf8')
    if(!/"type"\s*:\s*"session_meta"/.test(header))return i<0&&b.length<8192?null:false
    // Para conversas alheias, não avance além do cabeçalho inicial.
    if(!/"parent_thread_id"\s*:\s*"[0-9a-f-]{36}"/i.test(header))return i<0&&b.length<8192?null:false
    const line=i>=0?header:trecho(fd,0,Math.min(s.size,2097152)).toString('utf8').split('\n',1)[0]
    let o
    try{o=JSON.parse(line.replace(/^\uFEFF/,''))}catch{return null}
    if(o.type!=='session_meta')return false
    const p=o.payload,spawn=p?.source?.subagent?.thread_spawn
    const parent=identificador(spawn?.parent_thread_id??p?.parent_thread_id)
    if(!parent||p?.attached_thread===true)return false
    return {pai:parent,id:identificador(p.id),nome:nome(spawn?.agent_path||p.agent_path||spawn?.agent_nickname||p.agent_nickname||p.agent_role)}
  })
}
function descobrir(c){
  if(Date.now()-ultimoInventario<1900)return
  ultimoInventario=Date.now()
  const lista=new Map()
  for(const d of pastas(c)){
    let arquivos
    try{arquivos=readdirSync(d,{withFileTypes:true})}catch{continue}
    for(const f of arquivos){
      if(!f.isFile())continue
      const m=f.name.match(/^rollout-[0-9T:-]+-([a-f0-9-]{36})(?:_[0-9a-f-]+)?\.jsonl$/i)
      const id=identificador(m?.[1]);if(!id)continue
      const path=join(d,f.name)
      if(!lista.has(id))lista.set(id,path)
      else if(lstatSync(path).mtimeMs>lstatSync(lista.get(id)).mtimeMs)lista.set(id,path)
    }
  }
  let orcamento=96
  for(const [id,path] of lista){
    if(id===c.id||outros.has(path)||achados.has(path))continue
    if(id[14]==='7'&&parseInt(id.replaceAll('-','').slice(0,12),16)<c.desde-5000&&!agentes.has(id))continue
    if(--orcamento<0){ultimoInventario=0;break}
    try{
      const m=metadata(path)
      if(m===null)continue
      if(m&&m.id===id)achados.set(path,m)
      else outros.add(path)
    }catch{}
  }
  for(let nivel=0;nivel<8;nivel++){
    let mudou=false
    for(const m of achados.values()){
      if(!agentes.has(m.pai)||m.id===c.id)continue
      const novo=!agentes.has(m.id)
      if(agente(m.id,m.nome)&&novo)mudou=true
    }
    if(!mudou)break
  }
  for(const [id,a] of agentes){
    const path=lista.get(id)
    if(!path)continue
    if(fontes.get(id)?.path!==path)fontes.set(id,{path,offset:0,pendente:Buffer.alloc(0),pular:false})
  }
}
function consumir(a,s,c){
  try{
    lerArquivo(s.path,(fd,st)=>{
      if(st.size<s.offset||s.ino&&s.ino!==st.ino){
        s.offset=0;s.pendente=Buffer.alloc(0);s.pular=false
        a.uso=null;a.ultimo=0;a.quando=0;a.acao='';a.fase=''
      }
      s.ino=st.ino
      const fim=Math.min(st.size,s.offset+(once?128:12)*1024*1024)
      while(s.offset<fim){
        const fatia=trecho(fd,s.offset,Math.min(262144,fim-s.offset))
        if(!fatia.length)break
        s.offset+=fatia.length
        const b=s.pendente.length?Buffer.concat([s.pendente,fatia]):fatia
        let ini=0
        for(let j=b.indexOf(10);j>=0;j=b.indexOf(10,ini)){
          if(!s.pular&&j>ini){
            const linha=b.subarray(ini,j)
            if(linha.length<2097152){
              try{processar(a,JSON.parse(linha.toString('utf8').replace(/^\uFEFF/,'')),c)}catch{parcial=true}
            }
          }
          s.pular=false;ini=j+1
        }
        if(b.length-ini>2097152)s.pular=true
        s.pendente=s.pular?Buffer.alloc(0):Buffer.from(b.subarray(ini))
      }
      if(s.offset<st.size)atraso=true
    })
  }catch{atraso=true}
}
function atualizar(c){
  if(chave!==c.id+'|'+c.t+'|'+c.desde)iniciar(c)
  atraso=false
  descobrir(c)
  for(const [id,src] of fontes)consumir(agentes.get(id),src,c)
  if(once){
    ultimoInventario=0;descobrir(c)
    for(const [id,src] of fontes)if(!src.offset)consumir(agentes.get(id),src,c)
  }
}

const cor=(c,s)=>vivo&&!('NO_COLOR' in process.env)?'\x1b['+c+'m'+s+'\x1b[0m':s
const pct=n=>n.toFixed(1).replace('.',',')+'%'
const idade=t=>{const d=Math.max(0,Math.floor((Date.now()-t)/1000));return !t?'—':d<60?d+'s':d<3600?Math.floor(d/60)+'min':Math.floor(d/3600)+'h'}
const curto=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s
const cel=(s,n)=>curto(s,n).padEnd(n)
function painel(c){
  const w=Math.max(38,Math.min((process.stdout.columns||108)-1,122))
  const h=vivo?Math.max(8,(process.stdout.rows||30)-1):160
  const linhas=[]
  function linha(s='',tom=0){linhas.push(cor(tom,curto(s,w)))}
  const agora=hora(Date.now())
  linha('LUBBLI   /   SPRINT 06    ·    '+(c?c.t+'    ·    ':'')+agora+'    ·    SOMENTE LEITURA','1;96')
  if(!c){
    linha()
    linha('Aguardando um início de turno no registro do AFK.',93)
    linha('Confira o projeto e a aba do executor. O painel não inicia a sprint.')
    linha('Ctrl+C fecha só o painel.',90)
    return linhas
  }
  const situacao=c.fim?'Execução encerrada · histórico':!c.trava?'Sem trava · histórico':c.etapa||'Monitorando a sessão do AFK'
  const ativo=!c.fim&&c.trava
  linha(situacao+'   ·   '+(c.rodada?'Rodada '+c.rodada+'/3   ·   ':'')+'Sessão …'+c.id.slice(-8),ativo?97:93)
  linha()
  const u=raiz.uso
  if(u){
    const largura=Math.min(32,Math.max(8,w-47))
    const barra=Math.max(0,Math.min(largura,Math.round(u.afk*largura/100)))
    const estagio=u.afk>=65?'Corte · 65%':u.afk>=60?'Handoff · 60%':u.afk>=50?'Checkpoint · 50%':'Antes do checkpoint'
    const tom=u.afk>=65?91:u.afk>=50?93:92
    linha('AFK   '+'█'.repeat(barra)+'░'.repeat(largura-barra)+'   '+pct(u.afk)+'   '+estagio,tom)
    if(u.livre!==null)linha('CLI   ~'+(100-u.livre)+'% usado  ·  ~'+u.livre+'% livre    |    Referência 0.180.0',96)
    linha(u.n.toLocaleString('pt-BR')+' / '+u.w.toLocaleString('pt-BR')+' tokens   ·   Uso registrado às '+hora(u.ts)+' ('+idade(u.ts)+')',90)
  }else{
    linha('Contexto   ·   aguardando uma medição válida do Codex.',93)
    if(c.salvo)linha('Último registro do AFK   '+pct(c.salvo.contexto)+'   ·   '+hora(horario(c.salvo.data))+'   ·   histórico',90)
    if(!fontes.has(c.id))linha('JSONL da sessão ainda indisponível. Confira CODEX_HOME se persistir.',93)
  }
  linha()
  const lista=[...agentes.values()].filter(a=>a!==raiz&&Math.max(a.ultimo,a.quando,a.uso?.ts||0)>0)
  lista.sort((a,b)=>Math.max(b.ultimo,b.quando,b.uso?.ts||0)-Math.max(a.ultimo,a.quando,a.uso?.ts||0))
  const amplo=w>=67
  const ac=amplo?(w>=79?17:12):0
  const n=Math.min(38,Math.max(10,w-37-(amplo?ac+2:0)))
  const coluna=(nomeAgente,fase,medida,acao,tempo)=>cel(nomeAgente,n)+'  '+cel(fase,16)+'  '+cel(medida,7)+'  '+(amplo?cel(acao,ac)+'  ':'')+tempo
  if(w>=50)linha(coluna('AGENTE','ÚLTIMO ESTADO','AFK','ATIVIDADE','HORA'),90)
  else linha('AGENTE    /    ÚLTIMA ATIVIDADE',90)
  const equipe=[raiz,...lista]
  const vagas=Math.max(1,Math.floor((h-linhas.length-5)/(amplo?1:2)))
  for(const a of equipe.slice(0,vagas)){
    const ts=Math.max(a.ultimo,a.quando,a.uso?.ts||0)
    const rotulo=a.label||'Agente …'+a.id.slice(-6)
    const fase=a.fase||(ts?'Evento':'Aguardando')
    const valor=a.uso?pct(a.uso.afk):'—'
    const atividade=a.acao||(a.uso?'Telemetria':'—')
    const tom=/Erro|Interrompido/.test(fase)?93:/oncluído|Encerrado/.test(fase)?92:(a===raiz?96:97)
    if(w>=50)linha(coluna(rotulo,fase,valor,atividade,hora(ts)),tom)
    else linha(curto(rotulo,w-12)+'  '+valor,tom)
    if(!amplo)linha('  '+(w<50?fase+' · ':'')+atividade+' · '+hora(ts),90)
  }
  if(!lista.length)linha('Ainda sem registros de subagentes neste cartão.',90)
  if(equipe.length>vagas)linha('Mais '+(equipe.length-vagas)+' agentes com registros anteriores. Amplie a janela para exibir.',90)
  linha()
  if(atraso)linha('Atualizando os registros. Os dados visíveis podem estar atrasados.',93)
  else if(parcial)linha('Leitura parcial. Algumas linhas não puderam ser interpretadas.',93)
  else linha('Contexto do orquestrador   ·   50% checkpoint   /   60% handoff   /   65% corte',90)
  linha('Últimos eventos salvos   ·   consulta a cada 2 s   ·   Ctrl+C fecha só o painel',90)
  return linhas.slice(0,h)
}
let anterior=''
function exibir(){
  let linhas
  try{const c=controle();if(c)atualizar(c);linhas=painel(c)}
  catch{linhas=['Lubbli · Painel em espera','Confira a pasta do projeto e o arquivo s06-auto.jsonl do AFK.','Leitura local. Ctrl+C fecha só o painel.']}
  const quadro=linhas.join(vivo?'\x1b[K\r\n':'\n')
  if(vivo)process.stdout.write('\x1b[H'+quadro+'\x1b[K\x1b[J')
  else{
    const semRelogio=stripVTControlCharacters(quadro).split('\n').slice(1).join('\n').replace(/\(\d+(s|min|h)\)/g,'')
    if(semRelogio!==anterior)console.log(quadro+'\n')
    anterior=semRelogio
  }
}
if(vivo){
  process.stdout.write('\x1b[?1049h\x1b[?25l\x1b[2J')
  process.on('exit',()=>process.stdout.write('\x1b[?25h\x1b[?1049l'))
}
for(const sinal of ['SIGINT','SIGTERM'])process.on(sinal,()=>process.exit(0))
exibir()
if(!once)setInterval(exibir,2000)
