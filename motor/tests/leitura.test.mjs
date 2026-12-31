import test from 'node:test'
import assert from 'node:assert/strict'
import {hash} from '../lib/perfil-io.mjs'
import {reconciliarRevisao} from '../lib/doctor/revisao.mjs'
import {comporLeitura} from '../compat/turno-v5.mjs'

test('Contrato sem caminhos, idioma do código, sprint ou conjunto fixo de quatro papéis',()=>{
 for(const papeis of [['journey','api'],['dados','front','contratos','risco','mobile','release']]){
   const pendente=papeis.at(-1)
   const lote={papeis,pendente,base:'A',sha:'B',rodada:7,
     pareceres:papeis.slice(0,-1).map(papel=>({sessao:'sessao-'+papel,papel,registro:{base:'A',sha:'B',resultado:'CORRIGIR'}}))}
   const ver=x=>reconciliarRevisao({...lote,...x})
   assert.equal(ver().papel,pendente)
   assert.equal(ver().selo,ver({pareceres:[...lote.pareceres].reverse()}).selo)
   for(const erro of [{pendente:papeis[0]},{sha:'C'},{base:'Z'},{autores:[lote.pareceres[0].sessao]},
     {pareceres:[]},{pareceres:[...lote.pareceres,lote.pareceres[0]]}])assert.throws(()=>ver(erro))
 }
})

// Modelo reduzido, sem controlador, processo, repositório ou credenciais reais.
const fonte=`import {createHash} from 'node:crypto'
const hash=x=>createHash('sha256').update(x).digest('hex')
const ok=(v,m)=>{if(!v)throw Error(m)}
const revisoresPendentes=s=>s.faltam
const json=JSON.parse
export async function iniciarAfkV5(c,cliente){
 const lerSeguro=()=>JSON.stringify(c.arquivo)
 const bruto=lerSeguro(c.arquivo),estado=json(bruto),s=estado.atual
 async function revisarEmParalelo(){
   const faltam=revisoresPendentes(s)
   return Promise.all(faltam.map(revisar))
   async function revisar(papel){return turno(papel,{})}
 }
 async function turno(papel,participante=null){
   const h=s.passagens[papel]
   const md=h?c.md:'',ctx={id:'exclusiva'},dados={passagem:md}
   const pedido=[
     JSON.stringify(dados),'Execute somente esta etapa agora.'
   ].join('\\n')
   const r=await cliente.turno(ctx,{cwd:c.r,papel,prompt:pedido,schema:{}})
   const a=r.saida
   ok(a.leitura===(h?.chave||'inicial'),'Leitura da passagem não confirmada.')
   return a
 }
 await revisarEmParalelo()
 s.rodada++
 return revisarEmParalelo()
}`
function caso(md=''){
 const sha='b'.repeat(40),base='a'.repeat(40),papel='limpeza'
 const h=md?{chave:'123',digest:hash(md)}:null
 const s={n:12,base,sha,rodada:2,fase:'REVISAR',passagens:h?{limpeza:h}:{},faltam:[papel],
    revisoes:[{papel:'codigo',resultado:'CORRIGIR'},{papel:'verificacao'},{papel:'seguranca'}]}
 const arquivo={atual:s}
 const plano={tarefa:'T12',rodada:2,head:sha,revisao:{pendentes:[papel]},exclusiva:{base,papel,
   estado:hash(JSON.stringify(arquivo)),pareceres:hash(JSON.stringify(s.revisoes)),digest:h?.digest??null,comPassagem:!!h}}
 const original=JSON.stringify(arquivo)
 const executar=async(leitura,lista,atual=arquivo)=>{
    const js=comporLeitura(fonte,plano)
    const modulo=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64')+'#'+Math.random())
    return modulo.iniciarAfkV5({arquivo:atual,md},{turno:async(ctx,args)=>{
      lista.push(args)
      return {saida:{leitura,resultado:'CORRIGIR'}}
    }})
 }
 return {arquivo,plano,executar,original}
}
test('Apenas a sessão certa recebe orientação. A validação da V5 permanece obrigatória',async()=>{
 for(const md of ['', '- Leitura 123']){
   const {arquivo,executar,original}=caso(md),lista=[]
   const saida=await executar(md?'123':'inicial',lista)
   assert.equal(saida[0].resultado,'CORRIGIR')
   assert.deepEqual(lista.map(x=>x.papel),['limpeza','limpeza'])
   assert.match(lista[0].prompt,md?/linha Leitura/:/"inicial"/)
   assert.ok(!lista[0].prompt.includes('CORRIGIR'))
   assert.doesNotMatch(lista[1].prompt,/exclusiva/)
   assert.equal(JSON.stringify(arquivo),original)
   await assert.rejects(executar('invalida',[]),/Leitura da passagem não confirmada/)
 }
})
test('Estado alterado ou contrato de controlador desconhecido → zero revisores iniciados',async()=>{
 const {arquivo,plano,executar}=caso(),lista=[]
 arquivo.atual.faltam.push('codigo')
 await assert.rejects(executar('inicial',lista))
 assert.deepEqual(lista,[])
 for(const s of [fonte.replace('prompt:pedido','prompt:outra'),fonte.replace('a.leitura===','false||outra==='),fonte+fonte])
   assert.throws(()=>comporLeitura(s,plano))
})

