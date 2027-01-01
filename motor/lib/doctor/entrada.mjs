import {forPlan,useNext} from '../studio.mjs'
import {inspectProject,describeContext,inspectTaskGuides} from '../project-context.mjs'
import {assertSafeDocument} from '../privacy.mjs'
import {readdirSync,lstatSync} from 'node:fs'
import {contexto,exclusivo,antigo,ok,hash,git,ref,validar,salvarNovo,sha} from '../base.mjs'
import {str,local,exists,json} from '../perfil-io.mjs'
import {planningMethodOf} from '../task-readiness.mjs'
import {planejar,plano} from '../pedidos.mjs'
import {linhas as planGroups} from '../paralelo.mjs'
import {documentos,consulta,recomendar} from '../produto.mjs'
import {executar} from '../fluxo.mjs'
import {criarRaiz} from './estrutura.mjs'
import {exigir} from './erros.mjs'
import {contextoDoctor} from './alvo.mjs'

// Só ofereça partida da SPEC em clone que não pertence a outra fila ou perfil.
export function entrada(cwd=process.cwd(),proprias){
  const {a,c}=contextoDoctor(cwd,undefined,proprias)
  if(a.tipo!=='git'||exists(c.profile)||antigo(contexto(cwd,'06')))return
  const fab=local(c.root,'.factory')
  const sprints=exists(fab)?readdirSync(fab).filter(x=>x.startsWith('sprint-')):[]
  if(sprints.length&&!(sprints.length===1&&sprints[0]==='sprint-01'&&exists(local(c.root,'.factory/sprint-01/origem.json'))))return
  if(['handoff.md','handoff.controle.json','wt'].some(n=>exists(local(c.root,'.factory/'+n))))return
  const arquivos=[],ordem=['spec.md','prd.md','respostas-grill-me.md']
  for(const pasta of ['','docs/','.factory/']){
    const dir=pasta?local(c.root,pasta.slice(0,-1)):c.root
    if(!exists(dir)||!lstatSync(dir).isDirectory())continue
    for(const n of readdirSync(dir))if(ordem.includes(n.toLowerCase()))arquivos.push(pasta+n)
  }
  if(!arquivos.length)return
  const doc=x=>x.split('/').at(-1).toLowerCase()
  for(const nome of ordem)ok(arquivos.filter(x=>doc(x)===nome).length<2,'Encontrei mais de uma cópia de '+nome+'. Escolha uma fonte.')
  const fonte=ordem.map(n=>arquivos.find(x=>doc(x)===n)).find(Boolean),p=local(c.root,fonte)
  const tipo=['SPEC','PRD','ENTREVISTA'][ordem.indexOf(doc(fonte))]
  ok(lstatSync(p).isFile()&&lstatSync(p).size<=300000,'A entrada precisa ser um arquivo Markdown regular.')
  const spec=str(p)
  assertSafeDocument(spec)
  ok(spec.trim().length>20&&spec.length<=72000,'Revise a entrada. Forneça de 21 a 72 mil caracteres.')
  const alteracoes=git(c.root,'status','--porcelain=v1','--untracked-files=all','-z').split('\0').filter(Boolean)
  ok(alteracoes.every(x=>x.startsWith('?? ')&&arquivos.includes(x.slice(3))),'O clone contém trabalho fora da documentação. Preserve as mudanças antes de iniciar a nova sprint.')
  exigir(!exists(local(c.root,'.factory/sprint-01/execucao/PAUSAR')),'PAUSA_MANUAL','A sprint está em pausa manual.')
  const origem={fonte,tipo,digest:hash(spec),branch:a.branch,head:a.head}
  ok(!ref(c.root,'refs/heads/factory-local/01'),'A branch de integração já existe. Preserve o histórico e escolha outro ID com planejar.')
  ok(sha(a.head)&&a.branch,'A SPEC precisa de uma branch com commit de base.')
  const input={id:'01',origem,spec,existente:!!sprints.length}
  if(input.existente){
    input.planVersion=hash(str(local(c.root,'.factory/sprint-01/origem.json')))
    if(!proprias)input.manualReview=requiresReview(json(local(c.root,'.factory/sprint-01/plano.json')),origem)
  }
  return input
}
const direto=/^(?:node --test|node --test [\w./-]+|python3? -m (?:pytest|unittest)(?: -q)?(?: [\w./-]+)?|npm (?:test|run (?:test|test:unit|test:integration|lint|typecheck|build|smoke))|cargo test(?: --offline)?|go test \.\/\.\.\.|dotnet test(?: --no-restore)?)$/
export function conferirInicio(p,origem){
  const tarefas=validar(p)
  ok(p.base===origem.branch&&tarefas.length===p.tarefas.length,'Plano parcial ou base divergente. Confira o plano antes de iniciar.')
  const comandos=[...p.suite,p.smoke,...tarefas.flatMap(t=>[t.redGreen,...t.provas.map(v=>v.comando)])]
  ok(!p.preparar.length&&!p.prevoo?.length&&!p.verificacao&&comandos.every(a=>
    a.every(x=>!/\s/.test(x)&&!x.startsWith('/')&&!x.includes('../')&&x!=='..')&&direto.test(a.join(' '))&&
    !(a[0]==='node'&&a.length===3&&(!/\.[cm]?[jt]s$/.test(a[2])||a[2].startsWith('-')))),'O plano inclui preparo ou comandos que exigem conferência. Revise implementation-slices.md e plano.json antes de iniciar manualmente.')
  ok(tarefas.every(t=>t.redGreen.includes(t.teste)),'O teste de regressão precisa estar explícito nos argumentos do comando.')
  ok(tarefas.every(t=>[t.teste,...t.arquivos].every(x=>x.toLowerCase()!==origem.fonte.toLowerCase()&&!/^(?:docs\/)?(?:spec|prd|respostas-grill-me|implementation(?:-slices)?)\.md$/i.test(x))),'O plano tentaria alterar a SPEC ou o plano de implementação.')
}
function requiresReview(plan,origin){
  try{conferirInicio(plan,origin);return false}catch{return true}
}
async function fatiar(c,spec,branch,registro,report){
  const prompt=planejar(spec,branch)+'\nPrefira testes locais diretos do projeto e reprodutíveis, sem instalar dependências quando possível. Preserve a SPEC. Inclua todas as fatias. Não use comandos de publicação. Prefira node --test caminho.test.mjs, python -m pytest caminho.py ou testes equivalentes do projeto. Inclua o caminho exato do novo teste em redGreen. As provas podem executar o mesmo teste com trechos literais de sucesso. Se o projeto realmente precisar de outros comandos, inclua-os no plano para conferência.'
  return consulta(c,'SLICES',prompt+'\nIndícios locais, confirme antes de usar. '+describeContext(report),plano,registro)
}
export async function produzir(inicio,emitir,{planejador=fatiar,documento,iniciar=executar,cwd=process.cwd(),cancelado=()=>false,soPlano=false}={}){
  const c=contexto(cwd,inicio.id)
  c.privacyRevision=inicio.privacyRevision
  return exclusivo(c,async marcas=>{
    let expected=inicio.planVersion
    const confirmar=()=>{
      const atual=entrada(c.r,marcas)
      ok(!cancelado()&&atual&&atual.planVersion===expected&&JSON.stringify(atual.origem)===JSON.stringify(inicio.origem)&&
        ref(c.r,'refs/heads/'+inicio.origem.branch)===inicio.origem.head&&!exists(c.estado),
        'A entrada, a reserva ou a base mudou. O Doctor preservou o trabalho e cancelou a partida.')
      return atual
    }
    const novo=confirmar(),{origem,existente}=novo
    if(!existente){
      c.studio=forPlan(c,inicio.studioTicket)
      criarRaiz(c)
      confirmar()
      const {spec,extras,registro}=await documentos(c,novo,emitir,documento,confirmar)
      emitir('PLANEJAR','Gerando fatias da SPEC em modo de leitura.')
      assertSafeDocument(spec)
      const fontes=recomendar(c.r),preparacao=inspectProject(c.r,fontes,spec)
      const plano={...await planejador(c,spec,origem.branch,registro,preparacao),antecipar:true}
      delete plano.studio
      if(c.studio)plano.studio=c.studio
      ok(plano?.tarefas?.length,'O planejador não encontrou um fluxo verificável. Confira os critérios de aceite e como rodar os testes na SPEC.')
      validar(plano)
      confirmar()
      extras['contexto.json']=JSON.stringify({fontes,preparacao,etapas:registro},null,2)+'\n'
      useNext(c,inicio.studioTicket,()=>salvarNovo(c,plano,spec,origem,extras))
    }
    const receipt=str(local(c.dir,'origem.json')),meta=JSON.parse(receipt)
    if(!existente)expected=hash(receipt)
    ok(hash(receipt)===expected,'O plano mudou. Confira os cartões novamente.')
    const content=str(local(c.dir,'plano.json'))
    ok(meta.fonte===origem.fonte&&meta.digest===origem.digest&&meta.branch===origem.branch&&meta.head===origem.head&&
      meta.tipo===origem.tipo&&meta.arquivos&&['spec.md','implementation-slices.md','dependencias.json','contexto.json'].every(n=>meta.arquivos[n])&&
      Object.entries(meta.arquivos).every(([n,h])=>/^(?:spec|PRD|respostas-grill-me|implementation-slices)\.md$|^(?:contexto|dependencias)\.json$|^operacao\/(?:contexto|harness)\.md$/.test(n)&&hash(str(local(c.dir,n)))===h)&&
      meta.plano===hash(content)&&meta.md===hash(str(local(c.dir,'implementation.md'))),
      'Plano, SPEC ou base divergem do material gerado. Nada foi sobrescrito.')
    const p=JSON.parse(content)
    const etapa=json(local(c.dir,'contexto.json')).etapas?.find(x=>x.fase==='SLICES')
    const planningMethod=planningMethodOf(etapa)
    const metodo=planningMethod==='requested'?'to-tickets solicitado. ':planningMethod==='internal'?'Planejamento interno. ':''
    const tarefas=validar(p)
    emitir('PLANO',metodo+tarefas.length+(tarefas.length===1?' fatia':' fatias')+' em .factory/sprint-'+c.id+'/implementation-slices.md.')
    if(soPlano){
      const scopedGuides=inspectTaskGuides(c.r,tarefas)
      confirmar()
      return {tarefas,planningMethod,scopedGuides,ondas:planGroups(p),planVersion:expected,manualReview:requiresReview(p,origem)}
    }
    conferirInicio(p,origem)
    confirmar()
    emitir('EXECUTAR','Plano conferido. Iniciando a implementação em branches locais.')
    return iniciar(c,{repo:null,retomar:false})
  })
}
