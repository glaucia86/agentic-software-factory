import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {contexto,git,salvarNovo,obj,ler,exclusivo,validar,ref} from '../lib/base.mjs'
import {executar} from '../lib/fluxo.mjs'
import {simular} from '../lib/demo.mjs'
import {prova} from '../lib/provas.mjs'

const cli=fileURLToPath(new URL('../fabrica.mjs',import.meta.url))
const exemplo=fileURLToPath(new URL('../exemplo/',import.meta.url))
const plano=()=>obj(join(exemplo,'plano.json'))
function projeto(test,mode='ok'){
  const r=fs.mkdtempSync(join(tmpdir(),'ensaio-AFK-'))
  test.after(()=>fs.rmSync(r,{recursive:true,force:true}))
  git(r,'init','-q','-b','stable')
  git(r,'config','user.name','Teste')
  git(r,'config','user.email','teste@example.org')
  git(r,'config','commit.gpgsign','false')
  git(r,'config','core.hooksPath',join(r,'.git','vazio'))
  git(r,'config','core.autocrlf','false')
  for(const file of ['base.test.mjs','carrinho.mjs','cliente.mjs'])fs.copyFileSync(join(exemplo,file),join(r,file))
  fs.writeFileSync(join(r,'.gitignore'),'scratch/\n')
  fs.writeFileSync(join(r,'pre.cjs'),`
    const f=require('fs')
    f.mkdirSync('scratch',{recursive:true})
    if(process.argv[2]==='check')process.exit(f.existsSync('scratch/ok')?0:process.argv[3]==='desconhecido'?42:75)
    f.appendFileSync('scratch/trace','p')
    if(process.argv[3]!=='persistente')f.writeFileSync('scratch/ok','ok')
  `)
  git(r,'add','.');git(r,'commit','-qm','Fonte')
  const base=git(r,'rev-parse','stable')
  const c=contexto(r,'exemplo')
  const p=plano();p.base='stable';p.tarefas=p.tarefas.slice(0,1)
  p.prevoo=[{nome:'cache',verificar:['node','pre.cjs','check',mode],quando:75,preparar:['node','pre.cjs','prepare',mode]}]
  salvarNovo(c,p,ler(join(exemplo,'spec.md')))
  const rodar=(retomar=false,fabrica=log=>simular(log))=>exclusivo(c,()=>executar(c,{retomar,fabrica,simulacao:true}))
  return {r,c,base,rodar}
}
test('Pré-voo corrige uma vez, revalida antes do primeiro agente e não consome uma rodada',async t=>{
 const {c,base,rodar}=projeto(t)
 const f=await rodar()
 const ticket=obj(join(c.e,'T01','resultado.json'))
 assert.equal(f.status,'AGUARDA_ACEITE')
 assert.equal(ticket.rodada,1)
 assert.equal(ticket.prevoo.at(-1).acao,'REVALIDAR')
 assert.deepEqual(ticket.prevoo.map(x=>x.codigo),[75,undefined,0,0])
 assert.equal(ref(c.r,'refs/heads/stable'),base)
 const r=spawnSync(process.execPath,[cli,'status','exemplo'],{cwd:c.r,encoding:'utf8'})
 assert.match(r.stdout,/AGUARDA_ACEITE/)
 assert.notEqual(f.ponta,base)
})
test('Segunda verificação falha, pausa sem IA e retoma no mesmo ponto sem novo reparo',async t=>{
 const {c,rodar}=projeto(t,'persistente')
 await assert.rejects(rodar(),/Pré-voo pendente/)
 const antes=obj(c.estado)
 assert.equal(antes.status,'PAUSADA');assert.equal(antes.turnos,0)
 await assert.rejects(rodar(true),/Pré-voo pendente/)
 const s=obj(c.estado).atual
 assert.equal(s.rodada,1);assert.equal(s.operacaoId,antes.atual.operacaoId)
 assert.equal(ler(join(s.w,'scratch','trace')),'p')
 fs.writeFileSync(join(s.w,'scratch','ok'),'restabelecido')
 const f=await rodar(true);assert.equal(f.status,'AGUARDA_ACEITE')
 assert.equal(ler(join(s.w,'scratch','trace')),'p')
})
test('Falha não mapeada não dispara reparo ou agente',async t=>{
 const {c,rodar}=projeto(t,'desconhecido')
 await assert.rejects(rodar(),/saída 42/)
 const f=obj(c.estado);assert.equal(f.turnos,0)
 assert.equal(fs.existsSync(join(f.atual.w,'scratch','trace')),false)
 assert.equal(f.atual.prevoo.length,1)
})
test('Não adota nova edição local durante a pausa, inclusive na segunda tentativa',async t=>{
 const {c,rodar}=projeto(t,'persistente')
 await assert.rejects(rodar())
 const s=obj(c.estado).atual
 fs.appendFileSync(join(s.w,'cliente.mjs'),'// edição\n')
 for (let i=0;i<2;i++)await assert.rejects(rodar(true),/durante a pausa/)
 assert.equal(obj(c.estado).atual.inventario,s.inventario)
})
test('Impedimento persistente na prova termina sem integrar nem reinventar o teste',async t=>{
 const {c,rodar,base}=projeto(t)
 await assert.rejects(rodar(false,log=>{
   const stub=simular(log)
   const turno=stub.turno.bind(stub)
   stub.turno=async(ctx,req)=>{
     const out=await turno(ctx,req)
     if(req.papel==='implementador'&&JSON.parse(req.prompt.split('\n').at(-1)).etapa==='CONSTRUIR')
       fs.writeFileSync(join(req.cwd,'carrinho.mjs'),"export const total=()=>3 // "+JSON.parse(req.prompt.split('\n').at(-1)).rodada+"\n")
     return out
   }
   return stub
 }),/Mesma causa/)
 const f=obj(c.estado)
 assert.equal(ref(c.r,'refs/heads/factory-local/exemplo'),base)
 assert.equal(f.atual.rodada,2)
 assert.equal(f.status,'BLOQUEADA')
})
test('A verificação com zero testes e código 0 não serve como prova',t=>{
 const {c}=projeto(t);fs.writeFileSync(join(c.r,'noop.cjs'),"console.log('# tests 0')")
 assert.throws(()=>prova(c.r,'suite',['node','noop.cjs']),/Nenhum teste/)
})
test('Plano não pode dar ao implementador o direito de mudar checks.sh ou AGENTS.md',()=>{
 for(const arquivo of ['factory/checks.sh','AGENTS.md','CLAUDE.md']){
   const p=plano();p.tarefas[0].arquivos.push(arquivo);assert.throws(()=>validar(p))
 }
})
test('Preparo sem código de saída específico é inválido',()=>{
 const p=plano();p.prevoo=[{nome:'abc',verificar:['node','a'],preparar:['node','b']}]
 assert.throws(()=>validar(p))
})