test('Contrato agnóstico · o pedido cobre exatamente os pendentes de uma revisão com cinco papéis',async()=>{
 const {reconciliarPendencias}=await import('../lib/doctor/revisao.mjs')
 const papeis=['dados','busca','acesso','ferramentas','contratos']
 const d={papeis,base:'A',sha:'B',rodada:8,pendentes:['ferramentas','busca'],
   pareceres:['dados','acesso','contratos'].map(papel=>({sessao:'sessao-'+papel,papel,registro:{base:'A',sha:'B',resultado:'APROVADO'}}))}
 assert.deepEqual(reconciliarPendencias(d).pendentes,['busca','ferramentas'])
 for(const pendentes of [[],['dados'],['busca'],['busca','busca'],['busca','risco']])
   assert.throws(()=>reconciliarPendencias({...d,pendentes}))
})

test('A orientação em paralelo é individual, preserva o validador e expira após o primeiro turno de cada papel',async()=>{
 const {arquivo,plano}=caso()
 const s=arquivo.atual
 const md='- Leitura abc'
 s.faltam=['verificacao','seguranca']
 s.revisoes=[{papel:'codigo',conversa:'codigo',resultado:'CORRIGIR'},{papel:'limpeza',conversa:'limpeza'}]
 s.passagens.seguranca={chave:'abc',digest:hash(md)}
 plano.revisao={pendentes:s.faltam,recebidos:2}
 plano.exclusiva={base:s.base,estado:hash(JSON.stringify(arquivo)),pareceres:hash(JSON.stringify(s.revisoes)),
   leituras:[{papel:'verificacao',comPassagem:false,digest:null},{papel:'seguranca',comPassagem:true,digest:hash(md)}]}
 const modelo=fonte.replace("id:'exclusiva'","id:papel")
 const entradas=[]
 const iniciar=async(texto=modelo,recebido='abc')=>{
   const js=comporLeitura(texto,plano)
   const mod=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64')+'#'+Math.random())
   return mod.iniciarAfkV5({arquivo,md},{turno:async(ctx,args)=>{
     entradas.push(args)
     return {saida:{leitura:args.papel==='verificacao'?'inicial':recebido,resultado:'CORRIGIR'}}
   }})
 }
 await iniciar()
 assert.deepEqual(entradas.map(r=>r.papel),[...s.faltam,...s.faltam])
 assert.match(entradas[0].prompt,/"inicial"/)
 assert.doesNotMatch(entradas[0].prompt,/abc|CORRIGIR/)
 assert.match(entradas[1].prompt,/linha Leitura/)
 assert.doesNotMatch(entradas[1].prompt,/"inicial"|CORRIGIR/)
 for(const x of entradas.slice(2))assert.doesNotMatch(x.prompt,/exclusiva/)
 await assert.rejects(iniciar(modelo,'inicial'),/Leitura da passagem não confirmada/)
 await assert.rejects(iniciar(fonte),/sessão/i)
 await assert.rejects(iniciar(modelo.replace('id:papel',"id:'codigo'")),/sessão/i)
 const mudar=()=>comporLeitura(modelo,plano)
 plano.exclusiva.leituras[0].papel='seguranca'
 assert.throws(mudar)
})

test('Sem handoff individual, a solicitação permite apenas a sentinela de início e não muda o resultado',async()=>{
 const {contratoInicial,anteciparLeitura}=await import('../compat/turno-v5.mjs')
 const schema={type:'object',properties:{leitura:{type:'string'},resultado:{enum:['APROVADO','CORRIGIR']}},required:['leitura','resultado']}
 const v=contratoInicial(schema,{trocas:0},undefined,'','REVISAR')
 assert.deepEqual(v.properties.leitura.enum,['inicial'])
 assert.strictEqual(v.properties.resultado,schema.properties.resultado)
 assert.equal(schema.properties.leitura.enum,undefined)
 for(const teste of [[null,null,'','REVISAR'],[{trocas:1},null,'','REVISAR'],[{trocas:0},{chave:'123'},'md','REVISAR'],
     [{trocas:0},{},'','REVISAR'],[{trocas:0},null,'','CONSTRUIR']])
   assert.strictEqual(contratoInicial(schema,...teste),schema)
 const texto=fonte.replace('schema:{}','schema:'+JSON.stringify(schema)+',minutos:90').replace('turno(papel,{})','turno(papel,{trocas:0})')
 const js=anteciparLeitura(texto)
 const {iniciarAfkV5}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
 const {arquivo}=caso(),observado=[]
 await assert.rejects(iniciarAfkV5({arquivo},{turno:async(ctx,args)=>{
   observado.push(args.schema)
   return {saida:{leitura:'outra',resultado:'APROVADO'}}
 }}),/Leitura da passagem não confirmada/)
 assert.deepEqual(observado,[v])
 assert.throws(()=>anteciparLeitura(js))
})
