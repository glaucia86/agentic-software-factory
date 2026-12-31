import {resumoHistorico} from './memoria.mjs'
import {mostrarEstrutura,semBase,iniciarSemBase} from './estrutura.mjs'
// A janela do Doctor é independente do servidor de leitura do painel.
import {perguntar,opcao,mostrarPassagem} from './terminal.mjs'
import {spawnSync} from 'node:child_process'
import {join,resolve,sep} from 'node:path'
import {homedir} from 'node:os'
import {realpathSync,statSync} from 'node:fs'
import {ok,texto} from '../base.mjs'
import {exists} from '../perfil-io.mjs'
import {arquivoV5,LEGADO} from '../../compat/doctor-v5.mjs'
import {doctor,mostrar,ultimoRecibo} from './index.mjs'
import {entrada} from './entrada.mjs'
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
    const r=spawnSync(ps,['-NoProfile','-STA','-Command',cmd],{encoding:'utf8',windowsHide:true})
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
      if(!tem('motor/arquivos.json','motor/fabrica.mjs')&&!tem('arquivos.json','fabrica.mjs')&&
        !tem('iniciar.cjs','ativa.json')&&!tem('reparo.mjs','dados')&&!tem('app/ativa.json','app/iniciar.cjs'))return p
      console.warn('Esta é a pasta da Factory. Selecione a raiz do seu projeto. Nenhum arquivo foi criado.')
    }catch{console.warn('Não foi possível abrir essa pasta. Escolha novamente ou cancele.')}
    valor=await projeto()
  }
}
export async function assistente(pasta){
  console.log('\n  AGENTIC SOFTWARE FACTORY    /    0.4.0\n  Factory Doctor    ·    ambiente local\n')
  const inicial=join(homedir(),'.agentic-factory','app','iniciar.cjs')
  const instalado=exists(inicial)&&fileURLToPath(import.meta.url).startsWith(join(homedir(),'.agentic-factory','app')+sep)
  const caminho=await selecionarProjeto(pasta)
  if(!caminho)return
  process.chdir(resolve(caminho))
  console.log('Projeto  ·  '+texto(process.cwd()))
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
  let id,som=process.env.FACTORY_SOUND!=='0'
  for(;;){
    let r=await doctor({id}),novo
    if(!id&&!r.recuperacao&&(r.tipo==='git'||r.codigo==='TRABALHO_LOCAL')){
      try{novo=entrada()}catch(e){
        if(r.tipo==='git'||r.codigo==='TRABALHO_LOCAL')r={status:'BLOQUEADO',codigo:'ENTRADA',motivo:texto(e.message),proxima:'Confira a especificação e o estado da cópia local.'}
      }
    }
    if(novo)console.log('\n'+novo.origem.tipo+' · '+novo.origem.fonte+' · '+novo.origem.branch+' · '+novo.origem.head.slice(0,12))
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
    if(recuperar)console.log('\n  R   Guardar caches e conferir o Git. Manter a execução parada.')
    if(automatica)console.log('\n  X   Conferir o pedido de exceção. Só inicia com confirmação escrita.')
    console.log(automatica?'  A   Abrir painel em leitura. A não autoriza a exceção.':'\n  A   Abrir painel e supervisionar em AFK com alertas locais.')
    if(r.codigo==='RETOMAR_V5'){
      console.log('      A confirma o fim desta pausa e pede à V5.2.3 que continue a revisão em AFK.')
      console.log('      O Doctor confere o status antes de guardar caches. Os pareceres ficam preservados.')
      console.log('      O controlador mantém as regras de PR e integração. O aceite final continua humano.')
      if(!r.vinculado)console.log('      A também vincula a cópia verificada da V5.2.3 neste clone.')
    }else if(r.codigo==='RELEITURA_V5'){
      console.log('      A autoriza uma releitura nesta candidata e supervisão da fila durante a sessão.')
      console.log('      A V5 pede a leitura pendente e mantém os pareceres e as regras de PR e integração.')
      console.log('      Somente caches identificados serão guardados. Enter mantém a pausa.')
    }else if(novo){
      console.log('      '+(novo.existente?'Conferir o plano existente':'Completar os documentos e gerar implementation-slices.md com o Codex')+' e implementar em branches locais.')
      console.log('      Use em projetos confiáveis. A autoriza os testes locais. Sem publicação remota.')
    }else if(afk){
      if(r.tipo==='v5'&&!r.vinculado)console.log('  A opção A também vincula a cópia verificada da V5.2.3 neste clone.')
      if(r.tipo==='v5')console.log('      A V5.2.3 usa uma cópia temporária para orientar as revisões. PR e integração na sprint seguem as regras originais. Aceite final humano.')
      else if(!r.exclusiva)console.log('      Recuperar e executar apenas nas condições autorizadas do projeto.')
    }
    else if(r.tipo==='git'&&r.status==='LIMPO')console.log('      Sem executor vinculado. Salve sua SPEC na raiz para iniciar um projeto novo.')
    else if(recuperar)console.log('      Recolher somente caches reconhecidos. Sem executor configurado.')
    else console.log('      Apenas observação se houver reserva ou bloqueio sem regra segura.')
    let painel=r.sprint||id
    try{if(!painel&&exists(arquivoV5(process.cwd())))painel=LEGADO}catch{}
    let temPasso=false
    try{temPasso=painel===LEGADO&&exists(arquivoV5(process.cwd()))}catch{}
    if(novo||r.tipo==='git'&&['LIMPO','REPARAVEL'].includes(r.status))console.log('      Em um novo clone, A também cria .factory com exclusão local do Git.')
    if((afk&&r.tipo==='v5'&&!r.exclusiva)||r.codigo==='RELEITURA_V5'||r.codigo==='RETOMAR_V5')
      console.log('      Se a releitura falhar, A permite uma cópia temporária da V5.2.3 com orientação só para o revisor pendente.')
    if(afk||novo||r.codigo==='RELEITURA_V5'||r.codigo==='RETOMAR_V5')console.log('      Recuperações comprovadas continuam nesta sessão. Pausas manuais e decisões humanas são preservadas.')
    if(instalado)console.log('  U   Atualizações e versão anterior. Mudanças valem na próxima abertura.')
    console.log('  I   Ver as últimas recuperações deste clone.')
    console.log('  F   Conferir a estrutura .factory em leitura.')
    if(temPasso)console.log('  H   Ler o próximo passo da coordenação neste terminal.')
    if(painel)console.log('  P   Abrir painel em leitura. Ctrl+C fecha a consulta.')
    if(recibo)console.log('  V   Devolver os caches do recibo '+recibo.id+' ao worktree.')
    console.log('  M   Som do Doctor · '+(som?'ligado':'desligado')+' · alternar')
    console.log('  E   Conferir ferramentas e skills disponíveis')
    console.log('  D   Diagnosticar novamente     Enter   Sair\n')
    const escolha=await opcao()
    if(!escolha||escolha==='S')return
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
      if(resp.status==='BLOQUEADO'){process.exitCode=2;return}
      continue
    }
    if(escolha==='V'&&recibo){
      const resp=await doctor({id,restore:recibo.id,esperado:r.snapshot})
      mostrar(resp)
      if(resp.status==='BLOQUEADO')process.exitCode=2
      return
    }
    if(escolha==='X'&&automatica){
      try{
        const {consultarDecisao}=await import('../../compat/confirmar-v5.mjs')
        const delegar=await consultarDecisao()
        if(delegar)return afkAssistido(som?[]:['--sem-som'],{...r,tipo:'v5',sprint:LEGADO},undefined,delegar)
      }catch(e){console.warn('Decisão indisponível · '+texto(e.message,400))}
      continue
    }
    if(escolha==='A'){process.env.FACTORY_SOUND=som?'1':'0';return afkAssistido([...(id?[id]:[]),...(som?[]:['--sem-som'])],r,novo)}
    if(escolha==='E'){
      spawnSync(process.execPath,[fileURLToPath(new URL('../../fabrica.mjs',import.meta.url)),'doctor','--env'],{stdio:'inherit'})
      continue
    }
    if(escolha==='P'&&painel){
      const cli=fileURLToPath(new URL('../../fabrica.mjs',import.meta.url))
      const inv=spawnSync(process.execPath,[cli,'dashboard',painel],{stdio:'inherit'})
      ok(inv.status===0,'Consulta encerrada.')
      return
    }
    console.log('Use uma das opções exibidas.')
  }
}
