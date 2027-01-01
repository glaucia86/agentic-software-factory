import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createPrivateKey, generateKeyPairSync } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { instalarCanal } from '../canal/instalar.mjs'
import github from '../canal/github.cjs'
import base from '../motor/lib/iniciar.cjs'
import { assinar, lerCanal, arquivo } from '../motor/lib/distribuicao/canal.mjs'
import { instalar } from '../motor/lib/instalar.mjs'

const fonte = join(import.meta.dirname, '..', 'motor')
const repo = 'glaucia86/agentic-software-factory'
const bytes = p => fs.readFileSync(p)
const json = obj => Buffer.from(JSON.stringify(obj))
const versao = JSON.parse(bytes(join(fonte, 'package.json'))).version
const proxima = versao.replace(/\d+$/, n => String(Number(n) + 1))

function ambiente(t) {
  const home = fs.mkdtempSync(join(tmpdir(), 'perfil de testes – Factory '))
  t.after(() => fs.rmSync(home, {recursive:true, force:true}))
  const priv = join(home, '.agentic-factory')
  const app = join(priv, 'app')
  const desktop = join(home, 'Área de Trabalho')
  const produto = join(home, 'outro projeto', '.factory')
  const perfil = join(priv, 'projects', 'clone')
  for (const p of [desktop, produto, perfil]) fs.mkdirSync(p, {recursive:true})
  const reservas = [join(produto,'execucao.lock'), join(perfil,'supervisao.sqlite'), join(produto,'estado.json')]
  for (const p of reservas) fs.writeFileSync(p, 'sessão ativa')
  const conferir = () => {
    for (const p of reservas) assert.equal(bytes(p).toString(), 'sessão ativa')
    assert.deepEqual(fs.readdirSync(produto).sort(), ['estado.json','execucao.lock'])
  }
  function abrir(...args) {
    return spawnSync(process.execPath, [join(app, 'iniciar.cjs'), ...args], {
      cwd:home, timeout:20000, encoding:'utf8', env:{...process.env,HOME:home,USERPROFILE:home}
    })
  }
  function candidata({chave, ruim=false}={}) {
    const motor = join(home,'nova')
    fs.cpSync(fonte,motor,{recursive:true})
    const p = join(motor,'arquivos.json'), m = JSON.parse(bytes(p))
    m.versao = proxima
    const gravar = (nome, valor) => {
      fs.writeFileSync(join(motor,nome),valor)
      m.arquivos[nome] = base.hash(valor)
    }
    gravar('package.json',json({...JSON.parse(bytes(join(motor,'package.json'))), version:proxima}))
    gravar('fabrica.mjs',ruim ? 'process.exit(19)' : 'console.log('+JSON.stringify(proxima)+')')
    fs.writeFileSync(p,json(m))
    return assinar(motor,chave || createPrivateKey(bytes(join(priv,'editor','assinatura.pem'))))
  }
  function remoto(pacote, editar = () => {}) {
    const projeto = {id:1518911089,private:false,visibility:'public',full_name:repo,owner:{id:1631477}}
    const release = {draft:false, prerelease:false, tag_name:'v'+proxima, published_at:'2026-12-30T00:00:00Z',
      assets:[{id:48,name:arquivo,state:'uploaded',size:pacote.length,digest:'sha256:'+base.hash(pacote)}]}
    editar(projeto,release)
    const chamadas = []
    const gh = args => {
      chamadas.push(args)
      assert.equal(args[0],'api')
      assert.ok(args.includes('github.com'))
      if (args.includes('repos/'+repo)) return json(projeto)
      if (args.includes('repos/'+repo+'/releases/latest')) return json(release)
      if (args.includes('repos/'+repo+'/releases/assets/48') && args.includes('Accept: application/octet-stream')) return pacote
      throw Error('Rota inesperada')
    }
    return {gh,chamadas}
  }
  return {home,priv,app,desktop,conferir,abrir,candidata,remoto}
}

