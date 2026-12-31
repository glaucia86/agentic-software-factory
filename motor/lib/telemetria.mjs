// Funções puras para os dois leitores e para a página sem servidor.
// Os eventos chegam do mais recente para o mais antigo. Uma sessão nova
// encerra a busca, inclusive quando dois eventos têm o mesmo timestamp.
const porcentagemValida=x=>Number.isFinite(x)&&x>=0&&x<=160
const instanteValido=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):0
const inteiroValido=x=>Number.isSafeInteger(x)&&x>=0?x:null
export function medirSessao(papel,lista,participante,emExecucao){
 const sessao=lista.find(x=>x.thread&&['nova_sessao','inicio','uso','fim','checkpoint','corte','preparar_handoff'].includes(x.evento))
 if(!participante&&!sessao)return null
 const id=sessao?.thread
 const janela=[]
 for(const x of lista){
   if(x.evento==='nova_sessao'&&id&&x.thread!==id)break
   if(!x.thread||x.thread===id)janela.push(x)
   if(x.evento==='nova_sessao')break
 }
 const abertura=janela.find(x=>x.evento==='nova_sessao')
 const turno=janela.find(x=>['inicio','fim','corte','uso','checkpoint','preparar_handoff','nova_sessao'].includes(x.evento))
 const medida=janela.find(x=>porcentagemValida(x.pct)&&(x.evento!=='handoff'||(id&&x.thread===id)))
 const leitura=janela.find(x=>x.evento==='handoff_lido'&&id&&x.thread===id)
 const marco=janela.find(x=>['corte','preparar_handoff','checkpoint'].includes(x.evento))?.evento
 const quando=instanteValido(participante?.quando)
 const estadoAtual=!abertura||quando>=instanteValido(abertura.em)
 const preferirEstado=porcentagemValida(participante?.pct)&&estadoAtual&&(!medida||quando>instanteValido(medida.em))
 const pct=preferirEstado?participante.pct:medida?.pct??null
 const medidaEm=preferirEstado?(quando?new Date(quando).toISOString():null):medida?.em||null
 const uso=janela.find(x=>x.evento==='uso'&&x.pct===pct)
 const final=turno?.evento==='fim'||turno?.evento==='corte'||participante?.fimEm
 const aberto=participante?participante.estado==='EM_ANALISE':!!turno&&turno.evento!=='nova_sessao'
 const ultimo=janela[0]
 return {papel,id:id?.slice(-8)||'—',pct,medidaEm,leituraEm:leitura?.em||null,marco:marco||null,ativo:!!(emExecucao&&aberto&&!final),
   em:ultimo?.em||medidaEm,evento:turno?.evento||'',
   tokens:inteiroValido(uso?.tokens),janela:inteiroValido(uso?.janela),
   cache:inteiroValido(janela.find(x=>x.cache!=null)?.cache),duracaoMs:inteiroValido(ultimo?.duracaoMs)}
}
const shaCurto=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)?x.slice(0,12):null
export function observarEntrega(s,remota,integrada,etapa){
 const pr=Number.isSafeInteger(s?.pr)&&s.pr>0?s.pr:null
 const operacao=typeof s?.operacao==='string'?s.operacao:''
 const consultando=['PUBLICAR','ACOMPANHAR','RETORNO','ENTREGAR','SMOKE','POS_MERGE','QUALIFICAR','FECHAR'].includes(etapa)
 const situacao=s?.remoto||operacao.replace(/^AGUARDAR_/,'').toLowerCase()
 const remoto=consultando&&pr&&['ci','fila','humana','politica','liberada','corrigir','falha','discussao'].includes(situacao)?situacao:null
 return {remota:!!remota,pr,remoto,pedido:!!(consultando&&pr&&(s?.mergePedido===true||operacao==='PEDIR_MERGE')),
  integrada:shaCurto(integrada),humana:!!(consultando&&pr&&s?.esperaExterna),incerta:s?.aberturaIncerta===true}
}
