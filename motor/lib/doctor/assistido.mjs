import {mostrarPassagem} from './terminal.mjs'
import {tela} from './visual.mjs'
import {RECIBO} from './revisao.mjs'
import {historico} from './memoria.mjs'
import {reservarSupervisao} from './reserva.mjs'
import {inicializarGit} from './estrutura.mjs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {ok,contexto,antigo} from '../base.mjs'
import {environment,exists,local,json,fileId} from '../perfil-io.mjs'
import {executarPerfil,consultarPausaV5} from '../perfis.mjs'
import {PIN,localizarV5,verificarProcessosV5} from '../../compat/doctor-v5.mjs'
import {exigeEscolhaV5} from '../../compat/pausa-v5.mjs'
import {doctor,mostrar,validarEntrega} from './index.mjs'

const cli=fileURLToPath(new URL('../../fabrica.mjs',import.meta.url))
function prepararV5(){
  ok(process.platform==='win32'&&process.stdin.isTTY&&process.stdout.isTTY,'O controlador V5 requer um terminal interativo do Windows.')
  verificarProcessosV5()
  const c=environment()
  if(!exists(c.profile)){
    const path=localizarV5()
    ok(path&&fileId(path)===PIN,'Não encontrei a cópia verificada da V5.2.3. Vincule o controlador de confiança neste clone.')
    executarPerfil(['install','--controller',path])
  }
  const p=json(c.profile)
  ok(p.kind==='codex-v5'&&p.controllerHash===PIN&&fileId(local(c.dir,p.controller))===PIN,
    'O perfil existente não corresponde à V5.2.3. Foi preservado. Confira a versão do controlador vinculado.')
}
function executarNativo(id,flags,recibo){
  const env={...process.env}
  if(recibo)env.FACTORY_DOCTOR_STAMP=recibo.snapshot
  else delete env.FACTORY_DOCTOR_STAMP
  const r=spawnSync(process.execPath,[cli,'afk',id,...flags],{stdio:'inherit',shell:false,env})
  if(r.error||r.signal||!Number.isInteger(r.status))throw Error('Execução interrompida. Confira o terminal da fábrica.')
  return r.status
}
import {readdirSync} from 'node:fs'
import {supervisionar,reservarEvento,causas} from './recuperacao.mjs'
import {arquivoV5,LEGADO} from '../../compat/doctor-v5.mjs'
import {observarDoctor} from './painel.mjs'
import {produzir} from './entrada.mjs'
export {supervisionar}
export function destino(r,id,novo){
  try{
    const raiz=process.cwd()
    if(exists(arquivoV5(raiz)))return {fonte:'v5',id:LEGADO}
    if(novo)return {fonte:'nativa',id:novo.id}
    id??=r.sprint
    const dir=local(raiz,'.factory')
    if(!id&&exists(dir)){
      const ids=readdirSync(dir).filter(x=>/^sprint-[a-z0-9][a-z0-9-]{0,30}$/.test(x)&&exists(local(dir,x+'/execucao/estado.json')))
      if(ids.length===1)id=ids[0].slice(7)
    }
    if(id&&/^[a-z0-9][a-z0-9-]{0,30}$/.test(id))return {fonte:'nativa',id}
  }catch{}
  return {fonte:'git'}
}
export async function afkAssistido(args,selecionado,novo,delegar,observar=observarDoctor){
  ok(!novo||novo.existente,'Review the plan first · Revise o plano antes de implementar.')
  const flags=args.filter(x=>x.startsWith('--')),ids=args.filter(x=>!x.startsWith('--'))
  ok(ids.length<=1&&flags.every(x=>['--sem-painel','--sem-abrir','--push','--sem-som'].includes(x)),'Use factory afk [ID] --doctor. Preparo com rede é uma decisão separada.')
  let r=selecionado??await doctor({id:ids[0]})
  const {id,fonte}=destino(r,ids[0],novo)
  const interativo=!!(process.stdin.isTTY&&process.stdout.isTTY)
  // A sessão só adota um novo checkpoint se o próprio executor devolver a fila.
  // A leitura de uma reserva alheia nunca recebe essa permissão.
  const sessaoV5=!!(interativo&&selecionado?.tipo==='v5'&&fonte==='v5'&&selecionado.sprint===id)
  // A escolha só encerra a pausa exibida neste menu. Uma pausa posterior
  // sempre volta para a pessoa, inclusive na mesma rodada e no mesmo SHA.
  const escolheu=sessaoV5&&(
    selecionado.codigo==='RETOMAR_V5'&&selecionado.pausaSolicitada===true||
    selecionado.codigo==='RELEITURA_V5'&&selecionado.pausaLeitura===true)
  let confirmacaoPausa=escolheu?selecionado.checkpoint:undefined
  const consultar=async({aposSaida,...op})=>{
    if(aposSaida)confirmacaoPausa=undefined
    const atual=await doctor({...op,confirmacaoPausa})
    if(aposSaida&&sessaoV5&&atual.tipo==='v5'&&atual.sprint===id&&atual.codigo==='RELEITURA_V5'&&
      atual.pausaLeitura&&atual.vinculado&&atual.checkpoint){
      confirmacaoPausa=atual.checkpoint
      return doctor({...op,esperado:atual.snapshot,confirmacaoPausa})
    }
    return atual
  }
  const painel=await observar({id,fonte,auto:!flags.includes('--sem-abrir'),web:interativo&&!flags.includes('--sem-painel'),
    som:interativo&&!flags.includes('--sem-som')&&process.env.FACTORY_SOUND!=='0',
    push:flags.includes('--push')||process.env.FACTORY_DOCTOR_PUSH==='1'})
  for(const k of Object.keys(process.env))if(k.startsWith('FABRICA_NTFY_'))delete process.env[k]
  const emitir=painel.atualizar
  let parar=false,ultimo,liberar
  let mostrado=selecionado
  const exibir=x=>{if(mostrado!==x){mostrar(x);mostrado=x}}
  const solicitar=()=>{parar=true}
  process.on('SIGINT',solicitar)
  const terminar=(r,code=2)=>{
    process.exitCode=code
    if(r?.codigo==='FILA_ENCERRADA'){process.exitCode=0;emitir('CONCLUIDO',r.proxima)}
    else if(r?.codigo==='OCUPADO'){
      emitir('OBSERVAR','Reserva encontrada. Acompanhando em leitura, sem iniciar outro executor.')
    }else if(r?.codigo==='RETOMAR_V5'){
      emitir('PARADO','Pausa solicitada. A fila está preservada. Para retomá-la, abra novamente o Doctor e escolha A.')
    }else if(parar||r?.codigo==='PAUSA_MANUAL'){
      emitir('PARADO','Pausa solicitada. A fila e os arquivos foram preservados.')
    }else{
      const msg=r?.status==='BLOQUEADO'?[r.motivo,r.proxima].filter(Boolean).join(' '):
        'Confira a última saída no terminal do controlador. Não há regra comprovada para repetir a operação.'
      emitir('INTERVENCAO',msg,{codigo:r?.codigo||'SEM_REGRA',jaExibido:r?.status==='BLOQUEADO'&&mostrado===r})
      if(interativo&&fonte==='v5'&&r?.codigo==='PRODUTO_V5')mostrarPassagem()
    }
  }
  const relatar=x=>{ultimo=x;exibir(x)}
  const okFinal=()=>{process.exitCode=0;emitir('CONCLUIDO','Execução devolvida pelo controlador. Consulte os resultados da fila.')}
  try{
    emitir('CONFERIR','Conferindo projeto, reservas e checkpoint.')
    if(delegar||novo||(r.tipo&&r.status!=='BLOQUEADO')||confirmacaoPausa||(!selecionado&&id&&fonte==='nativa')){
      liberar=await reservarSupervisao()
      if(!liberar)return terminar({codigo:'OCUPADO'})
    }
    if(delegar){
      ok(!parar&&sessaoV5&&r.codigo==='PRODUTO_V5','Decisão sem sessão ou reserva válida.')
      const code=delegar(emitir)
      await new Promise(resolve=>setImmediate(resolve))
      if(parar)return terminar()
      emitir('RECONCILIAR','A decisão foi usada. Conferindo o próximo checkpoint sem repetir a construção.')
      const atual=await consultar({id,aposSaida:true})
      if(atual.codigo==='FILA_ENCERRADA')return okFinal()
      if(atual.status==='BLOQUEADO'){exibir(atual);return terminar(atual)}
      if(code!==1||!atual.retomavel||atual.tipo!=='v5'||!causas(atual).length||atual.etapa==='CONSTRUIR')return terminar()
      r=atual
    }
    if(novo){
      try{
        await produzir(novo,emitir,{cancelado:()=>parar})
        return okFinal()
      }catch(e){
        // Uma primeira execução também pode produzir um cache reparável.
        const atual=await doctor({id})
        if(parar||atual.tipo!=='nativa'||!atual.retomavel||!causas(atual).length)throw e
        r=atual
      }
    }
    if(id&&!selecionado&&fonte==='nativa'){
      const c=contexto(process.cwd(),id)
      if(!exists(c.estado)&&exists(c.plano)&&!antigo(contexto(c.r,'06'))){
        ok(!exists(c.pausa)&&!exists(local(c.r,'.factory/PAUSAR')),'Pausa manual presente.')
        emitir('EXECUTAR','Iniciando o plano local selecionado.')
        const code=executarNativo(id,['--sem-painel'])
        if(code===0)return okFinal()
        r=await doctor({id})
        if(parar||code!==1||!causas(r).length||!r.retomavel){exibir(r);return terminar(r,code)}
      }
    }
    if(confirmacaoPausa&&!delegar){
      emitir('CONFERIR','Escolha recebida para esta revisão. Revalidando passagem, pareceres e reservas.')
      r=await consultar({id,esperado:selecionado.snapshot})
    }
    if(r.status==='BLOQUEADO'){exibir(r);return terminar(r)}
    if(selecionado&&!novo){
      const agora=await consultar({id})
      if(agora.status==='BLOQUEADO'){exibir(agora);return terminar(agora)}
      ok(agora.snapshot===r.snapshot,'O diagnóstico mudou desde a escolha do projeto. Confira a nova situação e reabra o Doctor.')
    }
    if(selecionado&&!novo&&await inicializarGit(r))emitir('ESTRUTURA','.factory criada. O Git ignora a pasta neste clone.')
    if(!r.retomavel){
      if(r.tipo==='git'&&r.status==='REPARAVEL'){
        emitir('REPARAR','Preservando caches reconhecidos fora do projeto.')
        const resp=await doctor({fix:true,esperado:r.snapshot})
        exibir(resp)
        if(resp.status!=='REPARADO')return terminar(resp)
        emitir('REPARADO',resp.preservados+' arquivo(s) guardados. Git conferido.')
      }
      return terminar({status:'BLOQUEADO',codigo:'SEM_EXECUTOR',motivo:r.tipo==='git'?'Sem executor habilitado.':'A fila não está liberada para retomada automática.',
        proxima:r.tipo==='git'?'Em um projeto novo, coloque respostas-grill-me.md, PRD.md ou spec.md na raiz de um clone Git com commit de base. Para um perfil existente, confira os checks e a etapa autorizada.':'Confira o prazo, as passagens e eventuais tarefas paralelas no controlador.'})
    }
    if(r.tipo==='v5'){
      prepararV5()
      if(!r.vinculado){
        const atual=await consultar({id})
        ok(atual.tipo==='v5'&&atual.vinculado&&atual.checkpoint===r.checkpoint&&JSON.stringify(atual.grupos)===JSON.stringify(r.grupos),'A fila mudou durante o vínculo. Reabra o diagnóstico.')
        r=atual
      }
    }
    const code=await supervisionar({id,primeiro:r,relatar,emitir,historico,registrar:reservarEvento,cancelado:()=>parar,
      diagnosticar:consultar,
      preparar:atual=>{
        if(atual.tipo!=='v5')return
        prepararV5()
        if(atual.recuperacao===RECIBO){
          ok(sessaoV5&&atual.vinculado,'A sessão exclusiva exige a escolha A no Doctor interativo.')
          consultarPausaV5(atual)
          emitir('CONFERIR','V5.2.3 conferida. Nova leitura só de '+atual.revisao.pendentes.join(', ')+' em cópia temporária com instrução de leitura. Original preservado.')
        }else if(exigeEscolhaV5(atual)){
          ok(sessaoV5&&confirmacaoPausa===atual.checkpoint&&atual.vinculado,'O checkpoint mudou. A autorização desta tela expirou.')
          consultarPausaV5(atual)
          emitir('CONFERIR','V5.2.3 confirmou o lote, o único revisor pausado e AFK disponível. Três pareceres preservados.')
        }
      },
      executar:async atual=>{
        const entrega=exigeEscolhaV5(atual)?{...atual,confirmacaoPausa}:atual
        validarEntrega(process.cwd(),entrega)
        if(atual.tipo==='nativa')return executarNativo(id,['--sem-painel'],atual)
        if(atual.tipo==='v5')verificarProcessosV5()
        process.exitCode=0
        let regra
        await executarPerfil(['run'],{...entrega,aoPasso:emitir,transitorio:id=>{regra=id}})
        const code=process.exitCode||0
        return regra?{code,regra}:code
      }})
    if(!code)return okFinal()
    terminar(ultimo,code)
  }catch(e){
    if(e.codigo==='ATIVIDADE_INCERTA'&&e.message.includes('Já existe'))return terminar({codigo:'OCUPADO'})
    mostrado={status:'BLOQUEADO',codigo:e.codigo||'EXECUCAO',motivo:e.message,proxima:e.acao}
    console.error(tela.diagnostico(mostrado))
    terminar(mostrado)
  }finally{
    process.off('SIGINT',solicitar)
    try{if(liberar)await liberar()}finally{await painel.fechar(!!selecionado&&!parar)}
  }
}