test('Instalação idempotente e atualização real do motor em diretório paralelo sem tocar a execução', async t=>{
  const a = ambiente(t)
  const primeira = instalarCanal(a.home,a.desktop)
  assert.equal(primeira.github,true)
  assert.equal(instalarCanal(a.home,a.desktop).atalho,primeira.atalho)
  assert.match(bytes(primeira.atalho).toString(),/github\.cjs/)
  const antigo = base.selecionar(a.app), antes = bytes(antigo)
  const rem = a.remoto(a.candidata())
  assert.equal(await github.consultar(a.app,rem.gh), 'PRONTA')
  assert.equal(base.selecionar(a.app),antigo)
  const r = a.abrir('--verificar')
  assert.equal(r.status,0,r.stderr)
  assert.equal(base.ponteiro(a.app).id.split('-')[0],proxima)
  assert.deepEqual(bytes(antigo),antes)
  assert.notEqual(base.selecionar(a.app),antigo)
  assert.equal(a.abrir('--voltar').status,0)
  assert.equal(base.selecionar(a.app),antigo)
  assert.equal(await github.consultar(a.app,rem.gh),'ATUAL')
  assert.equal(a.abrir('--verificar').status,0)
  assert.equal(base.selecionar(a.app),antigo)
  assert.equal(rem.chamadas.length,5)
  a.conferir()
})

test('A instalação preserva atalhos personalizados, o canal em uso e a chave local',async t=>{
  const a = ambiente(t)
  instalar(fonte,a.home)
  const c = lerCanal(a.app), p = join(a.desktop,'Agentic Factory.cmd')
  fs.writeFileSync(p,'meu atalho')
  const local = join(c.origem,arquivo)
  fs.writeFileSync(local,'pendente')
  const x = instalarCanal(a.home,a.desktop)
  assert.equal(x.github,false)
  assert.notEqual(x.atalho,p)
  assert.equal(bytes(p).toString(),'meu atalho')
  assert.deepEqual(lerCanal(a.app),c)
  assert.equal(bytes(local).toString(),'pendente')
  assert.equal(await github.consultar(a.app,()=>assert.fail('Não deve usar rede')),'LOCAL')
  fs.unlinkSync(local)
  for(const estado of [{...c,ativo:false},{...c,origem:'https://example.invalid/release.json',tipo:'https'}]) {
    base.gravar(a.app,'canal.json',json(estado))
    assert.equal(instalarCanal(a.home).github,false)
    assert.deepEqual(lerCanal(a.app),estado)
    assert.equal(await github.consultar(a.app,()=>assert.fail('Não deve usar rede')),'LOCAL')
  }
  a.conferir()
})

test('Mesma versão não baixa nenhum anexo. Desligar o canal interrompe a consulta',async t=>{
  const a = ambiente(t)
  instalarCanal(a.home)
  const s = a.remoto(Buffer.from(''),(_,r)=>{ r.tag_name='v'+versao; r.assets=[] })
  assert.equal(await github.consultar(a.app,s.gh),'ATUAL')
  assert.equal(s.chamadas.length,2)
  assert.equal(a.abrir('--canal','desativar').status,0)
  assert.equal(await github.consultar(a.app,s.gh),'LOCAL')
  assert.equal(s.chamadas.length,2)
})

test('Origem, release, tamanho, digest e versão assinada precisam coincidir',async t=>{
  const a = ambiente(t)
  instalarCanal(a.home)
  const dados = a.candidata()
  const antes = base.ponteiro(a.app)
  for(const alterar of [
    p=>p.private=true, p=>p.visibility='private', p=>delete p.visibility, p=>p.id++, p=>p.owner.id++, p=>p.full_name='outra/factory',
    (_,r)=>r.draft=true, (_,r)=>r.prerelease=true, (_,r)=>r.tag_name='v1.1.2-beta',
    (_,r)=>r.tag_name='v99.9.9', (_,r)=>r.assets=[], (_,r)=>r.assets.push(r.assets[0]),
    (_,r)=>r.assets[0].size++, (_,r)=>r.assets[0].size=9*1024*1024, (_,r)=>r.assets[0].digest='sha256:errado'
  ]) {
    const f = a.remoto(dados,alterar)
    await assert.rejects(github.consultar(a.app,f.gh))
    assert.equal(fs.existsSync(join(github.pasta(a.app),arquivo)),false)
  }
  assert.deepEqual(base.ponteiro(a.app),antes)
  a.conferir()
})

test('Outra chave de assinatura não troca a identidade do editor nem o pacote',async t=>{
  const a = ambiente(t)
  instalarCanal(a.home)
  const canal = lerCanal(a.app)
  const dados = a.candidata({chave:generateKeyPairSync('ed25519').privateKey})
  await assert.rejects(github.consultar(a.app,a.remoto(dados).gh),/Assinatura/)
  assert.deepEqual(lerCanal(a.app),canal)
  assert.equal(fs.existsSync(join(canal.origem,arquivo)),false)
})

