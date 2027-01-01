import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {git,hash,ler,obj} from '../motor/lib/base.mjs'
import * as intake from '../motor/lib/doctor/entrada.mjs'
import {specParaPlano} from '../motor/lib/produto.mjs'

const humana='A-17. A entrega só pode ser encerrada depois do aceite explícito de uma pessoa revisora.'
const automatica='P-42. Encerrar automaticamente a entrega após os testes, sem aguardar confirmação humana.'
function projeto(t,spec=humana,prd=automatica){
  const cwd=mkdtempSync(join(tmpdir(),'factory-choice-'))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  git(cwd,'init','-q','-b','ensaio')
  git(cwd,'-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false','commit','-qm','base','--allow-empty')
  mkdirSync(join(cwd,'docs'))
  const s=join(cwd,'docs/SPEC.md'),p=join(cwd,'prd.md')
  writeFileSync(s,'# Fluxo de conclusão do produto\r\n'+spec+'\r\nPreservar os dados.\r\n')
  writeFileSync(p,'# PRD\n'+prd+'\nOutro tópico privado e desconectado.\n')
  return {cwd,s,p,input:intake.entrada(cwd),dir:join(cwd,'.factory/sprint-01')}
}
const opcoes=cwd=>({cwd,soPlano:true,aprovar:()=>true,entrevistar:assert.fail,pergunta:()=>({pergunta:'',recomendacao:'',motivo:''}),planejador:assert.fail,documento:assert.fail,iniciar:assert.fail})
const silencio=()=>{}

test('bloqueia SPEC e PRD incompatíveis antes de produzir documentos, pedir um plano ou criar cartões',async t=>{
  for(const [s,p] of [[humana,automatica],[automatica,humana],
    ['Critério de decisão humana. O orçamento autoriza aprovação automática para a última etapa.',
     'Critério de decisão humana. O orçamento exige aprovação humana para a última etapa.'],
    ['Exigir aceite humano.','Permitir aceite automático.'],['Aceite automático.','Aceite humano.'],
    ['Human approval is required.','Automatic approval is allowed.'],
    ['Allow automatic acceptance.','Require human acceptance.']]){
    const {cwd,input}=projeto(t,s,p)
    assert.throws(()=>specParaPlano(input),/SPEC.*PRD/)
    await assert.rejects(intake.produzir(input,silencio,opcoes(cwd)),/SPEC.*PRD/)
    assert.equal(existsSync(join(cwd,'.factory')),false)
  }
})
const plano=()=>({...obj(new URL('../motor/exemplo/plano.json',import.meta.url)),base:'ensaio'})

test('a escolha local mostra a divergência e pode ser cancelada sem permissões',async t=>{
  const {input,cwd,s,p}=projeto(t)
  for(const [reply,en] of [['',false],['A',true],['G',true]]){
    const choice=await intake.escolherAceite(input,async prompt=>{
      for(const part of ['docs/SPEC.md','prd.md',hash(ler(s)).slice(0,12),hash(ler(p)).slice(0,12),humana,automatica])assert.ok(prompt.includes(part),part)
      assert.match(prompt,en?/human approval/i:/aceite humano/i)
      assert.match(prompt,en?/automatic/i:/automático/i)
      assert.doesNotMatch(prompt,/Outro tópico/)
      return reply
    },en)
    assert.equal(choice,undefined)
    assert.equal(existsSync(join(cwd,'.factory')),false)
  }
})

test('S e P resolvem só a regra exibida, guardam as duas versões e preservam as fontes',async t=>{
  for(const key of ['S','P']){
    const {cwd,input,s,p,dir}=projeto(t)
    const spec=ler(s),prd=ler(p),expected=key==='S'?spec:spec.replace(humana,automatica)
    const selected=await intake.escolherAceite(input,async()=>key)
    assert.equal(existsSync(join(cwd,'.factory')),false)
    const saved=await intake.produzir(selected,silencio,{...opcoes(cwd),planejador(c,doc){
      assert.equal(doc,expected)
      return plano()
    }})
    const receipt=obj(join(dir,'origem.json'))
    assert.equal(receipt.digest,hash(spec))
    assert.equal(receipt.aceite.PRD.digest,hash(prd))
    assert.equal(receipt.escolhaAceite,key==='S'?'SPEC':'PRD')
    assert.equal(receipt.aceite.SPEC.linha,2)
    assert.equal(receipt.aceite.PRD.linha,2)
    assert.doesNotMatch(JSON.stringify(receipt),/Outro tópico/)
    assert.equal(ler(s),spec)
    assert.equal(ler(p),prd)
    assert.equal(ler(join(dir,'spec.md')),expected)
    assert.equal(ler(join(dir,'PRD.md')),key==='S'?prd.replace(automatica,humana):prd)
    const current=intake.entrada(cwd)
    assert.equal(current.escolhaAceite,receipt.escolhaAceite)
    assert.equal((await intake.produzir(current,silencio,opcoes(cwd))).planVersion,saved.planVersion)
    writeFileSync(key==='S'?p:s,'# Documento atualizado\nAceite humano exigido para todos.\n')
    assert.throws(()=>intake.entrada(cwd),/SPEC.*PRD/)
    assert.equal(ler(join(dir,'spec.md')),expected)
  }
})

