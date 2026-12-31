import {ok} from './base.mjs'
export function regressao(t,rodada){
  ok([2,3].includes(rodada)&&t.redGreen.filter(x=>x===t.teste).length===1,'A correção precisa de um teste isolável.')
  const teste=t.teste.replace(/[^/]+$/,nome=>nome.replace(/^(test_)?/,p=>p+'r'+rodada+'_'))
  return {teste,redGreen:t.redGreen.map(x=>x===t.teste?teste:x),falha:'REGRESSAO-'+t.id+'-R'+rodada}
}
