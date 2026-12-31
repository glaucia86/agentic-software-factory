// Contratos locais. Nenhum comando é aprendido do texto de pareceres ou logs.
import fs from 'node:fs'
import {join} from 'node:path'
import {ok,hash,salvar,agora,checarArquivo,ref,git} from './base.mjs'
import {prova,inventario,arquivos,confere} from './provas.mjs'

import {regressao} from './regressao.mjs'
export function pedirRegressao(t,s,causa){
  const q=regressao(t,s.rodada)
  ok(!fs.existsSync(checarArquivo(s.w,q.teste))&&!t.arquivos.includes(q.teste),'O arquivo de regressão já existe ou colide com o escopo.')
  s.reproduzir={rodada:s.rodada,origem:s.sha,causa}
  s.etapa='RED'
}
function fixo(w,fn){
  const antes=inventario(w),index=git(w,'ls-files','--stage','-z')
  try{return fn()}finally{
    ok(inventario(w)===antes&&index===git(w,'ls-files','--stage','-z'),'A prova alterou o código ou o índice. Confira o worktree preservado.')
  }
}
export function reproduzir(t,s){
  const {w,rodada}=s,q=regressao(t,rodada),r=s.reproduzir
  const arquivosNovos=arquivos(w)
  ok(r.origem===s.sha&&r.rodada===rodada&&ref(w,'HEAD')===s.sha&&arquivosNovos.length===1&&arquivosNovos[0]===q.teste,
    'Escreva só o novo teste contra a versão recusada antes de alterar a produção.')
  const digest=hash(fs.readFileSync(checarArquivo(w,q.teste)))
  const red=fixo(w,()=>prova(w,'regressao-'+rodada+'-red',q.redGreen,q.falha,true))
  s.regressoes??=[]
  s.regressoes.push({...r,digest,red})
  delete s.reproduzir
}
export function antecipar(c,t,s,conferir){
  const w=s.w
  const rec={origem:ref(w,'HEAD'),rodada:s.rodada,quando:agora(),antes:inventario(w),provas:[],resultado:'FAIL'}
  const verificar=(tipo,cmd,esperado)=>{
    conferir()
    let pr
    try{pr=fixo(w,()=>prova(w,tipo,cmd,esperado))}
    catch(e){
      // O mesmo critério ausente continua sendo a mesma causa mesmo com
      // tempos, rastros e outros trechos diferentes na saída do processo.
      if(e.causa&&tipo.startsWith('antes-criterio-'))e.causa=hash(JSON.stringify([tipo,cmd,esperado,e.prova?.codigo]))
      throw e
    }
    rec.provas.push(pr)
  }
  try{
    confere(w,s,t,false)
    verificar('antes-green',t.redGreen)
    for(const r of s.regressoes??[])verificar('antes-regressao-'+r.rodada,regressao(t,r.rodada).redGreen)
    for(const [i,x] of t.provas.entries())verificar('antes-criterio-'+(i+1),x.comando,x.esperado)
    conferir()
    rec.resultado='PASS'
  }catch(e){if(e.prova)rec.provas.push(e.prova);throw e}
  finally{
    s.antecipadas??=[]
    s.antecipadas.push(rec)
    salvar(join(c.e,s.id,'antes-do-commit-'+s.rodada+'-'+s.antecipadas.length+'.json'),rec)
  }
}
