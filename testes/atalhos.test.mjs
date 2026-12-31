import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {atalhosWindows,comandoCanal,primeiroInicio} from '../motor/lib/atalhos.mjs'

const ico=join(import.meta.dirname,'../motor/ui/agentic-factory.ico')
const nome='Agentic Factory'
function ambiente(t){
  const raiz=fs.mkdtempSync(join(tmpdir(),'Factory & Área '))
  t.after(()=>fs.rmSync(raiz,{recursive:true,force:true}))
  const app=join(raiz,'app'),programas=join(raiz,'Iniciar'),desktop=join(raiz,'Área de Trabalho')
  for(const p of [app,programas,desktop])fs.mkdirSync(p)
  const cmd=join(app,nome+'.cmd')
  fs.writeFileSync(cmd,comandoCanal)
  // O Windows pode abreviar TEMP em 8.3. A API devolve os destinos resolvidos.
  const orig=join(desktop,nome+'.cmd')
  const lnk=join(fs.realpathSync.native(desktop),nome+'.lnk')
  const menu=join(fs.realpathSync.native(programas),nome+'.lnk')
  const simular=({alvo,icone})=>{
    assert.equal(alvo,cmd)
    assert.deepEqual(fs.readFileSync(icone),fs.readFileSync(ico))
    return {programas,desktop,bytes:Buffer.from('link de teste')}
  }
  return {app,programas,desktop,orig,lnk,menu,cmd,simular}
}
test('O ícone contém as nove resoluções do terminal e da busca',()=>{
  const b=fs.readFileSync(ico)
  assert.equal(b.readUInt32LE(0),65536)
  assert.equal(b.readUInt16LE(4),9)
  const tamanhos=[]
  for(let i=6;i<6+16*9;i+=16){
    assert.equal(b[i],b[i+1])
    assert.ok(b.readUInt32LE(i+12)+b.readUInt32LE(i+8)<=b.length)
    tamanhos.push(b[i]||256)
  }
  assert.deepEqual(tamanhos,[256,128,64,48,40,32,24,20,16])
})
test('Instala um atalho por destino e arquiva somente a cópia antiga idêntica',t=>{
  const x=ambiente(t)
  fs.writeFileSync(x.orig,comandoCanal)
  const r=atalhosWindows(x.app,ico,x.simular)
  assert.deepEqual(fs.readFileSync(r.backup),comandoCanal)
  assert.ok(!fs.existsSync(x.orig))
  assert.equal(r.menu,x.menu)
  assert.equal(r.desktop,x.lnk)
  assert.equal(atalhosWindows(x.app,ico,x.simular).desktop,x.lnk)
  assert.deepEqual(fs.readFileSync(x.lnk),fs.readFileSync(x.menu))
  assert.deepEqual(fs.readFileSync(x.cmd),comandoCanal)
})
test('Preserva atalhos personalizados, comandos diferentes e falhas do Shell',t=>{
  const x=ambiente(t)
  for(const p of [x.menu,x.lnk,x.orig])fs.writeFileSync(p,'customizado')
  assert.throws(()=>atalhosWindows(x.app,ico,()=>{throw Error('Shell indisponível')}))
  const r=atalhosWindows(x.app,ico,x.simular)
  assert.ok(!r.menu&&!r.desktop&&!r.backup)
  for(const p of [x.menu,x.lnk,x.orig])assert.equal(fs.readFileSync(p,'utf8'),'customizado')
  fs.writeFileSync(x.cmd,'outro programa')
  assert.throws(()=>atalhosWindows(x.app,ico,x.simular))
})
test('A primeira abertura após uma atualização cria os atalhos uma só vez',t=>{
 const x=ambiente(t)
 assert.equal(primeiroInicio(x.app,ico,x.simular).menu,x.menu)
 fs.unlinkSync(x.menu)
 assert.equal(primeiroInicio(x.app,ico,()=>assert.fail('Shell chamado duas vezes')),undefined)
 assert.ok(!fs.existsSync(x.menu))
})
test('Windows cria e relê o .lnk via Shell em pastas temporárias',{skip:process.platform!=='win32'},t=>{
 const x=ambiente(t)
 const {menu,desktop}=atalhosWindows(x.app,ico,undefined,{programas:x.programas,desktop:x.desktop})
 assert.equal(menu,x.menu)
 assert.equal(desktop,x.lnk)
 assert.equal(fs.readFileSync(menu).readUInt32LE(0),76)
})
test('O painel e a demonstração usam a mesma marca do README, sem recursos externos',()=>{
  const ler=n=>fs.readFileSync(join(import.meta.dirname,'..',n),'utf8')
  const svg=ler('docs/factory.svg').trim().replace(' width="256" height="256"','').replaceAll('\n','')
  assert.ok(ler('README.md').includes('src="docs/factory.svg"'))
  const favicon=ler('motor/ui/painel.html').match(/<link rel="icon" href="data:image\/png;base64,([^"]+)">/)[1]
  const png=Buffer.from(favicon,'base64')
  assert.equal(png.readUInt32BE(16),64)
  for(const pagina of ['motor/ui/painel.html','Demonstracao.html']){
    const html=ler(pagina)
    assert.ok(html.includes('<div class="brand">'+svg))
    assert.ok(html.includes(favicon))
  }
})
