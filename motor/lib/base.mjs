import {planningNotes} from './project-context.mjs'
import {kitAnterior as antigo, reservasAnteriores} from '../compat/v5.mjs'
export {antigo}
import fs from 'node:fs'
import {resolve,join,sep,dirname} from 'node:path'
import {spawnSync} from 'node:child_process'
import {randomUUID,createHash} from 'node:crypto'
import {stripVTControlCharacters} from 'node:util'
export const agora=()=>new Date().toISOString()
export const hash=x=>createHash('sha256').update(x).digest('hex')
export const ok=(teste,msg)=>{if(!teste)throw Error(msg)}
export const pausa=ms=>new Promise(r=>setTimeout(r,ms))
import {redact,assertSafeDocument,checkTextFields,childEnvironment} from './privacy.mjs'
export const texto=(s,n=400)=>redact(String(s??'')).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,n)
export const json=s=>JSON.parse(s.replace(/^\uFEFF/,''))
export const ler=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')
export const obj=p=>json(ler(p))
export const serial=o=>JSON.stringify(o,null,2)+'\n'
export function salvar(p,dados){
  fs.mkdirSync(dirname(p),{recursive:true})
  const tmp=p+'.'+randomUUID()+'.tmp'
  try{
    fs.writeFileSync(tmp,typeof dados==='string'?dados:serial(dados),{flag:'wx',mode:0o600,flush:true})
    fs.renameSync(tmp,p)
  }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
export function processo(cwd,argv,tempo=60000,input,env=process.env){
  if(argv[0]==='gh')env=childEnvironment('github',env)
  const r=spawnSync(argv[0],argv.slice(1),{cwd,env:{...env,GH_PROMPT_DISABLED:'1',GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0',GH_PAGER:'cat',NO_COLOR:'1'},timeout:tempo,maxBuffer:12*1024*1024,encoding:'utf8',windowsHide:true,killSignal:'SIGKILL',input})
  ok(!r.error&&Number.isInteger(r.status),'Falha ou prazo excedido em '+argv[0]+'. '+texto(r.error?.message,160))
  return {code:r.status,out:r.stdout||'',err:r.stderr||''}
}
export function run(cwd,argv,ms,input){
  const r=processo(cwd,argv,ms,input)
  ok(!r.code,argv.slice(0,2).join(' ')+' · '+texto(r.err||r.out,430))
  return r.out.trim()
}
export const git=(cwd,...args)=>run(cwd,['git',...args])
export const ref=(cwd,name)=>processo(cwd,['git','rev-parse','--verify','-q',name+'^{commit}']).out.trim()
export const sha=s=>/^[a-f0-9]{40,64}$/.test(s)
export const estadoGit=cwd=>git(cwd,'status','--porcelain=v1','--untracked-files=all')
export const root=cwd=>fs.realpathSync(git(cwd,'rev-parse','--show-toplevel'))
export function segDir(r,...partes){
  let p=r
  for(const k of partes){
    p=join(p,k)
    try{const st=fs.lstatSync(p);ok(st.isDirectory()&&!st.isSymbolicLink(),'Pasta redirecionada ou inválida em '+p)}
    catch(e){if(e.code!=='ENOENT')throw e}
  }
  return p
}
export function contexto(repo,id){
  ok(/^[a-z0-9][a-z0-9-]{0,30}$/.test(id||'')&&!/^(null|undefined)$/.test(id),'Use um ID de sprint como 07 ou piloto-1, em minúsculas.')
  const r=root(repo),common=fs.realpathSync(resolve(r,git(r,'rev-parse','--git-common-dir')))
  const dir=segDir(r,'.factory','sprint-'+id)
  const e=segDir(dir,'execucao')
  return {r,id,common,dir,e,plano:join(dir,'plano.json'),spec:join(dir,'spec.md'),estado:join(e,'estado.json'),log:join(e,'eventos.jsonl'),handoff:join(e,'HANDOFF-SESSION.md'),pausa:join(e,'PAUSAR'),lock:join(common,'fabrica-afk.lock'),destino:'sprint/'+id}
}
export function privado(c){
  ok(!git(c.r,'ls-files','--','.factory'),'Há arquivos rastreados em .factory. Preserve o conteúdo e verifique a configuração.')
  if(processo(c.r,['git','check-ignore','-q','--','.factory/']).code!==0){
    const dir=segDir(c.common,'info');fs.mkdirSync(dir,{recursive:true})
    const alvo=join(dir,'exclude')
    if(fs.existsSync(alvo))ok(fs.lstatSync(alvo).isFile(),'Exclusão Git redirecionada.')
    ok(!fs.existsSync(alvo)||!ler(alvo).split(/\r?\n/).includes('/.factory/'),'A configuração do Git impede a exclusão local de .factory. Confira as regras do projeto.')
    fs.appendFileSync(alvo,'\n/.factory/\n')
    git(c.r,'check-ignore','-q','--','.factory/')
  }
}
export function exclusivo(c,fn){
  const marcas=[join(c.common||dirname(c.lock),'agentic-factory.lock'),c.lock,...reservasAnteriores(c)]
  let manter=false
  const tomadas=[],conteudo=serial({pid:process.pid,id:c.id,inicio:agora(),dono:randomUUID()})
  return (async()=>{
    try{
      for(const p of marcas){
        try{fs.writeFileSync(p,conteudo,{flag:'wx',mode:0o600});tomadas.push(p)}
        catch{throw Error('Trava presente ou indisponível. Preserve o outro executor. '+p)}
      }
      return await fn(new Map(tomadas.map(p=>[p,conteudo])))
    }catch(e){manter=e.preservar;throw e}finally{if(!manter)for(const p of tomadas.reverse())if(fs.existsSync(p)&&ler(p)===conteudo)fs.unlinkSync(p)}
  })()
}
export const niveis=['baixo','medio','alto']
export function caminho(p){
  return typeof p==='string'&&p.length<195&&!p.startsWith('/')&&!p.endsWith('/')&&p.split('/').every(x=>/^[\p{L}\p{N}_@()+.\[\] -]+$/u.test(x)&&!/^[-. ]|[ .]$|^(?:node_modules|vendor|dist|build)$/i.test(x))&&!/\.pem$|credential|\.key$|keystore|\.pfx$/i.test(p)
}
const prefixoReservado=/^(feat|factory-local|sprint)\//i
function baseValida(branch){
  return typeof branch==='string'&&/^[a-z0-9][a-z0-9_./-]*$/i.test(branch)&&
    !branch.includes('..')&&!branch.includes('//')&&!prefixoReservado.test(branch)&&!/[./]$/.test(branch)
}
export function conferirBasePlanejamento(branch,language){
  if(baseValida(branch))return
  const en=language==='en',nome=texto(branch,240)||'HEAD',prefixo=prefixoReservado.exec(branch)?.[0]
  const motivo=en?
    'Cannot plan from branch “'+nome+'”. '+(prefixo?'Factory reserves the prefix '+prefixo+'.':'This name is not a valid plan base.'):
    'Não é possível planejar na branch “'+nome+'”. '+(prefixo?'A Factory reserva o prefixo '+prefixo+'.':'O nome é inválido para a base do plano.')
  const acao=en?
    'In an isolated clone, create a branch such as ensaio-local at the same commit. Copy any untracked planning documents and open Factory there. Your original branch stays unchanged.':
    'Em um clone isolado, crie uma branch como ensaio-local no mesmo commit. Copie os documentos de planejamento ainda não versionados e abra a Factory nesse clone. A branch original fica intacta.'
  throw Object.assign(Error(motivo+' '+acao),{codigo:'BASE_INCOMPATIVEL',motivo,acao,branch:nome})
}
export function validar(p){
  ok(p?.versao===1&&baseValida(p.base),'Defina versao 1 e uma base de origem válida, separada da integração.')
  ok(Array.isArray(p.tarefas)&&p.tarefas.length&&p.tarefas.length<=999,'Forneça de 1 a 999 tarefas.')
  const cmd=a=>Array.isArray(a)&&a.length>=2&&a.every(x=>typeof x==='string'&&x.length>0&&x.length<300&&!/[\r\n\0]/.test(x))&&['node','python','python3','py','npm','dotnet','cargo','go','ruby','java','javac','php'].includes(a[0])&&!a.includes('-e')&&!a.includes('--eval')&&!a.includes('-c')&&(a[0]!=='npm'||['test','run','ci'].includes(a[1]))
  const str=x=>typeof x==='string'&&x.trim().length>=2&&x.length<=1500
  const list=(x,f)=>Array.isArray(x)&&x.every(f)
  ok(p.antecipar===undefined||typeof p.antecipar==='boolean','antecipar precisa ser booleano.')
  ok(!p.antecipar||!p.verificacao,'Use apenas critérios locais sem inicializar serviços na antecipação.')
  ok(list(p.validacoesFinais??[],str),'Use descrições de validações reais para a entrega integrada.')
  ok(list(p.preparar,cmd)&&list(p.suite,cmd)&&p.suite.length>0&&cmd(p.smoke),'Revise comandos de preparação, suíte e smoke. Use vetores de argumentos.')
  ok([1,2].includes(p.tarefasParalelas??1),'Use uma ou duas tarefas simultâneas.')
  ok(p.exigirSkills===undefined||typeof p.exigirSkills==='boolean','exigirSkills precisa ser booleano.')
  if(p.verificacao!==undefined)ok(['iniciar','prontidao','encerrar'].every(x=>cmd(p.verificacao?.[x])),'Configure início, prontidão e encerramento da verificação.')
  const pre=p.prevoo??[]
  ok(list(pre,v=>v&&str(v.nome)&&cmd(v.verificar)&&(!v.preparar||
    cmd(v.preparar)&&Number.isInteger(v.quando)&&v.quando>=1&&v.quando<=125))&&
    new Set(pre.map(v=>v.nome)).size===pre.length,'Confira o pré-voo. A correção precisa de um código de saída específico.')
  ok(list(p.checks,str)&&list(p.responsaveis,x=>/^[A-Za-z0-9-]{1,39}$/.test(x)),'Confira checks e responsáveis.')
  ok([1,2,3,4].includes(p.paralelismo??3),'Use de 1 a 4 revisores simultâneos.')
  ok(!p.metodo||['merge','squash','rebase'].includes(p.metodo),'Método de merge inválido.')
  ok(!p.modeloRevisor||typeof p.modeloRevisor==='string','Modelo de revisão inválido.')
  const vistos=new Set()
  for(const [i,t] of p.tarefas.entries()){
    ok(t.id==='T'+String(i+1).padStart(2,'0')&&list(t.depende,d=>vistos.has(d))&&new Set(t.depende).size===t.depende.length,'Confira numeração e dependências de '+t.id+'. Use apenas antecessores.')
    vistos.add(t.id)
    ok(t.recursos===undefined||list(t.recursos,x=>typeof x==='string'&&x.trim().length>0&&x.length<180),'Recursos inválidos em '+t.id)
    ok(['titulo','quem','antes','depois','fora','reversao','referencia','falha'].every(k=>str(t[k]))&&niveis.includes(t.risco),'Pedido incompleto em '+t.id+'.')
    ok(caminho(t.teste)&&list(t.arquivos,caminho)&&t.arquivos.length&&!t.arquivos.includes(t.teste)&&![t.teste,...t.arquivos].some(a=>/^(?:factory\/|AGENTS\.md$|CLAUDE\.md$)/i.test(a)),'Indique um teste novo e os arquivos permitidos em '+t.id)
    if(p.antecipar)ok(cmd(t.redGreen)&&t.redGreen.filter(x=>x===t.teste).length===1,'Indique o caminho do teste como argumento separado em redGreen.')
    ok(cmd(t.redGreen)&&t.redGreen.join(' ').includes(t.teste)&&list(t.provas,x=>str(x.criterio)&&cmd(x.comando)&&str(x.esperado))&&t.provas.length,'RED/GREEN e provas observáveis são obrigatórias em '+t.id+'.')
  }
  const escopo=p.escopo
  const ids=p.tarefas.map(t=>t.id)
  let sel
  if(escopo==='TODOS_EM_SERIE'||escopo==='TODOS')sel=ids
  else if(escopo==='SEQUENCIAIS'){
    const cadeia=new Set(p.tarefas.flatMap(t=>t.depende.length?[t.id,...t.depende]:[]))
    sel=ids.filter(x=>cadeia.has(x))
  }else{
    ok(list(escopo,x=>vistos.has(x)),'Escopo inválido.')
    sel=ids.filter(x=>escopo.includes(x))
  }
  ok(sel.length,'Seleção vazia. Para um item independente, selecione TODOS_EM_SERIE ou os IDs no plano.')
  const tarefas=p.tarefas.filter(t=>sel.includes(t.id))
  for(const t of tarefas)ok(t.depende.every(d=>sel.includes(d)),'Pré-requisito fora do escopo em '+t.id)
  return tarefas
}
export function risco(base,rows){
  let n=0,alto=false,visual=true
  for(const [add,del,arq] of rows){
    if(!Number.isInteger(+add)||!Number.isInteger(+del))alto=true
    n+=Number(add)+Number(del)
    if(/auth|login|senha|passw|(^|[_.\/-])pin([_.\/-]|$)|payment|billing|migrat|secret|privac|personal|security|permiss|storage|keystore|\.sql|data(base)?\/|\.github|\.factory|\.env|deploy|lock\.json|package\.json|ci\/|children|childsafe/i.test(arq)||(+del&&/test|spec/i.test(arq)))alto=true
    if(!/\.(css|md|txt)$/i.test(arq)&&!/(?:^|\/)(?:tests?|__tests__|specs?)\/|\.(?:spec|test)\.[^/]+$/i.test(arq))visual=false
  }
  return niveis[Math.max(niveis.indexOf(base),alto||n>400||!rows.length?2:visual?0:1)]
}
export const caminhoWT=(c,t)=>segDir(c.r,'.factory','wt','s'+c.id+'-'+t.id.toLowerCase())
export function checarArquivo(w,p){
  ok(caminho(p),'Arquivo fora do escopo.')
  const f=resolve(w,p)
  ok(f.startsWith(w+sep),'Caminho fora do worktree.')
  if(fs.existsSync(f))ok(fs.lstatSync(f).isFile()&&fs.realpathSync(f)===f,'Arquivo redirecionado ou especial em '+p)
  return f
}
import {implementation,materiais} from './implementacao.mjs'
import {linhas as ondasDoPlano} from './paralelo.mjs'
export function salvarNovo(c,p,spec,origem,extras={}){
  assertSafeDocument(spec);checkTextFields(p)
  ok(!fs.existsSync(c.dir),'Sprint já existe. Nenhum arquivo sobrescrito.')
  const tarefas=validar(p),md=implementation(p,c.id,tarefas,ondasDoPlano(p))
  privado(c)
  const temp=join(c.r,'.factory','.nova-'+randomUUID())
  salvar(join(temp,'plano.json'),p)
  const relacoes={ondas:ondasDoPlano(p),tarefas:tarefas.map(({id,depende,risco,recursos,arquivos,teste})=>({id,depende,risco,recursos,arquivos,teste}))}
  const arquivos={}
  const report=extras['contexto.json']&&json(extras['contexto.json']).preparacao
  const notes=report?planningNotes(report,tarefas):{}
  for(const [n,v] of Object.entries({...extras,...notes,'spec.md':spec,'implementation-slices.md':md,'dependencias.json':serial(relacoes)})){
    ok(['spec.md','respostas-grill-me.md','respostas-grill-me-tech.md','aprovacoes.json','PRD.md','contexto.json','dependencias.json','implementation-slices.md','operacao/contexto.md','operacao/harness.md'].includes(n),'Documento de planejamento inesperado.')
    salvar(join(temp,n),v);arquivos[n]=hash(v)
  }
  const sources={prd:extras['PRD.md'],spec,interview:Object.hasOwn(extras,'respostas-grill-me.md')}
  for(const [nome,conteudo] of Object.entries(materiais(p,c.id,tarefas,relacoes.ondas,sources)))salvar(join(temp,nome),conteudo)
  salvar(join(temp,'implementation.md'),md)
  if(origem)salvar(join(temp,'origem.json'),{...origem,arquivos,plano:hash(serial(p)),md:hash(md)})
  salvar(join(temp,'execucao','LEIA-ME.txt'),'Estado privado desta sprint. Use o comando painel para observar.\n')
  fs.renameSync(temp,c.dir)
}

