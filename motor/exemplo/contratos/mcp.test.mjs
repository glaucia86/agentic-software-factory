import test from 'node:test'
import assert from 'node:assert/strict'
import {consultarPedido} from './assistente.mjs'
const ok={jsonrpc:'2.0',id:1,result:{content:[{type:'text',text:'Entregue'}]}}
test('A consulta usa o nome e os parâmetros combinados e aceita resposta correlacionada',async()=>{
 let n=0
 const res=await consultarPedido('P-002',async m=>{
   n++
   assert.deepEqual(m,{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'consultar_pedido',arguments:{id:'P-002'}}})
   return ok
 })
 assert.equal(n,1);assert.equal(res,'Entregue')
})
test('Entrada inválida não aciona a ferramenta',async()=>{
 let n=0
 await assert.rejects(consultarPedido('',async()=>{n++}),/inválido/)
 assert.equal(n,0)
})
test('Erro do servidor, da ferramenta ou de correlação não gera resposta de sucesso',async()=>{
 for(const falha of [{...ok,id:2},{...ok,result:{...ok.result,isError:true}},{jsonrpc:'2.0',id:1,error:{code:-32602,message:'Parâmetro inválido'}},null])
   await assert.rejects(consultarPedido('P-002',async()=>falha),/inconclusiva/)
})
test('Se o transporte falha a chamada não se repete em silêncio',async()=>{
 let n=0
 await assert.rejects(consultarPedido('P-002',async()=>{n++;throw Error('Tempo excedido')}),/Tempo excedido/)
 assert.equal(n,1)
})
