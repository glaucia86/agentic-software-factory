// Contrato 1. O repositório declara fatos. A capacidade e todos os argumentos
// executáveis pertencem ao perfil local do clone. Nenhuma ação vem de um log.
import {hash} from '../perfil-io.mjs'
import {exigir} from './erros.mjs'
const fato=['schema','code','task','stage','head','round','requiresHuman']
const chaves=(x,campos)=>x&&typeof x==='object'&&!Array.isArray(x)&&
  campos.length===Object.keys(x).length&&campos.every(k=>Object.hasOwn(x,k))
const comando=v=>Array.isArray(v)&&!!v[0]&&v.every(n=>typeof n==='string'&&!n.includes('\0'))
const codigos=v=>Array.isArray(v)&&v.length>0&&v.every(n=>Number.isInteger(n)&&n>=2&&n<=125)
const nome=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/.test(v)
export function interpretar(s,p){
  const i=s.factoryIncident
  const recusar=(v,m)=>exigir(v,'INCIDENTE_INVALIDO',m,'Confira o evento com o executor. O Doctor não iniciará outra operação.')
  recusar(chaves(i,fato)&&i.schema===1&&typeof i.code==='string'&&/^[A-Z][0-9A-Z_]{1,63}$/.test(i.code)&&
    i.requiresHuman===false&&!Object.hasOwn(s,'reviewRecovery')&&!s.requiresHuman&&!s.requiresApproval&&
    !s.paused&&!s.operationPending&&!s.pr&&!s.mergePending,'Evento incompleto, ambíguo ou sujeito a decisão.')
  recusar(nome(s.id)&&s.id===i.task&&s.stage===i.stage&&['gate','checks','ready'].includes(s.stage)&&
    Number.isSafeInteger(s.round)&&s.round>0&&s.round===i.round&&typeof s.branch==='string'&&s.branch.trim()&&
    (s.head||s.sha)===i.head&&(!s.sha||s.sha===i.head)&&typeof i.head==='string'&&/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(i.head),
    'O evento não pertence à etapa, tentativa ou candidata atual.')
  const r=p.doctorRules?.[i.code]
  exigir(p.doctorRules&&Object.hasOwn(p.doctorRules,i.code)&&r?.stage===s.stage,
    'SEM_REGRA_PERFIL','Nenhuma regra autorizada para '+i.code+' nesta etapa.',
    'Confira o diagnóstico no executor. O perfil privado pode habilitar uma prova específica para esse código.')
  const retry=r.mode==='retry'
  recusar(chaves(r,['stage','check','mode','idempotent',...(retry?['onExit']:[])])&&
    (retry?codigos(r.onExit):r.mode==='repair')&&r.idempotent===true&&nome(r.check)&&
    comando(p.resume?.argv)&&Array.isArray(p.resume.stages)&&p.resume.stages.includes(s.stage)&&
    Array.isArray(p.locks)&&p.locks.length&&Array.isArray(p.checks),
    'O perfil precisa autorizar uma regra idempotente, prova, reserva e retorno ao executor.')
  const provas=p.checks.filter(x=>x.name===r.check)
  const alvo=provas[0]?.prepare
  recusar(provas.length===1&&comando(provas[0].argv)&&p.checks.every(x=>!x.gradle&&(!x.prepare||x===provas[0]))&&
    (retry?!alvo:alvo?.automatic===true&&comando(alvo.argv)&&codigos(alvo.onExit)),
    'Uma única prova do perfil precisa corresponder ao evento e ao preparo.')
  const codigo=retry?'SERVICO_PERFIL':'REPARO_PERFIL'
  return {recuperacao:codigo,regra:hash(JSON.stringify(['v1',i.code,r.stage,r.check,r.mode])),
    incidente:{codigo:i.code,prova:r.check,modo:r.mode,...(retry?{saidas:r.onExit}:{})},
    head:i.head,branch:s.branch,retomavel:true}
}
