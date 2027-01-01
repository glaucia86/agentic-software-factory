import {childEnvironment} from './privacy.mjs'
import fs from 'node:fs'
import {regressao} from './regressao.mjs'
import {join,dirname} from 'node:path'
import {randomUUID} from 'node:crypto'
import {stripVTControlCharacters} from 'node:util'
import {ok,hash,processo,git,ref,sha,checarArquivo,estadoGit,risco,texto,agora} from './base.mjs'
export const env=()=>childEnvironment('checks')
export function argv(a){
  if(process.platform!=='win32'||a[0]!=='npm')return a
  const prefix=dirname(process.execPath)
  const js=join(prefix,'node_modules','npm','bin','npm-cli.js')
  ok(fs.existsSync(js),'npm-cli.js não localizado junto ao Node. Indique o comando Node direto.')
  return [process.execPath,js,...a.slice(1)]
}
// Mensagens finais de limpeza, como fechamento do zipfs, podem mascarar a falha.
export function diagnosticar(output){
  const linhas=output.split(/\r?\n/)
  const extrair=regex=>linhas.filter(l=>regex.test(l)).slice(0,6).map(l=>texto(l.replace(/[\w.-]+@[\w.-]+/g,'[email]').replace(/\b\d{6}\b/g,'[omitido]').replace(/([a-z]:[\\/]Users[\\/]|\/home\/)[^\\/ ]+/gi,'$1[usuario]'),220))
  const causas=extrair(/^\s*Caused by:/i),secundarias=extrair(/^\s*Suppressed:/i)
  const erros=extrair(/^\s*(?:Exception in thread|e: |error: |fatal: |Execution failed for task|[a-zA-Z.]+(?:Exception|Error):)/i)
  const zipfs=/zipfs|ZipFileSystem/i.test(output)
  const errosJava=extrair(/\.java:\d+:\s*(?:error|erro):/i)
  const acessoNegado=zipfs&&/java\.nio\.file\.AccessDeniedException\b/.test(output)
  const raiz=[...causas,...erros].filter(x=>!/zipfs|ZipFileSystem|closing|close\(/i.test(x)).at(0)
  return {causas,secundarias,erros,errosJava,acessoNegado,zipfs,inconclusivo:zipfs&&!raiz,assinatura:raiz||''}
}
function tapSuite(lines,index){
  if(lines[index+1]?.trim()!=='---')return false
  for(let i=index+2;i<lines.length;i++){
    const field=lines[i].trim()
    if(field==='...')break
    if(field.startsWith('type: '))return field==="type: 'suite'"
  }
  return false
}
// In Node's built-in spec and TAP reporters a skipped test still prints its
// name and may have a custom reason instead of the word SKIP. Only use the
// runner's result lines and final counters when the suite has pending tests.
function nodeReport(stdout,expected,red){
  const output=stripVTControlCharacters(stdout).replace(/\r\n/g,'\n')
  const totals=output.match(/^(?:ℹ|#) tests \d+\n(?:ℹ|#) suites \d+\n(?:ℹ|#) pass (\d+)\n(?:ℹ|#) fail \d+\n(?:ℹ|#) cancelled \d+\n(?:ℹ|#) skipped (\d+)\n(?:ℹ|#) todo (\d+)$/m)
  if(!totals)return {}
  const mixed=Number(totals[2])+Number(totals[3])>0
  const lines=output.slice(0,totals.index).split('\n')
  const groups=new Set(),names=[]
  let matched=''
  for(const [i,raw] of lines.entries()){
    const line=raw.trim()
    if(line.startsWith('▶ '))groups.add(line.slice(2))
    const spec=line.match(/^([✔✖]) (.+) \([\d.]+ms\)$/)
    const tap=line.match(/^(ok|not ok) \d+ - (.+)$/)
    if(!spec&&!tap)continue
    if(tap&&(/\s+#\s*(?:skip|todo)\b/i.test(line)||tapSuite(lines,i)))continue
    const name=spec?spec[2]:tap[2].replaceAll('\\#','#')
    if(spec&&groups.has(name))continue
    const failed=spec?spec[1]==='✖':tap[1]==='not ok'
    if(!failed&&!/\.[cm]?[jt]sx?$/i.test(name)&&names.length<3)names.push(name)
    if(failed!==red||!expected)continue
    const index=name.indexOf(expected)
    // AC-2 must not match AC-20.
    if(index!==-1&&!(/\d$/.test(expected)&&/\d/.test(name[index+expected.length]||'')))matched=line
  }
  const missing=!red&&totals[1]==='0'?'Nenhum teste aprovado pelo Node.':
    mixed&&expected&&!matched?'SKIP/TODO · Falta um resultado executado para '+expected:''
  return {missing,matched,summary:names.join(' · ')}
}
export function prova(w,tipo,comando,esperado='',red=false){
  const ini=Date.now()
  const r=processo(w,argv(comando),['suite','preparar'].includes(tipo)?1800000:600000,undefined,env())
  const saida=r.out+'\n'+r.err
  const invalido=/MODULE_NOT_FOUND|ERR_MODULE_NOT_FOUND|SyntaxError|Cannot find (module|package)|command not found|not recognized as|EACCES|ECONNREFUSED|ENOSPC|no tests (found|ran)|no cached (version|resource)|not available for offline mode|ModuleNotFoundError|ImportError|ENOENT/i.test(saida)
  const detalhe=diagnosticar(saida)
  const falhaZip=detalhe.zipfs&&(detalhe.acessoNegado||r.code!==0||/ZipFileSystem\.close/.test(saida))
  const nenhum=/(?:^|\n)(?:[ℹ#]\s+)?tests 0\s*(?:\n|$)|Ran 0 tests? in |No tests (found|ran)/im.test(saida)
  const nodeTest=comando[0]==='node'&&comando.includes('--test')
  const report=nodeTest?nodeReport(r.out,esperado,red):{}
  const passou=!nenhum&&!falhaZip&&!report.missing&&(red?r.code!==0&&!invalido&&saida.includes(esperado):r.code===0&&(!esperado||r.out.includes(esperado)))
  const linha=report.missing||report.matched||esperado&&saida.split(/\r?\n/).find(l=>l.includes(esperado))
  const resumo=passou&&!red&&!esperado&&tipo==='smoke'&&nodeTest&&(report.summary||'Behavior not reported by the test runner · Comportamento não informado pelo executor de testes.')
  const reg={tipo,comando,quando:agora(),ms:Date.now()-ini,resultado:passou?'PASS':'FAIL',codigo:r.code,esperado,observado:texto(linha||resumo||saida.trim().split(/\r?\n/).slice(-3).join(' '),320),digest:hash(saida)}
  if(!passou){
    reg.diagnostico=detalhe
    const msg=nenhum?'Nenhum teste foi executado.':detalhe.acessoNegado?'Acesso negado com zipfs. Confira permissões e diagnósticos de compilação separadamente.':falhaZip?'Falha com zipfs. Verifique os registros e preserve a rodada.':red?(r.code===0?'O teste já passou na base. Verifique se o comportamento já está atendido.':invalido?'Falha de ambiente ou sintaxe no RED.':'Falha diferente da asserção esperada.'):'Resultado diferente do contrato.'
    const e=Error(tipo+' · '+msg+' '+reg.observado)
    e.prova=reg;const relevante=saida.split(/\r?\n/).find(x=>/AssertionError|Error:|Expected:|expected .*actual|^not ok|✖ /i.test(x))
    const causa=texto(detalhe.assinatura||relevante||reg.observado,300).replace(/\d+(?:\.\d+)?\s*ms/g,'<tempo>')
    e.causa=hash(JSON.stringify([tipo,comando,esperado,msg,causa]));e.infra=falhaZip||invalido||tipo==='preparar';throw e
  }
  return reg
}
function nomes(w,args){
  const r=processo(w,['git',...args])
  ok(r.code===0,'Não foi possível inspecionar o diff.')
  return r.out.split('\0').filter(Boolean)
}
export function arquivos(w){
  return [...new Set([...nomes(w,['diff','--no-renames','--name-only','-z','HEAD']),...nomes(w,['ls-files','--others','--exclude-standard','-z'])])].sort()
}
export function inventario(w){
  return hash(JSON.stringify([ref(w,'HEAD'),arquivos(w).map(x=>{
    const p=checarArquivo(w,x)
    if(!fs.existsSync(p))return [x,'excluído']
    ok(fs.statSync(p).size<5000000,'Arquivo grande demais para prova local. Divida a tarefa.')
    return [x,hash(fs.readFileSync(p))]
  })]))
}
export function confere(w,s,t,red){
  ok(git(w,'symbolic-ref','--quiet','--short','HEAD')===s.branch&&ref(w,'HEAD')===(s.sha||s.base),'A branch ou o HEAD da tarefa mudou.')
  const dif=arquivos(w)
  const extras=(s.regressoes??[]).map(r=>{
    const arquivo=regressao(t,r.rodada).teste
    ok(hash(fs.readFileSync(checarArquivo(w,arquivo)))===r.digest,'O teste de regressão foi alterado.')
    return arquivo
  })
  const permitidos=[t.teste,...extras,...(red?[]:t.arquivos)]
  for(const arquivo of dif){
    ok(permitidos.includes(arquivo),'Arquivo inesperado na tarefa. '+texto(arquivo))
    checarArquivo(w,arquivo)
  }
  const teste=checarArquivo(w,t.teste)
  ok(fs.existsSync(teste),'O arquivo de teste obrigatório não foi criado.')
  if(s.digestTeste)ok(hash(fs.readFileSync(teste))===s.digestTeste,'O teste do RED foi alterado.')
  return dif
}
// Git prints the offending source below each location. Only return locations
// to the author, and only for whitespace in editable production files.
function conferirIndice(w,t){
  const diff=processo(w,['git','diff','--cached','--no-color','--check'],60000,undefined,{...process.env,LC_ALL:'C'})
  if(diff.code===0)return
  const notes=diff.out.split(/\r?\n/).filter(line=>line&&!line.startsWith('+'))
  const locations=notes.map(line=>line.match(/^(.+):(\d+): trailing whitespace\.$/))
  if(diff.code===2&&!diff.err&&locations.length&&locations.every(m=>m&&t.arquivos.includes(m[1]))){
    const paths=[...new Set(locations.map(m=>m[1]))].sort()
    const lines=locations.slice(0,8).map(m=>m[1]+':'+m[2])
    const error=Error('git diff --check · Revise os espaços finais em '+texto(lines.join(', '),400)+'. Preserve o comportamento.')
    error.causa=hash(JSON.stringify(['git-trailing-whitespace',paths]))
    throw error
  }
  throw Error('git diff --check · '+texto(diff.err||notes.join(' '),430))
}
export function commit(w,s,t){
  const dif=confere(w,s,t,false)
  ok(dif.some(x=>t.arquivos.includes(x)),'Nenhuma mudança de produção para entregar.')
  git(w,'--literal-pathspecs','add','--',...dif)
  conferirIndice(w,t)
  // A retry can restore a previously staged file to HEAD. Never commit a
  // stale index entry which no longer matches the verified working tree.
  ok(processo(w,['git','diff','--quiet']).code===0,'O índice diverge dos arquivos verificados.')
  const tree=git(w,'write-tree')
  git(w,'commit','-m',t.id+' · '+texto(t.titulo,100))
  const candidate=ref(w,'HEAD')
  ok(sha(candidate)&&git(w,'rev-parse',candidate+'^{tree}')===tree&&!estadoGit(w),'O conteúdo mudou ao criar o commit.')
  const lista=nomes(w,['diff','--no-renames','--numstat','-z',s.base,candidate]).map(r=>r.split('\t'))
  ok(lista.every(a=>[t.teste,...t.arquivos,...(s.regressoes??[]).map(r=>regressao(t,r.rodada).teste)].includes(a[2])),'O commit excedeu o escopo.')
  s.risco=risco(t.risco,lista)
  s.diff=lista;s.sha=candidate;s.arvore=tree
}
export function reversao(w,s){
  const dir=fs.realpathSync(git(w,'rev-parse','--absolute-git-dir'))
  const indice=join(dir,'retorno-'+randomUUID())
  const ambiente={...process.env,GIT_INDEX_FILE:indice}
  function op(args,entrada){
    const r=processo(w,['git',...args],60000,entrada,ambiente)
    ok(r.code===0,'Prova de reversão falhou. '+texto(r.err))
    return r.out
  }
  try{
    op(['read-tree',s.sha])
    const patch=op(['diff','--no-ext-diff','--no-textconv','--binary','--full-index','--no-renames',s.base,s.sha])
    op(['apply','--cached','--reverse','--whitespace=nowarn','-'],patch)
    const restaurada=op(['write-tree']).trim()
    ok(restaurada===git(w,'rev-parse',s.base+'^{tree}'),'A árvore original não foi restaurada.')
    return {tipo:'reversao-git',resultado:'PASS',observado:restaurada,digest:hash(patch),quando:agora()}
  }finally{if(fs.existsSync(indice))fs.unlinkSync(indice)}
}
export function congelado(w,s,t){
  ok(s.sha&&ref(w,'HEAD')===s.sha&&git(w,'rev-parse',s.sha+'^{tree}')===s.arvore&&!confere(w,s,t,false).length,'Candidato alterado. Revise outra vez.')
}
export function aprovacoes(s,papeis){
 const lista=Object.keys(papeis).map(k=>s.revisoes?.[k])
 return lista.every(x=>x?.resultado==='APROVADO'&&x.nota===5&&x.sha===s.sha&&x.base===s.base&&Array.isArray(x.bloqueios)&&!x.bloqueios.length&&x.thread&&x.thread!==s.autor&&!s.autores?.includes(x.thread))&&new Set(lista.map(x=>x.thread)).size===4
}
export function verificarPortas(w,s,t,p,papeis){
  congelado(w,s,t)
  ok(aprovacoes(s,papeis),'Faltam quatro pareceres independentes para a versão atual.')
  const bons=s.provas.filter(r=>r.resultado==='PASS'&&r.sha===s.sha&&r.base===s.base)
  if(p.antecipar)ok(s.antecipadas?.at(-1)?.resultado==='PASS'&&s.antecipadas.at(-1).rodada===s.rodada&&
    s.antecipadas.at(-1).origem===git(w,'rev-parse',s.sha+'^'),'A verificação antecipada não corresponde a esta versão.')
  for(const r of s.regressoes??[]){
    const q=regressao(t,r.rodada)
    const tem=(fim,pred)=>bons.some(x=>x.tipo==='regressao-'+r.rodada+'-'+fim&&x.teste===r.digest&&
      JSON.stringify(x.comando)===JSON.stringify(q.redGreen)&&pred(x))
    ok(tem('red',x=>x.codigo!==0&&x.origem===r.origem&&x.esperado===q.falha)&&tem('green',x=>x.codigo===0),'Regressão sem contraprova ou sem sucesso na candidata.')
  }
  ok(bons.some(x=>x.tipo==='RED'&&x.codigo!==0&&x.teste===s.digestTeste&&x.esperado===t.falha&&JSON.stringify(x.comando)===JSON.stringify(t.redGreen))&&
    bons.some(x=>x.tipo==='GREEN'&&x.codigo===0&&JSON.stringify(x.comando)===JSON.stringify(t.redGreen)),'RED e GREEN devem usar o mesmo teste congelado.')
  ok(['RED','GREEN','reversao-git'].every(k=>bons.some(r=>r.tipo===k))&&bons.filter(r=>r.tipo==='suite').length===p.suite.length&&t.provas.every((x,i)=>bons.some(r=>r.tipo==='criterio-'+(i+1)&&r.criterio===x.criterio)),'Faltam provas desta versão.')
  if(p.verificacao)ok(s.jornada?.resultado==='PASS'&&s.jornada.sha===s.sha&&s.jornada.base===s.base&&['iniciar','prontidao','encerrar'].every(k=>bons.some(r=>r.tipo===k&&JSON.stringify(r.comando)===JSON.stringify(p.verificacao[k]))),'Verificação incompleta nesta base.')
  ok(s.risco&&s.arvore&&t.reversao,'Falta risco ou plano de reversão.')
}

