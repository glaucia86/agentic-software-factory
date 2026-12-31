import {resumoHistorico} from './memoria.mjs'
import {estrutura,mostrarEstrutura} from './estrutura.mjs'
import {doctor,mostrar} from './index.mjs'
import {ok} from '../base.mjs'
export async function diagnostico(args){
  const op={},porJSON=args.includes('--json')
  const modo=args.filter(x=>x!=='--json')
  if(modo.length===1&&modo[0]==='--incidentes')return console.log(JSON.stringify(resumoHistorico(),null,porJSON?0:2))
  if(modo.length===1&&modo[0]==='--estrutura')return porJSON?console.log(JSON.stringify(estrutura())):mostrarEstrutura()
  while(args.length){
    const x=args.shift()
    if(x==='--json')continue
    if(x==='--fix'){op.fix=true;continue}
    if(x==='--restore'){
      op.restore=args.shift()
      ok(op.restore&&!op.restore.startsWith('-'),'Indique o UUID do recibo.')
      continue
    }
    if(x==='--help'||x==='-h'){
      console.log('factory doctor [ID] [--fix | --restore UUID] [--json]\nfactory doctor --env | --estrutura | --incidentes\nfactory afk [ID] --doctor')
      return
    }
    ok(!x.startsWith('-')&&!op.id,'Use factory doctor [ID] [--fix | --restore UUID] [--json].')
    op.id=x
  }
  ok(!(op.restore&&op.fix),'Escolha recuperação ou restauração.')
  const r=await doctor(op)
  if(porJSON)console.log(JSON.stringify(r))
  else mostrar(r)
  if(r.status==='BLOQUEADO')process.exitCode=2
  if(r.status==='REPARAVEL')process.exitCode=3
}
