#!/usr/bin/env node
import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {contexto,ler,obj,ok,antigo,exclusivo,agora,git,run,salvar,texto,ref} from './lib/base.mjs'
import {Codex} from './lib/codex.mjs'
import {construcao} from './lib/pedidos.mjs'
import {executar,planos} from './lib/fluxo.mjs'
import {painel,relatorio} from './lib/painel.mjs'
import {executarPerfil,painelPerfil} from './lib/perfis.mjs'
import {laboratorio} from './lib/laboratorio.mjs'
import {apresentacao} from './lib/paralelo.mjs'
import {criarPassagem,conectarHooks,eventoHook} from './lib/handoff.mjs'
import {painelWeb,observar} from './lib/dashboard.mjs'
import {canal} from './lib/avisos.mjs'
import {diffsTerminal} from './lib/observacao.mjs'
import {registrarDestino,resumoDestino} from './lib/destino.mjs'
import {contextoMonitorV5,dadosMonitorV5} from './compat/v5-monitor.mjs'
import {exibirSkills} from './lib/inventario-skills.mjs'
import {demo} from './lib/demo.mjs'
import {appearance} from './lib/doctor/visual.mjs'
import {translate} from './lib/doctor/locale.mjs'
const tr=s=>translate(appearance.language,s)
let [modo,id,...args]=process.argv.slice(2)
const englishHelp=[
 'Agentic Software Factory  /  0.4.1  /  Codex + Git',
 'Open guided setup with node factory.mjs [project]. In the menu press O, then 9 to change language.',
 'Command names and flags are the same in English and Portuguese.',
 '',
 'factory assistente [project]                Open the project menu',
 'factory --studio / --team                   Instruction studio and role agents',
 'factory --connections                       Project connections and privacy (K)',
 'factory demo                                Try an isolated demo without a provider',
 'factory laboratorio [--bloqueio]            Run a temporary store without Codex or an external network',
 'factory ondas 07                            Show independent tasks',
 'factory skills                              List local skill files without starting Codex',
 'factory dashboard 07 [--sem-abrir]          Start a read-only dashboard server',
 'factory diff 07 [T01]                       Inspect an allowed code change',
 'factory conectar 07                         Install local Codex hooks',
 'factory handoff 07                          Prepare a paused card for handoff',
 'factory status [--json]                     Show linked profile details',
 'factory afk [--online]                      Resume a linked controller',
 'factory afk 07 [--doctor]                   Start or continue a native queue with optional recovery',
 'factory gate                                Run profile checks only',
 'factory init [-- node --test]               Register project checks',
 'factory perfis                              Read about adapters and recovery',
 'factory doctor [ID] [--json]                Inspect Git, reservations and caches without changes',
 'factory doctor [ID] --fix                   Save known caches outside the worktree',
 'factory doctor [ID] --restore UUID          Restore a backup without overwriting files',
 'factory doctor --env                        Show tool versions and detected guides',
 'factory workspace [--painel]                Map dependencies between clones',
 'factory testar-codex                        Run two real read-only turns',
 'factory planejar 07 ./spec.md               Review PRD and SPEC before planning cards',
 'factory importar 07 ./spec.md ./plano.json  Import an existing local plan',
 'factory conferir 07                         Review the plan before execution',
 'factory iniciar 07                          Run on local branches only',
 'factory iniciar 07 --github owner/repo      Authorize PRs and sprint integration',
 '                                            Add --auto-medio to include medium-risk merges',
 'factory painel [07]                         Monitor a profile or sprint until Ctrl+C',
 'factory pausar 07                           Request a safe stop',
 'factory retomar 07                          Resume the previously authorized mode',
 'factory status 07                           Inspect the queue and release candidate',
 'factory destino 07 preparar ENV SHA256      Set the expected target and package digest',
 'factory destino 07 registrar evidence.json  Check an observation offline',
 'factory destino 07 aceitar|recusar RECEIPT  Record a human decision for that receipt',
 'factory placar 07                           Show metrics',
 '',
 'Use a trusted project. The plan can run local commands. GitHub requires explicit authorization.',
 'Use --sem-painel to disable the dashboard, --sem-abrir to show its address only.',
].join('\n')
const uso=[
 'AI Soft Factory   /   0.4.1   /   Codex + Git',
 'fabrica --studio / --team                 Ateliê de instruções e agentes por papel',
 'fabrica --connections                     Conexões e privacidade do projeto (K)',
 'fabrica laboratorio [--bloqueio]          Loja temporária, sem Codex ou rede externa',
 'fabrica ondas 07                          Ver ordem das tarefas independentes',
 'fabrica dashboard 06 [--sem-diff]         Monitor V5 em leitura quando houver estado legado',
 'fabrica skills                            Inventariar arquivos locais sem iniciar o Codex',
 'fabrica dashboard 07 [--sem-abrir]        Servidor local somente leitura',
 'fabrica diff 07 [T01]                     Ver trecho de código permitido',
 'fabrica conectar 07                        Instalar os hooks locais do Codex',
 'fabrica handoff 07                         Preparar passagem de um cartão em pausa',
 'Use --sem-painel para desativar o painel automático ou --sem-abrir para só exibir a URL.',
 'Use --push apenas no AFK nativo com ntfy privado configurado.',
 'Use na raiz de um repositório de confiança.',
 '',
 'fabrica vincular "CAMINHO.mjs"             Adotar o controlador V5 local sem reiniciar a fila',
 'fabrica status [--json]                    Ver dados do perfil vinculado',
 'fabrica afk [--online]                     Retomar o controlador registrado neste clone',
 'fabrica afk 07                             Iniciar ou continuar a fila da SPEC aprovada',
 'fabrica gate                               Rodar só os checks do perfil',
 'fabrica init [-- node --test]              Registrar checks em outro repositório',
 'fabrica perfis                             Ajuda de adaptadores, job.json e recuperação',
 'fabrica demo                               Piloto em pasta temporária sem rede',
 'factory doctor [ID] [--json]               Reconciliar estado, reservas, Git e caches sem gravar',
 'factory doctor [ID] --fix                  Preservar caches conhecidos fora do worktree',
 'factory doctor [ID] --restore UUID         Devolver um backup sem sobrescrever',
 'factory workspace [--painel]              Mapear dependências de vários clones',
 'factory afk [ID] --doctor                  Ativar recuperação no fluxo AFK',
 'factory doctor --env                       Versões de ferramentas e guias detectados',
 'fabrica testar-codex                       Dois turnos reais somente leitura',
 'fabrica planejar 07 ./spec.md              Revisar PRD e SPEC antes de fatiar',
 'fabrica importar 07 ./spec.md ./plano.json Usar plano local já elaborado',
 'fabrica conferir 07                        Inspecionar o plano antes de executar',
 'fabrica iniciar 07                         Executar somente em branches locais',
 'fabrica iniciar 07 --github dona/projeto   Autorizar PRs e integração na sprint',
 'Adicione --auto-medio após dona/projeto para permitir merges internos de risco médio.',
 'fabrica painel                            Acompanhar o perfil vinculado em outra aba',
 'fabrica painel 07                          Terminar o painel com Ctrl+C',
 'fabrica pausar 07                          Solicitar parada segura',
 'fabrica retomar 07                         Retomar no modo escolhido originalmente',
 'fabrica status 07                          Consultar fila e candidata',
 'fabrica destino 07 preparar AMBIENTE SHA256 Definir o destino e o digest do pacote',
 'fabrica destino 07 registrar prova.json    Conferir uma observação offline',
 'fabrica destino 07 aceitar|recusar RECIBO  Registrar a decisão humana para o recibo',
 'fabrica placar 07                          Consultar indicadores',
 'Sem ID, o comando afk usa o perfil vinculado. Com ID, usa a fila nativa.',
 'Para habilitar GitHub no primeiro início, especifique --github dona/projeto.'
].join('\n')
function conferir(c){
  const {p,tarefas,spec,plano}=planos(c)
  const en=appearance.language==='en'
  const scopes={
    TODOS:en?'All cards':'Todos os cartões',
    TODOS_EM_SERIE:en?'All cards in sequence':'Todos os cartões em sequência',
    SEQUENCIAIS:en?'Cards in dependency chains':'Cartões com dependências entre si',
  }
  const scope=Array.isArray(p.escopo)?(en?'Selected cards · ':'Cartões selecionados · ')+p.escopo.join(', '):scopes[p.escopo]
  const risks=en?{baixo:'low risk',medio:'medium risk',alto:'high risk'}:{baixo:'risco baixo',medio:'risco médio',alto:'risco alto'}
  console.log('SPEC '+spec.slice(0,16)+(en?' · plan ':' · plano ')+plano.slice(0,16)+' · base '+p.base+' · '+scope)
  for(const v of p.prevoo||[]){
    const prepare=v.preparar?(en?' · exit code ':' · saída ')+v.quando+(en?' allows ':' permite ')+JSON.stringify(v.preparar):''
    console.log((en?'Preflight · ':'Pré-voo · ')+texto(v.nome)+' · '+JSON.stringify(v.verificar)+prepare)
  }
  for(const t of p.tarefas){
    const deps=t.depende.length?(en?'depends on ':'depende de ')+t.depende.join(', '):(en?'no dependencies':'sem dependências')
    const count=t.provas.length
    const checks=en?(count===1?'1 check':count+' checks'):(count===1?'1 prova':count+' provas')
    console.log([(tarefas.includes(t)?'✓ ':'– ')+t.id,texto(t.titulo),deps,checks,risks[t.risco]].join(' · '))
  }
  console.log(en?
    'Review the scope, scripts, checks, limits and owners before starting. This plan can run local commands.':
    'Confira o escopo, os scripts, as verificações, os limites e os responsáveis antes de iniciar. O plano pode executar comandos locais.')
  console.log(c.plano)
}
async function testar(c){
  const codex=new Codex(c.r)
  try{
    console.log(await codex.conectar())
    const ids=[]
    const codigo='F'+Math.random().toString(36).slice(2,9)
    for(let i=0;i<2;i++){
      const ctx=await codex.nova({cwd:c.r,escrita:false,efemera:true})
      const {saida}=await codex.turno(ctx,{cwd:c.r,papel:'teste',schema:construcao,prompt:'Teste de passagem somente leitura, sem ferramentas, sem arquivos. Tarefa T01, rodada 1. Devolva resultado OK, resumo exatamente '+codigo+' e proxima exatamente PROVAR.',minutos:2})
      ok(saida.resumo===codigo&&saida.resultado==='OK'&&saida.proxima==='PROVAR','O teste não confirmou o conteúdo.')
      ids.push(ctx.id);await codex.soltar(ctx)
    }
    ok(ids[0]!==ids[1],'Identificadores repetidos.')
    console.log('Duas conversas distintas e confirmação do conteúdo. Sem alteração de código. Este teste não mede todo o fluxo.')
  }finally{await codex.fechar()}
}
async function principal(){
  ok(Number(process.versions.node.split('.')[0])>=24,'Use Node.js 24 ou superior.')
  if(!modo||['ajuda','--help','-h'].includes(modo)){console.log(appearance.language==='en'?englishHelp:uso.replaceAll('fabrica ','fabrica-lab '));return}
  if(modo==='--version'){console.log('0.4.1');return}
  if(['--studio','--team','studio','atelie','team'].includes(modo)){
    ok(!id,'factory --studio | factory --team')
    const {studioMenu}=await import('./lib/doctor/studio.mjs')
    return studioMenu(process.cwd(),{team:modo.endsWith('team')})
  }
  if(modo==='--connections'||modo==='connections'||modo==='conexoes'){
    const {root}=await import('./lib/base.mjs')
    const {connectionMenu}=await import('./lib/doctor/connections.mjs')
    ok(!id,'Use factory --connections na raiz do projeto.')
    return connectionMenu(root(process.cwd()))
  }
  if(modo==='workspace'){
    ok(!id||id==='--painel','Use factory workspace [--painel].')
    const {abrirWorkspace}=await import('./lib/workspace.mjs')
    return abrirWorkspace(process.cwd(),!!id)
  }
  if(modo==='assistente'){
    const {assistente}=await import('./lib/doctor/assistente.mjs')
    return assistente(id)
  }
  if(modo==='afk'&&[id,...args].includes('--doctor')){
    const {afkAssistido}=await import('./lib/doctor/assistido.mjs')
    return afkAssistido([id,...args].filter(x=>x!=='--doctor'))
  }
  if(modo==='doctor'&&id!=='--env'){
    const {diagnostico}=await import('./lib/doctor/cli.mjs')
    return diagnostico([id,...args].filter(Boolean))
  }
  if(modo==='skills'){
    ok(!id,'Use fabrica-lab skills na raiz do clone.')
    return exibirSkills(process.cwd(),tr)
  }
  if(modo==='dashboard'&&id==='06'&&fs.existsSync(join(process.cwd(),'.factory','sprint-06','execucao','continuidade-04-22','estado.json'))){
    ok(args.every(x=>['--sem-abrir','--sem-diff','--uma-vez'].includes(x)),'O painel V5 só aceita --sem-abrir, --sem-diff e --uma-vez.')
    const c=contextoMonitorV5(process.cwd(),{semDiff:args.includes('--sem-diff')})
    if(args.includes('--uma-vez')){
      const v=await dadosMonitorV5(c)
      console.log(v.foco+' · '+v.status+' · '+v.sinal.reserva+' · '+v.revisao.recebidos+'/4 pareceres')
      for(const x of v.passagens)console.log('Passagem · '+x.papel+' · '+x.estado)
      if(v.proxima)console.log(v.proxima)
      return
    }
    console.log('Sprint 06 · V5 · observador independente. Ctrl+C fecha só o painel.')
    return painelWeb(c,!args.includes('--sem-abrir'),dadosMonitorV5)
  }
  if(modo==='hook'){
    try{
      let raw=''
      for await(const chunk of process.stdin){raw+=chunk;if(raw.length>2000000)throw Error()}
      console.log(JSON.stringify(await eventoHook(JSON.parse(raw))))
    }catch{console.log('{}')}
    return
  }
  if(modo==='laboratorio'){
    const flags=[id,...args].filter(Boolean)
    ok(flags.every(x=>['--sem-abrir','--sem-painel','--bloqueio'].includes(x)),'Opção desconhecida no laboratório.')
    return laboratorio(async c=>{
      if(flags.includes('--sem-painel'))return
      await observar(c,!flags.includes('--sem-abrir'))
      console.log('Ctrl+C fecha o laboratório após a demonstração.')
    },flags.includes('--bloqueio'))
  }
  if(modo==='demo'){await demo();return}
  if(modo==='painel'&&(!id||id==='--uma-vez'))return painelPerfil(!!id)
  if(modo==='perfis')return executarPerfil(['help'])
  if(modo==='vincular'){
    const flags=args.filter(a=>a!=='--json')
    ok(id&&(!flags.length||flags.length===2&&flags[0]==='--distro'),'Use fabrica vincular "caminho-do-controlador.mjs" [--distro Ubuntu-24.04]')
    return executarPerfil(['install','--controller',id,...args])
  }
  if(['config','init','gate'].includes(modo)||(['afk','status'].includes(modo)&&(!id||id.startsWith('--')))){
    return executarPerfil([modo==='afk'?'run':modo,...(id?[id]:[]),...args])
  }
  const c=contexto(process.cwd(),['doctor','testar-codex'].includes(modo)?'diagnostico':id)
  const afk=modo==='afk'
  if(modo==='afk'){
    ok(!antigo(c),'Fila V5 detectada. Use fabrica vincular com o controlador local e depois fabrica afk sem ID.')
    modo=fs.existsSync(c.estado)?'retomar':'iniciar'
  }
  if(modo==='doctor'){
    ok(!args.length,'Use factory doctor --env sem outras opções.')
    console.log(tr('Projeto ')+c.r+' · Node '+process.version)
    for(const bin of ['git','codex','gh']){
      try{
        const argv=process.platform==='win32'&&bin==='codex'?[process.env.ComSpec||'cmd.exe','/d','/c','codex --version']:[bin,'--version']
        console.log(run(c.r,argv).split('\n')[0])
      }catch{console.log(bin+' · '+tr('indisponível'))}
    }
    const dirs=[join(c.r,'.agents','skills'),join(homedir(),'.agents','skills'),join(process.env.CODEX_HOME||join(homedir(),'.codex'),'skills')]
    for(const nome of ['find-skills','grill-me','write-a-prd','to-prd','handoff','create-specification','to-spec','to-tickets','implement','tdd','code-review','code-review-and-quality','clean-code','ponytail']){
      const x=dirs.map(d=>join(d,nome,'SKILL.md')).find(f=>fs.existsSync(f))
      console.log(nome+' · '+tr(x?'arquivo localizado':'não localizado nos caminhos diretos'))
    }
    const {recomendar}=await import('./lib/produto.mjs')
    for(const x of recomendar(c.r))console.log(tr(x.stack)+' · '+x.arquivo+' · '+tr('busca sugerida no catálogo')+' · '+x.busca)
    console.log(tr('Presença em disco não confirma carregamento ou permissões.'))
    return
  }
  if(modo==='painel'){await painel(c,args.includes('--uma-vez'));return}
  ok(!antigo(c),'O kit anterior está protegido. Use apenas painel 06 ou escolha outro projeto.')
  if(modo==='ondas'){console.log(apresentacao(planos(c).p));return}
  if(modo==='dashboard'){await painelWeb(c,!args.includes('--sem-abrir'));return}
  if(modo==='diff'){diffsTerminal(c,args[0]);return}
  if(modo==='conectar'||modo==='handoff')ok(!antigo(contexto(c.r,'06')),'Ligação indisponível no clone V5.')
  if(modo==='conectar'||modo==='handoff')return exclusivo(c,async()=>{
    if(modo==='conectar'){console.log(conectarHooks(c));console.log('Confira os comandos locais e a confiança deles em /hooks no Codex.');return}
    console.log(criarPassagem(c,obj(c.estado)))
  })
  if(modo==='conferir'){conferir(c);return}
  if(modo==='destino'){
    ok(!antigo(contexto(c.r,'06')),'Clone com fila V5. Use o laboratório isolado para testar a nova versão.')
    const proof=args.length?await exclusivo(c,()=>registrarDestino(c,args)):registrarDestino(c,args)
    console.log(resumoDestino(proof,appearance.language).join('\n'))
    if(['DIVERGENTE','RECUSADA'].includes(proof.situacao))process.exitCode=2
    return
  }
  if(modo==='status'||modo==='placar'){
    console.log(relatorio(c).join('\n'))
    if(modo==='placar'){
      const f=obj(c.estado),it=f.fila.filter(x=>x.inicio),m=it.filter(x=>x.estado==='INTEGRADA')
      console.log('Merges remotos / iniciadas · '+m.length+'/'+it.length)
      const entregas=it.filter(x=>x.integrada)
      console.log('Verificadas localmente ou integradas / iniciadas · '+entregas.length+'/'+it.length)
      console.log('Rodadas por entrega · '+(entregas.length?(entregas.reduce((s,r)=>s+r.rodadas,0)/entregas.length).toFixed(2):'pendente'))
      console.log('Retomadas manuais por entrega · '+(entregas.length?(f.intervencoes/entregas.length).toFixed(2):'pendente'))
      console.log('Tempo até candidata · '+(f.fim?Math.round((Date.parse(f.fim)-Date.parse(f.inicio))/1000)+'s':'pendente'))
      console.log('Custo, reversões em produção, intervenções externas e tempo até release · sem dados do provedor.')
    }
    return
  }
  if(modo==='pausar'){
    ok(fs.existsSync(c.estado)&&obj(c.estado).status==='RODANDO','Não há uma execução identificada.')
    salvar(c.pausa,agora());console.log(tr('Pausa solicitada. Aguarde a confirmação do executor.'));return
  }
  ok(['iniciar','retomar','testar-codex','importar','planejar'].includes(modo),'Comando desconhecido. Use fabrica ajuda.')
  ok(!antigo(contexto(c.r,'06')),'Clone com fila V5. Use o laboratório isolado para testar a nova versão.')
  return exclusivo(c,async proprias=>{
    const assistido=!!(afk&&process.env.FACTORY_DOCTOR_STAMP)
    if(assistido){
      const {validarEntrega}=await import('./lib/doctor/index.mjs')
      const snapshot=process.env.FACTORY_DOCTOR_STAMP
      delete process.env.FACTORY_DOCTOR_STAMP
      validarEntrega(c.r,{snapshot,sprint:c.id,tipo:'nativa'},proprias)
    }
    if(modo==='testar-codex')return testar(c)
    if(['planejar','importar'].includes(modo)){
      const en=appearance.language==='en'
      ok(!fs.existsSync(c.dir),en?'This sprint already exists. No files were replaced.':'Essa sprint já existe. Nada foi substituído.')
      ok(args.length===(modo==='importar'?2:1),en?'Check the SPEC and plan paths in --help.':'Confira os caminhos da SPEC e do plano em --help.')
      const {planejarArquivo}=await import('./lib/doctor/planejar.mjs')
      if(await planejarArquivo(c,args,modo==='importar',proprias))conferir(c)
      return
    }
    const opt=new Set(args.filter(a=>['--sem-painel','--sem-abrir','--push'].includes(a)))
    args=args.filter(a=>!opt.has(a))
    ok(!opt.has('--push')||afk,'Use --push com afk e um ID.')
    const notificar=opt.has('--push')?canal():null
    for(const k of Object.keys(process.env))if(k.startsWith('FABRICA_NTFY_'))delete process.env[k]
    ok(!args.length||(modo==='iniciar'&&args[0]==='--github'&&(args.length===2||args.length===3&&args[2]==='--auto-medio')&&args[1].trim()),'Confira o comando de início. A retomada mantém o destino anterior.')
    planos(c)
    let fechar
    if(afk&&!opt.has('--sem-painel'))try{fechar=await observar(c,!opt.has('--sem-abrir'))}catch{console.warn(tr('Painel indisponível. Consulte o terminal.'))}
    try{return await executar(c,{repo:args[1]||null,autoMedio:args[2]==='--auto-medio',retomar:modo==='retomar',notificar,assistido})}
    finally{fechar?.()}
  })
}
principal().catch(e=>{
  const msg=texto(e.message,750)
  if(process.argv.includes('--json')) console.log(JSON.stringify({error:msg}))
  else console.error(tr('Fábrica')+' · '+tr(msg))
  process.exitCode=1
})
