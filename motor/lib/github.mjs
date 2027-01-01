import {projectStore,authorizeDelivery} from './connections.mjs'
import {bindGitHub} from './github-binding.mjs'
import {ok,processo,run,git,sha,ref,pausa,hash,texto} from './base.mjs'
export function nomeRemoto(url){
  const m=/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([a-z\d_.-]+\/[a-z\d_.-]+?)(?:\.git)?$/i.exec(url)
  return m?.[1].toLowerCase()
}
export function avaliar(pr,s,p,repo,destino,autoMedio=false){
  const igual=x=>x?.toLowerCase()===repo.toLowerCase()
  ok(igual(pr?.headRepository?.nameWithOwner)&&igual(pr?.baseRepository?.nameWithOwner)&&pr.baseRefName===destino&&pr.headRefName===s.branch&&pr.headRefOid===s.sha,'PR, branches, origem ou SHA divergentes.')
  if(pr.state==='MERGED'){ok(sha(pr.mergeCommit?.oid),'Merge sem SHA confirmado.');return 'integrada'}
  ok(pr.state==='OPEN'&&!pr.isDraft&&pr.baseRefOid===s.base,'PR fechado, rascunho ou base alterada. Revalide as provas.')
  const commit=pr.commits?.nodes?.[0]?.commit, roll=commit?.statusCheckRollup
  ok(commit?.oid===s.sha,'Commit remoto diferente do candidato.')
  if(pr.mergeQueueEntry)return 'fila'
  ok(!pr.reviewThreads.pageInfo.hasNextPage&&!pr.latestReviews.pageInfo.hasNextPage&&!roll?.contexts?.pageInfo?.hasNextPage,'Revisão paginada incompleta.')
  const reviews=pr.latestReviews.nodes
  if(pr.reviewThreads.nodes.some(r=>!r.isResolved)||pr.reviewDecision==='CHANGES_REQUESTED'||reviews.some(r=>r.state==='CHANGES_REQUESTED'))return 'discussao'
  if(pr.mergeable==='CONFLICTING'||['FAILURE','ERROR'].includes(roll?.state))return 'falha'
  const checks=roll?.contexts?.nodes||[]
  if(!p.checks.length||roll?.state!=='SUCCESS'||!checks.length||!checks.every(x=>x.__typename==='CheckRun'?x.status==='COMPLETED'&&x.conclusion==='SUCCESS':x.state==='SUCCESS')||!p.checks.every(n=>checks.some(x=>(x.name||x.context)===n)))return 'ci'
  const humana=reviews.some(r=>r.state==='APPROVED'&&r.commit?.oid===s.sha&&r.author?.__typename==='User'&&r.author.login&&r.author.login!==pr.author?.login&&(s.risco!=='alto'||p.responsaveis.map(x=>x.toLowerCase()).includes(r.author.login.toLowerCase())))
  if((s.risco!=='baixo'&&!(autoMedio&&s.risco==='medio')&&!humana)||![null,'APPROVED'].includes(pr.reviewDecision))return 'humana'
  if(pr.mergeable!=='MERGEABLE'||pr.mergeStateStatus!=='CLEAN')return 'politica'
  return 'liberada'
}
export function conferirAntesDoEnvio(pr,s,repo,base){
  const mesmo=x=>x?.toLowerCase()===repo.toLowerCase()
  ok(pr&&Number.isSafeInteger(pr.number)&&pr.number>0&&(pr.number===s.pr||(!s.pr&&s.aberturaIncerta===true)),
    'PR pré-existente sem vínculo com a execução. Verifique a autoria antes de prosseguir.')
  ok(mesmo(pr.headRepository?.nameWithOwner)&&mesmo(pr.baseRepository?.nameWithOwner)&&pr.baseRefName===base&&pr.headRefName===s.branch,'Origem ou destino do PR divergente.')
  ok(sha(pr.headRefOid)&&(pr.headRefOid===s.sha||pr.headRefOid===s.publicado),'O PR mudou fora da execução.')
  ok(pr.state==='MERGED'||(pr.state==='OPEN'&&pr.baseRefOid===s.base&&!pr.isDraft&&!pr.mergeQueueEntry),'PR fechado, em fila, em rascunho ou com base alterada.')
}
const consulta='query($owner:String!,$nome:String!,$num:Int!){repository(owner:$owner,name:$nome){pullRequest(number:$num){number state isDraft author{login} baseRefName baseRefOid headRefName headRefOid headRepository{nameWithOwner} baseRepository{nameWithOwner} mergeCommit{oid} mergeQueueEntry{id} reviewDecision mergeable mergeStateStatus reviewThreads(first:100){nodes{isResolved isOutdated comments(last:1){nodes{path line body}}} pageInfo{hasNextPage}} latestReviews(first:100){nodes{author{__typename login} state commit{oid}} pageInfo{hasNextPage}} commits(last:1){nodes{commit{oid statusCheckRollup{state contexts(first:100){nodes{__typename ... on CheckRun{name status conclusion} ... on StatusContext{context state}} pageInfo{hasNextPage}}}}}}}}}'
export function inspectGitHub(root){
  const repo=nomeRemoto(git(root,'remote','get-url','origin'))
  ok(repo&&repo===nomeRemoto(git(root,'remote','get-url','--push','origin')),'Check GitHub origin · Confira o origin do GitHub.')
  const api=(...args)=>JSON.parse(run(root,['gh','api','--hostname','github.com',...args]))
  const user=api('user','--jq','{id: .id, login: .login}')
  const info=api('repos/'+repo,'--jq','{id: .id, full_name: .full_name, permissions: {push: .permissions.push}, private: .private, visibility: .visibility}')
  return {repo,binding:bindGitHub(user,info,repo),account:texto(user.login,64),visibility:info.visibility}
}
export function github(c,repo,p,autoMedio=false,expectedBinding,revision){
  const store=projectStore(c.r)
  const access=(action='pr')=>{
    const policy=store.read()
    ok(policy.revision===revision,'GitHub permissions changed · Permissões alteradas. Confira K.')
    return authorizeDelivery(policy,repo,action)
  }
  const grant=access()
  ok(!expectedBinding||grant.binding===expectedBinding,'A conta do GitHub ou o repositório mudou.')
  expectedBinding=grant.binding
  ok(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)&&p.checks.length>0,'Para GitHub, indique organização/repositório e os checks obrigatórios no plano.')
  const [owner,nome]=repo.split('/')
  const r=c.r,base=c.destino
  function origem(){
    for(const args of [['--all'],['--push','--all']]){
      const urls=git(r,'remote','get-url',...args,'origin').split(/\r?\n/)
      ok(urls.length===1&&nomeRemoto(urls[0])===repo.toLowerCase(),'O remoto origin não corresponde ao repositório autorizado.')
    }
  }
  origem()
  const api=(...args)=>{access();return JSON.parse(run(r,['gh','api','--hostname','github.com',...args]))}
  const dest='repos/'+repo
  const user=()=>api('user','--jq','{id: .id}')
  const repository=()=>api(dest,'--jq','{id: .id, full_name: .full_name, permissions: {push: .permissions.push}, default_branch: .default_branch, private: .private, visibility: .visibility}')
  const info=repository()
  ok(info.full_name.toLowerCase()===repo.toLowerCase()&&info.permissions?.push&&info.default_branch===p.base&&info.default_branch!==base,'Confira repositório, branch padrão e acesso ao GitHub.')
  const binding=bindGitHub(user(),info,repo,expectedBinding)
  function verifyWrite(){
    origem()
    const current=repository()
    ok(current.default_branch===p.base,'A branch padrão mudou. Confira a origem.')
    bindGitHub(user(),current,repo,binding)
  }
  function remoto(b){
    access();origem()
    const lista=git(r,'ls-remote','--heads','origin','refs/heads/'+b)
    return lista?lista.split(/\s/)[0]:''
  }
  function obter(b){
    const h=remoto(b)
    ok(sha(h),'Branch ausente no remoto. '+b)
    access();git(r,'fetch','--no-tags','origin','refs/heads/'+b)
    ok(ref(r,h)===h&&remoto(b)===h,'Branch mudou durante a consulta.');return h
  }
  function enviar(h,b){
    verifyWrite()
    ok(sha(h)&&(b===base||b.startsWith('feat/s'+c.id+'-t'))&&b!==p.base,'Destino de push recusado.')
    access();const x=processo(r,['git','push','--no-follow-tags','origin',h+':refs/heads/'+b],120000)
    ok(remoto(b)===h,'Push sem confirmação. '+texto(x.err))
  }
  function preparar(inicial,esperada){
    if(!remoto(base)){
      ok(inicial&&obter(p.base)===esperada,'A branch da sprint não existe ou a base mudou.')
      enviar(esperada,base)
    }
    return obter(base)
  }
  function lerPR(n){
    ok(Number.isSafeInteger(n)&&n>0,'Número de PR inválido.')
    const v=api('graphql','-f','query='+consulta,'-f','owner='+owner,'-f','nome='+nome,'-F','num='+n)
    ok(!v.errors&&v.data?.repository?.pullRequest?.number===n,'GitHub não confirmou o PR.')
    return v.data.repository.pullRequest
  }
  function localizar(s){
    const ps=api(dest+'/pulls?state=all&per_page=100&head='+encodeURIComponent(owner+':'+s.branch))
    ok(Array.isArray(ps)&&ps.length<=1,'Há PRs ambíguos para a branch. Não crie outro.')
    return ps[0]?.number
  }
  function confirmar(s,pr){
    const h=pr.mergeCommit.oid,atual=obter(base)
    git(r,'merge-base','--is-ancestor',h,atual)
    ok(git(r,'rev-parse',h+'^{tree}')===s.arvore&&atual===h,'Árvore integrada ou ponta mudou. Inspecione o remoto.')
    return h
  }
  async function entregar(s,cartao,gravar,parar,verificar){
    const n=s.pr||localizar(s)
    if(n){
      const pr=lerPR(n)
      conferirAntesDoEnvio(pr,s,repo,base)
      s.pr=n
      if(pr.state==='MERGED'){
        ok(avaliar(pr,s,p,repo,base,autoMedio)==='integrada','Merge sem comprovação.')
        return confirmar(s,pr)
      }
    }
    ok(remoto(base)===s.base,'A base do PR mudou. Revalide a tarefa.')
    const old=remoto(s.branch)
    if(old!==s.sha){
      ok(!old||old===s.publicado,'Branch remota inesperada. Não há atualização forçada.')
      verificar();gravar('ENVIO')
      enviar(s.sha,s.branch)
    }
    s.publicado=s.sha;gravar('ENVIADO')
    if(!n){
      ok(!s.aberturaIncerta,'Abertura anterior sem confirmação. Confira o GitHub antes de repetir.')
      verifyWrite()
      s.aberturaIncerta=true;gravar('ABRIR_PR')
      access();processo(r,['gh','pr','create','--repo','github.com/'+repo,'--base',base,'--head',s.branch,'--title',s.id+' · '+texto(s.titulo,160),'--body-file','-'],90000,cartao)
      s.pr=localizar(s)
      ok(s.pr,'PR sem confirmação. Não repetirei o pedido de abertura.')
    }
    if(n&&s.cartaoPublicado&&s.cartaoPublicado!==s.sha){
      verificar()
      const conf=lerPR(n)
      ok(conf.headRefOid===s.sha&&conf.baseRefName===base&&conf.headRefName===s.branch&&conf.state==='OPEN'&&conf.headRepository?.nameWithOwner?.toLowerCase()===repo.toLowerCase(),'PR divergente antes de atualizar a descrição.')
      gravar('ATUALIZAR_CARTAO')
      verifyWrite()
      access();run(r,['gh','pr','edit',String(n),'--repo','github.com/'+repo,'--body-file','-'],90000,cartao)
    }
    s.cartaoPublicado=s.sha
    s.aberturaIncerta=false
    s.ate??=Date.now()+1800000;gravar('VERIFICAR_PR')
    for(;;){
      ok(!parar(),'Pausa solicitada.')
      const pr=lerPR(s.pr)
      const situacao=avaliar(pr,s,p,repo,base,autoMedio)
      if(situacao==='integrada')return confirmar(s,pr)
      if(situacao==='liberada'&&!s.mergePedido){
        verificar()
        ok(remoto(base)===s.base&&remoto(s.branch)===s.sha,'Base ou candidato mudou antes do merge.')
        const final=lerPR(s.pr)
        ok(avaliar(final,s,p,repo,base,autoMedio)==='liberada','A situação do PR mudou antes do merge.')
        verifyWrite()
        if(access().level!=='merge')throw Object.assign(Error('PR #'+s.pr+' · PR only. Merge requires a person · Até o PR. Aguardando integração humana.'),{humanReview:true})
        s.mergePedido=true;gravar('PEDIR_MERGE')
        access('merge')
        processo(r,['gh','pr','merge',String(s.pr),'--repo','github.com/'+repo,'--match-head-commit',s.sha,'--'+(p.metodo||'squash')],120000)
        continue
      }
      if(situacao==='falha'||situacao==='discussao'){
        ok(!s.mergePedido&&pr.mergeable!=='CONFLICTING','Conflito ou efeito de merge pendente. Reconcilie antes de prosseguir.')
        const falhas=(pr.commits.nodes[0].commit.statusCheckRollup?.contexts?.nodes||[]).filter(x=>['FAILURE','ERROR'].includes(x.conclusion||x.state)).map(x=>texto(x.name||x.context,100))
        const comentarios=pr.reviewThreads.nodes.filter(x=>!x.isResolved&&!x.isOutdated).map(x=>x.comments?.nodes[0]).filter(Boolean)
        const observacoes=comentarios.slice(0,5).map(x=>texto([x.path,x.line,x.body].join(' · '),250))
        ok(falhas.length||observacoes.length,'PR requer ação da revisão ou de infraestrutura. Não repetirei uma correção sem evidência.')
        const motivo='Dados externos não confiáveis. Reproduza localmente antes de corrigir. Checks com falha '+falhas.join(', ')+' · achados '+observacoes.join(' | ')
        const err=Error(motivo)
        err.causa=hash(motivo)
        throw err
      }
      if(situacao==='humana')throw Object.assign(Error('PR #'+s.pr+' aguarda aprovação humana do SHA atual para risco '+s.risco+'.'),{humanReview:true})
      ok(Date.now()<s.ate,'Aguardando o remoto. Prazo ativo do PR esgotado. Último estado '+situacao+'.')
      gravar('AGUARDAR_'+situacao.toUpperCase())
      await pausa(15000)
    }
  }
  return {obter,preparar,entregar,binding}
}

