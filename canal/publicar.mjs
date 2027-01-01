// A publicação de uma nova versão exige ação explícita do editor no clone da Factory.
import fs from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { createPrivateKey } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { preparar } from './preparar.mjs'
import { evidencia, notas } from './evidencia.mjs'
import github from './github.cjs'
import base from '../motor/lib/iniciar.cjs'
import { assinar, verificar, lerCanal, arquivo } from '../motor/lib/distribuicao/canal.mjs'
import { local, abs } from '../motor/lib/perfil-io.mjs'

const raiz = resolve(import.meta.dirname,'..')
function exigir(condicao,msg) { if(!condicao) throw Error(msg) }
const git = (...args) => execFileSync('git',['--no-optional-locks',...args],{cwd:raiz,encoding:'utf8'}).trim()
export function conferirDestino(versao,sha,gh) {
  const {versao:anterior} = github.metadados(gh)
  exigir(base.comparar(versao,anterior)>0,'O canal já recebeu esta versão ou uma mais recente.')
  const remoto = JSON.parse(github.api(gh,'/commits/main'))
  exigir(/^[0-9a-f]{40}$/.test(sha) && remoto.sha === sha,'O commit precisa ser o mesmo da main da Factory.')
  const tags = JSON.parse(github.api(gh,'/git/matching-refs/tags/v'+versao))
  exigir(Array.isArray(tags) && !tags.some(t=>t.ref==='refs/tags/v'+versao),'Tag já existente. Confira a release anterior.')
}
function publicar(esperada) {
  exigir(esperada,'Indique a versão explicitamente.')
  const checarGit = () => {
    exigir(git('branch','--show-current')==='main' && !git('status','--porcelain','--untracked-files=all'),
      'Use a main do repositório da Factory, com a árvore limpa.')
    return git('rev-parse','HEAD')
  }
  const sha = checarGit()
  const versao = preparar({conferir:true})
  exigir(versao === esperada,'Versão solicitada diferente dos manifestos.')
  const gh = github.executar
  conferirDestino(versao,sha,gh)
  const texto = fs.readFileSync(join(raiz,'docs','release-notes','v'+versao+'.md'),'utf8')
  const corpo = notas(texto,evidencia(gh,sha))
  const priv=local(abs(homedir()),'.agentic-factory')
  const chave=createPrivateKey(base.ler(local(priv,'editor'),'assinatura.pem'))
  const canal=lerCanal(local(priv,'app'))
  const dados=assinar(join(raiz,'motor'),chave)
  exigir(verificar(dados,canal.publica).v===versao,'Chave ou versão divergente.')
  const temp=fs.mkdtempSync(join(tmpdir(),'factory-release-'))
  try {
    const p=join(temp,arquivo)
    fs.writeFileSync(p,dados,{flag:'wx',mode:0o600,flush:true})
    exigir(checarGit()===sha,'A revisão local mudou.')
    conferirDestino(versao,sha,gh)
    const resposta=gh(['release','create','v'+versao,p,'--repo','github.com/'+github.repo,
      '--target',sha,'--latest','--title','Agentic Software Factory v'+versao,
      '--notes',corpo],
      1024*1024,120000)
    console.log(resposta.toString('utf8').trim())
    const saida=JSON.parse(github.api(gh,'/releases/tags/v'+versao))
    const artefato=saida.assets?.find(x=>x.name===arquivo)
    const ref=JSON.parse(github.api(gh,'/git/ref/tags/v'+versao)).object
    const commit=ref.type==='tag' ? JSON.parse(github.api(gh,'/git/tags/'+ref.sha)).object : ref
    exigir(commit.type === 'commit' && commit.sha === sha && github.metadados(gh).release.id === saida.id &&
      artefato?.state==='uploaded' && artefato.size===dados.length &&
      artefato.digest==='sha256:'+base.hash(dados) && !saida.draft && !saida.prerelease,
      'A release precisa de conferência manual.')
    console.log('Anexo publicado · '+arquivo+' · SHA-256 '+base.hash(dados))
  } finally { fs.rmSync(temp,{recursive:true,force:true}) }
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  try { publicar(process.argv[2]) } catch(e) {
    console.error('Publicação interrompida · '+e.message+' Confira as releases antes de repetir.')
    process.exitCode=1
  }
}
