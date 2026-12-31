#!/usr/bin/env node
// Agentic Software Factory • lançador local, Node.js 24+, sem pacotes npm.
// O núcleo administra verificações, exclusividade e recibos. Somente o
// controlador do projeto pode alterar a fila, as rodadas e as aprovações.
import fs from 'node:fs'
import {tela} from './doctor/visual.mjs'
import {join, resolve, dirname, relative, sep, isAbsolute, basename} from 'node:path'
import {homedir} from 'node:os'
import {createHash, randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'

const version = '0.4.1'
import { win, hash, encode, now, exists, mkdir, abs, same, fail, requireThat, normal, read, str, json, fileId,
  newFile, installFile, local, gitBytes, git, environment, checkTree, fingerprint } from './perfil-io.mjs'
import {interpretar} from './doctor/incidente.mjs'
import {lerRevisaoPerfil,confirmarResultadoPerfil} from '../compat/revisao-perfil.mjs'
import {RECIBO} from './doctor/revisao.mjs'
import {conferirFonteV5,comLeituraExclusiva} from '../compat/turno-v5.mjs'
import {confirmarStatusPausaV5,exigeEscolhaV5} from '../compat/pausa-v5.mjs'
import {PIN,verificarProcessosV5} from '../compat/doctor-v5.mjs'
import {validarEntrega} from './doctor/index.mjs'
import {codexView, vincularV5} from '../compat/v5.mjs'
function command(argv) {
  requireThat(Array.isArray(argv)&&argv.length&&argv.every(x=>typeof x==='string'&&!x.includes('\0'))&&argv[0],
    'Use um vetor de argumentos, por exemplo ["node","--test"].')
  let [bin,...args]=argv
  if (bin==='node') bin=process.execPath
  if (win && ['npm','npm.cmd'].includes(bin.toLowerCase())) {
    const cli=join(dirname(process.execPath),'node_modules','npm','bin','npm-cli.js')
    requireThat(exists(cli),'npm-cli.js não encontrado junto ao Node. Configure o comando npm do projeto.')
    return [process.execPath,[cli,...args]]
  }
  return [bin,args]
}
function execute(argv,cwd,{env=process.env,interactive=false,timeout=300000}={}) {
  const [bin,args]=command(argv)
  const p=spawnSync(bin,args,{cwd,env,shell:false,stdio:interactive?'inherit':'pipe',
    timeout:interactive?undefined:timeout,encoding:'utf8',maxBuffer:16*1024*1024,windowsHide:!interactive})
  requireThat(!p.error && Number.isInteger(p.status),
    'Execução interrompida em '+basename(bin)+' ('+(p.error?.code||p.signal||'sem retorno')+'). Confira os processos antes de repetir.')
  return {code:p.status,log:interactive?'':p.stdout+'\n'+p.stderr}
}
export function lease(path) {
  const owner=encode({pid:process.pid,executor:'agentic-factory-preflight',start:now(),nonce:randomUUID()})
  try { newFile(path,owner) }
  catch { fail('Reserva ocupada ou indisponível em '+path+'. Nenhuma trava foi removida.') }
  return {
    owner,
    valid:()=>exists(path)&&str(path)===owner,
    close() {
      requireThat(this.valid(),'A reserva mudou. Parei sem apagar a reserva encontrada.')
      fs.unlinkSync(path)
    }
  }
}
const assertFree = paths => {
  for (const p of paths) requireThat(!exists(p),'Reserva ou pausa em '+p+'. Nenhum executor foi iniciado.')
}
function defaultChecks(root) {
  if (exists(join(root,'factory','checks.sh'))) return [{name:'checks.sh',argv:['bash',join(root,'factory','checks.sh')]}]
  if (exists(join(root,'package.json'))) {
    const s=json(join(root,'package.json')).scripts??{}
    return ['lint','typecheck','test','build'].filter(k=>s[k]).map(k=>({name:k,argv:['npm','run',k]}))
  }
  if(exists(join(root,'pyproject.toml'))||exists(join(root,'pytest.ini')))
    return [{name:'pytest',argv:[win?'python':'python3','-m','pytest','-q']}]
  return []
}
function init(ctx,o) {
  requireThat(!o.controller || !o.custom.length,'Escolha o controlador V5 ou uma checagem personalizada.')
  const p={version:1,root:ctx.root,kind:'commands',locks:[],pause:[],checks:[],resume:null}
  if(o.controller) {
    vincularV5(ctx,p,o)
  } else {
    p.checks=o.custom.length?[{name:'project',argv:o.custom}]:defaultChecks(ctx.root)
  }
  mkdir(ctx.dir)
  if(exists(ctx.profile)) {
    const stored=json(ctx.profile)
    requireThat(same(ctx.root,stored.root),'Este clone já tem outra raiz de controle. Abra '+stored.root)
    requireThat(stored.kind===p.kind && (!o.controller || stored.controllerHash===p.controllerHash&&stored.distro===p.distro)
      && (!o.custom.length || JSON.stringify(stored.checks)===JSON.stringify(p.checks)),
      'Perfil diferente preservado. Confira '+ctx.profile+' antes de mudar a configuração.')
  } else newFile(ctx.profile,encode(p))
  const actual=json(ctx.profile)
  return {profile:ctx.profile,kind:actual.kind,checks:actual.checks.map(x=>x.name),
    message:'Perfil privado vinculado. Nenhuma tarefa iniciou. Consulte fabrica-lab status.'}
}

// Adaptadores traduzem um documento de estado em dados. Nunca interpretam
// mensagens do terminal nem montam comandos a partir de texto de uma tarefa.
function projectView(c,p,o) {
  const map=paths=>(paths??[]).map(path=>local(c.root,path))
  const out={locks:map(p.locks),pauses:map(p.pause),stage:'CHECKS',task:null,stamp:'',checks:p.checks,resume:null}
  let dir=c.root, branch=null
  if (o.job || p.state) {
    if(o.job) requireThat(/^[a-z0-9][a-z0-9_-]*$/i.test(o.job),'Identificador do job inválido.')
    const file=local(c.root,o.job?'factory/jobs/'+o.job+'/job.json':p.state)
    const job=json(file)
    requireThat(!o.job||job.id===o.job,'Job divergente.')
    requireThat(typeof job.stage==='string','O estado deve declarar stage.')
    out.stamp=fileId(file)
    out.stage=job.stage
    out.task=job.id??null
    if(job.requiresHuman||job.requiresApproval||job.paused||job.operationPending)
      out.block='Há uma pausa, decisão ou operação pendente no controlador.'
    if(Object.hasOwn(job,'factoryIncident')){
      const plano=interpretar(job,p)
      if(o.job||o.doctor?.regra!==plano.regra||!o.doctor?.incidente)out.block='Incidente registrado. Use o Doctor para conferir a regra privada.'
      else{branch=plano.branch;out.incidente=job.factoryIncident}
    }
    if(!o.job&&Object.hasOwn(job,'reviewRecovery')){
      if(o.doctor?.recuperacao!==RECIBO||o.doctor.tipo!=='git')out.block='Revisão parcial. Use o Doctor para conferir a seleção por papel.'
      else{
        const plano=lerRevisaoPerfil(c,p,job)
        requireThat(!job.requiresHuman&&!job.paused&&!job.operationPending&&!job.requiresApproval&&
          JSON.stringify(plano.exclusiva)===JSON.stringify(o.doctor.exclusiva),
          'A revisão diverge da autorização deste perfil.')
        out.resume=p.reviewRoles[plano.revisao.pendentes[0]]
        out.revisao={perfil:p,antes:job,papeis:plano.revisao.pendentes}
        command(out.resume)
        branch=job.branch
      }
    }
    out.round=job.round
    if(job.worktree) {
      dir=resolve(c.root,job.worktree)
      branch=job.branch
      requireThat(typeof branch==='string'&&branch,'Worktree sem branch.')
    }
    if(['merged','rejected','needs-human','needs-info','paused','blocked'].includes(job.stage))
      out.block='A etapa atual exige espera ou já terminou.'
    if (!out.block && o.job && !['build','gate','review','approve'].includes(job.stage)) out.block='O job ainda não chegou às verificações.'
  }
  if(!out.block) out.tree=checkTree(c,dir,branch)
  // O registro da fábrica de referência é somente leitura. Um job específico
  // permite rodar os checks, sem transição de etapa ou lançamento de agente.
  if(p.resume&&!o.job&&!out.revisao&&!out.block) {
    requireThat(p.state&&p.locks?.length&&Array.isArray(p.resume.stages)&&p.resume.stages.length,
      'Para delegar, configure state, locks e resume.stages no perfil privado.')
    if(!p.resume.stages.includes(out.stage)) out.block='Etapa não habilitada para retomada.'
    command(p.resume.argv)
    out.resume=p.resume.argv
  }
  if(!p.checks.length&&!out.block) out.block='Defina checks em project.json antes de executar.'
  return out
}
function snapshot(c,o,own=false,holding=false) {
  const raw=read(c.profile)
  const p=JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,''))
  requireThat(p.version===1 && ['commands','codex-v5'].includes(p.kind) && Array.isArray(p.checks),'Formato de perfil desconhecido.')
  requireThat(same(c.root,p.root),'Abra a raiz de controle '+p.root)
  if(p.kind==='codex-v5') requireThat(!o.job,'--job é exclusivo do perfil genérico.')
  // O adaptador recebe a decisão recalculada do disco, depois de validar
  // a escolha e o checkpoint. Um perfil comum não concede a exceção.
  const confirmado=p.kind==='codex-v5'&&(o.doctor?.leitura||o.doctor?.pausaSolicitada)&&!holding&&
    (own?o.doctorValidado:validarEntrega(c.root,o.doctor))
  const v=p.kind==='codex-v5'?codexView(c,p,holding,confirmado?.leitura,exigeEscolhaV5(confirmado)):projectView(c,p,o)
  const busy=(!holding&&v.locks.some(exists))||!own&&exists(c.mutex)
    ||(p.kind==='commands'&&exists(join(c.common,'fabrica-afk.lock')))
  const paused=v.pauses.some(exists)
  const blocked=busy?'Reserva presente. Nenhuma nova execução.':paused?'Pausa manual presente.':v.block||null
  const view={kind:p.kind,task:v.task,stage:v.stage,round:v.round,reason:v.reason,base:v.base,
    deferred:v.deferred,busy,paused,blocked,checks:v.checks.map(x=>x.name),delegates:!!v.resume,
    profile:c.profile}
  if (v.tree&&!busy&&!paused) Object.assign(view,v.tree,fingerprint(v.tree))
  const stamp=hash(hash(raw)+v.stamp+JSON.stringify(view))
  return {v,view,stamp}
}
export function consultarPausaV5(r){
  const c=environment(),p=json(c.profile)
  requireThat((exigeEscolhaV5(r)||r.recuperacao===RECIBO)&&p.kind==='codex-v5'&&same(p.root,c.root)&&p.distro==='Ubuntu-24.04'&&p.controllerHash===PIN,'O perfil da V5.2.3 diverge da origem esperada.')
  const controller=local(c.dir,p.controller)
  requireThat(fileId(controller)===PIN,'O controlador V5.2.3 mudou.')
  verificarProcessosV5()
  verifyV5(c,{controller},r)
  if(r.recuperacao===RECIBO)conferirFonteV5(controller,r)
}
function verifyV5(c,v,doctor) {
  if(!v.controller)return
  const result=execute(['node',v.controller,'status'],c.root)
  if(exigeEscolhaV5(doctor)||doctor?.recuperacao===RECIBO)confirmarStatusPausaV5(result.log,doctor)
  else if(doctor?.recuperacao){
    const linhas=result.log.split(/\r?\n/)
    const n=doctor.revisao.recebidos
    requireThat(linhas.some(x=>x.includes(doctor.tarefa)&&x.includes(doctor.etapa))&&
      linhas.some(x=>x.includes(n+'/4')&&x.includes(doctor.head.slice(0,12)))&&
      linhas.some(x=>/\bafk\s+Ubuntu-24\.04\s*$/.test(x)),
      'O status do controlador não confirmou esta candidata, os pareceres e a ação AFK. Confira a fila original.')
  }
  // Se o controlador não reconhecer o próprio estado, a retomada é proibida.
  requireThat(result.code===0,'O status nativo recusou o estado. Consulte node "'+v.controller+'" status.')
}
function environmentForCheck(c,tree) {
  const tmp=join(c.common,'agentic-factory-tmp')
  mkdir(tmp)
  requireThat(!fs.lstatSync(tmp).isSymbolicLink(),'Pasta temporária redirecionada.')
  return {...process.env,TEMP:tmp,TMP:tmp,TMPDIR:tmp,FACTORY_ROOT:c.root,FACTORY_WORKTREE:tree,CI:'true'}
}
function gradleCommand(tree,step,env,online) {
  const android=local(tree,step.gradle.path)
  const w=local(android,'gradle/wrapper')
  const jar=normal(join(w,'gradle-wrapper.jar'))
  const props=str(join(w,'gradle-wrapper.properties'))
  const one=key=>{
    const lines=props.split(/\r?\n/).filter(l=>l.trim().startsWith(key+'='))
    requireThat(lines.length===1,'Propriedade Gradle ausente ou duplicada em '+key)
    return lines[0].trim().slice(key.length+1).replaceAll('\\:',':')
  }
  const url=one('distributionUrl')
  const match=/^https:\/\/services\.gradle\.org\/distributions\/(gradle-[\d.]+-(?:bin|all))\.zip$/.exec(url)
  requireThat(match && /^[a-f0-9]{64}$/i.test(one('distributionSha256Sum')),'Distribuição sem identificação verificada.')
  // O wrapper baixa sua distribuição antes que --offline chegue ao Gradle.
  // Identificador do caminho do cache no formato usado pelo Gradle Wrapper.
  if(!online) {
    const userHome=env.GRADLE_USER_HOME||join(homedir(),'.gradle')
    requireThat(isAbsolute(userHome),'Use GRADLE_USER_HOME absoluto.')
    for(const [key,val] of [['distributionBase','GRADLE_USER_HOME'],['distributionPath','wrapper/dists'],['zipStoreBase','GRADLE_USER_HOME'],['zipStorePath','wrapper/dists']]) {
      if(props.includes(key+'='))requireThat(one(key)===val,'Cache Gradle personalizado. Confira '+key+'.')
    }
    const id=BigInt('0x'+createHash('md5').update(url).digest('hex')).toString(36)
    const dir=join(userHome,'wrapper','dists',match[1],id)
    if(!exists(join(dir,match[1]+'.zip.ok'))||!exists(join(dir,match[1].replace(/-(bin|all)$/,''),'bin',win?'gradle.bat':'gradle'))) {
      return {code:87,log:'Distribuição ausente no GRADLE_USER_HOME desta sessão.',missing:true}
    }
  }
  const java=env.JAVA_HOME?join(env.JAVA_HOME,'bin',win?'java.exe':'java'):'java'
  return execute([java,'-Djava.io.tmpdir='+env.TEMP,'-classpath',jar,'org.gradle.wrapper.GradleWrapperMain',
    'help','--no-daemon','--no-configuration-cache','--max-workers=2','--console=plain',...(online?[]:['--offline'])],
    android,{env,timeout:360000})
}
function logTail(output) {
  return output.replace(/\x1b\[[\d;]*m/g,'').split(/\r?\n/).filter(l=>l.trim()).slice(-18)
    .map(l=>l.replace(/(bearer\s+|(?:password|token|secret|api[_-]?key)\s*[:=]\s*)\S+/ig,'$1[omitido]')
      .replace(/https?:\/\/[^/\s]+@/ig,'https://[omitido]@').slice(0,250)).join('\n')
}

// Somente o perfil privado pode declarar o conjunto de comandos idempotente.
// Um log, uma mensagem de IA ou um código genérico 1 não habilita repetição.
function repetir(o,classe,nome,code){
  const p=o.recovery
  if(o.doctor?.incidente)return false
  if(o.doctor?.recuperacao===RECIBO||!o.doctor?.transitorio||!p||p.idempotent!==true||o.doctor.tipo!=='git')return false
  const lista=p[classe]
  if(!Array.isArray(lista)||!lista.every(n=>Number.isInteger(n)&&n>=2&&n<=125)||!lista.includes(code))return false
  o.doctor.transitorio(hash(JSON.stringify([classe,nome,code])))
  return true
}
function prepare(step,c,tree,o,confirm,events) {
  const env=environmentForCheck(c,tree)
  const attempt=(label,fn)=>{
    confirm()
    o.doctor?.aoPasso?.(({prepare:'PREPARAR',recheck:'RETESTE'})[label]||'CHECK','Verificação do perfil · '+step.name+' · '+label)
    if(!o.json) console.log('• '+step.name+' / '+label)
    const start=Date.now()
    const result=fn()
    events.push({name:step.name,phase:label,exit:result.code,ms:Date.now()-start})
    confirm()
    return result
  }
  function passed(r) {
    if (r.code===0) return
    if(!o.json) console.error(logTail(r.log))
    fail('Falha em '+step.name+' (código '+r.code+'). A fila não foi iniciada.')
  }
  if (step.gradle) {
    // O script do projeto fixa o checksum no material gerado, ignorado pelo Git.
    const path=step.gradle.path
    requireThat(git(tree,'check-ignore','--',path+'/gradle/wrapper/gradle-wrapper.properties'),
      'A árvore Android deve ser gerada e ignorada antes da validação.')
    const verifier='scripts/ci_android.py'
    requireThat(fileId(local(tree,verifier))===hash(gitBytes(tree,'show','HEAD:'+verifier))||
      str(local(tree,verifier)).replaceAll('\r\n','\n')===gitBytes(tree,'show','HEAD:'+verifier).toString('utf8'),
      'Verificador Android com alterações locais. Confira o arquivo.')
    passed(attempt('wrapper',()=>execute(step.gradle.verify,tree,{env})))
    const probe=()=>gradleCommand(tree,step,env,false)
    const first=attempt('help --offline',probe)
    if(first.code===0)return
    const missing=first.missing||/no cached (?:version|resource)|not available for offline mode|no cached .* available for offline|plugin \[id:.*\] was not found in any of the following sources|could not resolve plugin artifact/i.test(first.log)
    if(!missing) passed(first)
    requireThat(o.online,'Dependência ausente no cache local. Para permitir o preparo com rede, use fabrica-lab afk --online.')
    passed(attempt('preparar cache',()=>gradleCommand(tree,step,env,true)))
    passed(attempt('confirmar --offline',probe))
    return
  }
  const check=()=>execute(step.argv,tree,{env,timeout:step.timeoutMs||600000})
  const result=attempt('check',check)
  if(result.code===0)return
  const evento=o.doctor?.incidente
  if(evento?.modo==='retry'&&evento.prova===step.name&&evento.saidas.includes(result.code)){
    o.doctor.transitorio(o.doctor.regra)
    return {transitorio:result.code}
  }
  if(!step.prepare?.onExit?.includes(result.code)&&repetir(o,'checkExitCodes',step.name,result.code))
    return {transitorio:result.code}
  if(!step.prepare?.onExit?.includes(result.code)) passed(result)
  if(o.doctor?.incidente)requireThat(evento.modo==='repair'&&evento.prova===step.name,'Preparo fora do escopo do incidente.')
  const autorizado=o.doctor?.tipo==='git'&&step.prepare.automatic===true&&Array.isArray(step.prepare.onExit)&&
    step.prepare.onExit.every(x=>Number.isInteger(x)&&x>0&&x<=125)
  requireThat(o.online||autorizado,'A verificação solicitou preparo. Consulte o perfil antes de usar --online.')
  passed(attempt('prepare',()=>execute(step.prepare.argv,tree,{env,timeout:step.timeoutMs||600000})))
  passed(attempt('recheck',check))
}
function run(c,o,initial) {
  const {v,view,stamp}=initial
  requireThat(!view.blocked,view.blocked)
  if(o.action==='gate') requireThat(v.checks.length,'Nenhuma verificação separada nesta fase. Use status.')
  const native=[]
  const receipt={version,started:now(),action:o.action,profileHash:fileId(c.profile),task:view.task,stage:view.stage,
    round:view.round,head:view.head,digest:view.digest,events:[],result:'INTERROMPIDA'}
  const guard=lease(c.mutex)
  let delegated=false,interrupted=false
  const markStop=()=>{interrupted=true}
  process.on('SIGINT',markStop)
  const confirm=()=>{
    requireThat(!interrupted,'Interrupção solicitada.')
    requireThat(guard.valid()&&native.every(lock=>lock.valid()),'A reserva mudou durante a preparação.')
    if(o.doctor&&!native.length){
      const alvo=validarEntrega(c.root,o.doctor,new Map([[c.mutex,guard.owner]]))
      o.doctorValidado=alvo
    }
    const current=snapshot(c,o,true,native.length>0)
    requireThat(current.stamp===stamp&&!current.view.blocked,'Estado, perfil ou arquivos mudaram durante a verificação. Confira status.')
  }
  function releaseNative() {
    while(native.length)native.pop().close()
  }
  try {
    confirm()
    verifyV5(c,v,o.doctor)
    if(v.controller&&v.checks.length) {
      // Ocupar só arquivos inexistentes, sem imitar o dono do AFK.
      // O controlador oficial obtém ambas as suas reservas no próprio afk.
      for(const path of v.locks) native.push(lease(path))
    }
    confirm()
    for(const step of v.checks){
      const pendente=prepare(step,c,v.tree.wt,o,confirm,receipt.events)
      if(pendente?.transitorio){
        process.exitCode=pendente.transitorio
        receipt.result='SERVICO_INDISPONIVEL'
        return {result:receipt.result,checks:receipt.events.length,delegated:false,exit:pendente.transitorio}
      }
    }
    confirm()
    releaseNative()
    confirm()
    if(o.action==='run'&&v.resume) {
      if(o.recoveryOnly&&!receipt.events.some(e=>e.phase==='preparar cache'&&e.exit===0))
        fail('A sonda não comprovou correção de infraestrutura. A pausa foi preservada.')
      if(v.controller) {
        requireThat(win && process.stdin.isTTY && process.stdout.isTTY,
          'O controlador V5 exige PowerShell interativo no Windows.')
      }
      verifyV5(c,v,o.doctor)
      confirm()
      console.log(process.stdout.isTTY&&o.doctor?tela.evento('PRONTO','Verificações prévias concluídas. Controle entregue ao projeto.'):'Verificações prévias concluídas. Devolvendo o terminal ao controlador do projeto.')
      const iniciar=argv=>{
        confirm()
        delegated=true
        return execute(argv,c.root,{interactive:true})
      }
      const exclusiva=v.controller&&o.doctor?.recuperacao===RECIBO
      const proteger=!!v.controller&&o.doctor?.tipo==='v5'&&fileId(v.controller)===PIN
      o.doctor?.aoPasso?.('EXECUTAR',proteger?'V5.2.3 em cópia temporária. Contrato de leitura inicial ativo para as revisões.':'Iniciando o controlador vinculado ao projeto.')
      let r=proteger?comLeituraExclusiva(c,v.controller,o.doctor,(arquivo,digest)=>{
        verificarProcessosV5()
        requireThat(fileId(arquivo)===digest&&v.resume[1]===v.controller,'O controlador temporário mudou.')
        verifyV5(c,{controller:arquivo},o.doctor)
        requireThat(fileId(arquivo)===digest,'A cópia de leitura mudou após a consulta.')
        receipt.leitura={adaptador:digest,origem:PIN,inicial:true,...(exclusiva?
          (o.doctor.exclusiva.leituras?{papeis:o.doctor.revisao.pendentes}:{papel:o.doctor.exclusiva.papel}):{})}
        return iniciar(['node',arquivo,...v.resume.slice(2)])
      }):iniciar(v.resume)
      if(v.incidente&&r.code===0){
        requireThat(guard.valid()&&fileId(c.profile)===receipt.profileHash,'O perfil ou a reserva mudou.')
        const p=json(c.profile),atual=json(local(c.root,p.state))
        requireThat(!Object.hasOwn(atual,'factoryIncident')&&!atual.paused&&!atual.requiresHuman&&!atual.requiresApproval&&
          !atual.operationPending&&typeof atual.id==='string'&&!!atual.id&&typeof atual.stage==='string'&&
          !['paused','blocked','needs-human','needs-info','rejected'].includes(atual.stage)&&
          ![...v.locks,...v.pauses,local(c.root,'.factory/PAUSAR')].some(exists),
          'O controlador não confirmou o encerramento do incidente. A operação não será repetida automaticamente.')
        receipt.incident=v.incidente.code
      }
      if(v.revisao){
        // Há um único arquivo de estado. Só entregar o próximo papel depois
        // de validar a transição anterior dentro da mesma reserva do clone.
        const {perfil,papeis}=v.revisao
        let antes=v.revisao.antes
        for(const [i,papel] of papeis.entries()){
          if(i){
            requireThat(!interrupted&&guard.valid()&&fileId(c.profile)===receipt.profileHash&&
              JSON.stringify(json(local(c.root,perfil.state)))===JSON.stringify(antes)&&
              ![...v.locks,...v.pauses,join(c.common,'fabrica-afk.lock'),local(c.root,'.factory/PAUSAR')].some(exists)&&
              checkTree(c,v.tree.wt,antes.branch).head===antes.sha&&!git(v.tree.wt,'status','--porcelain','--untracked-files=all')&&
              lerRevisaoPerfil(c,perfil,antes).revisao.pendentes[0]===papel,
              'O projeto mudou entre duas revisões. Pareceres preservados.')
            r=execute(perfil.reviewRoles[papel],c.root,{interactive:true})
          }
          if(r.code!==0)break
          antes=confirmarResultadoPerfil(c,perfil,antes,v.tree.wt,papel)
        }
      }
      if(!v.controller)repetir(o,'resumeExitCodes','resume',r.code)
      receipt.controllerExit=r.code
      receipt.result=r.code===0?'CONTROLADOR_ENCERROU':'CONTROLADOR_PAUSOU'
      process.exitCode=r.code
    } else receipt.result='CHECKS_OK'
    return {result:receipt.result,checks:receipt.events.length,delegated,exit:receipt.controllerExit}
  } finally {
    try {
      releaseNative()
      receipt.ended=now()
      const path=join(c.dir,'runs')
      mkdir(path)
      const name=join(path,receipt.ended.replace(/[:.]/g,'-')+'-'+randomUUID()+'.json')
      newFile(name,encode(receipt))
      if(!o.json)console.log(process.stdout.isTTY&&o.doctor?tela.evento('RECIBO',name):'Recibo local em '+name)
    } finally { process.off('SIGINT',markStop);guard.close() }
  }
}

const help=`Agentic Software Factory • Node 24+ • versão ${version}
Na raiz do clone de controle:
  fabrica-lab vincular "CAMINHO.mjs" --distro Ubuntu-24.04
  fabrica-lab init
  fabrica-lab init -- python -m pytest -q
  fabrica-lab status [--json]
  fabrica-lab gate [--online] [--job ID] [--json]
  fabrica-lab afk [--online] [--snapshot HASH]
  fabrica-lab config

vincular e init guardam em ~/.agentic-factory o perfil do
clone. Instalar não inicia tarefas. O perfil codex-v5 guarda uma cópia exata
do controlador independente informado. Uma mudança de versão requer conferir
a configuração privada. Abra o projeto original para usar o perfil.

status lê estado, reservas, branch, SHA e alterações. Nunca retira uma trava.
gate executa apenas as verificações prévias disponíveis. Um Gradle help
bem-sucedido não qualifica APKs. afk verifica e, quando houver, chama uma
vez por tentativa o controlador cadastrado. No V5 a aprovação final segue humana.
Use --snapshot com o hash da consulta para recusar mudanças desde o status.
--online permite uma preparação seguida de uma contraprova. Não muda o
sandbox do controlador. Comandos do projeto podem ter seu próprio uso de rede.
--job ID lê factory/jobs/ID/job.json e só testa o worktree da referência.
O lançador não escreve job.json, não replica aprovações e não faz merges.

Outros repositórios: init reconhece factory/checks.sh, scripts npm ou pytest.
Revise project.json antes de afk e use somente projetos de confiança. A lista
checks é executada na ordem declarada. Prepare somente erros de infraestrutura
identificados por códigos específicos. Exemplo de campos opcionais:
{
  "checks": [{"name":"build","argv":["node","check.mjs"],
    "prepare":{"onExit":[75],"argv":["node","prepare.mjs"]}}],
  "state": ".local/job.json",
  "locks": [".local/worker.lock"],
  "pause": [".local/PAUSAR"],
  "resume": {"stages":["ready"],"argv":["node","orchestrator.mjs","resume"]}
}
O JSON de estado deve conter stage. id, round e o par worktree/branch são
opcionais. Apenas um controlador com sua própria trava deve ser registrado.
Sem resume, afk termina após os checks. Nenhum comando vem do arquivo do job.
Os recibos locais em runs não contêm os logs brutos, mensagens nem o diff.`

function options(args) {
  const [action='help',...rest]=args
  const o={action,distro:'Ubuntu-24.04',custom:[]}
  while(rest.length) {
    const key=rest.shift()
    if(key==='--') {o.custom=rest.splice(0);requireThat(o.custom.length,'Falta o comando depois de --.');break}
    if(['--controller','--job','--distro','--snapshot'].includes(key)) {
      const val=rest.shift()
      requireThat(val&&!val.startsWith('--'),'Valor ausente para '+key)
      o[key.slice(2)]=val
    } else if(['--online','--json'].includes(key))o[key.slice(2)]=true
    else fail('Opção desconhecida '+key)
  }
  if(o.snapshot)requireThat(['run','gate'].includes(action)&&/^[0-9a-f]{64}$/.test(o.snapshot),'Use o snapshot recebido de status --json com gate ou afk.')
  requireThat(!(o.json&&action==='run'),'Use --json apenas em comandos sem delegação de terminal.')
  requireThat((!o.controller&&!o.custom.length)||['init','install'].includes(action),'Use init ou install para cadastrar comandos.')
  return o
}
export async function painelPerfil(once=false) {
  const c=environment()
  let old=''
  for(;;){
    const v=snapshot(c,{}).view
    const text=[basename(c.root)+'  /  '+v.kind,
      [v.task,v.stage,Number.isInteger(v.round)?'rodada '+v.round:null,v.reason].filter(Boolean).join(' · '),
      v.busy?'Reserva presente. Não inicie outra execução.':v.blocked||'Sem reserva. Consulte as provas da etapa.',
      v.deferred?.length?'Provas físicas adiadas · '+v.deferred.join(', '):'',
      v.head?'HEAD '+v.head+' · '+v.changes+' alterações':'',
      'Somente leitura. Ctrl+C fecha o painel.'].filter(Boolean).join('\n')
    if(old!==text)console.log((process.stdout.isTTY&&!once?'\x1b[2J\x1b[H':'')+text)
    old=text
    if(once)return
    await new Promise(done=>setTimeout(done,3000))
  }
}
export function executarPerfil(args,doctor=null) {
  const o=options(args)
  if(doctor){requireThat(o.action==='run'&&!o.online,'Retomada assistida inválida.');o.doctor=doctor}
  const show=value=>console.log(o.json?JSON.stringify(value):Object.entries(value)
    .filter(([,v])=>v!=null).map(([k,v])=>k+' = '+(typeof v==='object'?JSON.stringify(v):v)).join('\n'))
  if(['help','--help','-h'].includes(o.action))return console.log(help)
  const c=environment()
  if(['install','init'].includes(o.action))return show(init(c,o))
  requireThat(exists(c.profile),'Este clone ainda não foi cadastrado. Use init ou vincular.')
  if(o.action==='config')return show({profile:c.profile,config:json(c.profile)})
  requireThat(['status','gate','run'].includes(o.action),'Use help para ver os comandos.')
  const s=snapshot(c,o)
  if(doctor?.tipo==='git')o.recovery=json(c.profile).recovery
  if(o.action==='status')return show({...s.view,snapshot:s.stamp})
  if(o.snapshot)requireThat(o.snapshot===s.stamp,'O estado mudou desde a consulta. Repita a reconciliação. Nenhum executor foi iniciado.')
  const terminal=process.stdout.isTTY&&doctor&&!o.json
  if(terminal){
    const {task,stage,round,kind,base,deferred}=s.view
    console.log(tela.linha({t:task,fase:'CONFERIR',info:[kind,stage,round!=null?'rodada '+round:'',base?.slice(0,12)].filter(Boolean).join(' · ')}))
    if(Array.isArray(deferred)&&deferred.length)console.log(tela.evento('ADIADO',deferred.join(', ')))
  }else if(!o.json)show(s.view)
  let current=s
  const recovered=new Set()
  for(;;) {
    const result=run(c,o,current)
    if(terminal)console.log(tela.linha({t:s.view.task,fase:result.result,info:'Verificações do perfil '+result.checks+' · '+(result.delegated?'delegado':'sem delegação')+(result.exit!=null?' · saída '+result.exit:'')}))
    else show(result)
    if (!current.v.controller || !o.online || result.exit!==1 || o.action!=='run') return
    // Só há uma retomada automática por tarefa/base. Se o teste offline
    // já passava, não existe evidência de reparo e o AFK permanece parado.
    if(current.v.checks.length)recovered.add(current.v.task+'@'+current.v.base)
    const next=snapshot(c,o)
    const key=next.v.task+'@'+next.v.base
    if(next.view.blocked || !next.v.checks.some(k=>k.gradle) || recovered.has(key)
       || next.stamp===current.stamp || recovered.size>=20)return
    recovered.add(key)
    o.recoveryOnly=true
    current=next
  }
}
