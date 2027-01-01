import fs from 'node:fs'
import {join, resolve, dirname, relative, sep, isAbsolute, basename} from 'node:path'
import {homedir} from 'node:os'
import {createHash, randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
const win = process.platform === 'win32'
const hash = data => createHash('sha256').update(data).digest('hex')
const encode = data => JSON.stringify(data,null,2)+'\n'
const now = () => new Date().toISOString()
const exists = p => !!fs.lstatSync(p,{throwIfNoEntry:false})
const mkdir = p => fs.mkdirSync(p,{recursive:true,mode:0o700})
const abs = p => fs.realpathSync.native(p)
const same = (a,b) => relative(a,b)===''
const fail = msg => { throw Error(msg) }
function requireThat(ok,msg) { if (!ok) fail(msg) }
function inside(dir,p) {
  const rel=relative(dir,p)
  return !isAbsolute(rel) && rel!=='..' && !rel.startsWith('..'+sep)
}
function normal(p) {
  const stat=fs.lstatSync(p)
  requireThat(stat.isFile() && !stat.isSymbolicLink(), 'Arquivo irregular ou redirecionado em '+p)
  return p
}
const read = p => fs.readFileSync(normal(p))
const str = p => read(p).toString('utf8').replace(/^\uFEFF/,'')
const json = p => JSON.parse(str(p))
const fileId = p => hash(read(p))
function newFile(p,bytes) {
  fs.writeFileSync(p,bytes,{mode:0o600,flag:'wx',flush:true})
}
function installFile(p,bytes) {
  if (!exists(p)) newFile(p,bytes)
  requireThat(fileId(p)===hash(bytes),'Arquivo diferente preservado em '+p+'. Confira a instalação existente.')
}
function local(base,path) {
  requireThat(typeof path==='string'&&path.length>0&&!isAbsolute(path),'Esperado caminho relativo ao projeto.')
  const p = resolve(base,path)
  requireThat(inside(base,p),'Caminho fora do projeto.')
  let item=base
  for(const part of relative(base,p).split(sep).filter(Boolean)) {
    item=join(item,part)
    const s=fs.lstatSync(item,{throwIfNoEntry:false})
    if(!s) break
    requireThat(!s.isSymbolicLink(),'Caminho redirecionado em '+item)
  }
  return p
}
function gitBytes(cwd,...args) {
  const cmd=spawnSync('git',['--no-optional-locks','-c','core.fsmonitor=false',...args],
    {cwd,timeout:60000,maxBuffer:32*1024*1024,windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})
  requireThat(cmd.status===0,'Falhou git '+args[0]+' em '+cwd+'. Confira o checkout.')
  return cmd.stdout
}
const git=(cwd,...args)=>gitBytes(cwd,...args).toString('utf8').trimEnd()
const gitCommon = dir => abs(git(dir,'rev-parse','--path-format=absolute','--git-common-dir'))
// Query the paths together, never across turns. Newlines in Unix path names
// require the original separate reads because rev-parse has no NUL delimiter.
function gitPaths(cwd,includeDir=false) {
  const args=['rev-parse','--path-format=absolute','--show-toplevel','--git-common-dir']
  if(includeDir)args.push('--absolute-git-dir')
  const paths=git(cwd,...args).split(/\r?\n/)
  if(paths.length===(includeDir?3:2))return paths.map(abs)
  const root=abs(git(cwd,'rev-parse','--show-toplevel'))
  return [root,gitCommon(root),includeDir?abs(git(cwd,'rev-parse','--absolute-git-dir')):undefined]
}
// The first run can precede creation of the profile. Resolve existing parents
// without creating directories in a read-only diagnostic or ignoring broken links.
function profileHome() {
  const root=resolve(homedir())
  let parent=root
  while(!exists(parent)&&dirname(parent)!==parent)parent=dirname(parent)
  return join(abs(parent),relative(parent,root),'.agentic-factory')
}
function environment(cwd=process.cwd()) {
  requireThat(Number(process.versions.node.split('.')[0])>=24,'Use Node.js 24 ou superior.')
  const [root,common]=gitPaths(cwd)
  const id=hash(win?common.toLowerCase():common).slice(0,24)
  // Use the same canonical home as Doctor, including Windows short profile paths.
  const home=profileHome()
  const dir=join(home,'projects',id)
  requireThat(!inside(root,home),'O diretório de instalação precisa ficar fora do repositório.')
  return {root,common,dir,profile:join(dir,'project.json'),mutex:join(common,'agentic-factory.lock')}
}
function checkTree(ctx,path,expectedBranch) {
  const wt=abs(path)
  const [root,common,gd]=gitPaths(wt,true)
  requireThat(same(root,wt)&&same(common,ctx.common),
    'Worktree divergente ou vinculado a outro clone.')
  const branch=git(wt,'branch','--show-current')
  requireThat(!expectedBranch || branch===expectedBranch,'Branch diferente da tarefa. Confira o worktree.')
  for (const name of ['index.lock','MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-merge','rebase-apply']) {
    requireThat(!exists(join(gd,name)), 'Operação Git pendente em '+name)
  }
  const head=git(wt,'rev-parse','--verify','HEAD')
  return {wt,branch,head}
}
// Inclui conteúdo de arquivos já alterados. A contagem sozinha não detecta
// outra escrita sobre o mesmo arquivo. Nenhum diff é copiado para o recibo.
function fingerprint(t) {
  const gitStatus=gitBytes(t.wt,'status','--porcelain=v1','--no-renames','-z','--untracked-files=all')
  const files=gitStatus.toString('utf8').split('\0').filter(Boolean)
  const h=createHash('sha256').update(gitStatus)
  h.update(gitBytes(t.wt,'ls-files','--stage','-z'))
  for (const row of files) {
    requireThat(!/^(DD|AU|UD|UA|DU|AA|UU)/.test(row),'Conflito Git pendente.')
    const p=local(t.wt,row.slice(3))
    if (exists(p)) {
      const stat=fs.lstatSync(p)
      requireThat(stat.isFile(),'Alteração especial exige inspeção manual em '+p)
      const fd=fs.openSync(p,'r')
      try {
        const data=Buffer.allocUnsafe(65536),f=createHash('sha256')
        let n
        while((n=fs.readSync(fd,data,0,data.length,null))>0)f.update(data.subarray(0,n))
        h.update(f.digest())
      } finally { fs.closeSync(fd) }
    } else h.update('missing')
  }
  return {changes:files.length,modified:files.filter(row=>/^( M|M |MM) /.test(row)).length,digest:h.digest('hex')}
}

export { win, hash, encode, now, exists, mkdir, abs, same, inside, fail, requireThat, normal, read, str, json, fileId, newFile, installFile, local, gitBytes, git, gitCommon, environment, checkTree, fingerprint }
