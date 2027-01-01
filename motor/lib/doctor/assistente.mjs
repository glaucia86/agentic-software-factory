import {nextStudio} from '../studio.mjs'
import {studioMenu} from './studio.mjs'
import {connectionMenu,processingLabel} from './connections.mjs'
import {projectStore} from '../connections.mjs'
import {getLauncher} from './installation.mjs'
import {childEnvironment} from '../privacy.mjs'
import {guideSetup} from './setup.mjs'
import {createGuide} from './guide-view.mjs'
import {configure} from './appearance.mjs'
import {inspectProject,preparationReport} from '../project-context.mjs'
import {inventarioSkills} from '../inventario-skills.mjs'
import {recomendar} from '../produto.mjs'
import {tela,appearance} from './visual.mjs'
import {translate} from './locale.mjs'
const tr=s=>translate(appearance.language,s)
import {resumoHistorico} from './memoria.mjs'
import {mostrarEstrutura,semBase,iniciarSemBase} from './estrutura.mjs'
// A janela do Doctor é independente do servidor de leitura do painel.
import {perguntar,opcao,mostrarPassagem,aguardarPainel} from './terminal.mjs'
import {projectLobby,confirmExit} from './session.mjs'
import {spawnSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {realpathSync,statSync} from 'node:fs'
import {ok,texto} from '../base.mjs'
import {exists} from '../perfil-io.mjs'
import {arquivoV5,LEGADO} from '../../compat/doctor-v5.mjs'
import {doctor,mostrar,ultimoRecibo} from './index.mjs'
import {entrada,produzir,escolherAceite} from './entrada.mjs'
import {revisaoHumana} from './aprovacao-ui.mjs'
import {podeAnexar,anexar,escolherSpec} from './anexo.mjs'
import {abertura} from './abertura.mjs'
import {salaDoProjeto} from './sala.mjs'
import {afkAssistido} from './assistido.mjs'
import {fileURLToPath} from 'node:url'
async function projeto(){
  if(process.platform==='win32'){
    const ps=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
    const cmd=`Add-Type -AssemblyName System.Windows.Forms
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
    $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
    $dlg.Description = '${appearance.language==='en'?'Choose the project root or workspace folder. Factory is already running.':'Escolha somente a raiz do projeto ou a pasta de coordenacao. A Factory ja esta carregada.'}'
    $dlg.ShowNewFolderButton = $false
    if ($dlg.ShowDialog() -eq 'OK') { [Console]::Write($dlg.SelectedPath) }`
    const r=spawnSync(ps,['-NoProfile','-STA','-Command',cmd],{env:childEnvironment('display'),encoding:'utf8',windowsHide:true})
    if(r.status===0)return r.stdout.trim()
  }
  return perguntar(tr('Caminho da pasta principal do projeto > '))
}
async function selecionarProjeto(pasta){
  let valor=pasta||await projeto()
  while(valor){
    try{
      const p=realpathSync.native(resolve(valor))
      if(!statSync(p).isDirectory())throw Error()
      const tem=(...nomes)=>nomes.every(n=>exists(join(p,n)))
      if(!tem('motor/package.json','motor/fabrica.mjs')&&!tem('motor/arquivos.json','motor/fabrica.mjs')&&!tem('arquivos.json','fabrica.mjs')&&!tem('package.json','fabrica.mjs')&&
        !tem('iniciar.cjs','ativa.json')&&!tem('reparo.mjs','dados')&&!tem('app/ativa.json','app/iniciar.cjs'))return p
      console.warn(tr('Esta é a pasta da Factory. Selecione a raiz do seu projeto. Nenhum arquivo foi criado.'))
    }catch{console.warn(tr('Não foi possível abrir essa pasta. Escolha novamente ou cancele.'))}
    valor=await projeto()
  }
}
export async function assistente(pasta){
  if(appearance.intro&&!await abertura({companion:appearance.companion,motion:appearance.motion,language:appearance.language}))return
  console.log(tela.titulo())
  const inicial=await getLauncher()
  const interactive=!!(process.stdout.isTTY&&process.stdin.isTTY)
  const ask=prompt=>opcao(prompt?tr(prompt):undefined)
  const display=message=>console.log(tela.corpo(message))
  let current=await selecionarProjeto(pasta)
  const {detectar,abrirWorkspace}=await import('../workspace.mjs')
  for(;;){
    if(!current){
      if(!interactive)return
      const next=await projectLobby(ask,display,'Escolha um projeto com B. Nenhum projeto aberto.')
      if(next==='exit')return
      current=await selecionarProjeto()
      continue
    }
    process.chdir(resolve(current))
    console.log(tela.projeto(process.cwd()))
    let next
    const lobby=async(message,prepare)=>{
      if(interactive)return projectLobby(ask,display,message,prepare)
      console.log(tr(message)+tr(' Enter sai.'))
      if(await opcao()==='A')await prepare?.()
      return 'exit'
    }
    try{
      if(detectar(process.cwd())){
        next=await lobby('Coordenação multi-repo · A registra o plano e abre o painel em leitura. Nenhum clone será alterado.',async()=>{
          await abrirWorkspace(process.cwd(),true,interactive?async url=>{
            display('Mapa em leitura. Nenhum executor foi iniciado.')
            await aguardarPainel({fonte:'workspace',raiz:process.cwd(),url})
          }:undefined)
        })
      }else{
        const base=semBase(process.cwd(),interactive)
        if(base){
          const prepared=exists(join(process.cwd(),'.factory'))
          next=await lobby(prepared?
            '.factory já existe. Após o primeiro commit, use D para conferir a base Git.':
            'Este projeto ainda não tem uma base Git com commit. A cria apenas a pasta .factory local.',
            prepared?undefined:async()=>{
              await iniciarSemBase(process.cwd(),base)
              display('.factory criada. Para executar, prepare o Git com um commit de base e preserve a pasta fora do versionamento.')
            })
        }else{
          const session=interactive?salaDoProjeto():undefined
          try{next=await menuProjeto(!!inicial,session,inicial,appearance)}
          finally{await session?.fechar()}
        }
      }
    }catch(error){
      if(!interactive)throw error
      console.warn(tela.evento('ATENÇÃO',texto(error.message,350)))
      next=await projectLobby(ask,display,'Não foi possível concluir a operação. Confira o estado com D.')
    }
    if(!interactive||!next||next==='exit')return
    if(next==='choose')current=(await selecionarProjeto())||current
  }
}
async function menuProjeto(instalado,sala,inicial,appearance){
  let id,som=process.env.FACTORY_SOUND!=='0'
  for(;;){
    if(sala)process.exitCode=0
    let r=await doctor({id}),novo,anexo=false
    if(!id&&!r.recuperacao&&(r.tipo==='git'||r.codigo==='TRABALHO_LOCAL')){
      try{novo=entrada();anexo=!novo&&podeAnexar(r)}catch(e){
        if(r.tipo==='git'||r.codigo==='TRABALHO_LOCAL')r={status:'BLOQUEADO',codigo:'ENTRADA',motivo:texto(e.message),proxima:'Confira a especificação e o estado da cópia local.'}
      }
    }
    if(novo)console.log(tela.corpo(novo.origem.tipo+' · '+novo.origem.fonte+' · '+novo.origem.branch+' · '+novo.origem.head.slice(0,12)))
    else mostrar(r)
    const automatica=process.stdin.isTTY&&process.stdout.isTTY&&r.codigo==='PRODUTO_V5'
    if(automatica)mostrarPassagem()
    if(r.codigo==='ESCOLHER_SPRINT'){
      id=await perguntar(tr(sala?'ID da sprint ou Enter para voltar > ':'ID da sprint ou Enter para sair > '))
      if(!id){
        if(!sala)return
        return projectLobby(prompt=>opcao(prompt?tr(prompt):undefined),message=>console.log(tela.corpo(message)),'Há mais de uma sprint. Use D para escolher outra.')
      }
      continue
    }
    let recibo
    try{recibo=ultimoRecibo(process.cwd(),id)}catch{}
    const recuperar=r.status==='REPARAVEL'
    const afk=r.retomavel&&['REPARAVEL','LIMPO'].includes(r.status)
    let painel=r.sprint||id
    try{if(!painel&&exists(arquivoV5(process.cwd())))painel=LEGADO}catch{}
    let temPasso=false
    try{temPasso=painel===LEGADO&&exists(arquivoV5(process.cwd()))}catch{}
    let processing
    if(!temPasso&&r.tipo!=='v5'){
      try{
        const policy=projectStore(process.cwd()).read()
        processing=processingLabel(policy,appearance.language==='en')
        if(novo){
          novo.privacyRevision=policy.revision
          const queued=!novo.existente?nextStudio(process.cwd()):null
          novo.studioTicket=queued?.ticket||''
          if(novo.studioTicket){
            const hint=appearance.language==='en'?'Studio rule included · /studio to review':'Regra do Ateliê incluída · /atelie para revisar'
            processing+=' · '+hint+' · '+queued.rule+' · '+queued.proof
          }
        }
        console.log(tela.corpo('  K · '+processing))
      }catch{console.warn('K · Privacy unavailable · Privacidade indisponível')}
    }
    console.log(tela.menu(r,{novo,anexo,afk,automatica,recuperar,painel,temPasso,instalado,recibo,som,persistente:!!sala,link:!!sala?.url}))
    const showConnections=!temPasso&&r.tipo!=='v5'
    const english=appearance.language==='en'
    const shortcuts={...showConnections?{'/studio':'STUDIO','/atelie':'STUDIO','/team':'TEAM','/equipe':'TEAM','/mcp':'MCP','/connections':'K'}:{},...sala?{'/fabio':'O'}:{},'/history':'I','/status':'D'}
    console.log(tela.corpo(english?'  / · Commands':'  / · Comandos'))
    let escolha=await opcao(undefined,false,true)
    if(escolha.startsWith('/')){
      if(escolha==='/'){
        console.log('\n  '+Object.keys(shortcuts).join('  ·  '))
        escolha='/'+(await perguntar('  /')).replace(/^\//,'').toLowerCase()
      }
      if(!Object.hasOwn(shortcuts,escolha))continue
      escolha=shortcuts[escolha]
    }
    if(!escolha||escolha==='S'){
      if(!sala)return
      if(escolha==='S'&&await confirmExit(prompt=>opcao(tr(prompt))))return 'exit'
      continue
    }
    if(showConnections&&['STUDIO','TEAM'].includes(escolha)){
      await studioMenu(process.cwd(),{team:escolha==='TEAM'})
      continue
    }
    if((escolha==='K'||escolha==='MCP')&&showConnections){
      try{await connectionMenu(process.cwd(),{planner:true,page:escolha==='MCP'?'mcp':'providers'})}catch{console.warn('K · Privacy unavailable · Privacidade indisponível')}
      continue
    }
    if(escolha==='B'&&sala)return 'choose'
    if(escolha==='O'&&sala){await configure(appearance,opcao);continue}
    if(escolha==='L'&&sala?.url){console.log(tr('Link privado do painel')+'\n'+sala.url);continue}
    if(escolha==='C'&&anexo){
      try{
        const caminho=await escolherSpec()
        if(caminho){
          await anexar(caminho,r)
          console.log(tela.evento('SPEC','Cópia local em .factory/spec.md. O arquivo de origem foi preservado.'))
        }
      }catch(e){console.warn(tela.corpo(texto(e.message)))}
      continue
    }
    if(novo&&!novo.existente&&escolha==='A'){
      console.warn(tela.corpo('Use G para aprovar o PRD e a SPEC antes de gerar as fatias.'))
      if(!sala)return
      continue
    }
    if(novo?.origem.aceite&&!novo.existente&&['N','G'].includes(escolha)){
      if(!sala)throw Error(english?'SPEC and PRD · Choose the product rule in the interactive guide.':'SPEC e PRD · Escolha a regra do produto no guia interativo.')
      novo=await escolherAceite(novo,opcao,english)
      if(!novo)continue
      // A escolha nunca reaproveita o atalho anterior como autorização.
      escolha='N'
    }
    if(escolha==='N'&&sala&&(novo||anexo)){
      const abort=new AbortController()
      const cancel=()=>abort.abort()
      process.on('SIGINT',cancel)
      try{
        const panel=await sala.abrir({id:'01',fonte:'nativa',web:true,som,auto:true})
        const notify=panel.atualizar
        const guide=createGuide(process.cwd(),notify,opcao,appearance)
        if(!guide){
          const header=tela.cabecalhoEventos()
          if(header)console.log(header)
        }
        let inventory=[]
        try{inventory=inventarioSkills(process.cwd())}catch{/* A partial inventory cannot grant a capability. */}
        const approved=projectStore(process.cwd()).read()
        const selection=approved.providers.find(x=>x.id===approved.selected)
        const label=processingLabel(approved,appearance.language==='en')
        await guideSetup({
          destination:novo?.studioTicket?label+' · Studio':label,canRun:selection?.scope==='both',codex:selection?.id==='codex',
          ask:prompt=>opcao(tela.decisao(prompt)),notify,...guide,
          inspect:spec=>preparationReport(inspectProject(process.cwd(),recomendar(process.cwd()),spec),inventory),
          attach:async()=>{
            const path=await escolherSpec()
            if(path&&!abort.signal.aborted)return anexar(path,r)
          },
          plan:input=>produzir({...input,studioTicket:novo?.studioTicket,privacyRevision:approved.revision},notify,{...revisaoHumana(),soPlano:true,cancelado:()=>abort.signal.aborted}),
          implement:async input=>{
            ok(projectStore(process.cwd()).read().revision===approved.revision,'Connections changed · Confira K.')
            const current=entrada()
            ok(!abort.signal.aborted&&current?.existente&&current.planVersion===input.planVersion&&
              JSON.stringify(current.origem)===JSON.stringify(input.origem),'O plano ou documento mudou. Retorne ao menu e confira o projeto.')
            await afkAssistido(som?[]:['--sem-som'],r,{...input,privacyRevision:approved.revision},undefined,sala.abrir)
          }
        },novo)
      }catch(e){console.warn(tela.corpo(texto(e.message)))}
      finally{process.off('SIGINT',cancel)}
      continue
    }
    if(escolha==='G'&&novo){
      if(!novo.existente){
        if(!sala)throw Error(tr('Abra um terminal interativo para aprovar os documentos.'))
        if(!processing){
          console.warn(tela.corpo('Confira as conexões em K antes de planejar.'))
          continue
        }
      }
      let parar=false
      const cancelar=()=>{parar=true}
      process.on('SIGINT',cancelar)
      try{
        const panel=await sala?.abrir({id:novo.id,fonte:'nativa',web:true,som,auto:true})
        const notify=panel?.atualizar??((stage,message)=>console.log(tela.evento(stage,message)))
        const p=await produzir(novo,notify,{...revisaoHumana(),soPlano:true,cancelado:()=>parar})
        for(const t of p.tarefas)console.log(tela.corpo([t.id,t.titulo,t.depende.length?tr('após ')+t.depende.join(', '):tr('sem dependências')].join(' · ')))
        console.log(tela.corpo(tr('Cartões em ')+'.factory/sprint-'+novo.id+'/tickets/. '+tr('Implementação ainda não iniciada.')))
      }catch(e){
        if(e.codigo==='PAUSA_DOCUMENTO')console.log(tela.corpo('Rascunho preservado. Retome com G para continuar a revisão.'))
        else console.warn(tela.corpo(texto(e.message)))
      }
      finally{process.off('SIGINT',cancelar)}
      if(parar&&!sala)return
      continue
    }
    if(escolha==='U'&&instalado){
      spawnSync(process.execPath,[inicial,'--canal'],{stdio:'inherit',cwd:homedir(),shell:false})
      continue
    }
    if(escolha==='I'){
      try{
        const lista=resumoHistorico()
        if(!lista.length)console.log(tr('Nenhuma tentativa registrada neste clone.'))
        for(const v of lista)console.log(texto([v.inicio,v.tarefa,v.causas.join(' + ')+(v.incidente?' · '+v.incidente:''),v.tentativa+'/'+v.limite,v.resultado].join(' · ')))
      }catch(e){console.warn(tr(texto(e.message)))}
      continue
    }
    if(escolha==='F'){
      try{mostrarEstrutura(process.cwd())}catch(e){console.warn(tr(texto(e.message)))}
      continue
    }
    if(escolha==='H'&&temPasso){
      if(!automatica)mostrarPassagem()
      continue
    }
    if(escolha==='M'){som=!som;continue}
    if(escolha==='D')continue
    if(escolha==='R'&&recuperar){
      const resp=await doctor({id,fix:true,esperado:r.snapshot})
      mostrar(resp)
      if(resp.status==='BLOQUEADO'&&!sala){process.exitCode=2;return}
      continue
    }
    if(escolha==='V'&&recibo){
      const resp=await doctor({id,restore:recibo.id,esperado:r.snapshot})
      mostrar(resp)
      if(sala)continue
      if(resp.status==='BLOQUEADO')process.exitCode=2
      return
    }
    if(escolha==='X'&&automatica){
      try{
        const {consultarDecisao}=await import('../../compat/confirmar-v5.mjs')
        const delegar=await consultarDecisao()
        if(delegar)await afkAssistido(som?[]:['--sem-som'],{...r,tipo:'v5',sprint:LEGADO},undefined,delegar,sala?.abrir)
      }catch(e){console.warn(tr('Decisão indisponível')+' · '+texto(e.message,400))}
      continue
    }
    if(escolha==='A'){
      if(novo?.manualReview){
        console.warn(tela.corpo('Confira o escopo e os comandos em plano.json e implementation-slices.md. Execução automática indisponível.'))
        continue
      }
      process.env.FACTORY_SOUND=som?'1':'0'
      try{await afkAssistido([...(id?[id]:[]),...(som?[]:['--sem-som'])],r,novo,undefined,sala?.abrir)}
      catch(e){if(!sala)throw e;console.warn(tela.corpo(texto(e.message)))}
      if(!sala)return
      continue
    }
    if(escolha==='E'){
      spawnSync(process.execPath,[fileURLToPath(new URL('../../fabrica.mjs',import.meta.url)),'doctor','--env'],{stdio:'inherit'})
      continue
    }
    if(escolha==='P'&&painel){
      if(sala){
        try{
          const p=await sala.abrir({fonte:temPasso?'v5':'nativa',id:painel,som,web:true})
          p.atualizar('OBSERVAR','Consulta em leitura. Nenhum executor iniciado.')
          await p.fechar(true)
        }catch(e){console.warn(tela.corpo(texto(e.message)))}
        continue
      }
      const cli=fileURLToPath(new URL('../../fabrica.mjs',import.meta.url))
      const inv=spawnSync(process.execPath,[cli,'dashboard',painel],{stdio:'inherit'})
      ok(inv.status===0,'Consulta encerrada.')
      return
    }
    console.log(tr('Use uma das opções exibidas.'))
  }
}
