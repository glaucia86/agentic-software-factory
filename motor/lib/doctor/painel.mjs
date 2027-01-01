import {childEnvironment} from '../privacy.mjs'
import {tela,appearance} from './visual.mjs'
import {translate} from './locale.mjs'
import {lstatSync} from 'node:fs'
import {environment,same} from '../perfil-io.mjs'
// Observador dedicado. Funciona durante spawnSync, inclusive antes de haver plano.
import {spawn,fork} from 'node:child_process'
import {join,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {aguardarPainel,linkPainel} from './terminal.mjs'
import {servir,abrir} from '../dashboard.mjs'
import {dados} from '../observacao.mjs'
import {provaDestino} from '../destino.mjs'
import {contexto,texto,agora} from '../base.mjs'
import {exists,local,json} from '../perfil-io.mjs'
import {dadosMonitorV5,contextoMonitorV5} from '../../compat/v5-monitor.mjs'
import {vigia} from './vigia.mjs'
import {canal} from '../avisos.mjs'
const arquivo=fileURLToPath(import.meta.url)
export function observarDoctor({raiz=process.cwd(),id,fonte='git',auto=true,web=true,push=false,som=true}={}){
  return new Promise((resolve,reject)=>{
    const env=childEnvironment(push?'alerts':'display')
    const p=fork(arquivo,[],{env,stdio:['ignore','inherit','inherit','ipc'],windowsHide:true,execArgv:[]})
    let pronto=false,fechando=false
    const falha=()=>{
      clearTimeout(timeout)
      if(!pronto)reject(Error(translate(appearance.language,'O painel do Doctor não iniciou. Nenhum executor foi acionado.')))
      else if(!fechando)console.warn(translate(appearance.language,'O painel parou. O controlador original conserva o terminal.'))
    }
    const timeout=setTimeout(()=>{p.kill();falha()},15000)
    p.once('error',falha);p.once('exit',falha)
    const enviar=obj=>{if(p.connected)p.send(obj,()=>{})}
    p.once('message',({url})=>{
      clearTimeout(timeout);pronto=true
      if(url){
        const hint=process.env.FACTORY_BROWSER==='0'?'Painel em segundo plano. Use L no menu para mostrar o endereço.':
          'Painel solicitado no navegador. Use L para mostrar o endereço.'
        const link=auto&&process.stdout.isTTY&&linkPainel(url)?translate(appearance.language,hint):url
        console.log('\n'+tela.evento('PAINEL','Somente leitura · mantenha o link privado')+'\n  '+link+'\n')
        if(auto)abrir(url)
      }
      resolve({url,conectado:()=>p.connected&&!fechando,atualizar:(fase,mensagem,extra={},exibir=true)=>{
        if(exibir)console.log(tela.evento(fase,mensagem,extra.jaExibido))
        enviar({fase,mensagem:texto(mensagem,500),...extra})
      },async fechar(aguardar=false){
        if(aguardar&&p.connected&&process.stdin.isTTY&&url){
          await aguardarPainel({fonte,raiz,url})
        }
        fechando=true
        enviar({fim:true})
        if(p.connected)await new Promise(resolve=>{
          const timer=setTimeout(resolve,2000)
          p.once('disconnect',()=>{clearTimeout(timer);resolve()})
        })
      }})
    })
    enviar({raiz,id,fonte,web,push,som,desktop:process.platform==='win32'&&!!process.stdout.isTTY})
  })
}
function tocar(som){
  if(process.platform!=='win32'){if(som&&process.stdout.isTTY)process.stdout.write('\u0007');return}
  const ps=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  // Som e notificação independem das permissões do navegador. Nenhum dado do repositório vai para o comando.
  const aviso=[
    som?'[System.Media.SystemSounds]::Exclamation.Play()':'',
    'Add-Type -AssemblyName System.Windows.Forms',
    'Add-Type -AssemblyName System.Drawing',
    '$icone = New-Object System.Windows.Forms.NotifyIcon',
    'try { $icone.Icon = [System.Drawing.SystemIcons]::Information; $icone.Visible = $true; $icone.ShowBalloonTip(4000,"Factory Doctor","Confira a acao pendente no painel ou no terminal da fabrica.",[System.Windows.Forms.ToolTipIcon]::None); Start-Sleep -Milliseconds 4600 } finally { $icone.Dispose() }'
  ].filter(Boolean).join('; ')
  const p=spawn(ps,['-NoProfile','-NonInteractive','-Command',aviso],
    {stdio:'ignore',windowsHide:true,timeout:9500})
  p.once('error',()=>{if(som)process.stdout.write('\u0007')});p.unref()
}
function resumo(estado,projeto){
  const fim=estado.fase==='CONCLUIDO', id='LOCAL'
  const tarefa={id,titulo:projeto,estado:fim?'VERIFICADA_LOCAL':'EM_EXECUCAO',etapa:estado.fase,
    efeito:estado.mensagem,arquivos:[],revisoes:[],provas:[],depende:[]}
  return {id:estado.id||'Local',foco:id,atual:id,perfil:true,versao:'0.5.0',alvo:'Projeto local',
    status:estado.fase,itens:[tarefa],eventos:[],atualizado:estado.hora}
}
export async function central({raiz,id,fonte,web,push,som,desktop=false},alertar=tocar){
  let v5,nativo,ultimo,saida,notificado='',pendente
  const projeto=texto(basename(raiz),80)
  const r={id,fonte,projeto,fase:'CONFERIR',mensagem:'Conferindo estado e reservas.',hora:agora(),tentativa:0,historico:[],som}
  const avaliar=vigia()
  // O caminho vem apenas do perfil privado. A data de alteração basta.
  let pulso
  if(fonte==='git'){
    try{
      const c=environment(raiz)
      if(exists(c.profile)){
        const p=json(c.profile),w=p.watchdog
        if(p.kind==='commands'&&same(p.root,c.root)&&w&&Number.isInteger(w.idleSeconds)&&w.idleSeconds>=30&&w.idleSeconds<=86400){
          if(w.heartbeat){local(raiz,w.heartbeat);pulso=w.heartbeat}
          r.limiteInatividade=w.idleSeconds
        }
      }
    }catch{}
  }
  if(push)saida=canal()
  for(const k of Object.keys(process.env))if(k.startsWith('FABRICA_NTFY_'))delete process.env[k]
  async function ler(escolha,leve=false){
    if(fonte==='git'&&leve&&pulso){
      const st=lstatSync(local(raiz,pulso),{throwIfNoEntry:false})
      return {pulso:st?.isFile()?st.mtimeMs:null}
    }
    if(fonte==='v5'){
      v5??=contextoMonitorV5(raiz)
      return dadosMonitorV5(leve?{...v5,semDiff:true}:v5,escolha)
    }
    if(fonte==='nativa'){
      nativo??=contexto(raiz,id)
      if(!exists(local(raiz,'.factory/sprint-'+id+'/plano.json')))return
      if(!leve)return dados(nativo,escolha)
      const p=local(raiz,'.factory/sprint-'+id+'/execucao/estado.json')
      if(!exists(p))return {status:'PRONTA'}
      const f=json(p)
      if(f.status==='AGUARDA_ACEITE'){
        const destino=provaDestino(nativo,json(nativo.plano),f)
        const foco=f.fila.find(row=>row.integrada===f.ponta)?.id
        return {status:f.status,atualizado:f.atualizado,foco,itens:[{id:foco,destino}]}
      }
      return {status:f.status,atualizado:f.atualizado,foco:f.atual?.id,itens:f.atual?[f.atual]:[]}
    }
  }
  let termometro={},lendo=false
  async function ciclo(){
    if(lendo)return
    lendo=true
    try{
      let d
      try{d=await ler(undefined,true)}catch{}
      termometro=avaliar(d,r)
      if(termometro.evento&&termometro.evento!==notificado){
        notificado=termometro.evento
        if(r.fase!=='INTERVENCAO')console.log('\n'+tela.evento('AÇÃO NECESSÁRIA',termometro.pedido))
        if(som||desktop)alertar(som)
        if(saida)pendente=saida({status:'BLOQUEADA',id,cartaoParado:d?.foco,diagnostico:'Confira o painel local do Doctor.'})
          .catch(()=>console.warn('Aviso externo sem confirmação. Consulte o painel local.'))
      }
    }finally{lendo=false}
  }
  const pagina=async(_,escolha)=>{
    let d,paused=false
    try{
      d=await ler(escolha)
      if(fonte==='nativa'&&['source','plan','review'].includes(r.preparation?.step)){
        paused=exists(local(raiz,'.factory/PAUSAR'))||
          exists(local(raiz,'.factory/sprint-'+id+'/execucao/PAUSAR'))
      }
    }catch{
      return {...(ultimo||resumo(r,projeto)),doctor:{...r,...termometro,desatualizado:true}}
    }
    if(!d)d=resumo(r,projeto)
    if(!d.perfil)ultimo=d
    const doctor={...r,...termometro}
    // Project a read-only pause without consuming or changing the terminal decision.
    if(paused)doctor.preparation={...r.preparation,step:'paused',groups:undefined,readiness:undefined}
    return {...d,doctor}
  }
  const app=web?await servir({},pagina,fonte==='git'||fonte==='nativa'?raiz:undefined):null
  const timer=setInterval(ciclo,1900)
  await ciclo()
  return {url:app?.url,pagina,async mudar(m){
    const {fase,mensagem,codigo,tentativa}=m
    if(fonte==='nativa'&&m.preparation)r.preparation=m.preparation
    else if(['CONFERIR','EXECUTAR','INTERVENCAO','OBSERVAR','PARADO','CONCLUIDO'].includes(fase)||
      (['idle','saved','error','manual','paused'].includes(r.preparation?.step)&&['PLANEJAR','PLANO','PRD','SPEC'].includes(fase)))delete r.preparation
    if(fase==='INCIDENTE')delete r.exclusiva
    if(fase==='SESSAO'&&r.causa==='RECIBO_REVISAO'&&/^T[0-9]{2,3}$/.test(m.alvo)&&
        /^[0-9a-f]{12}$/.test(m.candidata)&&Number.isSafeInteger(m.recebidos)){
      const papeis=m.papeis??[m.papel]
      if(Array.isArray(papeis)&&papeis.length>0&&new Set(papeis).size===papeis.length&&
        papeis.every(p=>typeof p==='string'&&/^[a-z][a-z0-9_-]{0,47}$/.test(p)))
        r.exclusiva={...(m.papeis?{papeis}:{papel:m.papel}),recebidos:m.recebidos,alvo:m.alvo,candidata:m.candidata,rodada:m.rodada}
    }
    if(fase==='INCIDENTE'||fase==='ESPERA'){
      const {causa,numero,limite,usados,orcamento}=m
      Object.assign(r,{causa,numero,limite,usados,orcamento})
    }
    r.ate=fase==='ESPERA'?m.ate:undefined
    Object.assign(r,{fase,mensagem,codigo,hora:agora(),tentativa:tentativa??r.tentativa})
    r.historico=[{fase,mensagem,em:r.hora},...r.historico].slice(0,24)
    await ciclo()
  },async fechar(){clearInterval(timer);await app?.fechar();await pendente}}
}
if(process.send&&process.argv[1]===arquivo){
  let app,serie=Promise.resolve(),fim=false
  const fechar=async()=>{
    if(fim)return
    fim=true
    await app?.fechar()
    if(process.connected)process.disconnect()
  }
  process.on('SIGINT',()=>{})
  process.on('SIGTERM',fechar)
  process.on('disconnect',()=>serie.then(fechar))
  process.on('message',m=>{
    serie=serie.then(async()=>{
      if(m.fim)return fechar()
      if(!app){app=await central(m);if(process.connected)process.send({url:app.url});return}
      await app.mudar(m)
    }).catch(async e=>{console.error('Monitor · '+texto(e.message));await fechar();process.exitCode=1})
  })
}
