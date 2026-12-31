import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {salvar,agora,texto,ok} from './base.mjs'
export function verificarJornada(c,s,t,v,run){
  const nome='jornada-'+s.sha+'-'+randomUUID()+'.json',arquivo=join(c.e,s.id,nome)
  const j={id:s.id,base:s.base,sha:s.sha,inicio:agora(),arquivo:nome,etapas:[],resultado:'PENDENTE'}
  function etapa(tipo,comando,esperado,criterio){
    try{
      const r=run(tipo,comando,esperado,criterio)
      ok(r?.resultado==='PASS','Etapa inconclusiva · '+tipo)
      j.etapas.push(r)
    }catch(e){j.etapas.push({tipo,resultado:'FAIL',motivo:texto(e.message),prova:e.prova});throw e}
  }
  let erro
  try{
    if(v){etapa('iniciar',v.iniciar);etapa('prontidao',v.prontidao)}
    for(const [i,x] of t.provas.entries())etapa('criterio-'+(i+1),x.comando,x.esperado,x.criterio)
  }catch(e){erro=e}
  finally{
    try{salvar(arquivo,j)}catch(e){erro??=e}
    if(v)try{etapa('encerrar',v.encerrar)}catch(e){erro??=e;erro.infra=true}
    j.fim=agora();j.resultado=erro?'FAIL':'PASS'
    salvar(arquivo,j)
  }
  if(erro)throw erro
  return j
}
