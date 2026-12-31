import {validar,risco,ok,sha,processo,run} from './base.mjs'

const chave=x=>x.trim().normalize('NFC').toLowerCase()
const escopo=t=>[t.teste,...t.arquivos]
function isolavel(t){
  return Array.isArray(t.recursos)&&risco(t.risco,escopo(t).map(x=>[1,0,x]))!=='alto'
}
function compativel(a,b){
  if(!isolavel(a)||!isolavel(b))return false
  const recursos=new Set(a.recursos.map(chave))
  if(b.recursos.some(x=>recursos.has(chave(x))))return false
  return !escopo(a).map(chave).some(x=>escopo(b).map(chave).some(y=>x===y||x.startsWith(y+'/')||y.startsWith(x+'/')))
}
export function proximaOnda(p,pendentes,concluidas){
  const prontas=pendentes.filter(t=>t.depende.every(x=>concluidas.has(x)))
  const a=prontas[0]
  ok(a,'Não há cartão com dependências atendidas.')
  if(p.tarefasParalelas!==2||p.escopo==='TODOS_EM_SERIE')return [a]
  const b=prontas.slice(1).find(t=>compativel(a,t))
  return b?[a,b]:[a]
}
export function linhas(p){
  const lista=validar(p),prontas=new Set(),ondas=[]
  while(prontas.size<lista.length){
    const ids=proximaOnda(p,lista.filter(x=>!prontas.has(x.id)),prontas).map(x=>x.id)
    ondas.push(ids)
    ids.forEach(x=>prontas.add(x))
  }
  return ondas
}
export const apresentacao=p=>linhas(p).map((ids,i)=>'Onda '+(i+1)+'  '+ids.join('  +  ')+'   ·   integração '+ids.join(' → ')).join('\n')

// O segundo cartão não herda aprovações. Seu teste e sua mudança são
// transportados em fases separadas para comprovar o RED na ponta atual.
export function reaplicar(s,t,red){
  const {w,preparadaEm:origem,previaSha:pronta,base}=s
  ok([origem,pronta,base].every(sha),'Versão da prévia ausente.')
  const diff=['git','--literal-pathspecs','diff','--no-color','--no-ext-diff','--no-textconv','--no-renames']
  const permitidos=escopo(t)
  const nomes=run(w,[...diff,'--name-only','-z',origem,pronta]).split('\0').filter(Boolean)
  ok(nomes.includes(t.teste)&&nomes.every(x=>permitidos.includes(x)),'Escopo da prévia divergente.')
  ok(processo(w,[...diff,'--quiet',origem,base,'--',...permitidos]).code===0,'Arquivos da prévia mudaram na integração. Reconcilie as duas bases.')
  const patch=processo(w,[...diff,'--binary','--full-index',origem,pronta,'--',...(red?[t.teste]:t.arquivos)])
  ok(patch.code===0&&patch.out,'Alterações da prévia indisponíveis.')
  run(w,['git','apply','--whitespace=nowarn','-'],60000,patch.out)
}
