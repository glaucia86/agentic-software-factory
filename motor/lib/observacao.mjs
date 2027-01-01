import {regressao} from './regressao.mjs'
import {medirSessao,observarEntrega} from './telemetria.mjs'
import fs from 'node:fs'
import {join} from 'node:path'
import {texto,ler,obj,hash,ok,sha,processo,git,checarArquivo,caminhoWT,validar} from './base.mjs'
import {orientacao} from './handoff.mjs'
import {provaDestino,mensagemDestino,criterioVisivel} from './destino.mjs'
const sensivel=/credential|passw|secret|token|senha|api[-_]?key|\.env|keystore|\.pfx$|\.pem$|\.key$|(?:^|\/)id_(?:rsa|ed25519)|private[-_.]?key/i
export function filtrarLinha(l,limite=340){
  if(/(?:['"]?(?:token|secret|password|senha|passwd|api[-_]?key|authorization|cookie|private[_-]?key)['"]?\s*[=:]|bearer\s+|-----BEGIN .*PRIVATE KEY|[\w.-]+:\S+@)/i.test(l))return '[conteúdo omitido]'
  return texto(l.replace(/\t/g,'  '),limite)
}
function criterioFinal(x){
  const safe=filtrarLinha(x,3000)
  return safe===x.replace(/\t/g,'  ').replace(/[\r\n]/g,' ')?criterioVisivel(x):safe
}
function consultar(w,args){
  const r=processo(w,['git','--no-optional-locks','--literal-pathspecs',...args],4500)
  ok(!r.code,'Diff indisponível para este worktree.')
  return r.out
}
export function diferencas(c,t,s){
  if(!s||!sha(s.base)||!s.w)return []
  const previsto=caminhoWT(c,t)
  ok(s.id===t.id&&[previsto,previsto+'-previa'].includes(s.w),'Worktree fora do cartão.')
  const w=s.w
  if(!fs.existsSync(w))return []
  ok(fs.realpathSync(w)===w&&fs.realpathSync(git(w,'rev-parse','--show-toplevel'))===w,'Worktree divergente.')
  const final=['PRONTA','FINALIZADA'].includes(s.etapa)&&sha(s.sha)
  const adicionais=[...(s.regressoes||[]),...(s.reproduzir?[s.reproduzir]:[])].map(r=>regressao(t,r.rodada).teste)
  const escopo=[...new Set([...t.arquivos,t.teste,...adicionais])].filter(p=>!sensivel.test(p))
  if(!escopo.length)return []
  const d=['diff','--no-ext-diff','--no-textconv','--no-color','--no-renames','--no-relative']
  const alvo=final?[s.base,s.sha]:[s.base]
  const novos=new Set(final?[]:consultar(w,['ls-files','--others','--exclude-standard','-z','--',...escopo]).split('\0'))
  const alterados=new Set(consultar(w,[...d,'--name-only','-z',...alvo,'--',...escopo]).split('\0'))
  const files=[]
  for(const path of escopo.filter(x=>novos.has(x)||alterados.has(x)).slice(0,24)){
    const arq=checarArquivo(w,path)
    let bruto,novo=novos.has(path)
    if(fs.existsSync(arq)&&fs.statSync(arq).size>250000){files.push({path,nota:'Arquivo grande. Veja no editor.',linhas:[],add:0,del:0});continue}
    if(novo){
      const conteudo=ler(arq)
      bruto=conteudo.includes('\0')?'':('@@ -0,0 +1,'+conteudo.trimEnd().split('\n').length+' @@\n'+conteudo.replace(/\n$/,'').split('\n').map(x=>'+'+x).join('\n'))
    }else bruto=consultar(w,[...d,'--unified=3',...alvo,'--',path])
    const raw=bruto.split(/\r?\n/),ini=raw.findIndex(x=>x.startsWith('@@ '))
    if(ini===-1||/-----BEGIN .*PRIVATE KEY/.test(bruto)){
      files.push({path,nota:'Conteúdo binário, sensível ou sem linhas.',linhas:[],add:0,del:0});continue
    }
    const itens=raw.slice(ini).filter(x=>x.length>0)
    const linhas=itens.slice(0,320).map(l=>({op:l[0],v:filtrarLinha(l.slice(1))}))
    files.push({path,linhas,add:itens.filter(x=>x.startsWith('+')).length,del:itens.filter(x=>x.startsWith('-')).length,cortado:itens.length>linhas.length})
  }
  return files
}
export function mostrarDiff(c,t,s,max=60){
  const files=diferencas(c,t,s)
  if(!files.length){console.log(s.id+'  ·  Sem diff visível no escopo atual.');return}
  let limite=max
  for(const file of files){
    console.log('  '+s.id+'  '+file.path+'   +'+file.add+'  −'+file.del)
    for(const l of file.linhas.filter(x=>max>20||'+-'.includes(x.op))){
      if(--limite<0)break
      const cor=process.stdout.isTTY&&!('NO_COLOR' in process.env)&&process.env.FORCE_COLOR!=='0'&&process.env.TERM!=='dumb'&&['+','-'].includes(l.op)
      const str='       '+l.op+' '+l.v
      console.log(cor?'\x1b['+(l.op==='+'?32:31)+'m'+str+'\x1b[0m':str)
    }
    if(file.nota)console.log('       '+file.nota)
  }
  if(limite<0||files.some(x=>x.cortado))console.log('       … abra o arquivo no editor para conferir o restante.')
}
function eventos(c){
  if(!fs.existsSync(c.log))return []
  const fd=fs.openSync(c.log,'r')
  try{
    const tamanho=fs.fstatSync(fd).size,len=Math.min(131072,tamanho),b=Buffer.alloc(len)
    fs.readSync(fd,b,0,len,tamanho-len)
    return b.toString().split('\n').flatMap(l=>{
      try{const x=JSON.parse(l);return [{em:x.em,t:x.t,papel:texto(x.papel,30),evento:x.evento,thread:texto(x.thread,100).slice(-8),oculto:!['estacao','reaplicar','evidencia','revisoes','entrega','bloqueio','pausa','checkpoint','preparar_handoff','corte','remoto'].includes(x.evento),info:texto(x.info||x.resultado,130),pct:x.pct,entrada:x.entrada,cache:x.cache,duracaoMs:x.duracaoMs,primeiroTextoMs:x.primeiroTextoMs,tokens:x.tokens,janela:x.janela}]}catch{return []}
    }).slice(-350).reverse()
  }finally{fs.closeSync(fd)}
}
export function dados(c,escolha,todos=false){
  const p=obj(c.plano),lista=validar(p)
  const f=fs.existsSync(c.estado)?obj(c.estado):{id:c.id,versao:0,status:'PRONTA',fila:[],raiz:c.r}
  ok(f.id===c.id&&f.raiz===c.r&&(!f.plano||f.plano===hash(ler(c.plano))),'Plano ou origem divergente. Confira a passagem.')
  const destino=provaDestino(c,p,f)
  const final=destino&&(f.fila.find(row=>row.integrada===f.ponta)?.id||lista.at(-1).id)
  const foco=f.cartaoParado||f.atual?.id||final||f.fila.at(-1)?.id||lista[0].id
  const atual=escolha||foco
  ok(lista.some(t=>t.id===atual),'Cartão fora do plano.')
  const ativos=[f.atual,f.previa].filter(Boolean)
  const recentes=eventos(c)
  const doCartao=recentes.filter(x=>x.t===atual)
  const aberto=f.status==='RODANDO'&&ativos.some(x=>x.id===atual)
  const agentes=[...new Set(doCartao.filter(x=>x.thread).map(x=>x.papel))].map(papel=>
    medirSessao(papel,doCartao.filter(x=>x.papel===papel),null,aberto)).filter(Boolean)
  const visiveis=recentes.filter(x=>!x.oculto).slice(0,70).map(({em,t,papel,evento,info})=>({em,t,papel,evento,info}))
  const itens=lista.map(t=>{
    const row=f.fila.find(x=>x.id===t.id),ativo=ativos.find(x=>x.id===t.id)
    let s=ativo
    const item={id:t.id,titulo:texto(t.titulo,110),estado:row?.estado||'PENDENTE',etapa:ativo?.etapa,previa:ativo!=null&&ativo===f.previa,depende:t.depende}
    if(t.id===final){
      item.destino=destino
      if(destino.situacao!=='ACEITA')item.etapa=['VERIFICADA','RECUSADA'].includes(destino.situacao)?'ACEITE':'DESTINO'
    }
    if(!todos&&atual!==t.id)return item
    const resultado=join(c.e,t.id,'resultado.json')
    if(!s&&row?.integrada&&fs.existsSync(resultado))s={...obj(resultado),etapa:'FINALIZADA'}
    let arquivos=[]
    if(s)try{arquivos=diferencas(c,t,s)}catch{item.aviso='Git indisponível para esta reserva.'}
    const primeiras=(s?.antecipadas??[]).map(r=>({tipo:'Pré-commit',resultado:r.resultado,
      criterio:'Antes do commit · rodada '+r.rodada,observado:r.provas.filter(x=>x.resultado==='PASS').length+' de '+r.provas.length+' verificações executadas passaram na árvore local.'}))
    const provas=[...primeiras,...(s?.provas||[]),...(s?.smoke?[s.smoke]:[])].map(x=>({tipo:texto(x.tipo,35),resultado:x.resultado,ms:x.ms,observado:filtrarLinha(x.observado||''),criterio:texto(x.criterio,100)}))
    const revisoes=Object.entries(s?.revisoes||{}).map(([papel,x])=>({papel,nota:x.nota,resultado:x.resultado,skills:x.skills||[],resumo:texto(x.resumo,180)}))
    const plano={quem:texto(t.quem),referencia:texto(t.referencia),antes:texto(t.antes),risco:t.risco,fora:texto(t.fora),
      reversao:texto(t.reversao),teste:t.teste,arquivos:t.arquivos,provas:t.provas.map(x=>({criterio:texto(x.criterio),esperado:filtrarLinha(x.esperado)}))}
    const entrega=observarEntrega({...s,pr:s?.pr??row?.pr},!!f.repo,s?.integrada||row?.integrada,ativo?.etapa)
    return {...item,plano,entrega,pr:entrega.pr,efeito:texto(t.depois,200),arquivos,provas,revisoes,base:s?.base?.slice(0,8),sha:s?.sha?.slice(0,8),branch:texto(s?.branch,100),rodada:s?.rodada,limiteRodadas:3,preparadaEm:s?.preparadaEm?.slice(0,8)}
  })
  return {id:c.id,foco,atual,itens,validacoesFinais:(p.validacoesFinais??[]).map(criterioFinal),versao:f.versao,simulacao:!!f.simulacao,status:f.status,atualizado:f.atualizado,inicio:f.inicio,fim:f.fim,
    alvo:texto(f.destino||p.base,80),proxima:destino?mensagemDestino(destino):orientacao(f),ocorrencia:texto(f.diagnostico,320),eventos:visiveis,agentes}
}
export function diffsTerminal(c,id){
  const v=dados(c,id)
  const t=validar(obj(c.plano)).find(t=>t.id===v.atual),f=obj(c.estado)
  const s=[f.atual,f.previa].find(x=>x?.id===t.id)
  const arquivo=join(c.e,t.id,'resultado.json')
  ok(s||fs.existsSync(arquivo),'O cartão ainda não tem worktree.')
  mostrarDiff(c,t,s||{...obj(arquivo),etapa:'FINALIZADA'},320)
}
