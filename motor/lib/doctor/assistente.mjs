import {getLauncher} from './installation.mjs'
import {childEnvironment} from '../privacy.mjs'
import {guideSetup} from './setup.mjs'
import {inspectProject,describeContext} from '../project-context.mjs'
import {recomendar} from '../produto.mjs'
import {tela} from './visual.mjs'
import {resumoHistorico} from './memoria.mjs'
import {mostrarEstrutura,semBase,iniciarSemBase} from './estrutura.mjs'
// A janela do Doctor é independente do servidor de leitura do painel.
import {perguntar,opcao,mostrarPassagem} from './terminal.mjs'
import {spawnSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {realpathSync,statSync} from 'node:fs'
import {ok,texto} from '../base.mjs'
import {exists} from '../perfil-io.mjs'
import {arquivoV5,LEGADO} from '../../compat/doctor-v5.mjs'
import {doctor,mostrar,ultimoRecibo} from './index.mjs'
import {entrada,produzir} from './entrada.mjs'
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
    $dlg.Description = 'Escolha somente a raiz do projeto ou a pasta de coordenacao. A Factory ja esta carregada.'
    $dlg.ShowNewFolderButton = $false
    if ($dlg.ShowDialog() -eq 'OK') { [Console]::Write($dlg.SelectedPath) }`
    const r=spawnSync(ps,['-NoProfile','-STA','-Command',cmd],{env:childEnvironment('display'),encoding:'utf8',windowsHide:true})
    if(r.status===0)return r.stdout.trim()
  }
  return perguntar('Caminho da pasta principal do projeto > ')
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
      console.warn('Esta é a pasta da Factory. Selecione a raiz do seu projeto. Nenhum arquivo foi criado.')
    }catch{console.warn('Não foi possível abrir essa pasta. Escolha novamente ou cancele.')}
    valor=await projeto()
  }
}
export async function assistente(pasta){
  if(!await abertura())return
  console.log(tela.titulo())
  const inicial=await getLauncher()
  const instalado=!!inicial
  const caminho=await selecionarProjeto(pasta)
  if(!caminho)return
  process.chdir(resolve(caminho))
  console.log(tela.projeto(process.cwd()))
  const {detectar,abrirWorkspace}=await import('../workspace.mjs')
  if(detectar(process.cwd())){
    console.log('Coordenação multi-repo · A registra o plano na pasta de coordenação e abre o painel em leitura. Nenhum clone será alterado. Enter sai.')
    if(await opcao()==='A')return abrirWorkspace(process.cwd())
    return
  }
  const base=semBase()
  if(base){
    console.log('Este projeto ainda não tem uma base Git com commit. A cria apenas a pasta .factory local. Enter sai.')
    if(await opcao()==='A'){
      await iniciarSemBase(process.cwd(),base)
      console.log('.factory criada. Para executar, prepare o Git com um commit de base, preserve a pasta fora do versionamento e abra o Doctor novamente.')
    }
    return
  }
  const presencial=!!(process.stdout.isTTY&&process.stdin.isTTY)
  const sala=presencial?salaDoProjeto():undefined
  try{return await menuProjeto(instalado,sala,inicial)}
  finally{await sala?.fechar()}
}
async function menuProjeto(instalado,sala,inicial){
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
      id=await perguntar('ID da sprint ou Enter para sair > ')
      if(!id)return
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
    console.log(tela.menu(r,{novo,anexo,afk,automatica,recuperar,painel,temPasso,instalado,recibo,som,persistente:!!sala,link:!!sala?.url}))
    const escolha=await opcao()
    if(!escolha||escolha==='S'){
      if(!sala)return
      if(escolha==='S'&&await opcao('  Sair da Factory e fechar o painel local? S confirma · Enter cancela > ')==='S')return
      continue
    }
    if(escolha==='L'&&sala?.url){console.log('Link privado do painel local\n'+sala.url);continue}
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
    if(escolha==='N'&&sala&&(novo||anexo)){
      const abort=new AbortController()
      const cancel=()=>abort.abort()
      process.on('SIGINT',cancel)
      try{
        const panel=await sala.abrir({id:'01',fonte:'nativa',web:true,som,auto:true})
        const notify=(stage,message)=>{
          console.log(tela.evento(stage,message))
          panel.atualizar(stage,message)
        }
        await guideSetup({
          ask:opcao,notify,
          inspect:spec=>describeContext(inspectProject(process.cwd(),recomendar(process.cwd()),spec)),
          attach:async()=>{
            const path=await escolherSpec()
            if(path&&!abort.signal.aborted)return anexar(path,r)
          },
          plan:input=>produzir(input,notify,{soPlano:true,cancelado:()=>abort.signal.aborted}),
          implement:async input=>{
            if(abort.signal.aborted)return
            const current=entrada()
            ok(current?.existente&&current.origem.digest===input.origem.digest,'O plano ou documento mudou. Retorne ao menu e confira o projeto.')
            await afkAssistido(som?[]:['--sem-som'],r,current,undefined,sala.abrir)
          }
        },novo)
      }catch(e){console.warn(tela.corpo(texto(e.message)))}
      finally{process.off('SIGINT',cancel)}
      continue
    }
    if(escolha==='G'&&novo){
      let parar=false
      const cancelar=()=>{parar=true}
      process.on('SIGINT',cancelar)
      try{
        const panel=await sala?.abrir({id:novo.id,fonte:'nativa',web:true,som,auto:true})
        const p=await produzir(novo,(k,m)=>{console.log(tela.evento(k,m));panel?.atualizar(k,m)},{soPlano:true,cancelado:()=>parar})
        for(const t of p.tarefas)console.log(tela.corpo([t.id,t.titulo,t.depende.length?'após '+t.depende.join(', '):'sem dependências'].join(' · ')))
        console.log(tela.corpo('Cartões em .factory/sprint-'+novo.id+'/tickets/. Implementação ainda não iniciada.'))
      }catch(e){console.warn(tela.corpo(texto(e.message)))}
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
        if(!lista.length)console.log('Nenhuma tentativa registrada neste clone.')
        for(const v of lista)console.log(texto([v.inicio,v.tarefa,v.causas.join(' + ')+(v.incidente?' · '+v.incidente:''),v.tentativa+'/'+v.limite,v.resultado].join(' · ')))
      }catch(e){console.warn(texto(e.message))}
      continue
    }
    if(escolha==='F'){
      try{mostrarEstrutura(process.cwd())}catch(e){console.warn(texto(e.message))}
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
      }catch(e){console.warn('Decisão indisponível · '+texto(e.message,400))}
      continue
    }
    if(escolha==='A'){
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
    console.log('Use uma das opções exibidas.')
  }
}
