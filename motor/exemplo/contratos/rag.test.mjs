import test from 'node:test'
import assert from 'node:assert/strict'
import {consultar} from './assistente.mjs'
const docs=[{id:'c1',conteudo:'A loja aceita trocas em 30 dias.'},{id:'c2',conteudo:'A loja entrega em 4 dias.'}]
test('Recuperação identifica a fonte de trocas mesmo com uma segunda regra parecida',()=>{
  const r=consultar('A loja aceita trocas?',docs)
  assert.deepEqual(r,{texto:docs[0].conteudo,fontes:['c1']})
})
test('Sem documento pertinente, não inventa resposta nem citação',()=>{
  assert.deepEqual(consultar('Qual o prazo para estorno?',docs),{texto:'Evidência insuficiente',fontes:[]})
})
test('Dois documentos indistinguíveis exigem desambiguação',()=>{
  assert.deepEqual(consultar('Loja?',docs).fontes,[])
})
