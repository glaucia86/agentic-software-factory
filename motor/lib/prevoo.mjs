// Contrato genérico para dependências, permissões locais e ferramentas.
// Somente códigos acordados no plano permitem um reparo. Nenhuma heurística
// baseada no texto traduzido, nenhuma tentativa de instalação pelo agente.
import {join} from 'node:path'
import {agora,hash,ok,processo,salvar,texto,ref,git} from './base.mjs'
import {argv,env,inventario} from './provas.mjs'

export function prevoo(c,p,s,persistir,conferir,log) {
  const verificacoes=p.prevoo??[]
  if(!verificacoes.length)return
  s.prevoo??=[]
  const path=join(c.e,s.id,'prevoo.json')
  const verificarBase=()=>{
    conferir()
    ok(ref(s.w,'HEAD')===s.base&&git(s.w,'branch','--show-current')===s.branch,'Base mudou durante o pré-voo.')
  }
  const registrar=(v,acao,info={})=>{
    s.prevoo.push({nome:v.nome,acao,quando:agora(),...info})
    persistir()
    salvar(path,s.prevoo)
    log('pré-voo',acao,{info:v.nome,codigo:info.codigo})
  }
  const tentar=(v,acao,cmd)=>{
    verificarBase()
    const antes=inventario(s.w)
    const r=processo(s.w,argv(cmd),600000,undefined,env())
    verificarBase()
    const out=r.out+'\n'+r.err
    registrar(v,acao,{codigo:r.code,digest:hash(out)})
    ok(antes===inventario(s.w),'O pré-voo alterou arquivos de trabalho. Confira as alterações preservadas.')
    return {code:r.code,nota:texto(out.trim().slice(-280))}
  }
  for(const v of verificacoes){
    let r=tentar(v,'VERIFICAR',v.verificar)
    if(r.code===0)continue
    if(v.preparar && r.code===v.quando && !s.prevoo.some(i=>i.nome===v.nome&&i.acao==='PREPARO_SOLICITADO')){
      registrar(v,'PREPARO_SOLICITADO')
      r=tentar(v,'PREPARAR',v.preparar)
      ok(!r.code,'Falha no preparo de '+v.nome+'. '+r.nota)
      r=tentar(v,'REVALIDAR',v.verificar)
    }
    ok(!r.code,'Pré-voo pendente em '+v.nome+' (saída '+r.code+'). '+r.nota)
  }
}
