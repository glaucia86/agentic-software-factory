// Só este adaptador conhece o layout e o contrato do controlador legado.
import {join} from 'node:path'
import {readdirSync,lstatSync} from 'node:fs'
import {exists,local,str,hash,json,fileId} from '../lib/perfil-io.mjs'
import {exigir} from '../lib/doctor/erros.mjs'
import {revisoesV5} from './v5-leitura.mjs'
import {classificarPausa} from './pausa-v5.mjs'
export const LEGADO='06'
export const PIN='53689b803fd26d19af708adb52d6bb069100d0da3688e83ecd1fbc2b98596524'
const pasta='.factory/sprint-06/execucao'
export const execucaoV5=root=>local(root,pasta)
export const arquivoV5=root=>local(root,pasta+'/continuidade-04-22/estado.json')
export const travaV5=root=>local(root,pasta+'/s06-auto.lock')
export const pausaV5=root=>local(root,pasta+'/continuidade-04-22/PAUSAR')
export function localizarV5(app=process.env.LOCALAPPDATA){
  if(!app||!exists(app))return
  for(const d of readdirSync(app,{withFileTypes:true})){
    if(!d.isDirectory()||!/-Recuperacao-[0-9a-f]{32}$/i.test(d.name))continue
    const dir=join(app,d.name)
    for(const f of readdirSync(dir,{withFileTypes:true})){
      if(!f.isFile()||!f.name.toLowerCase().endsWith('.mjs'))continue
      const p=join(dir,f.name)
      if(lstatSync(p).size<2000000&&fileId(p)===PIN)return p
    }
  }
}
const validar=(v,m)=>exigir(v,'V5_DIVERGENTE',m,'Preserve a fila original e confira o status do controlador V5.')
// LIMITE é terminal para a automação. Nunca tenta classificar a pausa como
// releitura nem encaminha esse estado ao mecanismo de exceção de CONSTRUIR.
function limiteV5(c,s,tarefa,raw,sinal){
  validar(sinal==='FILA_PAUSA'&&Number.isSafeInteger(s.rodada)&&s.rodada>0&&s.rodada<=4&&
    /^[a-f0-9]{40}$/.test(s.base)&&(!s.sha||/^[a-f0-9]{40}$/.test(s.sha)),
    'Não foi possível confirmar a rodada e a pausa da tarefa.')
  passoLocalV5(c.root)
  validar(str(arquivoV5(c.root))===raw,'O checkpoint mudou durante a consulta.')
  const causas=Array.isArray(s.causas)?s.causas:[]
  const repetida=typeof causas.at(-1)==='string'&&causas.filter(x=>x===causas.at(-1)).length>1
  const motivo=s.rodada===3?'Limite atingido na rodada 3 de 3.':
    s.rodada===4?'Fim da rodada 4, excepcional. Nenhuma rodada adicional está liberada.':
    repetida?'A mesma causa se repetiu na rodada '+s.rodada+'.':'O controlador encerrou as tentativas na rodada '+s.rodada+'.'
  throw Object.assign(Error(tarefa+' · '+motivo),{
    codigo:'LIMITE_V5',tarefa,rodada:s.rodada,sprint:LEGADO,
    acao:s.rodada===4?'Não repita a construção. Preserve as evidências. H consulta a passagem e A abre o painel em leitura.':
      'Consulte H no Doctor para ler a decisão solicitada. A só acompanha a fila. As evidências foram preservadas.'
  })
}
export function alvoV5(c,examinarPedido){
  const e=execucaoV5(c.root),d=local(e,'continuidade-04-22'),estado=arquivoV5(c.root)
  const raw=str(estado),f=JSON.parse(raw),s=f.atual
  exigir(s?.n!==22,'ACEITE_V5','A fila chegou ao aceite humano da T22.','Valide a candidata com adultos e confirme a decisão no terminal original. O Doctor não aceita a entrega.')
  exigir(s!==null,'FILA_ENCERRADA','A fila já foi encerrada.','As evidências da sprint continuam disponíveis no painel.')
  validar(f.versao===1&&Array.isArray(f.historico)&&Number.isInteger(s?.n)&&s.n>=4&&s.n<=21,'Fila encerrada, em aceite ou incompatível com a V5.')
  const tarefa='T'+String(s.n).padStart(2,'0'),id='s'+LEGADO+'-'+tarefa.toLowerCase()
  const docs=[estado,local(e,'HANDOFF-SESSION.md'),local(e,'fila.csv')]
  const sinal=local(d,'sinal.json')
  let ultimaEtapa
  if(exists(sinal)){
    const a=json(sinal)
    exigir(a.tarefa===tarefa&&['FILA_PAUSA','FILA_FIM','CODEX_ERRO'].includes(a.etapa),'ATIVIDADE_INCERTA','Sinal V5 sem encerramento confirmado.','Confira o terminal original e as reservas.')
    ultimaEtapa=a.etapa
    docs.push(sinal)
  }
  validar(f.filaFisica?.versao===1&&Array.isArray(f.filaFisica.itens)&&!f.filaFisica.itens.some(i=>['PENDENTE','CRITICA','FALHOU'].includes(i.estado)),'Há uma prova física pendente ou a fila é inválida.')
  validar((!s.operacao||s.operacao==='NENHUMA')&&!s.pr&&!s.mergePedido&&!s.merge&&!s.aberturaIncerta&&!s.validacaoPendente&&!s.falhaValidacao&&!s.reconciliarValidacao,'Operação externa ou validação pendente.')
  if(s.fase==='LIMITE')limiteV5(c,s,tarefa,raw,ultimaEtapa)
  validar(['CONSTRUIR','REVISAR','CONSOLIDAR'].includes(s.fase)&&Number.isInteger(s.rodada)&&s.rodada>=0&&s.rodada<=3,'Fase ou limite incompatível com manutenção automática.')
  validar(/^[a-f0-9]{40}$/.test(s.base)&&s.passagens?.coordenacao,'Base ou passagem de coordenação ausente.')
  const revisando=s.fase!=='CONSTRUIR'
  if(revisando)validar(s.rodada>0&&/^[a-f0-9]{40}$/.test(s.sha)&&s.base!==s.sha&&s.locaisSha===s.sha,'Candidata sem provas da mesma versão.')
  const revisoes=revisoesV5(s),lote=s.revisaoParalela
  validar(Array.isArray(s.revisoes)&&!revisoes.descartados&&s.revisoes.every(r=>r.resultado!=='CORRIGIR'||r.resumo?.trim()),'Parecer incompleto, duplicado ou de outra candidata.')
  if(s.fase==='REVISAR'){
    validar(lote?.fimEm&&lote.sha===s.sha&&lote.base===s.base&&lote.rodada===s.rodada,'Lote de revisão em curso ou divergente.')
    for(const papel of revisoes.pendentes){
      const p=lote.participantes?.[papel]
      validar(p&&(s.passagens[papel]||p.trocas===0),'Falta a passagem de '+papel+' após troca de sessão.')
    }
  }
  if(s.fase==='CONSOLIDAR')validar(revisoes.recebidos===4,'Consolidação incompleta.')
  let principal=''
  const ids=new Set()
  for(const [papel,h] of Object.entries(s.passagens)){
    validar(/^[a-f0-9-]{36}$/.test(h?.chave),'Identificador de passagem inválido.')
    const arq=local(d,h.chave+'.md'),md=str(arq)
    validar(hash(md)===h.digest&&md.split(/\r?\n/).includes('- Leitura '+h.chave),'Passagem divergente em '+papel+'.')
    validar(!ids.has(h.chave)&&md.split(/\r?\n/).filter(x=>x.startsWith('- Leitura ')).length===1,
      'Há uma passagem com identificador repetido ou leitura ambígua.')
    ids.add(h.chave)
    if(papel==='coordenacao'){
      validar(str(docs[1]).endsWith(md),'Passagem principal diferente da salva no cartão.')
      principal=md
    }else if(revisando){
      const titulo=md.split('\n')[0]
      validar(titulo.includes(tarefa)&&titulo.includes('REVISAR')&&titulo.trim().endsWith(' · '+papel)&&md.includes(s.sha)&&md.includes(s.base),'Passagem de outra revisão.')
    }
    docs.push(arq)
  }
  if(examinarPedido){
    const anterior=examinarPedido(s,principal,ultimaEtapa)
    return {tipo:'v5',sprint:LEGADO,tarefa,etapa:s.fase,rodada:s.rodada,base:s.base,head:anterior,
      branch:'feat/'+id,wt:local(c.root,'.factory/wt/'+id),docs,estado,retomavel:false}
  }
  const pausa=classificarPausa(s,revisoes,principal,ultimaEtapa)
  if(pausa.exclusiva)Object.assign(pausa.exclusiva,{estado:hash(raw),pareceres:hash(JSON.stringify(s.revisoes))})
  return {tipo:'v5',sprint:LEGADO,tarefa,etapa:s.fase,rodada:s.rodada,base:s.base,head:s.sha||s.base,
    branch:'feat/'+id,wt:local(c.root,'.factory/wt/'+id),docs,estado,...pausa,retomavel:true,
    revisao:{recebidos:revisoes.recebidos,pendentes:revisoes.pendentes,corrigir:revisoes.correcao}}
}
// Também cobre um processo ainda inicializando, antes da primeira reserva.
import {spawnSync} from 'node:child_process'
export function verificarProcessosV5(){
  if(process.platform!=='win32')return
  const ps=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const script=String.raw`$ErrorActionPreference='Stop'
  $p=Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {
    $_.ProcessId -ne ${process.pid} -and $_.CommandLine -match '(?:^|[\s"])(?:--)?afk(?=[\s"]|$)'
  }
  if ($p){exit 3}`
  const r=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:20000})
  exigir(r.status===0,'ATIVIDADE_INCERTA',r.status===3?'Já existe um processo AFK.':'Não foi possível conferir os processos do Windows.','Consulte o terminal original. Nenhum executor foi iniciado.')
}

// Consulta solicitada no terminal. Nunca encaminhar o trecho para a web ou push.
export function passoLocalV5(root){
  const estado=arquivoV5(root),raw=str(estado),s=JSON.parse(raw).atual
  const h=s?.passagens?.coordenacao
  validar(h&&/^[a-f0-9-]{36}$/.test(h.chave),'Passagem de coordenação indisponível.')
  const e=execucaoV5(root),md=str(local(e,'continuidade-04-22/'+h.chave+'.md'))
  validar(hash(md)===h.digest&&md.split(/\r?\n/).includes('- Leitura '+h.chave)&&
   str(local(e,'HANDOFF-SESSION.md')).endsWith(md)&&str(estado)===raw,
   'A passagem está em transição ou diverge do estado. Use D quando a gravação terminar.')
  const linhas=md.split(/\r?\n/).filter(x=>/^- Pr[oó]ximo passo /i.test(x))
  validar(linhas.length===1,'Não há um próximo passo único na passagem.')
  return linhas[0].replace(/^- Pr[oó]ximo passo /i,'').replace(/https?:\/\/\S+|[0-9a-f-]{36,}|\S+@\S+|(?:[A-Z]:[\\/]|\/(?:home|Users)\/)\S+/gi,'[omitido]')
}