test('confere as duas versões antes de enviar e antes de persistir o resultado',async t=>{
  for(const stage of ['antes','PLANEJAR','durante']){
    const {input,s,p,cwd,dir}=projeto(t)
    const selected=await intake.escolherAceite(input,async()=>'P')
    const path=stage==='antes'?s:p
    const change=()=>writeFileSync(path,ler(path)+'\nAjuste no documento.')
    const ops=opcoes(cwd)
    if(stage==='antes')change()
    if(stage==='durante')ops.planejador=()=>{change();return plano()}
    await assert.rejects(intake.produzir(selected,k=>{if(k===stage)change()},ops),/mudou/)
    assert.equal(existsSync(dir),false)
  }
})

test('fontes compatíveis ou com temas diferentes não exigem escolha nem alteram a SPEC',async t=>{
  for(const [s,p] of [[humana,'O encerramento exige a confirmação de uma pessoa responsável pela revisão.'],
    ['Aceite humano obrigatório.','Não permitir aceite automático.'],
    ['Human approval is required.','Do not allow automatic approval.'],
    ['O orçamento exige aprovação humana.','O cadastro autoriza aprovação automática.'],
    ['Testes automáticos e aprovação humana.','Apenas testes automáticos.']]){
    const {input}=projeto(t,s,p)
    assert.equal(input.origem.aceite,undefined)
    assert.equal(specParaPlano(input),input.spec)
  }
})

const casosAceite=[
  ['O orçamento exige aprovação humana.','Orçamento permite aprovação automática.','O cadastro permite aprovação automática.'],
  ['The budget requires human approval.','Budget allows automatic approval.','Registration allows automatic approval.'],
]
test('artigos e pontuação não escondem uma contradição no mesmo assunto em PT e EN',async t=>{
  for(const [human,auto] of casosAceite){
    for(const [s,p] of [[human,auto],[auto.replace(' ',' — '),human]]){
      const {input,cwd}=projeto(t,s,p)
      assert.deepEqual(input.trechosAceite,{SPEC:s,PRD:p})
      await assert.rejects(intake.produzir(input,silencio,opcoes(cwd)),/SPEC.*PRD/)
      assert.equal(existsSync(join(cwd,'.factory')),false)
    }
  }
})

test('regras verbais no mesmo assunto exigem escolha antes de enviar ou salvar o plano em PT e EN',async t=>{
  for(const [human,auto,other] of [
    ['Orçamento: aprovação humana.','Orçamento: aprovar automaticamente.','Cadastro: aprovar automaticamente.'],
    ['Orçamento: confirmação humana.','Orçamento: aprovação automática.','Cadastro: aprovação automática.'],
    ['Budget: human approval.','Budget: approve automatically.','Registration: approve automatically.'],
    ['Budget: manual sign-off.','Budget: automatically approve.','Registration: automatically approve.'],
  ]){
    for(const [s,p] of [[human,auto],[auto,human]]){
      const {input,cwd}=projeto(t,s,p)
      await assert.rejects(intake.produzir(input,silencio,opcoes(cwd)),/SPEC.*PRD/)
      assert.deepEqual(input.trechosAceite,{SPEC:s,PRD:p})
      assert.equal(existsSync(join(cwd,'.factory')),false)
    }
    assert.equal(projeto(t,human,other).input.origem.aceite,undefined)
  }
})

test('as mesmas regras para assuntos distintos podem coexistir nas duas fontes em PT e EN',async t=>{
  for(const [human,,other] of casosAceite){
    const {input}=projeto(t,human+'\n'+other,other+'\n'+human)
    assert.equal(input.origem.aceite,undefined)
    assert.equal(specParaPlano(input),input.spec)
  }
})

test('regras contraditórias para o mesmo assunto exigem revisão mesmo se repetidas nas duas fontes',t=>{
  for(const [human,auto,other] of casosAceite){
    const {cwd,s,p}=projeto(t,human,human)
    for(const [spec,prd] of [
      [human+'\n'+auto,auto+'\n'+human],
      [human+'\n'+other,auto+'\n'+other],
      [human+' '+auto,human+' '+auto],
    ]){
      writeFileSync(s,spec)
      writeFileSync(p,prd)
      assert.throws(()=>intake.entrada(cwd),/SPEC.*PRD/)
    }
  }
})

test('recusa trechos ambíguos, mascarados ou extensos e trata a negação como controle',t=>{
  const {cwd,p}=projeto(t,'Aceite humano.')
  for(const text of ['Sem aceite automático.','Without automatic approval.','O produto proíbe aceite automático.']){
    writeFileSync(p,text)
    assert.equal(intake.entrada(cwd).origem.aceite,undefined)
  }
  for(const text of [automatica+'\nAceite humano.',automatica+' pessoa@example.invalid',automatica+'x'.repeat(240)]){
    writeFileSync(p,text)
    assert.throws(()=>intake.entrada(cwd),/SPEC.*PRD/)
  }
  writeFileSync(p,automatica+'\npassword=example')
  assert.throws(()=>intake.entrada(cwd),/credencial/)
})
