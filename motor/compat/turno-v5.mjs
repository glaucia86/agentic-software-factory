// Compatibilidade restrita ao controlador com hash conhecido. Inserções
// adicionais em uma cópia temporária, sem substituir linhas ou tocar no perfil.
// 1. Na reserva nativa, conferir o estado inteiro e o conjunto pendente.
// 2. Antes de recriar o lote, conferir a seleção e os pareceres já recebidos.
// 3. Explicar o campo leitura no primeiro pedido de cada papel.
// 4. Restringir apenas a sentinela de ausência de passagem no pedido inicial.
// Nenhuma resposta do agente ou validação do controlador é substituída.
import {spawnSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {unlinkSync} from 'node:fs'
import {hash,read,local,newFile,fileId} from '../lib/perfil-io.mjs'
import {orientarLeitura} from '../lib/doctor/revisao.mjs'
import {exigir} from '../lib/doctor/erros.mjs'
import {PIN} from './doctor-v5.mjs'
import {apresentarV5} from './terminal-v5.mjs'

const contrato=ok=>exigir(ok,'CONTRATO_V5','Não foi possível confirmar o contrato de leitura da V5.2.3.',
  'A cópia original e a fila foram preservadas. Confira a versão vinculada antes de prosseguir.')
const dig=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
// A revisão sem histórico aceita um único marcador de início. Nunca fornecer
// pelo schema a chave de um arquivo existente, nem impor resultado de mérito.
export function contratoInicial(schema,participante,referencia,md,fase){
  if(!participante||referencia||md!==''||fase!=='REVISAR'||participante.trocas!==0)return schema
  const campo=schema?.properties?.leitura
  if(campo?.type!=='string'||!schema.required?.includes('leitura')||campo.enum)return schema
  return {...schema,properties:{...schema.properties,leitura:{...campo,enum:['inicial']}}}
}
export function anteciparLeitura(fonte){
  const chamada=/await cliente\.turno\(ctx,\{cwd:c\.r,papel,prompt:pedido,schema:([^\r\n]+?)(?=,\s*minutos:|\}\)[ \t]*;?[ \t]*\r?$)/gm
  const alvos=[...fonte.matchAll(chamada)]
  contrato(alvos.length===1&&!fonte.includes('__contratoInicialDoctor')&&
    fonte.includes("ok(a.leitura===(h?.chave||'inicial'),")&&fonte.includes('const h=s.passagens[papel]'))
  const [a]=alvos,i=a.index+a[0].length
  const inicio=fonte.startsWith('#!')?fonte.indexOf('\n')+1:0
  const nome='__contratoInicialDoctor'
  return fonte.slice(0,inicio)+'const '+nome+'='+contratoInicial.toString()+'\n'+
    fonte.slice(inicio,i-a[1].length)+nome+'('+a[1]+',participante,h,md,s.fase)'+fonte.slice(i)
}
export function comporLeitura(fonte,r){
  const x=r.exclusiva
  const leituras=x?.leituras??[x],papeis=['verificacao','codigo','seguranca','limpeza']
  contrato(Array.isArray(leituras)&&leituras.length>0&&leituras.length<=papeis.length&&
    leituras.every(y=>papeis.includes(y?.papel)&&(y.comPassagem===true?dig(y.digest):y.comPassagem===false&&y.digest===null))&&
    /^T\d{2}$/.test(r.tarefa)&&[1,2,3].includes(r.rodada)&&[x.base,r.head].every(s=>/^[a-f0-9]{40}$/.test(s))&&
    dig(x.estado)&&dig(x.pareceres)&&new Set(leituras.map(v=>v.papel)).size===leituras.length&&
    JSON.stringify(leituras.map(v=>v.papel))===JSON.stringify(r.revisao.pendentes)&&
    (!x.leituras||leituras.length>1&&r.revisao.recebidos===papeis.length-leituras.length))
  const unico=re=>{
    const encontrados=[...fonte.matchAll(re)]
    contrato(encontrados.length===1)
    return encontrados[0].index+encontrados[0][0].length
  }
  const reserva=unico(/^[ \t]*const bruto=lerSeguro\(c\.arquivo\),estado=json\(bruto\),s=estado\.atual[ \t]*;?[ \t]*(?=\r?$)/gm)
  const lote=unico(/async function revisarEmParalelo\(\)\s*\{\s*(?:validarCandidata\(\)\s*;?\s*)?const faltam=revisoresPendentes\(s\)/g)
  const pedido=unico(/^[ \t]*const pedido=\[\s*(?=\r?\n)/gm)
  const chamada=unico(/await cliente\.turno\(ctx,\{cwd:c\.r,papel,prompt:pedido,schema:/g)
  const validacao=unico(/ok\(a\.leitura===\(h\?\.chave\|\|'inicial'\),/g)
  contrato(pedido<chamada&&chamada<validacao&&fonte.includes('const h=s.passagens[papel]')&&
    fonte.includes('faltam.map(revisar)')&&!fonte.includes('__leituraDoctor'))
  const alvos=JSON.stringify(leituras.map(v=>v.papel))
  const guias=JSON.stringify(leituras.map(v=>[v.papel,{digest:v.digest,guia:orientarLeitura(v.comPassagem)}]))
  const mesmo='s?.fase==="REVISAR"&&s.n==='+Number(r.tarefa.slice(1))+'&&s.rodada==='+r.rodada+
    '&&s.base==='+JSON.stringify(x.base)+'&&s.sha==='+JSON.stringify(r.head)
  const preservar='hash(JSON.stringify(s.revisoes))==='+JSON.stringify(x.pareceres)
  // O primeiro retorno pode chegar antes de iniciar a sessão seguinte.
  // Continuam obrigatórios os pareceres originais, na mesma ordem.
  const mantidos='hash(JSON.stringify(s.revisoes.filter(v=>!'+alvos+'.includes(v.papel))))==='+JSON.stringify(x.pareceres)
  const inicio=fonte.startsWith('#!')?fonte.indexOf('\n')+1:0
  const adicoes=[
    [inicio,'const __leituraDoctor=new Map('+guias+'),__sessoesDoctor=new Set()\n'],
    [reserva,`
    ok(hash(bruto)===${JSON.stringify(x.estado)}&&${mesmo}&&${preservar}&&JSON.stringify(revisoresPendentes(s))===JSON.stringify(${alvos}),"O checkpoint mudou antes da reserva dos revisores.")
    `],
    [lote,`
    if(${mesmo})ok(${preservar}&&JSON.stringify(faltam)===JSON.stringify(${alvos}),"O conjunto de revisores mudou.")
    `],
    [pedido,`
        ...(__leituraDoctor.has(papel)&&${mesmo}?(()=>{
          const guia=__leituraDoctor.get(papel)
          ok(participante&&${mantidos}&&ctx.id&&!__sessoesDoctor.has(ctx.id)&&!s.revisoes.some(v=>v.conversa===ctx.id||v.papel===papel)&&
            (guia.digest?h?.digest===guia.digest&&hash(md)===guia.digest:!h&&md===""),"A sessão não corresponde à leitura exclusiva.")
          __sessoesDoctor.add(ctx.id)
          __leituraDoctor.delete(papel)
          return [guia.guia]
        })():[]),`]
  ]
  let saida=fonte
  for(const [i,t] of adicoes.sort((a,b)=>b[0]-a[0]))saida=saida.slice(0,i)+t+saida.slice(i)
  return anteciparLeitura(saida)
}
export function conferirFonteV5(controller,r){
  const bytes=read(controller)
  contrato(hash(bytes)===PIN)
  const fonte=bytes.toString('utf8')
  const adaptada=r.exclusiva?comporLeitura(fonte,r):anteciparLeitura(fonte)
  const texto=process.stdout.isTTY?apresentarV5(adaptada):adaptada
  const teste=spawnSync(process.execPath,['--input-type=module','--check'],{input:texto,encoding:'utf8',timeout:10000,windowsHide:true})
  contrato(teste.status===0&&!teste.error)
  return texto
}
export function comLeituraExclusiva(c,controller,r,executar){
  const texto=conferirFonteV5(controller,r)
  const caminho=local(c.dir,'revisao-'+randomUUID()+'.mjs'),digest=hash(texto)
  newFile(caminho,texto)
  try{
    contrato(fileId(controller)===PIN&&fileId(caminho)===digest)
    return executar(caminho,digest)
  }finally{
    // Nunca remova uma cópia substituída por outro processo.
    if(fileId(caminho)===digest)unlinkSync(caminho)
  }
}
