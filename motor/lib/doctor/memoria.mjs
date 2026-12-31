import {basename} from 'node:path'
import {homedir} from 'node:os'
import {readdirSync} from 'node:fs'
import {abs,environment,hash,encode,local,newFile,mkdir,now,exists,read,json,same} from '../perfil-io.mjs'
import {ok} from '../base.mjs'
import {arquivoV5} from '../../compat/doctor-v5.mjs'
import {exigir} from './erros.mjs'

// A identidade da tarefa não muda com um novo SHA ou durante o backoff.
// Os identificadores ficam separados por clone. Nunca aprendemos um comando.
const selo=d=>hash(JSON.stringify(d))
export const tarefa=r=>selo([r.tipo,r.sprint,r.execucao,r.tarefa||['projeto',r.branch]])
export const chave=(r,codigo)=>selo([tarefa(r),r.etapa,r.rodada,r.head,codigo,
  codigo==='CACHE'?null:r.revisao?.pendentes,['SERVICO_PERFIL','REPARO_PERFIL'].includes(codigo)?r.regra:
  codigo==='RETOMADA_SOLICITADA'?r.checkpoint:null])
const transitorio=c=>['SERVICO_REVISAO','SERVICO_PERFIL'].includes(c)
// A identidade de cada tentativa independe da ordem e do tamanho do lote.
// Se só um revisor responder, o outro não ganha novo orçamento no mesmo SHA.
export function conferirLeituras(r,anteriores){
  const chaves=(r.revisao?.pendentes||[]).map(papel=>chave({...r,revisao:{pendentes:[papel]}},'RECIBO_REVISAO'))
  exigir(!anteriores.some(a=>a.grupo===tarefa(r)&&chaves.some(k=>a.leituras?.includes(k)||a.chaves.includes(k))),
    'CIRCUITO_ABERTO','A leitura já foi solicitada para pelo menos um destes revisores nesta candidata.',
    'Confira I e H. Os pareceres aceitos foram preservados. A sessão não será repetida.')
  return chaves
}
export const porTarefa=6
export function proxima(r,tipos,memoria){
  const grupo=tarefa(r), chaves=tipos.map(c=>chave(r,c))
  const anteriores=memoria.filter(a=>a.grupo===grupo)
  const usos=chaves.map(k=>anteriores.filter(a=>a.chaves.includes(k)).length)
  const numero=usos[0]+1, limite=transitorio(tipos[0])?3:1
  exigir(!anteriores.some(a=>a.incompleto),'INCIDENTE_INCERTO','Existe uma recuperação sem recibo de conclusão para esta tarefa.',
    'Confira o processo e os registros da última tentativa antes de prosseguir. Nenhum efeito será repetido.')
  exigir(anteriores.length<porTarefa,'ORCAMENTO_TAREFA','Esta tarefa atingiu seis recuperações.',
    'Confira as causas recorrentes na memória do Doctor. A tarefa precisa de reconciliação antes de nova partida.')
  exigir(numero<=limite&&!usos.slice(1).some(Boolean),'CIRCUITO_ABERTO',
    'Tentativas esgotadas para a mesma causa nessa versão. Não vou repetir a operação.',
    'Confira a última prova e o histórico de incidentes. Resolva a causa no controlador original.')
  const individuais=['LEITURA_REVISAO','RECIBO_REVISAO'].includes(tipos[0])?conferirLeituras(r,anteriores):[]
  const lote=tipos[0]==='RECIBO_REVISAO'&&individuais.length>1?{leituras:individuais}:{}
  return {grupo,chaves,numero,limite,...lote,usados:anteriores.length+1,orcamento:porTarefa,
    espera:limite===1?0:5000*2**(numero-1)}
}
function pasta(c){
  const dir=local(abs(homedir()),'.agentic-factory/projects/'+basename(c.dir)+'/incidentes')
  ok(same(dir,local(c.dir,'incidentes')),'Área privada de incidentes redirecionada.')
  return dir
}
const dig=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export function historico(cwd=process.cwd()){
  const dir=pasta(environment(cwd))
  if(!exists(dir))return []
  const entradas=[]
  for(const nome of readdirSync(dir)){
    if(!/^[0-9a-f]{64}\.json$/.test(nome))continue
    const a=json(local(dir,nome))
    if(a.formato==null)continue // recibos 0.3.4 seguem protegidos pela criação exclusiva
    ok(a.formato===2&&a.id+'.json'===nome&&dig(a.grupo)&&Array.isArray(a.chaves)&&a.chaves.every(dig)&&
      Array.isArray(a.tipos)&&a.tipos.length===a.chaves.length&&a.tipos.every(c=>['CACHE','RETOMADA_SOLICITADA','LEITURA_REVISAO','RECIBO_REVISAO','SERVICO_REVISAO','SERVICO_PERFIL','REPARO_PERFIL'].includes(c)),
      'Registro de recuperação inconsistente. Confira os recibos privados.')
    if(a.leituras!==undefined)ok(a.estrategia==='RECIBO_REVISAO'&&Array.isArray(a.leituras)&&a.leituras.length>1&&
      a.leituras.every(dig)&&new Set(a.leituras).size===a.leituras.length,'Registro de leituras inconsistente.')
    const fim=local(dir,a.id+'.fim.json')
    const res=exists(fim)?json(fim):null
    // O campo estrategia mantém a leitura pelos Doctors 0.3.6 e 0.3.7.
    if(a.estrategia==='RECIBO_REVISAO'){
      ok(a.tipos[0]==='LEITURA_REVISAO','Estratégia de leitura inconsistente.')
      a.tipos[0]=a.estrategia
    }
    entradas.push({...a,incompleto:!res,resultado:res?.resultado||'SEM_RECIBO'})
  }
  return entradas.sort((a,b)=>String(a.inicio).localeCompare(String(b.inicio)))
}
export function resumoHistorico(cwd){
  return historico(cwd).slice(-12).reverse().map(a=>({inicio:a.inicio,tarefa:a.cartao,
    causas:a.tipos,incidente:a.incidente,tentativa:a.numero,limite:a.limite,resultado:a.resultado}))
}
export function reservarEvento(r,tipos,cwd=process.cwd(),plano){
  const c=environment(cwd),dir=pasta(c)
  mkdir(dir)
  const original=r.pausaSolicitada?[r.checkpoint,'RETOMADA_SOLICITADA']:
    r.pausaLeitura?[r.checkpoint,'RELEITURA_V5']:[r.checkpoint,r.snapshot,tipos]
  if(r.regra)original.push(r.regra)
  const id=selo(plano?.numero>1?[...original,plano.numero]:original)
  const p=local(dir,id+'.json')
  ok(!exists(p),'Esta recuperação já foi solicitada para o mesmo checkpoint. Confira a última tentativa no Doctor antes de repetir.')
  const regra=proxima(r,tipos,historico(cwd))
  ok(!plano||selo(plano)===selo(regra),'O orçamento mudou durante a supervisão. Confira o recibo mais recente.')
  const especial=tipos[0]==='RECIBO_REVISAO'
  let estadoHash
  if(r.tipo==='v5'||especial||r.incidente){
    const estado=r.tipo==='v5'?arquivoV5(c.root):
      r.tipo==='git'?local(c.root,json(c.profile).state):local(c.root,'.factory/sprint-'+r.sprint+'/execucao/estado.json')
    const backup=read(estado),destino=local(dir,id+'.estado.json')
    estadoHash=hash(backup)
    if(especial&&r.tipo==='v5')ok(hash(backup.toString('utf8').replace(/^\uFEFF/,''))===r.exclusiva?.estado,'A candidata mudou antes da reserva.')
    if(!exists(destino))newFile(destino,backup)
    ok(read(destino).equals(backup),'O backup anterior não corresponde a este estado.')
  }
  const cartao=/^T[0-9]{2,3}$/.test(r.tarefa||'')?r.tarefa:'local-'+regra.grupo.slice(0,8)
  const nomes=especial?['LEITURA_REVISAO',...tipos.slice(1)]:tipos
  newFile(p,encode({formato:2,inicio:now(),id,tipos:nomes,estrategia:especial?tipos[0]:undefined,
    estadoHash,cartao,incidente:r.incidente?.codigo,checkpoint:r.checkpoint,...regra}))
  return resultado=>newFile(local(dir,id+'.fim.json'),encode({fim:now(),resultado}))
}

// Um backup antigo é evidência para comparação, nunca estado a ser restaurado.
export function copiaAnterior(c,evento){
  exigir(dig(evento.id)&&dig(evento.checkpoint),'INCIDENTE_INCERTO','Identidade da tentativa incompleta.')
  const arquivo=local(pasta(c),evento.id+'.estado.json')
  exigir(exists(arquivo),'SEM_COPIA','Falta a cópia da revisão guardada antes da tentativa.',
    'Confira o histórico em I e o passo em H. Preserve a memória de incidentes e os pareceres.')
  const bytes=read(arquivo)
  exigir(!evento.estadoHash||hash(bytes)===evento.estadoHash,'COPIA_DIVERGENTE','A cópia da tentativa anterior mudou.')
  return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''))
}
