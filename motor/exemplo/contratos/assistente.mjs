// Exemplo executável sem rede. A busca é lexical. A resposta é extrativa.
export function consultar(pergunta,fontes){
  const tokens=s=>new Set(s.toLocaleLowerCase('pt-BR').match(/[\p{L}\p{N}]+/gu)??[])
  const termos=[...tokens(pergunta)].filter(x=>x.length>3)
  const ordenadas=fontes.map(f=>{
    const indice=tokens(f.conteudo)
    return {f,pontos:termos.filter(x=>indice.has(x)).length}
  }).sort((a,b)=>b.pontos-a.pontos)
  const melhor=ordenadas[0]
  if(!melhor?.pontos||melhor.pontos!==termos.length||melhor.pontos===ordenadas[1]?.pontos)
    return {texto:'Evidência insuficiente',fontes:[]}
  return {texto:melhor.f.conteudo,fontes:[melhor.f.id]}
}
// O transporte local substitui um cliente já inicializado. Neste contrato
// há uma única ferramenta de leitura. Um erro nunca se transforma em êxito.
export async function consultarPedido(id,enviar){
  if(!/^P-\d{3}$/.test(id))throw Error('Pedido inválido')
  const msg={jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'consultar_pedido',arguments:{id}}}
  const resposta=await enviar(msg)
  const x=resposta?.result?.content?.[0]
  if(resposta?.jsonrpc!=='2.0'||resposta?.id!==msg.id||resposta.error||resposta.result?.isError||
      x?.type!=='text'||typeof x.text!=='string'||!x.text.trim())throw Error('Consulta inconclusiva')
  return x.text
}
