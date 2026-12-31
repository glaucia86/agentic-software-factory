import {appearance} from './doctor/visual.mjs'
import fs from 'node:fs'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {git,contexto,salvarNovo,exclusivo,ler,obj,ok} from './base.mjs'
import {executar} from './fluxo.mjs'
export function simular(log,{negar=false,cortar=false}={}){
  let n=0,recusou=false,cortou=false
  return {
    async conectar(){return 'Simulador local · sem Codex, sem GitHub'},
    async nova({escrita}){return {id:'simulado-'+(++n),escrita,modelo:'simulado'}},
    async soltar(){},async repouso(){},async fechar(){},interromper(){},
    async turno(ctx,{papel,prompt,cwd}){
      if(papel==='passagem'){
        ok(!ctx.escrita,'A confirmação deve ser somente em leitura.')
        return {saida:{leitura:prompt.match(/Leitura ([a-f0-9-]{36})/)[1]},trocar:false}
      }
      const r=JSON.parse(prompt.split('\n').at(-1)),t=r.pedido
      log(papel,'inicio',{thread:ctx.id})
      let saida
      if(papel==='implementador'){
        ok(ctx.escrita,'O simulador não pode escrever em revisão.')
        if(r.etapa==='RED'){
          const teste=t.id==='T01'?"check(total(5,2)===10,'Quantidade ignorada')":"check(total(5,0)===0,'Carrinho vazio incorreto')"
          fs.writeFileSync(join(cwd,t.teste),"import {ok as check} from 'node:assert/strict'\nimport {total} from './carrinho.mjs'\n"+teste+"\n")
        }else{
          const codigo=t.id==='T01'?'preco * (quantidade || 1)':'preco * quantidade'
          fs.writeFileSync(join(cwd,'carrinho.mjs'),'export const total = (preco, quantidade) => '+codigo+'\n')
        }
        saida={resultado:'OK',resumo:'Exemplo didático'}
        if(!cortou&&cortar){
          cortou=true;log(papel,'checkpoint',{pct:50});log(papel,'preparar_handoff',{pct:60});log(papel,'corte',{pct:68})
          saida={resultado:'HANDOFF',resumo:'Retomar a mesma prova.'}
        }
      }else{
        ok(!ctx.escrita,'Revisor com escrita.')
        const falhar=negar&&papel==='seguranca'
        if(falhar)recusou=true
        saida={resultado:falhar?'REPROVADO':'APROVADO',nota:falhar?2:5,sha:r.sha,base:r.base,resumo:'Parecer simulado',bloqueios:falhar?[{severidade:'alto',arquivo:'carrinho.mjs',linha:'1',reproducao:'Falha simulada',correcao:'Rever'}]:[]}
      }
      log(papel,'fim',{thread:ctx.id,resultado:saida.resultado})
      return {saida,trocar:saida.resultado==='HANDOFF'}
    }
  }
}
export async function demo(){
  const dir=fs.mkdtempSync(join(os.tmpdir(),'fabrica-demo-'))
  console.log(appearance.language==='en'?'Isolated demo in '+dir+'\nReal Git and tests. Implementation, telemetry and reviews are simulated. No publication.':'Demonstração isolada em '+dir+'\nGit e testes reais. Implementação, telemetria e revisões simuladas. Sem publicação.')
  const exemplo=fileURLToPath(new URL('../exemplo/',import.meta.url))
  git(dir,'init','-q','-b','main')
  git(dir,'config','user.name','Fábrica Demo');git(dir,'config','user.email','demo@example.invalid')
  git(dir,'config','commit.gpgsign','false')
  git(dir,'config','core.hooksPath',join(dir,'.git','sem-hooks'))
  git(dir,'config','core.autocrlf','false')
  for(const x of ['carrinho.mjs','cliente.mjs','base.test.mjs'])fs.copyFileSync(join(exemplo,x),join(dir,x))
  git(dir,'add','--','carrinho.mjs','cliente.mjs','base.test.mjs');git(dir,'commit','-qm','Base da demonstração')
  const base=git(dir,'rev-parse','HEAD')
  const c=contexto(dir,'piloto')
  const f=await exclusivo(c,async()=>{
    salvarNovo(c,obj(join(exemplo,'plano.json')),ler(join(exemplo,'spec.md')))
    return executar(c,{simulacao:true,fabrica:log=>simular(log,{cortar:true})})
  })
  ok(f.status==='AGUARDA_ACEITE'&&git(dir,'rev-parse','main')===base&&!git(dir,'status','--porcelain'),'Falha na demonstração.')
  console.log((appearance.language==='en'?'Demo complete. See ':'Demonstração concluída. Consulte ')+c.e)
  return {c,f}
}
