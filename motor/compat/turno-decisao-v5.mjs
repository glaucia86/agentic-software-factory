// A cópia é descartada ao devolver o terminal. Só há inserções de conferência
// e de contexto. A V5 continua dona dos locks, transições, pareceres e limites.
import {requireThat as ok} from '../lib/perfil-io.mjs'

export function comporDecisao(fonte,r){
  const unico=re=>{
    const xs=[...fonte.matchAll(re)]
    ok(xs.length===1,'O contrato do controlador diverge. Não é possível entregar a decisão.')
    return xs[0].index+xs[0][0].length
  }
  const reserva=unico(/^[ \t]*const bruto=lerSeguro\(c\.arquivo\),estado=json\(bruto\),s=estado\.atual[ \t]*;?[ \t]*(?=\r?$)/gm)
  const consulta=unico(/^[ \t]*const p=c\.localizar\(branch\(\)\)[ \t]*;?[ \t]*(?=\r?$)/gm)
  const pedido=unico(/^[ \t]*const pedido=\[[ \t]*(?=\r?$)/gm)
  const chamada=unico(/await cliente\.turno\(ctx,\{cwd:c\.r,papel,prompt:pedido,schema:/g)
  const resposta=unico(/^[ \t]*if\(coord&&!interrompido\)\{/gm)
  ok(pedido<chamada&&chamada<resposta&&!fonte.includes('__turno039')&&fonte.includes('const h=s.passagens[papel]')&&
    fonte.includes('validarCandidata()')&&fonte.includes('revisoresPendentes(s)')&&fonte.includes("fase('LIMITE')")&&
    fonte.includes('const base=c.atualizar(),anterior=estado.historico.at(-1)')&&fonte.includes('function iniciarCartao(pedido)'),
    'Não foi possível confirmar a ordem de validação da V5.')
  const literal=JSON.stringify
  const mesmo='s?.n==='+Number(r.tarefa.slice(1))+'&&s.fase==="CONSTRUIR"&&s.rodada==='+r.rodada+
    '&&!s.sha&&!s.pr&&s.base==='+literal(r.base)+'&&s.passagens?.coordenacao?.digest==='+literal(r.passagem)
  const nome=r.tarefa+' R'+r.rodada
  const decisao='Decisão humana registrada no terminal para '+nome+' e somente para o pedido de exceção à regra de parada desta construção. '+r.escopo+
    ' O pedido de decisão desta passagem foi respondido. Confirme o trabalho salvo e reproduza cada falha com asserção de comportamento antes da correção. '+
    'Exija prova local da reversão e releitura dos dados. Vincule as evidências reais à versão e preserve o histórico. '+
    'Prova física ordinária continua na fila de integração. Nunca a declare aprovada sem execução. Respeite todos os demais impedimentos.'
  const pontos=[
    [fonte.startsWith('#!')?fonte.indexOf('\n')+1:0,'let __turno039=false\n'],
    [reserva,`
    ok(hash(bruto)===${literal(r.estadoHash)}&&${mesmo}&&hash(lerSeguro(c.hand))===${literal(r.handHash)}&&hash(lerSeguro(c.fila))===${literal(r.filaHash)},"A fila mudou desde a decisão.")
    ok(lerSeguro(c.trava)===dono&&lerSeguro(c.segunda)===dono&&!fs.existsSync(join(c.f,'PAUSAR')),"A reserva da V5 mudou.")
    ok(hash(lerSeguro(${literal(r.recibo)}))===${literal(r.reciboHash)},"A decisão diverge do recibo.")
    fs.writeFileSync(${literal(r.recibo+'.uso')},new Date().toISOString(),{flag:"wx",mode:0o600,flush:true})`],
    [consulta,`
    if(!__turno039)ok(!p&&base===s.base&&${mesmo},"A sprint, a tarefa ou o PR mudou. Não aplicar a decisão.")`],
    [pedido,`
        ...(!__turno039?(()=>{
          garantir()
          ok(coord&&papel==="coordenacao"&&nova&&${mesmo}&&hash(md)===h.digest&&ref(work(),"HEAD")===${literal(r.head)}&&!estadoGit(work())&&git(work(),"branch","--show-current")===${literal(r.branch)},"Decisão fora do escopo. Escrita não autorizada.")
          __turno039=true
          console.log("Decisão entregue à coordenação · ${nome} · uso único")
          return [${literal(decisao)}]
        })():(()=>{ok(!(coord&&s.n===${Number(r.tarefa.slice(1))}&&s.fase==="CONSTRUIR"),"A tentativa de construção já foi usada. Preserve a passagem.");return []})()),`],
    [resposta,`
        if(s.n===${Number(r.tarefa.slice(1))}&&s.fase==="CONSTRUIR"&&a.resultado==="OK")ok(__turno039&&a.sha!==${literal(r.head)}&&a.sha===ref(work(),"HEAD")&&a.rodada===s.rodada,"Falta um novo SHA para a rodada confirmada.")`]
  ]
  let copia=fonte
  for(const [i,parte] of pontos.sort((a,b)=>b[0]-a[0]))copia=copia.slice(0,i)+parte+copia.slice(i)
  return copia
}
