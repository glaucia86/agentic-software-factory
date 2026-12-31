import fs from 'node:fs'
import {join} from 'node:path'
import {homedir,tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {git,ok,pausa,contexto,salvarNovo,exclusivo} from './base.mjs'
import {executar} from './fluxo.mjs'

const casos=[
 {nome:'desconto',titulo:'Aplicar desconto por volume',expr:'desconto(2500, 4)',valor:1000,falha:'Desconto de dez por cento ausente',antes:'preco, itens',depois:`export function desconto(preco, itens) {
  if (itens < 3) return 0
  const subtotal = preco * itens
  return Math.round(subtotal * 0.10)
}
`},
 {nome:'frete',titulo:'Oferecer frete grátis',expr:'frete(9000)',valor:0,falha:'Frete cobrado acima do limite',antes:'subtotal',padrao:1200,depois:`export function frete(subtotal) {
  const limite = 8000
  return subtotal >= limite ? 0 : 1200
}
`},
 {nome:'total',titulo:'Calcular o total do pedido',expr:'total(2500, 4)',valor:9000,falha:'O total ignora o desconto',antes:'preco, itens',padrao:'preco * itens',depois:`import { desconto } from './desconto.mjs'
import { frete } from './frete.mjs'

export function total(preco, itens) {
  const bruto = preco * itens
  const liquido = bruto - desconto(preco, itens)
  return liquido + frete(liquido)
}
`}
]
export function prepararLab(r,{ajustar}={}){
  ok(fs.readdirSync(r).length===0,'O laboratório exige uma pasta vazia.')
  git(r,'init','-q','-b','main')
  for(const [k,v] of Object.entries({'user.name':'Laboratório','user.email':'teste@example.invalid','commit.gpgsign':'false','core.hooksPath':join(r,'.git','vazio'),'core.autocrlf':'false'}))git(r,'config',k,v)
  const tarefas=casos.map(({nome,titulo,expr,valor,falha,antes,padrao},i)=>{
    const id='T0'+(i+1),teste=nome+'.test.mjs',arquivo=nome+'.mjs'
    fs.writeFileSync(join(r,arquivo),'export function '+nome+'('+antes+') {\n  return '+(padrao??0)+'\n}\n')
    return {id,teste,arquivos:[arquivo],titulo,referencia:'Pedido '+id,quem:'Cliente da loja',antes:falha,depois:expr+' = '+valor,fora:'Pagamento',risco:'medio',reversao:'Restaurar a versão anterior da função',depende:i===2?['T01','T02']:[],recursos:[],redGreen:['node','--test',teste],falha,provas:[{comando:['node','loja.mjs',nome],criterio:titulo,esperado:nome+' = '+valor+' centavos'}]}
  })
  fs.writeFileSync(join(r,'loja.mjs'),casos.map(x=>"import { "+x.nome+" } from './"+x.nome+".mjs'").join('\n')+"\nconst tabela = { "+casos.map(x=>x.nome+': '+x.expr).join(', ')+" }\nconst op = process.argv[2]\nconsole.log(op+' = '+tabela[op]+' centavos')\n")
  fs.writeFileSync(join(r,'ambiente.mjs'),`import fs from 'node:fs'
const arq='.loja-local'
const acao=process.argv[2]
if(acao==='iniciar')fs.writeFileSync(arq,'dados sintéticos')
if(acao==='prontidao'&&fs.readFileSync(arq,'utf8')!=='dados sintéticos')process.exit(1)
if(acao==='encerrar')fs.rmSync(arq,{force:true})
console.log(acao+' OK')
`)
  fs.writeFileSync(join(r,'.gitignore'),'.loja-local\n')
  git(r,'add','--','.');git(r,'commit','-qm','Loja de exemplo')
  const c=contexto(r,'piloto')
  const p={versao:1,base:'main',escopo:'TODOS',tarefasParalelas:2,paralelismo:4,preparar:[],suite:[['node','--test']],smoke:['node','--test'],checks:[],responsaveis:[],tarefas,
    verificacao:Object.fromEntries(['iniciar','prontidao','encerrar'].map(x=>[x,['node','ambiente.mjs',x]]))}
  ajustar?.(p)
  salvarNovo(c,p,'# Loja de exemplo\n\n'+tarefas.map(x=>x.id+' · '+x.titulo+' · '+x.depois).join('\n'))
  return c
}
export function operarios({demora=0,metricas={ativos:0,max:0},interceptar}={}){
  return log=>({
    async conectar(){return 'Simulador da loja · local'},
    async nova({escrita}){return {id:randomUUID(),escrita,modelo:'simulado'}},
    async soltar(){},async repouso(){},async fechar(){},interromper(){},
    async turno(ctx,{papel,prompt,cwd}){
      const r=JSON.parse(prompt.split('\n').at(-1)),t=r.pedido
      log(papel,'inicio',{thread:ctx.id})
      const item=casos[Number(t.id.slice(1))-1]
      let saida
      if(papel==='implementador'){
        ok(ctx.escrita,'Escrita sem autorização.')
        metricas.max=Math.max(++metricas.ativos,metricas.max)
        try{
          await pausa(demora)
          await interceptar?.({r,t,cwd})
          const teste=`import { strictEqual } from 'node:assert'
import { ${item.nome} } from './${item.nome}.mjs'

strictEqual(${item.expr}, ${item.valor}, '${item.falha}')
`
          const red=r.etapa==='RED'
          fs.writeFileSync(join(cwd,red?t.teste:t.arquivos[0]),red?teste:item.depois)
          saida={resultado:'OK',resumo:'Mudança local de exemplo.'}
        }finally{metricas.ativos--}
      }else{
        ok(!ctx.escrita,'Revisão com escrita.')
        await pausa(demora)
        saida={resultado:'APROVADO',sha:r.sha,base:r.base,nota:5,bloqueios:[],resumo:'Parecer simulado, sem chamada ao Codex.'}
      }
      log(papel,'fim',{resultado:saida.resultado})
      return {saida,trocar:false}
    }
  })
}
export async function laboratorio(painel,bloquear=false){
  for(const nome of Object.keys(process.env))if(/^GIT_(DIR|COMMON_DIR|WORK_TREE|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|NAMESPACE|CONFIG.*|CEILING_DIRECTORIES)$/i.test(nome))delete process.env[nome]
  const raiz=process.platform==='win32'?join(process.env.LOCALAPPDATA||homedir(),'AgenticFactory','Laboratorios'):tmpdir()
  fs.mkdirSync(raiz,{recursive:true})
  const pasta=fs.mkdtempSync(join(raiz,'fabrica-030-'))
  if(process.platform==='win32'){
    const temporaria=join(raiz,'temporarios')
    fs.mkdirSync(temporaria,{recursive:true})
    process.env.TEMP=process.env.TMP=temporaria
  }
  const c=prepararLab(pasta)
  console.log('LAB  ·  Git e testes reais  ·  autores e revisões simulados\n'+c.r)
  await painel(c)
  const interceptar=({t,r})=>{if(bloquear&&t.id==='T03'&&r.etapa==='CONSTRUIR')throw Object.assign(Error('Simulação local. A loja precisa da decisão de produto sobre o limite de frete.'),{bloqueio:true})}
  return exclusivo(c,()=>executar(c,{simulacao:true,fabrica:operarios({demora:900,interceptar})}))
}
