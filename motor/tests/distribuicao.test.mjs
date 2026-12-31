import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {instalar} from '../lib/instalar.mjs'
import base from '../lib/iniciar.cjs'
const fonte=fileURLToPath(new URL('..',import.meta.url))
function escrever(p,valor){
  fs.mkdirSync(dirname(p),{recursive:true})
  fs.writeFileSync(p,typeof valor==='string'?valor:JSON.stringify(valor))
}
function ambiente(t) {
  const home=fs.mkdtempSync(join(tmpdir(),'teste de atualização ç '))
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
  const desktop=join(home,'Área de Trabalho'),priv=join(home,'.agentic-factory'),app=join(priv,'app')
  const perfil=join(priv,'projects','externo','project.json')
  const projeto=join(home,'produto'),estado=join(projeto,'.factory','estado.json')
  fs.mkdirSync(desktop)
  escrever(perfil,'perfil inicial')
  escrever(estado,'tarefa em curso')
  const ler=p=>fs.readFileSync(p,'utf8')
  const rodar=(...args)=>spawnSync(process.execPath,[join(app,'iniciar.cjs'),...args],
    {env:{...process.env,HOME:home,USERPROFILE:home},encoding:'utf8',cwd:projeto,timeout:15000,input:'\n'})
  const pacote=(v,extra='')=>{
    const dir=join(home,'motor '+v)
    escrever(join(dir,'package.json'),{version:v,type:'module'})
    escrever(join(dir,'fabrica.mjs'),extra+'\nconsole.log('+JSON.stringify(v)+')')
    fs.mkdirSync(join(dir,'lib'),{recursive:true})
    for(const f of ['iniciar.cjs','instalar.mjs','perfil-io.mjs','distribuicao']){
      const src=join(fonte,'lib',f)
      if(fs.existsSync(src))fs.cpSync(src,join(dir,'lib',f),{recursive:true})
    }
    escrever(join(dir,'lib/doctor/assistente.mjs'),'export function assistente(){}')
    escrever(join(dir,'lib/dashboard.mjs'),'export const versao=1')
    const arquivos={}
    for(const n of fs.readdirSync(dir,{recursive:true})){
      if(fs.statSync(join(dir,n)).isFile())arquivos[n.replaceAll('\\','/')]=base.hash(fs.readFileSync(join(dir,n)))
    }
    escrever(join(dir,'arquivos.json'),{formato:1,versao:v,arquivos})
    return dir
  }
  const confere=()=>{
    assert.equal(ler(perfil),'perfil inicial')
    assert.equal(ler(estado),'tarefa em curso')
    assert.deepEqual(fs.readdirSync(projeto),['.factory'])
  }
  return {home,app,desktop,rodar,pacote,confere,ler,priv}
}

test('Instalação única · ao faltar o manifesto do motor, reabre com a última instalação íntegra e guarda a versão danificada',t=>{
  const {home,app,desktop,rodar,pacote,confere,ler}=ambiente(t)
  const primeira=instalar(pacote('0.4.0'),home,desktop)
  const segunda=instalar(pacote('0.4.1'),home,desktop)
  fs.renameSync(join(dirname(segunda.iniciar),'arquivos.json'),join(dirname(segunda.iniciar),'interrompido'))
  const r=rodar()
  assert.equal(r.status,0,r.stderr)
  assert.match(r.stdout,/0\.4\.0/)
  assert.equal(base.selecionar(app),primeira.iniciar)
  assert.match(ler(segunda.iniciar),/0\.4\.1/)
  assert.ok(fs.existsSync(join(app,'Atualizacoes.cmd')))
  confere()
})

function editor(amb,dir) {
  const p=spawnSync(process.execPath,[join(fonte,'lib/distribuicao/publicar.mjs'),dir],
    {cwd:amb.home,env:{...process.env,HOME:amb.home,USERPROFILE:amb.home},encoding:'utf8'})
  assert.equal(p.status,0,p.stderr)
  return join(amb.priv,'receber','factory-release.json')
}
test('Abertura · instala release assinada da pasta, sem reexecutar trabalho, e o rollback não reinstala o mesmo pacote',t=>{
  const a=ambiente(t)
  const x=instalar(a.pacote('0.4.0'),a.home,a.desktop)
  const atalho=a.ler(x.caminho)
  editor(a,a.pacote('0.4.12'))
  const r=a.rodar()
  assert.equal(r.status,0,r.stderr)
  assert.match(r.stdout,/0\.4\.12\s*$/)
  assert.equal(a.ler(x.caminho),atalho)
  assert.match(a.ler(x.iniciar),/0\.4\.0/)
  assert.equal(a.rodar('--voltar').status,0)
  assert.match(a.rodar().stdout,/0\.4\.0\s*$/)
  assert.match(a.rodar('--canal','status').stdout,/0\.4\.0/)
  a.confere()
})

