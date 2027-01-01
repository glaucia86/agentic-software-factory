import {conferirAprovacoes} from './approval.mjs'
import {dividir,pedidoParcial,verificarParte} from './subdivisao.mjs'
import {projectStore,authorize,authorizeDelivery} from './connections.mjs'
import {studioContext} from './studio.mjs'
import {displayValue,checkTextFields,assertSafeDocument} from './privacy.mjs'
import {regressao} from './regressao.mjs'
import {tela,appearance} from './doctor/visual.mjs'
import {translate,describe} from './doctor/locale.mjs'
import {createAfkView} from './doctor/afk-view.mjs'
import {pedirRegressao,reproduzir,antecipar} from './antecipar.mjs'
import {RECIBO} from './doctor/revisao.mjs'
import {planoLeitura,conferirLeitura} from './revisao-nativa.mjs'
import {registrar as registrarTroca,receber as lerTroca} from './troca.mjs'
import {escolher} from './produto.mjs'
import fs from 'node:fs'
import {join,dirname} from 'node:path'
import {randomUUID} from 'node:crypto'
import {agora,hash,ok,git,ref,sha,estadoGit,ler,obj,validar,privado,salvar,texto,caminhoWT,antigo,checarArquivo} from './base.mjs'
import {prova,confere,commit,congelado,aprovacoes,inventario,reversao,verificarPortas} from './provas.mjs'
import {construcao,parecer,papeis,construir,revisar} from './pedidos.mjs'
import {Codex} from './codex.mjs'
import {prevoo} from './prevoo.mjs'
import {proximaOnda,reaplicar} from './paralelo.mjs'
import {inspecionarSkills,validarSkills} from './revisores.mjs'
import {verificarJornada} from './jornada.mjs'
import {criarPassagem,expirarAoRetomar,orientacao} from './handoff.mjs'
import {mostrarDiff} from './observacao.mjs'
import {provaDestino,mensagemDestino} from './destino.mjs'
import {github} from './github.mjs'
export function planos(c){
  ok(!antigo(c),'Esta sprint usa o kit anterior. Use apenas o painel de compatibilidade enquanto ela estiver ativa.')
  conferirAprovacoes(c)
  const p=obj(c.plano),tarefas=validar(p)
  return {p,tarefas,spec:hash(ler(c.spec)),plano:hash(ler(c.plano))}
}
function cartao(t,s){
 return ['# '+s.id+' · '+texto(t.titulo,120),'','**Efeito**  '+texto(t.depois),'','**Antes**  '+texto(t.antes),'',
    '**Risco**  '+s.risco+'  ·  **Rodada**  '+s.rodada,'','Base '+s.base+'  ','Candidato '+s.sha,'',
    '## Provas','',...s.provas.map(x=>'- '+x.tipo+' · '+x.resultado+(x.criterio?' · '+texto(x.criterio):'')+' · '+x.digest.slice(0,12)),
    '','## Revisões','',...Object.entries(s.revisoes).map(([k,r])=>'- '+k+' · '+r.resultado+' · '+r.nota+'/5'),
    '','## Reversão','',texto(t.reversao),'','Prova da árvore original em índice Git isolado. Operações sobre dados exigem evidência própria.',''].join('\n')
}
export function motivoAtual(f){
  if(f.status==='AGUARDA_ACEITE')return 'Revisar a candidata '+f.ponta+' e decidir o aceite fora do executor.'
  if(['BLOQUEADA','PAUSADA'].includes(f.status))return orientacao(f)
  return f.atual?.passagem||'Reconciliar a etapa '+(f.atual?.etapa||'de seleção')+' antes de avançar.'
}
function nextActionLabel(f,c,p){
  const target=provaDestino(c,p,f)
  if(target)return mensagemDestino(target,appearance.language)
  if(appearance.language==='en'&&f.status==='AGUARDA_ACEITE')return 'Review candidate '+f.ponta+' and decide on acceptance outside the executor.'
  return describe(appearance.language,motivoAtual(f))
}
function salvarEstado(c,f){
  f.versao++;f.atualizado=agora()
  salvar(c.estado,f)
  const s=f.atual
  const linhas=['# '+f.nome+' · Sprint '+c.id,'',f.status+' · '+f.atualizado+' · revisão '+f.versao,'',
    'Projeto '+c.r,'','SPEC '+c.spec+' · '+f.spec,'','Plano '+c.plano+' · '+f.plano,'',
    'Destino '+f.destino+' · '+(f.repo||'somente local')+' · '+f.ponta,'',
    '## Fila','',...f.fila.map(t=>'- '+[t.id,t.estado,t.integrada,t.pr?'PR #'+t.pr:''].filter(Boolean).join(' · '))]
  if(s)linhas.push('','## Cartão atual','',s.id+' · '+s.etapa+' · rodada '+s.rodada+'/3 · prazo '+new Date(s.prazo).toISOString(),'',
    'Worktree '+s.w,'','Branch '+s.branch+' · base '+s.base+' · HEAD verificado '+(s.sha||'pendente'),'',
    'PR '+(s.pr||'pendente')+' · '+(s.operacao||'sem ação remota solicitada'),'',
    'Inventário '+(s.inventario||'a reconciliar'),'',
    'Provas '+s.provas.map(r=>r.tipo+' '+r.resultado).join(', '),'','Revisores '+Object.keys(s.revisoes).join(', '),'',
    'Falhas '+s.falhas.length+' · '+texto(s.nota||''),'','Último resumo '+texto(s.passagem))
  if(f.previa)linhas.push('','## Construção em paralelo',f.previa.id+' · '+f.previa.etapa+' · '+f.previa.w,'Base '+f.previa.base+' · prévia '+(f.previa.sha||'pendente'))
  linhas.push('','## Próxima ação','',texto(motivoAtual(f)),'',texto(f.diagnostico),'',
    'A retomada preserva tentativas e consulta o Git e o remoto antes de repetir um efeito. Este arquivo não concede permissão de escrita.','')
  salvar(c.handoff,linhas.join('\n'))
}
export function falhou(s,causa,motivo){
  s.falhas.push({quando:agora(),causa,motivo:texto(motivo),rodada:s.rodada})
  if(s.falhas.filter(x=>x.causa===causa).length>=2)return 'Mesma causa registrada duas vezes.'
  if(s.rodada>=3)return 'Três rodadas consumidas.'
  s.rodada++;s.nota=texto(motivo,1200);s.revisoes={};s.parciais={};s.semAvanco={};s.passagem=''
  s.etapa=s.digestTeste?'CONSTRUIR':'RED'
  return ''
}
function travar(m){const e=Error(m);e.bloqueio=true;throw e}
export async function executar(c,{repo=null,retomar=false,fabrica,simulacao=false,autoMedio=false,notificar=null,assistido=false}={}){
  const {p,tarefas,spec,plano}=planos(c)
  assertSafeDocument(ler(c.spec));checkTextFields(p)
  ok(fs.existsSync(c.estado)===retomar,retomar?'Ainda não há execução para retomar.':'Já existe execução. Use retomar para preservar a fila.')
  ok(!simulacao||(!repo&&fabrica),'Demonstração sem rede.')
  privado(c)
  const origem=ref(c.r,'refs/heads/'+p.base)
  ok(sha(origem),'A base local indicada no plano não existe.')
  const f=retomar?obj(c.estado):{nome:simulacao?'Demonstração isolada':'AI Soft Factory',execucao:randomUUID(),simulacao,versao:0,repo,autoMedio,id:c.id,raiz:c.r,
    status:'PRONTA',spec,plano,origem,ponta:origem,destino:repo?c.destino:'factory-local/'+c.id,inicio:agora(),
    fila:tarefas.map(t=>({id:t.id,estado:'PENDENTE'})),sessoes:0,turnos:0,intervencoes:0,atual:null}
  ok(f.raiz===c.r&&f.id===c.id&&f.simulacao===simulacao&&f.spec===spec&&f.plano===plano,'Projeto ou escopo mudou desde a primeira partida. Preserve o trabalho e compare os planos.')
  ok(f.destino===(f.repo?c.destino:'factory-local/'+c.id)&&(!repo||f.repo===repo),'O destino diverge da autorização inicial.')
  if(f.status==='AGUARDA_ACEITE'){createAfkView().finish(f);console.log(nextActionLabel(f,c,p));return}
  ok(f.status!=='BLOQUEADA','Bloqueio real · '+f.diagnostico)
  ok(!retomar||f.status!=='RODANDO','Fim anterior incerto. Inspecione a execução interrompida e a trava antes de reconciliar.')
  if(retomar)for(const s of [f.atual,f.previa])if(s?.inventario){
    ok(fs.existsSync(s.w)&&s.inventario===inventario(s.w),'Conteúdo alterado durante a pausa. Reconcilie sem substituir os arquivos.')
  }
  const policy=fabrica?null:projectStore(c.r).read()
  if(policy){
    ok(!c.privacyRevision||c.privacyRevision===policy.revision,'Connections changed · Confira K.')
    const grant=authorize(policy,'afk')
    if(f.repo)authorizeDelivery(policy,f.repo,'pr')
    const target=hash(JSON.stringify(grant))
    ok(!f.providerBinding||f.providerBinding===target,'AFK identity or model changed · Conta ou modelo divergente. Confira o plano.')
    f.providerBinding=target
  }
  if(retomar&&fs.existsSync(c.pausa)){
    ok(!assistido,'Pausa manual preservada.')
    fs.unlinkSync(c.pausa)
  }
  let encerrando=false,remoto=null,srv,aux
  const escritores=new Map(),ultimoDiff=new Map()
  const servico=s=>s===f.previa?aux:srv
  const estrito=!!f.repo||p.exigirSkills===true
  async function liberar(s){
    const ctx=escritores.get(s.id)
    if(ctx)await servico(s).soltar(ctx)
    escritores.delete(s.id)
  }
  const parado=()=>encerrando||fs.existsSync(c.pausa)||fs.existsSync(join(c.r,'.factory','PAUSAR'))
  function log(papel,evento,d={}){
    const x={em:agora(),t:f.atual?.id||'-',papel,evento,...d}
    fs.appendFileSync(c.log,JSON.stringify(x,displayValue)+'\n',{mode:0o600})
    if(evento==='checkpoint'||evento==='preparar_handoff'||evento==='corte'){
      for(const s of [f.atual,f.previa])if(s)try{s.inventario=inventario(s.w)}catch{s.inventario=null}
      salvarEstado(c,f)
    }
    if(evento==='alteracao'&&Date.now()-(ultimoDiff.get(x.t)||0)>5000){
      ultimoDiff.set(x.t,Date.now())
      const reserva=[f.atual,f.previa].find(s=>s?.id===x.t)
      if(reserva)fabio.clear()
      if(reserva&&process.stdout.isTTY)console.log(tela.linha({...x,fase:'DIFF',info:d.arquivos+(d.arquivos===1?' arquivo':' arquivos')+' · +'+d.adicoes+' −'+d.remocoes}))
      if(reserva)try{mostrarDiff(c,tarefas.find(t=>t.id===x.t),reserva,8)}catch{}
      if(reserva)fabio.show(f,x)
    }
    const rotulos={releitura:'Nova leitura da passagem',estacao:'',checkpoint:'Contexto salvo',preparar_handoff:'Preparando passagem',corte:'Troca de sessão',pausa:'Pausa',entrega:'Entrega',bloqueio:'Bloqueio',reaplicar:'Nova base',evidencia:'Verificação',revisoes:'Revisão'}
    if(process.stdout.isTTY&&['remoto','metodo'].includes(evento)){
      fabio.clear()
      console.log(tela.linha({...x,fase:evento==='remoto'?'ENTREGA':'MÉTODO'}))
      fabio.show(f,x)
    }
    if(evento==='inicio'||(evento==='fim'&&x.resultado==='HANDOFF'))fabio.show(f,x)
    rotulos.subdivisao=appearance.language==='en'?'Working on part':'Executando parte'
    if(Object.hasOwn(rotulos,evento)){
      const hora=new Date(x.em).toLocaleTimeString('pt-BR',{hour12:false})
      const original=evento==='estacao'&&d.info?.startsWith('ISOLAR')?tarefas.find(t=>t.id===x.t)?.titulo:''
      const titulo=f.simulacao&&appearance.language==='en'?(original==='Somar duas unidades'?'Add two units':original==='Zerar ao retirar a última unidade'?'Reset the total when the last unit is removed':original):original
      if(process.stdout.isTTY){
        const [fase,...detalhes]=evento==='estacao'?String(d.info).split(' · '):[rotulos[evento].toUpperCase(),d.info||d.resultado]
        const pct=Number.isFinite(d.pct)?d.pct.toFixed(1).replace('.',appearance.language==='en'?'.':',')+'%':''
        fabio.clear()
        console.log(tela.linha({...x,fase,info:[titulo,...detalhes,pct].filter(Boolean).join(' · ')}))
        fabio.show(f,x)
        return
      }
      const resumo=[translate(appearance.language,rotulos[evento]),titulo,describe(appearance.language,d.info||d.resultado||''),d.pct?d.pct.toFixed(1)+'%':''].filter(Boolean).join('  ·  ')
      console.log(hora+'  '+x.t+'  '+texto(resumo,165))
    }
  }
  const gravar=()=>salvarEstado(c,f)
  const parar=()=>{encerrando=true;srv?.interromper();aux?.interromper()}
  function conferir(){
    ok(!parado(),'Pausa solicitada. A etapa permanece salva.')
    conferirAprovacoes(c)
    ok(hash(ler(c.plano))===plano&&hash(ler(c.spec))===spec,'Alteração do plano ou da SPEC durante o trabalho.')
    if([f.atual,f.previa].some(s=>s&&Date.now()>=s.prazo&&s.etapa!=='SMOKE'))travar('Orçamento de tempo do cartão esgotado.')
  }
  function etapa(s,proxima){
    s.etapa=proxima;s.passagem='';s.inventario=fs.existsSync(s.w)?inventario(s.w):null
    gravar();log('fábrica','estacao',{t:s.id,info:proxima+' · rodada '+s.rodada})
  }
  const sessoesDeRecuperacao=new Set(f.recuperacao?.leituras?.flatMap(l=>l.anteriores)??[])
  async function sessao(s,papel,escrita,recusada){
    conferir()
    if(++f.sessoes>500)travar('Orçamento de sessões esgotado.')
    gravar()
    const ctx=await servico(s).nova({cwd:s.w,escrita,modelo:escrita?null:p.modeloRevisor})
    log(papel,'nova_sessao',{t:s.id,thread:ctx.id,info:ctx.id.slice(-8)})
    if(s.transferencias?.[papel]?.especial){
      ok(!sessoesDeRecuperacao.has(ctx.id),'A recuperação exige sessões independentes.')
      sessoesDeRecuperacao.add(ctx.id)
    }
    if(s.transferencias?.[papel])ok(s.inventario===inventario(s.w),'A árvore mudou antes da leitura da passagem.')
    ok(ctx.id!==recusada,'O servidor reutilizou a sessão que falhou na leitura.')
    try{
      await lerTroca(c,s,papel,ctx,async(leitor,prompt,schema)=>{
        fabio.show(f,{t:s.id,papel:'passagem'})
        const catalogo=servico(s).listarSkills?await servico(s).listarSkills(s.w).catch(()=>[]):[]
        return executarTurno(leitor,s,'passagem',prompt,schema,escolher(catalogo,'HANDOFF'))
      },gravar)
    }catch(e){
      const m=s.transferencias?.[papel]
      if(!e.semRecibo||!m||parado())throw e
      if(m.especial)travar('O revisor ainda não confirmou a passagem individual. Os pareceres e o handoff foram preservados.')
      if(m.releitura||recusada){
        if(!escrita&&recusada===m.releitura?.sessao)m.releitura.recusada=ctx.id
        throw e
      }
      // Uma sessão sem recibo não recebe o pedido de trabalho. O handoff fica intacto.
      await servico(s).soltar(ctx)
      conferir()
      ok(s.inventario===inventario(s.w)&&git(s.w,'branch','--show-current')===s.branch,
        'A árvore mudou durante a passagem. Confira os arquivos antes de repetir.')
      m.releitura={em:agora(),sessao:ctx.id}
      gravar()
      log(papel,'releitura',{t:s.id,info:'Uma nova sessão precisa confirmar a mesma passagem.'})
      return sessao(s,papel,escrita,ctx.id)
    }
    return ctx
  }
  async function executarTurno(ctx,s,papel,prompt,schema,skills=[]){
    conferir()
    if(++f.turnos>850)travar('Orçamento de turnos esgotado.')
    gravar()
    const r=await servico(s).turno(ctx,{cwd:s.w,papel,prompt:studioContext(p.studio)+prompt,schema,skills,minutos:Math.min(30,(s.prazo-Date.now())/60000)})
    ok(!parado(),'Pausa solicitada.')
    return r
  }
  function passar(s,papel,saida,anterior,t){
    // A changed working tree is a recovery constraint, never proof of progress.
    s.semAvanco[papel]=(s.semAvanco[papel]||0)+1
    s.inventario=inventario(s.w)
    const msg=texto(saida.proxima||saida.resumo||'Conferir arquivos e continuar a etapa atual.')
    if(papel==='implementador')s.passagem=msg
    else s.parciais[papel]=msg
    registrarTroca(c,f,s,papel,anterior,saida)
    gravar()
    ok(obj(c.estado).versao===f.versao&&ler(c.handoff).includes(s.id),'Handoff sem confirmação de gravação.')
    if(s.semAvanco[papel]>=2){
      conferir()
      if(papel!=='implementador'||!dividir(f,p,s,t))
        travar('Duas trocas sem avanço verificável em '+papel+'. Confira os critérios e provas antes de dividir o cartão.')
      gravar()
      log('fábrica','subdivisao',{t:s.id,info:'1/2'})
    }
  }
  async function implementar(t,s){
    const parte=pedidoParcial(t,s)
    const writer=escritores.get(s.id)??await sessao(s,'implementador',true)
    escritores.set(s.id,writer)
    s.autor=writer.id;s.autores=[...new Set([...(s.autores||[]),writer.id])]
    if(!writer.metodo){
      const catalogo=servico(s).listarSkills?await servico(s).listarSkills(s.w).catch(()=>[]):[]
      writer.metodo=escolher(catalogo,'RED')
      log('implementador','metodo',{t:s.id,info:writer.metodo.length?'TDD solicitado no catálogo':'Ciclo RED e GREEN do motor'})
    }
    const {saida,trocar}=await executarTurno(writer,s,'implementador',construir(parte||t,s,s.etapa,parte&&s.subdivisao.parte),construcao,writer.metodo)
    await servico(s).repouso()
    if(trocar||saida.resultado==='HANDOFF')await liberar(s)
    if(saida.resultado==='HANDOFF'){passar(s,'implementador',saida,writer.id,t);return false}
    if(saida.resultado!=='OK')travar('Implementação inconclusiva. '+texto(saida.resumo))
    s.resumo=texto(saida.resumo)
    return true
  }
  async function revisarTudo(t,s){
    let catalogo=[]
    if(srv.listarSkills)try{catalogo=await srv.listarSkills(s.w)}catch(e){
      if(estrito)throw e
      log('Codex','catalogo_indisponivel',{info:texto(e.message)})
    }
    const skills=inspecionarSkills(catalogo,estrito)
    for(;;){
      const pendentes=Object.keys(papeis).filter(k=>!s.revisoes[k]).slice(0,p.paralelismo||3)
      if(!pendentes.length)break
      const respostas=await Promise.allSettled(pendentes.map(async papel=>{
        const ctx=await sessao(s,papel,false)
        const {saida}=await executarTurno(ctx,s,papel,revisar(papel,t,s),parecer,skills[papel])
        return {ctx,papel,saida}
      }))
      await srv.repouso()
      congelado(s.w,s,t)
      for(const resposta of respostas){
        if(resposta.status!=='fulfilled')continue
        const {ctx,papel,saida}=resposta.value
        await srv.soltar(ctx)
        if(saida.resultado==='HANDOFF'){passar(s,papel,saida,ctx.id);continue}
        ok(saida.sha===s.sha&&saida.base===s.base&&!s.autores.includes(ctx.id),'Parecer de outra versão ou do autor.')
        ok(['APROVADO','REPROVADO','BLOQUEADA'].includes(saida.resultado)&&Array.isArray(saida.bloqueios),'Parecer incompleto.')
        s.revisoes[papel]={skills:skills[papel].map(v=>v.name),thread:ctx.id,modelo:ctx.modelo,resultado:saida.resultado,nota:saida.nota,base:s.base,sha:s.sha,resumo:texto(saida.resumo),bloqueios:saida.bloqueios.map(x=>texto([x.severidade,x.arquivo,x.linha,x.reproducao,x.correcao].join(' · '),550))}
        gravar()
        if(process.stdout.isTTY){
          fabio.clear()
          console.log(tela.linha({t:s.id,papel,fase:saida.resultado,info:Object.keys(s.revisoes).length+'/'+Object.keys(papeis).length+' · '+s.revisoes[papel].resumo}))
          fabio.show(f,{t:s.id})
        }
      }
      const falhas=respostas.flatMap((r,i)=>r.status==='rejected'?[{motivo:r.reason,papel:pendentes[i]}]:[])
      if(falhas.length){
        const e=falhas[0].motivo
        if(!parado()&&falhas.every(x=>x.motivo.revisaoTransitoria)&&
          !Object.values(s.revisoes).some(v=>v.resultado==='BLOQUEADA')){
          e.recuperacao={codigo:'SERVICO_REVISAO',papeis:falhas.map(x=>x.papel),id:s.id,sha:s.sha,rodada:s.rodada}
        }
        if(!parado()&&!f.previa&&falhas.every(v=>v.motivo.semRecibo)&&
          Object.keys(s.revisoes).length+falhas.length===Object.keys(papeis).length){
          e.recuperacao=planoLeitura(s,falhas.map(v=>v.papel))
        }
        throw e
      }
    }
    salvar(join(c.e,s.id,'revisao-'+s.sha+'.json'),s.revisoes)
    if(estrito)validarSkills(s.revisoes)
    log('revisores','revisoes',{info:Object.entries(s.revisoes).map(([k,x])=>k+' '+x.nota+'/5').join(' · ')})
    if(!aprovacoes(s,papeis)){
      const falhas=Object.entries(s.revisoes).filter(([,v])=>v.resultado!=='APROVADO'||v.nota!==5||v.bloqueios.length)
      const notas=falhas.map(([k,v])=>k+' · '+(v.bloqueios.join(' / ')||v.resumo)).join(' | ')
      if(falhas.some(([,v])=>v.resultado==='BLOQUEADA')||!notas)travar(notas||'A independência dos pareceres não foi demonstrada.')
      const e=Error(notas);e.causa=hash(notas);throw e
    }
  }
  function baseInterna(){
    if(remoto)return remoto.obter(f.destino)
    return ref(c.r,'refs/heads/'+f.destino)
  }
  function abrir(s){
    const existe=fs.existsSync(s.w)
    if(!existe){
      ok(!ref(c.r,'refs/heads/'+s.branch),'Branch da tarefa já existe sem worktree. Reconcilie o trabalho.')
      fs.mkdirSync(dirname(s.w),{recursive:true})
      git(c.r,'worktree','add','--no-track','-b',s.branch,s.w,s.base)
    }
    ok(rootDoWT(s.w)===s.w&&ref(s.w,'HEAD')===s.base&&git(s.w,'branch','--show-current')===s.branch&&!estadoGit(s.w),'O worktree reservado diverge da base.')
  }
  function rootDoWT(w){return fs.realpathSync(git(w,'rev-parse','--show-toplevel'))}
  async function tratar(t,s){
    const w=s.w
    const adiantada=s===f.previa
    ok(w===caminhoWT(c,t)+(adiantada?'-previa':'')&&s.branch===(adiantada?'factory-preview/':'feat/s')+c.id+'-'+t.id.toLowerCase()&&s.base===f.ponta,'Reserva de trabalho divergente.')
    const row=f.fila.find(r=>r.id===t.id)
    function tem(p){s.provas.push(p);gravar();fabio.show(f,{t:s.id})}
    if(s.etapa==='ISOLAR'){
      ok(baseInterna()===s.base,'Base alterada antes da reserva.')
      abrir(s)
      ok(!fs.existsSync(checarArquivo(w,t.teste)),'Indique um arquivo novo para a prova RED.')
      s.preparados??=0
      for(const a of p.preparar.slice(s.preparados)){prova(w,'preparar',a);s.preparados++;gravar()}
      prevoo(c,p,s,gravar,conferir,(papel,evento,d)=>log(papel,evento,{...d,t:s.id}))
      ok(!estadoGit(w),'A preparação modificou arquivos da base.')
      etapa(s,'RED');return
    }
    ok(fs.existsSync(w)&&rootDoWT(w)===w&&git(w,'branch','--show-current')===s.branch,'Worktree ausente ou fora da branch.')
    if(s.etapa==='RED'||s.etapa==='CONSTRUIR'){
      ok(ref(w,'HEAD')===(s.sha||s.base),'O HEAD da reserva mudou.')
      if(s.reaproveitar){
        const red=s.etapa==='RED'
        if(!s.aplicadas.includes(s.etapa)){
          reaplicar(s,t,red)
          s.aplicadas.push(s.etapa)
          gravar()
          log('agenda','reaplicar',{t:s.id,info:s.etapa+' · base '+s.base.slice(0,8)})
        }
      }else if(!await implementar(s.reproduzir?{...t,...regressao(t,s.rodada)}:t,s))return
      if(s.etapa==='RED'){
        if(s.reproduzir){
          reproduzir(t,s)
          s.semAvanco.implementador=0
          etapa(s,'CONSTRUIR');return
        }
        confere(w,s,t,true)
        const d=inventario(w)
        s.red=prova(w,'RED',t.redGreen,t.falha,true)
        ok(d===inventario(w),'O teste alterou o worktree durante o RED.')
        s.digestTeste=hash(fs.readFileSync(checarArquivo(w,t.teste)))
        s.semAvanco.implementador=0
        etapa(s,'CONSTRUIR')
      }else{
        await liberar(s)
        conferir()
        if(!verificarParte(t,s,conferir)){
          etapa(s,'CONSTRUIR')
          log('fábrica','subdivisao',{t:s.id,info:'2/2'})
          return
        }
        confere(w,s,t,false)
        if(p.antecipar){
          log('testes','evidencia',{t:s.id,info:'Executando critérios locais antes do commit'})
          antecipar(c,t,s,conferir)
          s.semAvanco.implementador=0
        }
        commit(w,s,t)
        fabio.clear()
        try{mostrarDiff(c,t,s,12)}catch{console.log(s.id+' · Diff momentaneamente indisponível.')}
        s.reaproveitar=false
        s.provas=[{...s.red,sha:s.sha,base:s.base,teste:s.digestTeste}];s.revisoes={}
        etapa(s,'PROVAR')
      }
      return
    }
    if(s.etapa==='PROVAR'){
      congelado(w,s,t)
      const salvarProva=r=>{congelado(w,s,t);tem({...r,base:s.base,sha:s.sha})}
      s.provas=s.provas.filter(r=>r.tipo==='RED')
      salvarProva(prova(w,'GREEN',t.redGreen))
      for(const r of s.regressoes??[]){
        salvarProva({...r.red,origem:r.origem,teste:r.digest})
        salvarProva({...prova(w,'regressao-'+r.rodada+'-green',regressao(t,r.rodada).redGreen),teste:r.digest})
      }
      for(const a of p.suite)salvarProva(prova(w,'suite',a))
      s.jornada=verificarJornada(c,s,t,p.verificacao,(tipo,cmd,esperado,criterio)=>{
        const r={...prova(w,tipo,cmd,esperado),criterio,sha:s.sha,base:s.base}
        salvarProva(r)
        return r
      })
      salvarProva(reversao(w,s))
      s.semAvanco.implementador=0
      salvar(join(c.e,s.id,'provas-'+s.sha+'.json'),s.provas)
      log('testes','evidencia',{info:s.provas.length+' provas · '+s.sha.slice(0,8)})
      etapa(s,'REVISAR');return
    }
    if(s.etapa==='REVISAR'){
      congelado(w,s,t);await revisarTudo(t,s)
      etapa(s,'ENTREGAR');return
    }
    if(s.etapa==='ENTREGAR'){
      const gates=()=>{conferir();verificarPortas(w,s,t,p,papeis);if(estrito)validarSkills(s.revisoes)}
      gates()
      const card=cartao(t,s)
      salvar(join(c.e,s.id,'cartao.md'),card)
      if(remoto){
        s.integrada=await remoto.entregar(s,card,op=>{s.operacao=op;row.pr=s.pr;gravar();log('GitHub','remoto',{info:op})},parado,gates)
      }else{
        const b='refs/heads/'+f.destino
        ok(!git(c.r,'worktree','list','--porcelain').split('\n').includes('branch '+b),'A branch de integração local está em uso.')
        if(baseInterna()===s.base){
          conferir()
          git(c.r,'update-ref',b,s.sha,s.base)
        }
        ok(baseInterna()===s.sha,'A ponta local da sprint mudou.')
        s.integrada=s.sha
      }
      etapa(s,'SMOKE');return
    }
    if(s.etapa==='SMOKE'){
      congelado(w,s,t)
      ok(baseInterna()===s.integrada&&git(w,'rev-parse',s.integrada+'^{tree}')===s.arvore,'A base integrada não corresponde à candidata.')
      const teste=prova(w,'smoke',p.smoke)
      congelado(w,s,t)
      s.smoke={...teste,arvore:s.arvore,integrada:s.integrada}
      salvar(join(c.e,s.id,'resultado.json'),s)
      Object.assign(row,{estado:remoto?'INTEGRADA':'VERIFICADA_LOCAL',integrada:s.integrada,fim:agora(),rodadas:s.rodada,risco:s.risco,pr:s.pr,sha:s.sha})
      f.ponta=s.integrada
      log('fábrica','entrega',{info:row.estado+' · '+s.integrada.slice(0,10)})
      f.atual=null;gravar();return
    }
    throw Error('Etapa desconhecida.')
  }


  if(f.recuperacao?.codigo===RECIBO){
    ok(retomar&&!f.previa&&f.atual?.id===f.cartaoParado,'Retomada de revisão ambígua.')
    conferirLeitura(f.atual,f.recuperacao)
    for(const papel of f.recuperacao.papeis)f.atual.transferencias[papel].especial=true
  }
  const fabio=createAfkView()
  process.on('SIGINT',parar);process.on('SIGTERM',parar)
  try{
    if(retomar){
      expirarAoRetomar(c,f)
      if(assistido)f.retomadasAssistidas=(f.retomadasAssistidas||0)+1
      else f.intervencoes++
    }
    delete f.recuperacao
    f.status='RODANDO';f.diagnostico='';f.cartaoParado=null;gravar()
    fabio.show(f)
    srv=fabrica?fabrica(log,parado):new Codex(c.r,log,parado,{revision:policy.revision})
    const ua=await srv.conectar();log('Codex','conexao',{info:texto(ua,95)})
    if(f.repo){
      if(!f.preparada)inspecionarSkills(await srv.listarSkills(c.r),true)
      ok(!retomar||typeof f.githubBinding==='string','Esta sprint remota é anterior à confirmação de conta. Use a versão de origem para concluir a operação.')
      remoto=github(c,f.repo,p,f.autoMedio===true,f.githubBinding,policy?.revision)
      f.githubBinding=remoto.binding
      gravar()
      if(!f.preparada){
        const remote=remoto.preparar(true,f.origem)
        ok(remote===f.origem,'O destino já tem alterações. Planeje contra a base correta.')
      }
    }else if(!f.preparada){
      const b='refs/heads/'+f.destino
      ok(!ref(c.r,b)||retomar&&ref(c.r,b)===f.origem,'A branch de integração já existe. Use um ID novo.')
      if(!ref(c.r,b))git(c.r,'update-ref',b,f.origem,'0'.repeat(f.origem.length))
    }
    f.preparada=true;gravar()
    while(true){
      conferir()
      if(!f.atual){
        const emEspera=f.previa
        const pendentes=tarefas.filter(t=>f.fila.some(r=>r.id===t.id&&r.estado==='PENDENTE'))
        if(!emEspera&&!pendentes.length)break
        const prontas=new Set(f.fila.filter(r=>r.integrada).map(r=>r.id))
        const [t,b]=emEspera?[tarefas.find(t=>t.id===emEspera.id)]:proximaOnda(p,pendentes,prontas)
        function reserva(item,previa=false){
          ok(item.depende.every(x=>prontas.has(x)),'Dependências pendentes.')
          const w=caminhoWT(c,item)+(previa?'-previa':'')
          const branch=(previa?'factory-preview/':'feat/s')+c.id+'-'+item.id.toLowerCase()
          ok(!fs.existsSync(w)&&!ref(c.r,'refs/heads/'+branch),'Já existe trabalho para este cartão. Nenhuma reserva criada.')
          return {id:item.id,titulo:item.titulo,operacaoId:randomUUID(),base:f.ponta,w,branch,rodada:1,etapa:'ISOLAR',
            prazo:Date.now()+4*3600000,provas:[],revisoes:{},falhas:[],parciais:{},semAvanco:{}}
        }
        const primeira=reserva(t),segunda=b?reserva(b,true):null
        if(emEspera){
          ok(emEspera.etapa==='PROVAR','Prévia incompleta.')
          congelado(emEspera.w,emEspera,t)
          Object.assign(primeira,{preparadaEm:emEspera.base,previaSha:emEspera.sha,autor:emEspera.autor,autores:emEspera.autores,
            prazo:emEspera.prazo,rodada:emEspera.rodada,falhas:emEspera.falhas,reaproveitar:true,aplicadas:[]})
        }
        f.atual=primeira;f.previa=segunda
        for(const item of [t,b].filter(Boolean)){
          const row=f.fila.find(x=>x.id===item.id)
          row.inicio??=agora();row.estado='EM_EXECUCAO'
          salvar(join(c.e,item.id,'pedido.json'),item)
        }
        etapa(f.atual,'ISOLAR')
        if(segunda)etapa(segunda,'ISOLAR')
      }
      const s=f.atual,t=tarefas.find(x=>x.id===s.id)
      const prev=f.previa
      if(prev&&prev.etapa!=='PROVAR'){
        if(!aux){
          const registrar=(papel,evento,d)=>log(papel,evento,{...d,t:f.previa?.id||'-'})
          aux=fabrica?fabrica(registrar,parado):new Codex(c.r,registrar,parado,{revision:policy.revision})
          await aux.conectar()
        }
        const lote=[s,prev].filter(x=>['ISOLAR','RED','CONSTRUIR'].includes(x.etapa))
        ok(lote.includes(prev),'Etapa inválida da prévia.')
        const saidas=await Promise.allSettled(lote.map(x=>avancar(tarefas.find(y=>y.id===x.id),x)))
        const falha=saidas.find(x=>x.status==='rejected')
        if(falha)throw falha.reason
      }else await avancar(t,s)
    }
    async function avancar(t,s){
      try{await tratar(t,s)}
      catch(e){
        e.cartao=s.id
        if(e.prova)salvar(join(c.e,s.id,'falha-'+s.rodada+'-'+Date.now()+'.json'),e.prova)
        if(!e.causa||e.infra||['ISOLAR','SMOKE'].includes(s.etapa))throw e
        if(s.etapa==='ENTREGAR'){s.ate=null;s.mergePedido=false;s.operacao='REVALIDAR_PR'}
        await liberar(s)
        if(s.reaproveitar)s.reaproveitar=false
        const corrigir=p.antecipar&&s.etapa==='REVISAR'
        if(s.reproduzir)throw e
        const limite=falhou(s,e.causa,e.message)
        if(limite)throw Object.assign(Error(limite+' '+texto(e.message)),{bloqueio:true,cartao:s.id})
        if(corrigir)pedirRegressao(t,s,e.causa)
        etapa(s,s.etapa)
      }
    }
    ok(baseInterna()===f.ponta,'A ponta final mudou.')
    f.status='AGUARDA_ACEITE';f.fim=agora()
    salvar(join(c.e,'CANDIDATA.md'),['# Candidata · '+c.id,'',f.destino+' · '+f.ponta,'',...f.fila.map(r=>'- '+r.id+' · '+r.estado+' · '+r.integrada+(r.pr?' · PR #'+r.pr:'')),'',
      ...(p.validacoesFinais??[]).map(v=>'- [ ] Pendente no ambiente integrado · '+texto(v,500)),
      'Aguardando aceite humano sobre esta versão. Registre o ambiente, os testes reais, as pendências e a decisão. Um aceite não autoriza release ou publicação.',''].join('\n'))
    gravar();fabio.finish(f);console.log(nextActionLabel(f,c,p))
  }catch(e){
    f.status=e.bloqueio?'BLOQUEADA':'PAUSADA'
    if(!parado()&&!e.bloqueio&&e.recuperacao&&!e.preservar)f.recuperacao=e.recuperacao
    else delete f.recuperacao
    f.cartaoParado=e.cartao||f.atual?.id
    f.diagnostico=texto(e.message,600)
    const afetado=f.previa&&f.cartaoParado===f.previa.id?f.previa:f.atual
    if(afetado)afetado.ultimaparada={em:agora(),etapa:afetado.etapa,motivo:f.diagnostico}
    if(e.bloqueio&&afetado)f.fila.find(r=>r.id===afetado.id).estado='BLOQUEADA'
    for(const s of [f.atual,f.previa])if(s&&fs.existsSync(s.w))try{s.inventario=inventario(s.w)}catch{}
    gravar()
    salvar(join(c.e,'PAUSA-'+f.versao+'.json'),{status:f.status,em:f.atualizado,id:afetado?.id,etapa:afetado?.etapa,rodada:afetado?.rodada,motivo:f.diagnostico,proxima:motivoAtual(f)})
    fabio.finish(f,{humanReview:e.humanReview===true})
    try{criarPassagem(c,f)}catch(err){console.warn('Passagem curta preservada · '+texto(err.message))}
    console.error(translate(appearance.language,'Próxima ação')+'  ·  '+describe(appearance.language,orientacao(f)))
    if(notificar)try{await notificar(f)}catch{console.warn('Aviso externo não confirmado. Confira o painel local.')}
    log('fábrica',e.bloqueio?'bloqueio':'pausa',{t:f.cartaoParado,info:f.diagnostico});throw e
  }finally{
    fabio.close()
    process.off('SIGINT',parar);process.off('SIGTERM',parar)
    const resultados=await Promise.allSettled([aux,srv].filter(Boolean).map(x=>x.fechar()))
    const erros=resultados.filter(x=>x.status==='rejected')
    if(erros.length)throw (erros.find(x=>x.reason?.preservar)||erros[0]).reason
  }
  return f
}