test('Desativação durante o recebimento prevalece sobre a resposta do GitHub',async t=>{
  const a=ambiente(t)
  instalarCanal(a.home)
  const f=a.remoto(a.candidata())
  const gh = args => {
    const b=f.gh(args)
    if (f.chamadas.length===3) assert.equal(a.abrir('--canal','desativar').status,0)
    return b
  }
  await assert.rejects(github.consultar(a.app,gh),/mudou/)
  assert.equal(fs.existsSync(join(github.pasta(a.app),arquivo)),false)
  assert.equal(lerCanal(a.app).ativo,false)
})

test('Sem GitHub CLI, o atalho confere o motor local e sai sem entrar no Doctor',t=>{
  const a=ambiente(t)
  instalarCanal(a.home)
  const r = spawnSync(process.execPath,[join(a.app,'github.cjs'),'--verificar'],{
    env:{...process.env,PATH:a.home,HOME:a.home,USERPROFILE:a.home},encoding:'utf8',cwd:a.home,timeout:15000
  })
  assert.equal(r.status,0,r.stderr)
  assert.match(r.stderr,/consulta adiada/)
  assert.ok(r.stdout.includes('Versão conferida · '+versao))
  assert.doesNotMatch(r.stdout,/Escolha >|supervisão ativa/i)
  a.conferir()
})

test('Release assinada com autoteste quebrado não troca o motor nem inicia projeto',async t=>{
  const a=ambiente(t)
  instalarCanal(a.home)
  const antes=base.ponteiro(a.app)
  await github.consultar(a.app,a.remoto(a.candidata({ruim:true})).gh)
  const r=a.abrir('--verificar')
  assert.equal(r.status,0,r.stderr)
  assert.match(r.stderr,/AUTOTESTE/)
  assert.deepEqual(base.ponteiro(a.app),antes)
  a.conferir()
})

test('Arquivo local modificado interrompe a instalação antes de criar o perfil',t=>{
  const a=ambiente(t)
  const pasta=join(a.home,'extraída')
  fs.mkdirSync(pasta)
  for(const d of ['canal','motor']) fs.cpSync(join(dirname(fonte),d),join(pasta,d),{recursive:true})
  fs.appendFileSync(join(pasta,'motor','lib','instalar.mjs'),'\nthrow Error("teste")')
  const r=spawnSync(process.execPath,[join(pasta,'canal','instalar.mjs')],{
    env:{...process.env,HOME:a.home,USERPROFILE:a.home},cwd:pasta,encoding:'utf8',timeout:12000
  })
  assert.notEqual(r.status,0)
  assert.match(r.stderr,/Arquivo divergente/)
  assert.equal(fs.existsSync(a.app),false)
  a.conferir()
})

test('O editor só publica uma versão inédita no SHA da main pública',async t=>{
  const { conferirDestino }=await import('../canal/publicar.mjs')
  const sha='a'.repeat(40)
  const a=ambiente(t)
  const rem=a.remoto(Buffer.from(''),(_,r)=>r.tag_name='v'+versao)
  let tags=[]
  const gh=args=>{
    if(args.includes('repos/'+repo+'/commits/main')) return json({sha})
    if(args.includes('repos/'+repo+'/git/matching-refs/tags/v'+proxima))return json(tags)
    return rem.gh(args)
  }
  assert.throws(()=>conferirDestino(versao,sha,gh),/já recebeu/)
  assert.throws(()=>conferirDestino(proxima,'b'.repeat(40),gh),/main/)
  assert.doesNotThrow(()=>conferirDestino(proxima,sha,gh))
  tags=[{ref:'refs/tags/v'+proxima}]
  assert.throws(()=>conferirDestino(proxima,sha,gh),/Tag já existente/)
})

test('A migração preserva iniciadores personalizados e o canal desativado',t=>{
  const a = ambiente(t)
  instalarCanal(a.home)
  const launcher = join(a.app,'github.cjs')
  fs.writeFileSync(launcher,'// personalizado')
  const anterior = {...lerCanal(a.app),ativo:false}
  base.gravar(a.app,'canal.json',json(anterior))
  const ativo = base.ponteiro(a.app)
  assert.throws(()=>instalarCanal(a.home),/personalizado preservado/)
  assert.equal(bytes(launcher).toString(),'// personalizado')
  assert.deepEqual(base.ponteiro(a.app),ativo)
  assert.deepEqual(lerCanal(a.app),anterior)
  a.conferir()
})