test('Pacote adulterado, truncado, de outro editor ou com erro no autoteste não troca o aplicativo',t=>{
 const a=ambiente(t),outro=ambiente(t)
 const x=instalar(a.pacote('0.4.0'),a.home)
 instalar(outro.pacote('0.4.0'),outro.home)
 const path=editor(a,a.pacote('0.5.0'))
 const versao=JSON.parse(a.ler(path))
 const outra=outro.ler(editor(outro,outro.pacote('9.0.0')))
 for(const falha of ['{',outra,{...versao,dados:versao.dados.slice(4)}]){
   escrever(path,falha)
   const r=a.rodar()
   assert.equal(r.status,0,r.stderr)
   assert.match(r.stderr,/adiada/)
   assert.equal(base.selecionar(a.app),x.iniciar)
 }
 editor(a,a.pacote('0.6.0','throw new Error("Falha ao iniciar")'))
 assert.match(a.rodar().stdout,/0\.4\.0/)
 assert.equal(base.selecionar(a.app),x.iniciar)
 a.confere()
})
test('Troca de canal · uma chave indicada reconhece atualizações de outra instalação e respeita a desativação',t=>{
 const a=ambiente(t),outro=ambiente(t)
 instalar(a.pacote('0.4.2'),a.home)
 instalar(outro.pacote('0.4.0'),outro.home)
 const path=editor(outro,outro.pacote('0.4.10'))
 const pub=JSON.parse(outro.ler(join(outro.app,'canal.json'))).publica
 assert.notEqual(a.rodar('--canal','usar','http://invalido.test',pub).status,0)
 assert.equal(a.rodar('--canal','usar',dirname(path),pub).status,0)
 assert.equal(a.rodar('--canal','desativar').status,0)
 assert.match(a.rodar().stdout,/0\.4\.2/)
 assert.equal(a.rodar('--canal','ativar').status,0)
 assert.match(a.rodar('--offline').stdout,/0\.4\.2/)
 assert.match(a.rodar().stdout,/0\.4\.10/)
 editor(outro,outro.pacote('0.4.3'))
 assert.match(a.rodar().stdout,/0\.4\.10/)
 a.confere()
})
test('Primeira instalação · perda do manifesto usa cópia intacta sem recriar nada no projeto',t=>{
 const a=ambiente(t)
 const x=instalar(a.pacote('0.4.0'),a.home)
 fs.unlinkSync(join(dirname(x.iniciar),'arquivos.json'))
 const r=a.rodar()
 assert.equal(r.status,0,r.stderr)
 assert.match(r.stdout,/0\.4\.0/)
 assert.match(r.stderr,/cópia local/)
 a.confere()
})
test('A atualização precisa carregar o gerenciador antes de substituir a versão em uso',t=>{
 const a=ambiente(t)
 instalar(a.pacote('0.4.0'),a.home)
 const v=a.pacote('0.4.1'),m=JSON.parse(a.ler(join(v,'arquivos.json')))
 const falha='throw Error("componente incompleto")'
 escrever(join(v,'lib/distribuicao/cliente.mjs'),falha)
 m.arquivos['lib/distribuicao/cliente.mjs']=base.hash(falha)
 escrever(join(v,'arquivos.json'),m)
 editor(a,v)
 assert.match(a.rodar().stdout,/0\.4\.0/)
})
test('Dois atalhos simultâneos · um único apontamento, atalho estável e ativação sem tocar no processo antigo',async t=>{
 const a=ambiente(t)
 const {iniciar}=instalar(a.pacote('0.4.0'),a.home,a.desktop)
 const bytes=a.ler(iniciar)
 editor(a,a.pacote('0.4.1'))
 const {execFile}=await import('node:child_process')
 const {promisify}=await import('node:util')
 const abrir=()=>promisify(execFile)(process.execPath,[join(a.app,'iniciar.cjs'),'--verificar'],{
   env:{...process.env,HOME:a.home,USERPROFILE:a.home},cwd:a.home,timeout:20000})
 const resultados=await Promise.all([abrir(),abrir()])
 for(const r of resultados)assert.match(r.stdout,/Versão conferida · 0\.4\.1/)
 assert.equal(fs.readdirSync(join(a.app,'versoes')).length,2)
 assert.equal(a.ler(iniciar),bytes)
 assert.equal(JSON.parse(a.ler(join(a.app,'ativa.json'))).anterior.split('-')[0],'0.4.0')
 a.confere()
})
test('Falha na origem informa o que fazer sem reproduzir dados do pacote nem impedir a abertura',t=>{
 const a=ambiente(t)
 instalar(a.pacote('0.4.0'),a.home)
 const p=editor(a,a.pacote('0.4.1'))
 escrever(p,'{"dados":"texto-privado"}')
 const r=a.rodar()
 assert.equal(r.status,0)
 assert.match(r.stderr,/ASSINATURA/)
 assert.doesNotMatch(r.stderr,/texto-privado/)
 assert.match(r.stdout,/0\.4\.0/)
 const eventos=a.ler(join(a.app,'atualizacoes.jsonl')).trim().split('\n')
 assert.equal(JSON.parse(eventos.at(-1)).motivo,'ASSINATURA')
})
