// Somente na cópia de apresentação já autorizada pelo adaptador e validada pelo PIN.
// Os pontos de saída são literais. Qualquer diferença mantém a apresentação original.
const linhas=[
  ["console.log('  ·',a.papel,'·',texto(a.msg,320))","papel:a.papel,fase:'RELATO',info:texto(a.msg,320)"],
  ["console.log(nome(),papel,tipo,d.pct.toFixed(1)+'%')","t:nome(),papel,fase:({checkpoint:'CONTEXTO',corte:'TROCA',preparar_handoff:'PASSAGEM'})[tipo],info:d.pct.toFixed(1).replace('.',',')+'%'"],
  ["console.log(nome(),'· janela nova ·',papel,'·',ctx.id)","t:nome(),papel,fase:'NOVA SESSÃO',info:ctx.id"],
  ["console.log(nome(),'·',s.fase,'·',papel)","t:nome(),papel,fase:s.fase"],
  ["console.log(nome(),'· provar ·',faltam.length,'revisões a iniciar ·',s.revisoes.length,'preservadas ·',commit.slice(0,12))",
    "t:nome(),papel:'revisores',fase:'REVISÃO',info:faltam.length+' a iniciar · '+s.revisoes.length+' preservadas · '+commit.slice(0,12)"],
  ["console.log('  ·',papel,'·',v.resultado,'·',s.revisoes.length+'/4 recebidos ·',texto(v.resumo,260))",
    "t:nome(),papel,fase:v.resultado,info:s.revisoes.length+'/4 recebidos · '+texto(v.resumo,260)"],
  ["console.log(nome(),'· revisões ·',s.revisoes.length+'/4 recebidos ·',segundos,'s nesta execução')",
    "t:nome(),papel:'revisores',fase:'REVISÃO',info:s.revisoes.length+'/4 recebidos · '+segundos+' s nesta execução'"],
  ["console.log(nome(),'· integrado ·',url(s.pr),s.merge)","t:nome(),papel:'GitHub',fase:'INTEGRADO',info:url(s.pr)+' · '+s.merge"],
  ["console.log(nome(),'·',url(s.pr),'·',s.sha)","t:nome(),papel:'GitHub',fase:'PR',info:url(s.pr)+' · '+s.sha"]
]
export function apresentarV5(fonte){
  if(fonte.includes('__telaFactory')||!linhas.every(([s])=>fonte.split(s).length===2))return fonte
  const pos=fonte.startsWith('#!')?fonte.indexOf('\n')+1:0
  const url=new URL('../lib/doctor/visual.mjs',import.meta.url).href
  const cabecalho='import {tela as __telaFactory} from '+JSON.stringify(url)+'\n'
  let saida=fonte.slice(0,pos)+cabecalho+fonte.slice(pos)
  for(const [linha,campos] of linhas){
    const i=saida.indexOf(linha)
    // Mantém os guards do chamador, o texto original e os prompts interativos.
    saida=saida.slice(0,i)+'process.stdout.isTTY ? console.log(__telaFactory.linha({'+campos+'})) : '+saida.slice(i)
  }
  return saida
}
