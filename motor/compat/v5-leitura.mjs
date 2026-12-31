import {medirSessao,observarEntrega} from '../lib/telemetria.mjs'
// Transformação comum ao HTML local e à CLI. Sem operações de escrita.
const papeisV5=['verificacao','codigo','seguranca','limpeza']
const codV5=n=>'T'+String(n).padStart(2,'0')
const cartaoV5=n=>Number.isInteger(n)&&n>=4&&n<=22
const shaV5=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)
const rotuloV5=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,45}$/.test(x)?x:''
const listaV5=x=>Array.isArray(x)?x:[]
const horaV5=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?new Date(x).toISOString():null
const tratadaV5=(s,n=400)=>typeof s==='string'?s
 .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'')
 .replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,' ')
 .replace(/(?:bearer|token|password|secret|senha|api[_ -]?key|authorization|cookie)\s*[=: ]\s*\S+|(?:github_pat_|sk-|gh[pousr]_)[A-Za-z0-9_-]+|[\w.-]+@[\w.-]+|(?:[a-z]:[\\/]|\/(?:home|Users)\/)\S+|[0-9a-f-]{36}/gi,'[omitido]').trim().slice(0,n):''
function partesV5(s){
 const g=s?.revisaoParalela
 return g&&g.sha===s.sha&&g.base===s.base&&g.rodada===s.rodada?g.participantes||{}:{}
}
function provasV5(s){
 const itens=[]
 if(shaV5(s?.sha)&&s.locaisSha===s.sha)itens.push({tipo:'V5',criterio:'Provas locais vinculadas à candidata',resultado:'REGISTRADAS',observado:'Registro do controlador para '+s.sha.slice(0,12)+'.'})
 if(shaV5(s?.sha)&&s.entrega?.sha===s.sha&&s.entrega.base===s.base&&s.entrega.provasLocais==='OK')itens.push({tipo:'V5',criterio:'Entrega no mesmo SHA',resultado:'OK',observado:'Confirmação registrada na entrega da V5.'})
 if(s?.evidencias)itens.push({tipo:'V5',criterio:'Relato salvo no cartão',resultado:'RELATO',observado:tratadaV5(s.evidencias,900)})
 return itens
}
export function revisoesV5(s){
 const todas=listaV5(s?.revisoes)
 const validas=todas.filter(x=>x&&shaV5(s.base)&&shaV5(s.sha)&&s.base!==s.sha&&x.base===s.base&&x.sha===s.sha&&
   (x.rodada==null||x.rodada===s.rodada)&&papeisV5.includes(x.papel)&&typeof x.conversa==='string'&&x.conversa.trim()&&
   ['APROVADO','CORRIGIR'].includes(x.resultado)&&(!x.motivoBloqueio||x.motivoBloqueio==='NENHUM')&&
   (x.resultado!=='APROVADO'||x.provasLocais==='OK'))
 const unicas=validas.filter(v=>validas.filter(y=>v.papel===y.papel||v.conversa===y.conversa).length===1)
 const itens=papeisV5.map(papel=>{
   const r=unicas.find(x=>x.papel===papel),p=partesV5(s)[papel]
   const fase=rotuloV5(p?.estado)
   const espera=['EM_ANALISE','BLOQUEADO','PAUSADO','INFRAESTRUTURA','PENDENTE'].includes(fase)?fase:'PENDENTE'
   return {papel,resultado:r?.resultado||espera,recebida:!!r,nota:r?tratadaV5(r.nota,28):'',skills:[],
     resumo:r?tratadaV5(r.resumo,720):'Sem parecer confirmado para esta base e candidata.'}
 })
 return {itens,recebidos:unicas.length,descartados:todas.length-unicas.length,
   correcao:itens.filter(x=>x.resultado==='CORRIGIR').map(x=>x.papel),
   pendentes:itens.filter(x=>!x.recebida).map(x=>x.papel)}
}
function eventosV5(texto){
 const itens=[]
 // O último registro pode estar em gravação.
 for(const l of texto.split('\n').slice(0,-1)){
   let x
   try{x=JSON.parse(l)}catch{continue}
   if(!/^T(?:0[4-9]|1\d|2[0-2])$/.test(x?.tarefa)||!horaV5(x.quando)||!rotuloV5(x.tipo))continue
   const pct=x.pct??x.uso
   const origem=x.tipo==='handoff'?x.origem:x.tipo==='handoff_lido'?x.destino:x.thread
   const papel=[...papeisV5,'coordenacao'].includes(x.papel)?x.papel:'fábrica'
   itens.push({em:horaV5(x.quando),t:x.tarefa,evento:x.tipo,papel,info:[papel,rotuloV5(x.etapa||x.resultado||x.categoria||x.operacao||x.fase)].filter(Boolean).join(' · '),
     etapa:rotuloV5(x.etapa),thread:typeof origem==='string'&&/^[\da-f-]{36}$/i.test(origem)?origem.slice(-8):'',
     tokens:Number.isSafeInteger(x.tokens)?x.tokens:null,janela:Number.isSafeInteger(x.janela)?x.janela:null,
     pct:Number.isFinite(pct)&&pct>=0&&pct<=160?pct:null})
 }
 return itens.reverse()
}
function titulosV5(csv){
 const m=new Map()
 const linhas=csv.split(/\r?\n/).slice(0,100)
 const split=(s,sep)=>{
   const cols=[];let str='',aspas=false
   for(let i=0;i<s.length;i++){
     const a=s[i]
     if(a==='"'){if(aspas&&s[i+1]==='"'){str+='"';i++}else aspas=!aspas}
     else if(!aspas&&a===sep){cols.push(str.trim());str=''}
     else str+=a
   }
   return aspas?[]:[...cols,str.trim()]
 }
 for(const separador of [';',',','\t']){
   const cab=split(linhas[0],separador).map(x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())
   const id=cab.findIndex(x=>/^(id|cartao|tarefa|ticket|n|numero)$/.test(x))
   const titulo=cab.findIndex(x=>/^(titulo|nome|title|resumo|descricao|objetivo)$/.test(x))
   if(id<0||titulo<0)continue
   for(const l of linhas.slice(1)){
     const r=split(l,separador)
     if(!/^T?\d{1,2}$/i.test(r[id]))continue
     const n=Number(r[id].replace(/^T/i,''))
     if(cartaoV5(n)&&r[titulo])m.set(n,tratadaV5(r[titulo],100))
   }
   break
 }
 return m
}
function sinaisV5(s,logs,sinal,reservas,agora){
 const id=codV5(s?.n||22)
 const ultimo=logs.find(x=>x.t===id&&x.evento==='fluxo')
 const h=sinal?.tarefa===id?horaV5(sinal.quando):null
 const etapa=h&&(!ultimo||ultimo.em<=h)?rotuloV5(sinal.etapa):ultimo?.etapa||''
 const em=h||ultimo?.em||null
 const idade=h?(agora-Date.parse(h))/1000:null
 const {sprint,git,extra,pausar,restrito}=reservas
 const tem=sprint!==null||git!==null||extra!==null
 const iguais=!!sprint&&sprint===git
 let dono
 try{dono=JSON.parse(sprint)}catch{}
 const compativel=iguais&&Number.isInteger(dono?.pid)&&dono.pid===sinal?.pid&&!!dono.inicio&&dono.inicio===sinal.inicio
 let status='INDEFINIDA'
 if(pausar)status='PAUSA_SOLICITADA'
 else if(tem){
   status=compativel&&!restrito&&idade!=null&&idade>=-5&&idade<=35&&!['FILA_PAUSA','FILA_FIM','CODEX_FIM','CODEX_ERRO'].includes(etapa)?'RODANDO':'RESERVADA'
   if(status==='RODANDO'&&['AGUARDAR_RESPOSTA','ENTRADA_INVALIDA'].includes(etapa))status='AGUARDA_RESPOSTA'
 }else if(!s)status='ENCERRADA'
 else if(['FILA_PAUSA','CODEX_ERRO'].includes(etapa))status='PAUSADA'
 else if(etapa==='FILA_FIM')status='SEM_RESERVA'
 const reserva=restrito?'Git não consultado':iguais?'Duas reservas coincidentes':tem?'Reserva detectada':'Sem reserva detectada'
 return {status,reserva,etapa,em,recente:idade!=null&&idade>=-5&&idade<=35,restrito}
}
function dicaV5(v,s,revs,passagens){
 const parcial=s?.fase==='REVISAR'&&revs.recebidos<4
 const obs=s?.ocorrencia
 const ocorrencia=[rotuloV5(obs?.tipo),rotuloV5(obs?.origem)].filter(Boolean).join(' · ')
 if(v.status==='AGUARDA_RESPOSTA')return {ocorrencia:'',proxima:'Responda no terminal original que iniciou a execução. O painel é somente leitura.'}
 if(v.status==='RODANDO')return {ocorrencia:'',proxima:''}
 if(v.status==='ENCERRADA')return {ocorrencia:'',proxima:''}
 if(['RESERVADA','PAUSA_SOLICITADA'].includes(v.status))return {ocorrencia,proxima:'Confira o terminal original. Preserve as reservas e não abra outro executor.'}
 if(v.status!=='PAUSADA')return {ocorrencia,proxima:'Atividade não confirmada. Confira o terminal do controlador e as reservas antes de qualquer ação.'}
 const stopped=s?.fase==='LIMITE'
 if(!stopped&&obs?.tipo==='BLOQUEIO'&&obs.origem==='PRODUTO')return {ocorrencia,
   proxima:'Confira a pendência de produto e consulte a orientação com H no terminal do Doctor. A fila continua pausada.'}
 const msg=[]
 if(stopped)msg.push(s.rodada===4?'Rodada excepcional encerrada. Não repita a construção.':'Limite atingido. Consulte a passagem antes de qualquer nova decisão.')
 const nomes={verificacao:'verificação',codigo:'código',seguranca:'segurança',limpeza:'limpeza'}
 if(parcial)msg.push((revs.pendentes.length===1?'Parecer pendente de ':'Pareceres pendentes de ')+revs.pendentes.map(x=>nomes[x]).join(', ')+'.')
 if(revs.correcao.length)msg.push('Correção solicitada por '+revs.correcao.map(x=>nomes[x]).join(', ')+'.')
 if(revs.descartados)msg.push('Há pareceres incompatíveis com a candidata ou duplicados.')
 if(passagens.some(x=>x.estado!=='Íntegra'))msg.push('Confira as passagens divergentes ou ausentes. Preserve os arquivos originais.')
 else if(stopped)msg.push('Preserve a rodada e as evidências.')
 else if(parcial)msg.push('O Doctor confere as leituras no terminal. Uma passagem íntegra ainda exige confirmação de quem a recebeu.')
 else msg.push('Confira o último diagnóstico e o cartão no controlador V5.')
 return {ocorrencia,proxima:msg.join(' ')}
}
export async function lerV5(io,escolha,agora=Date.now()){
 const {ler,reservas,digest}=io
 const raw=await ler('estado.json')
 const f=JSON.parse(raw)
 if(f.versao!==1||!Array.isArray(f.historico)||!(f.atual===null||cartaoV5(f.atual?.n)&&rotuloV5(f.atual.fase)))throw Error('Formato de estado V5 desconhecido.')
 const s=f.atual
 if((s&&s.n!==f.historico.length+4)||(!s&&f.historico.length!==19)||f.historico.some((x,i)=>x?.n!==i+4||!shaV5(x?.sha)||x.estado!==(x.n===22?'ACEITA':x.n===21?'QUALIFICADA':'POS_MERGE_OK')))throw Error('Histórico e cartão atual não coincidem.')
 const foco=codV5(s?.n||22),atual=escolha||foco
 if(!/^T(?:0[4-9]|1\d|2[0-2])$/.test(atual))throw Error('Cartão fora do intervalo V5.')
 const travas=await reservas()
 const log=eventosV5(await ler('eventos.jsonl','log')||'')
 const titulos=titulosV5(await ler('fila.csv')||'')
 const sinal=JSON.parse((await ler('sinal.json'))||'null')
 const v=sinaisV5(s,log,sinal,travas,agora)
 const revs=revisoesV5(s)
 if(s?.fase==='CONSTRUIR'&&!s.sha){
   revs.itens=[]
   revs.pendentes=[]
 }
 const passagens=[]
 for(const papel of ['coordenacao',...papeisV5]){
   const h=s?.passagens?.[papel]
   if(!h)continue
   let estado='Referência inválida'
   if(typeof h.chave==='string'&&/^[a-f0-9-]{36}$/i.test(h.chave)&&/^[a-f0-9]{64}$/.test(h.digest)){
     try{
       const conteudo=await ler(h.chave+'.md')
       estado=conteudo===null?'Ausente':(await digest(conteudo))===h.digest?'Íntegra':'Divergente'
     }catch{estado='Não verificada'}
   }
   passagens.push({papel,estado})
 }
 const itens=[]
 for(let n=4;n<=22;n++){
   const id=codV5(n),presente=s?.n===n
   const h=f.historico.find(x=>x.n===n)
   const fechado=h&&shaV5(h.sha)&&h.estado===(n===21?'QUALIFICADA':n===22?'ACEITA':'POS_MERGE_OK')
   const registro=presente?s:h
   const entrega=observarEntrega(registro,true,presente?s.merge:(n!==22&&h?.pr?h.sha:null),presente?s.fase:null)
   const candidata=presente?s.sha:h?.origemFisica
   const item={id,titulo:titulos.get(n)||(presente&&tratadaV5(s.entrega?.titulo,90))||(n===22?'Aceite humano':n===21?'Qualificação da sprint':'Cartão '+id),
    estado:presente?'EM_EXECUCAO':fechado?'INTEGRADA':h?'INDEFINIDA':'PENDENTE',etapa:presente?s.fase:null,depende:[],
    revisoes:presente&&s.fase!=='ISOLAR'?revs.itens:[],recebidos:presente?revs.recebidos:0,provas:presente?provasV5(s):[],arquivos:[],
    efeito:presente?(tratadaV5(s.resumo,410)||'Acompanhe as provas e os pareceres da V5.'):fechado?rotuloV5(h.estado):'Sem execução atual para este cartão.',
    branch:n<22?'feat/s06-'+id.toLowerCase():'sprint/06',pr:entrega.pr,entrega,
    rodada:presente&&Number.isInteger(s.rodada)?s.rodada:null,limiteRodadas:3,excepcional:presente&&s.rodada===4,
    base:shaV5(registro?.base)?registro.base.slice(0,12):null,
    sha:shaV5(candidata)?candidata.slice(0,12):null}
   if(id===atual){
     item.aviso=presente?'O modo HTML acompanha os registros. Para ver o código, abra a versão local com Node.':'O recorte de código acompanha o cartão atual da V5.'
     if(presente&&io.diff){
       try{Object.assign(item,await io.diff(s))}catch{item.aviso='Não foi possível conferir o diff local. A fila foi preservada.'}
     }
   }
   itens.push(item)
 }
 const agentes=[]
 for(const papel of ['coordenacao',...papeisV5]){
   const eventos=log.filter(x=>x.t===atual&&x.papel===papel)
   const p=atual===foco?partesV5(s)[papel]:null
   const emExecucao=atual===foco&&v.status==='RODANDO'&&(s?.fase==='REVISAR'?papel!=='coordenacao'&&!s.revisaoParalela?.fimEm:papel==='coordenacao')
   const a=medirSessao(papel,eventos,p,emExecucao)
   if(a)agentes.push(a)
 }
 const fisica={}
 for(const x of listaV5(f.filaFisica?.itens)){
   if(!['ADIADA','PENDENTE','CRITICA','FALHOU'].includes(x?.estado)||!/^V\d{2}(?:-\d+)?$/.test(x.caso))continue
   const a=fisica[x.estado]??=[]
   if(!a.includes(x.caso))a.push(x.caso)
 }
 if(raw!==await ler('estado.json')||JSON.stringify(travas)!==JSON.stringify(await reservas()))throw Error('Transição em curso.')
 const atualizado=log.find(x=>x.t===foco)?.em||v.em||null
 return {id:'06',legado:true,versao:'5',atual,foco,alvo:'sprint/06',simulacao:false,status:v.status,atualizado,itens,agentes,passagens,fisica,sinal:v,
   eventos:log.filter(x=>x.t===atual&&x.evento!=='uso').slice(0,20),
   ...dicaV5(v,s,revs,passagens),revisao:{recebidos:revs.recebidos,pendentes:revs.pendentes,correcao:revs.correcao,descartados:revs.descartados},
   notificacao:[foco,Number.isInteger(s?.rodada)?s.rodada:'',shaV5(s?.sha)?s.sha.slice(0,12):'',v.status,v.status==='AGUARDA_RESPOSTA'?'pergunta':v.em].join('-')}
}
