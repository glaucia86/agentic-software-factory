export function exigir(v,codigo,mensagem,acao){
  if(!v)throw Object.assign(Error(mensagem),{codigo,acao})
}
