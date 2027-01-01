import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {supervisionar} from '../lib/doctor/recuperacao.mjs'
const cli=fileURLToPath(new URL('../fabrica.mjs',import.meta.url))
const estado={tipo:'git',status:'LIMPO',tarefa:'A',head:'a'.repeat(40),etapa:'review',retomavel:true}
const servico={...estado,recuperacao:'SERVICO_REVISAO',revisao:{pendentes:['limpeza']},snapshot:'estavel'}
test('Sem teto global de três · sete tarefas progridem na mesma sessão',async()=>{
 let n=0
 const code=await supervisionar({primeiro:estado,executar:()=>++n===8?0:1,relatar(){},
  diagnosticar:({fix})=>({...estado,tarefa:'pedido-'+n,status:fix?'REPARADO':'REPARAVEL'})})
 assert.equal(n,8);assert.equal(code,0)
})
test('Serviço instável · 5, 10 e 20 segundos, depois circuito aberto',async()=>{
 let n=0,limite;const ms=[]
 const code=await supervisionar({primeiro:estado,executar:()=>{n++;return 1},diagnosticar:()=>servico,
  pausa:m=>ms.push(m),relatar:r=>limite=r.codigo})
 assert.deepEqual(ms,[5000,10000,20000]);assert.equal(n,4);assert.equal(code,1);assert.equal(limite,'CIRCUITO_ABERTO')
})
test('Estado alterado durante a espera impede entregar ao executor',async()=>{
 let mudou=false,n=0,causa
 const code=await supervisionar({primeiro:estado,executar:()=>{n++;return 1},pausa:()=>{mudou=true},
  diagnosticar:()=>mudou?{...servico,snapshot:'novo'}:servico,relatar:r=>causa=r.codigo})
 assert.equal(n,1);assert.notEqual(code,0);assert.equal(causa,'MUDOU')
})
test('Uma tarefa que muda o SHA sem parar esgota o orçamento próprio',async()=>{
 let n=0,causa
 await supervisionar({primeiro:estado,executar:()=>{n++;return 1},relatar:r=>causa=r.codigo,
  diagnosticar:({fix})=>({...estado,head:String(n),status:fix?'REPARADO':'REPARAVEL'})})
 assert.equal(n,7);assert.equal(causa,'ORCAMENTO_TAREFA')
})
function projeto(t){
 const base=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'projeto sem vínculo ç ')))
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}))
 const root=join(base,'app'),home=join(base,'privado')
 for(const x of [root,home])fs.mkdirSync(x)
 const env={...process.env,USERPROFILE:home,HOME:home,GIT_CONFIG_GLOBAL:join(home,'sem-config'),GIT_CONFIG_NOSYSTEM:'1',FACTORY_SOUND:'0'}
 const git=(...a)=>execFileSync('git',a,{cwd:root,env,encoding:'utf8'}).trim()
 git('init','-qb','main');git('config','user.name','Teste');git('config','user.email','demo@example.invalid')
 fs.writeFileSync(join(root,'app.rb'),'puts 1\n');git('add','.');git('commit','-qm','Inicial')
 const run=(args,input='')=>spawnSync(process.execPath,args,{cwd:root,env,input,encoding:'utf8',timeout:27000})
 const cmd=(args,input)=>run([cli,...args],input)
 const a=()=>cmd(['assistente',root],'A\n')
 const fab=join(root,'.factory')
 return {root,home,cmd,a,fab,git,run}
}
test('A cria .factory em clone novo sem exigir PowerShell, preserva exclude e não inicializa na leitura',t=>{
 const {root,cmd,a,fab,git}=projeto(t)
 const exc=join(root,'.git/info/exclude')
 fs.appendFileSync(exc,'\nminha-regra/\n')
 cmd(['assistente',root],'\n')
 assert.ok(!fs.existsSync(fab))
 const saida=a()
 assert.ok(fs.existsSync(fab)&&fs.statSync(fab).isDirectory(),saida.stdout+saida.stderr)
 assert.equal(git('check-ignore','--','.factory/abc'),'.factory/abc')
 const antes=fs.readFileSync(exc,'utf8');assert.match(antes,/minha-regra/)
 a();assert.equal(fs.readFileSync(exc,'utf8'),antes)
 assert.equal(git('status','--porcelain'),'');assert.ok(!fs.existsSync(join(root,'.gitignore')))
})
test('A não cria estrutura com reserva ou pausa e não preenche sprint existente',t=>{
 const {root,fab,a}=projeto(t)
 const trava=join(root,'.git','fabrica-afk.lock')
 fs.writeFileSync(trava,'ocupado');a();assert.ok(!fs.existsSync(fab))
 fs.unlinkSync(trava)
 const sprint=join(fab,'sprint-lab')
 fs.mkdirSync(sprint,{recursive:true})
 fs.writeFileSync(join(sprint,'LEIA-ME.md'),'autoral')
 fs.writeFileSync(join(fab,'PAUSAR'),'parado');a()
 assert.deepEqual(fs.readdirSync(sprint),['LEIA-ME.md'])
 assert.equal(fs.readFileSync(join(sprint,'LEIA-ME.md'),'utf8'),'autoral')
})

import {prepararLab,operarios} from '../lib/laboratorio.mjs'
import {executar} from '../lib/fluxo.mjs'
import {exclusivo,obj,ler} from '../lib/base.mjs'
import {doctor} from '../lib/doctor/index.mjs'
import {reservarSupervisao} from '../lib/doctor/reserva.mjs'
function laboratorio(t){
 const pasta=fs.realpathSync(fs.mkdtempSync(join(tmpdir(),'escritor ')))
 t.after(()=>fs.rmSync(pasta,{recursive:true,force:true}))
 return prepararLab(pasta,{ajustar(p){p.escopo=['T01'];p.tarefasParalelas=1;delete p.verificacao}})
}
test('Uma única nova sessão confirma o handoff preservado, sem recibo inventado',async t=>{
 const c=laboratorio(t),ids=[]
 const motor=log=>{
  const worker=operarios()(log),turno=worker.turno
  let iniciou=false
  worker.turno=async(ctx,args)=>{
    if(!iniciou&&args.papel==='implementador'){
      iniciou=true
      return {trocar:true,saida:{resultado:'HANDOFF',resumo:'Troca solicitada'}}
    }
    if(args.papel==='passagem'){
      assert.equal(ctx.escrita,false)
      ids.push(ctx.id)
      const chave=args.prompt.match(/Leitura ([a-f0-9-]{36})/)[1]
      assert.equal(fs.existsSync(join(c.e,'T01/implementador/handoff.md')),true)
      return {saida:{leitura:ids.length===1?'incorreto':chave}}
    }
    return turno(ctx,args)
  }
  return worker
 }
 await exclusivo(c,()=>executar(c,{fabrica:motor,simulacao:true}))
 assert.equal(new Set(ids).size,2)
 assert.equal(obj(c.estado).status,'AGUARDA_ACEITE')
 assert.equal(fs.existsSync(join(c.e,'T01/implementador/handoff.md')),false)
 assert.match(ler(c.log),/releitura/)
})
test('Recusa persistente da leitura conserva o arquivo e encerra as tentativas',async t=>{
 const c=laboratorio(t)
 let vezes=0
 const fabrica=log=>({...operarios()(log),async turno(ctx,a){
  if(a.papel==='passagem'){vezes++;return {saida:{leitura:'incorreta'}}}
  return {trocar:true,saida:{resultado:'HANDOFF',resumo:'Entregar outra sessão'}}
 }})
 await assert.rejects(exclusivo(c,()=>executar(c,{fabrica,simulacao:true})),/não confirmou/)
 assert.equal(vezes,2)
 assert.ok(fs.existsSync(join(c.e,'T01/implementador/handoff.md')))
 assert.equal(obj(c.estado).status,'PAUSADA')
})
test('Pausa nativa de serviço retoma apenas o revisor ausente no mesmo SHA',async t=>{
 const c=laboratorio(t)
 const fabrica=log=>{
  const srv=operarios()(log),turno=srv.turno
  srv.turno=(ctx,a)=>{
    if(a.papel==='codigo')throw Object.assign(Error('Simulação de serviço'),{revisaoTransitoria:true})
    return turno(ctx,a)
  }
  return srv
 }
 await assert.rejects(exclusivo(c,()=>executar(c,{fabrica})),/Simulação de serviço/)
 const r=await doctor({cwd:c.r})
 assert.equal(r.recuperacao,'SERVICO_REVISAO',JSON.stringify(r))
 assert.equal(r.revisao.recebidos,3)
 assert.deepEqual(r.revisao.pendentes,['codigo'])
 const ativos=[]
 const refazer=log=>{
  const srv=operarios()(log),turno=srv.turno
  srv.turno=(ctx,a)=>{ativos.push(a.papel);return turno(ctx,a)}
  return srv
 }
 await exclusivo(c,()=>executar(c,{fabrica:refazer,retomar:true}))
 assert.deepEqual(ativos,['codigo'])
 assert.equal(obj(c.estado).status,'AGUARDA_ACEITE')
})
test('Reserva de supervisão por clone · duas janelas, um proprietário e liberação na saída',async t=>{
 const {run,root}=projeto(t)
 const mod=new URL('../lib/doctor/reserva.mjs',import.meta.url).href
 const código="import {reservarSupervisao as reservar} from "+JSON.stringify(mod)+";const a=await reservar();console.log(!!a,await reservar()===null);a();const b=await reservar();console.log(!!b);b()"
 const p=run(['--input-type=module','-e',código])
 assert.equal(p.status,0,p.stderr)
 assert.equal(p.stdout.trim(),'true true\ntrue')
 assert.equal(fs.existsSync(join(root,'.factory')),false)
})
test('Perfil genérico · só o código transitório autorizado repete o check, com memória durável',t=>{
 const {cmd,home,a,git}=projeto(t)
 const flag=join(home,'esperas'),check=join(home,'checar.py')
 fs.writeFileSync(check,"from pathlib import Path\np=Path(__file__).with_name('esperas')\np.write_text((p.read_text() if p.exists() else '')+'x')\nraise SystemExit(75 if len(p.read_text())==1 else 0)\n")
 const setup=cmd(['init','--json','--',process.platform==='win32'?'python':'python3',check])
 const path=JSON.parse(setup.stdout).profile
 const p=obj(path)
 p.recovery={idempotent:true,checkExitCodes:[75]};fs.writeFileSync(path,JSON.stringify(p))
 const res=a()
 assert.equal(res.status,0,res.stdout+res.stderr)
 assert.equal(ler(flag),'xx');assert.match(res.stdout,/ESPERA/)
 const historico=JSON.parse(cmd(['doctor','--incidentes','--json']).stdout)
 assert.equal(historico[0].resultado,'ENCERROU')
 assert.equal(historico[0].tentativa,1)
 assert.ok(!JSON.stringify(historico).includes(home));assert.equal(git('status','--porcelain'),'')
})

import {vigia} from '../lib/doctor/vigia.mjs'
import {central} from '../lib/doctor/painel.mjs'
test('Vigia independente · espera legítima, perda de progresso, recuperação de sinal e deduplicação',()=>{
 const ler=vigia(),r={fonte:'git',fase:'EXECUTAR',limiteInatividade:45}
 const leitura={pulso:'A'}
 assert.equal(ler(leitura,r,0).pedido,'')
 assert.equal(ler(leitura,r,43000).pedido,'')
 const v=ler(leitura,r,46000)
 assert.match(v.pedido,/progresso/)
 assert.equal(v.evento,ler(leitura,r,52000).evento)
 assert.equal(ler({pulso:'B'},r,55000).pedido,'')
 assert.equal(ler(leitura,{...r,fase:'ESPERA'},1000000).pedido,'')
})
test('Painel distingue espera automática de intervenção humana e expõe o orçamento na sessão',async t=>{
 let alarmes=0
 const tela=await central({raiz:process.cwd(),fonte:'git',web:false,som:true},()=>{alarmes++})
 t.after(()=>tela.fechar())
 await tela.mudar({fase:'ESPERA',mensagem:'Aguarde',numero:2,limite:3,usados:4,orcamento:6,ate:Date.now()+10000,causa:'SERVICO_REVISAO'})
 const d=(await tela.pagina()).doctor
 assert.equal(d.usados,4);assert.equal(d.orcamento,6);assert.equal(d.numero,2);assert.ok(d.ate)
 assert.equal(alarmes,0)
 await tela.mudar({fase:'INTERVENCAO',mensagem:'Verifique a tarefa',codigo:'CIRCUITO_ABERTO'})
 await tela.mudar({fase:'INTERVENCAO',mensagem:'Verifique a tarefa',codigo:'CIRCUITO_ABERTO'})
 assert.equal(alarmes,1)
 assert.ok(!(await tela.pagina()).doctor.ate)
})
test('Inspeção estrutural contabiliza contratos e cartões sem carregar scripts ou exibir arquivos privados',t=>{
 const {fab,cmd,root}=projeto(t)
 const s=join(fab,'sprint-06')
 for(const d of ['operacao','tickets','execucao'])fs.mkdirSync(join(s,d),{recursive:true})
 for(const d of ['tickets/T01.md','tickets/T02.md','operacao/C1.md','operacao/validacao.md','execucao/HANDOFF-SESSION.md'])fs.writeFileSync(join(s,d),'particular')
 fs.writeFileSync(join(s,'operacao','privado.py'),"raise ValueError('erro')")
 const p=cmd(['doctor','--estrutura','--json'])
 assert.equal(p.status,0,p.stderr)
 const [d]=JSON.parse(p.stdout).sprints
 assert.equal(d.tickets,2);assert.equal(d.contratos,1);assert.equal(d.arquivosOperacionais,1);assert.equal(d.passagem,true)
 assert.doesNotMatch(p.stdout,/particular|privado|ValueError/)
 assert.equal(fs.existsSync(join(root,'.git','agentic-factory.lock')),false)
})
test('Antes do primeiro commit e antes do Git, A só prepara a pasta local, sem executar nem versionar',t=>{
 const {home,cmd}=projeto(t)
 for(const comGit of [false,true]){
   const root=join(home,comGit?'novo commit':'sem git')
   fs.mkdirSync(root)
   if(comGit)execFileSync('git',['init','-q','-b','main'],{cwd:root})
   const arquivo=join(root,'spec.md');fs.writeFileSync(arquivo,'# Uma especificação de projeto pessoal.')
   const r=cmd(['assistente',root],'A\n')
   assert.equal(r.status,0,r.stdout+r.stderr)
   assert.ok(fs.existsSync(join(root,'.factory')),r.stdout)
   assert.deepEqual(fs.readdirSync(join(root,'.factory')),comGit?[]:['.gitignore'])
   if(!comGit)assert.equal(fs.readFileSync(join(root,'.factory','.gitignore'),'utf8'),'*\n')
   assert.equal(fs.existsSync(join(root,'.git')),comGit)
   if(comGit)assert.notEqual(spawnSync('git',['rev-parse','--verify','HEAD'],{cwd:root}).status,0)
 }
})
test('Um segundo projeto não pode reutilizar a memória do primeiro e perfis não autorizados não repetem',t=>{
 const {home,cmd,a}=projeto(t)
 const script=join(home,'falha.mjs'),flag=join(home,'exec')
 fs.writeFileSync(script,"import fs from 'node:fs';fs.appendFileSync("+JSON.stringify(flag)+",'x');process.exit(75)")
 const p=JSON.parse(cmd(['init','--json','--','node',script]).stdout).profile
 const perfil=obj(p)
 perfil.recovery={idempotent:false,checkExitCodes:[75]}
 fs.writeFileSync(p,JSON.stringify(perfil))
 const x=a()
 assert.notEqual(x.status,0);assert.equal(ler(flag),'x')
 const y=projeto(t)
 assert.deepEqual(JSON.parse(y.cmd(['doctor','--incidentes']).stdout),[])
})
test('Recomeçar o processo não renova o orçamento já consumido, nem um incidente pendente',t=>{
 const {run,cmd}=projeto(t)
 const mod=new URL('../lib/doctor/memoria.mjs',import.meta.url).href
 const fake={...servico,checkpoint:'b'.repeat(64)}
 const js="import {reservarEvento,historico,proxima} from "+JSON.stringify(mod)+";const r=JSON.parse(process.argv[1]),t=['SERVICO_REVISAO'];const p=proxima(r,t,historico());console.log(p.numero);const fim=reservarEvento(r,t,undefined,p);if(process.argv[2]==='fim')fim('PAUSA')"
 const gravar=(r,s='fim')=>run(['--input-type=module','-e',js,JSON.stringify(r),s])
 for(let i=1;i<=3;i++){
  const feito=gravar(fake);assert.equal(feito.status,0,feito.stderr);assert.equal(+feito.stdout,i)
 }
 const limite=gravar(fake);assert.notEqual(limite.status,0)
 assert.match(limite.stderr,/CIRCUITO_ABERTO/)
 const outra={...fake,tarefa:'C',checkpoint:'c'.repeat(64)}
 assert.equal(gravar(outra,'cair').status,0)
 assert.match(gravar(outra).stderr,/INCIDENTE_INCERTO/)
 assert.equal(JSON.parse(cmd(['doctor','--incidentes']).stdout).length,4)
})
test('Uma parada manual no intervalo e uma saída desconhecida interrompem o fluxo',async()=>{
 for(const code of [1,9]){
  let n=0,pausa=false
  await supervisionar({primeiro:estado,executar:()=>{n++;return code},pausa:()=>{pausa=true},
    diagnosticar:()=>pausa?{codigo:'PAUSA_MANUAL',status:'BLOQUEADO'}:servico,relatar(){}})
  assert.equal(n,1);assert.equal(pausa,code===1)
 }
})

test('Dois turnos sem leitura → o Doctor retoma só o papel ausente em sessão nova',async t=>{
 const c=laboratorio(t),tentativas=[],chamadas=[]
 const motor=log=>{
   const srv=operarios()(log),original=srv.turno
   srv.turno=(ctx,a)=>{
     if(a.papel==='limpeza')return {saida:{resultado:'HANDOFF',proxima:'Conferir escopo'}}
     if(a.papel==='passagem'){tentativas.push(ctx.id);return {saida:{leitura:'id-alheio'}}}
     return original(ctx,a)
   }
   return srv
 }
 await assert.rejects(exclusivo(c,()=>executar(c,{fabrica:motor})),/não confirmou/)
 const f=obj(c.estado),anteriores=f.atual.revisoes
 assert.equal(tentativas.length,2)
 assert.equal(Object.keys(anteriores).length,3)
 const r=await doctor({cwd:c.r})
 assert.equal(r.recuperacao,'RECIBO_REVISAO',JSON.stringify(r))
 assert.deepEqual(r.revisao.pendentes,['limpeza'])
 const continua=log=>{
   const srv=operarios()(log),original=srv.turno
   srv.turno=(ctx,a)=>{
     chamadas.push(a.papel)
     if(a.papel==='passagem'){
       assert.equal(ctx.escrita,false)
       assert.ok(!tentativas.includes(ctx.id))
       assert.match(a.prompt,/exclusiva/i)
       assert.deepEqual(obj(c.estado).atual.revisoes,anteriores)
       return {saida:{leitura:a.prompt.match(/Leitura ([a-f0-9-]{36})/)[1]}}
     }
     return original(ctx,a)
   }
   return srv
 }
 const code=await supervisionar({primeiro:r,diagnosticar:()=>doctor({cwd:c.r}),executar:async()=>{
   await exclusivo(c,()=>executar(c,{fabrica:continua,retomar:true,assistido:true}))
   return 0
 }})
 assert.equal(code,0)
 assert.deepEqual(chamadas,['passagem','limpeza'])
 assert.equal(obj(c.estado).status,'AGUARDA_ACEITE')
 const resultado=obj(join(c.e,'T01/revisao-'+r.head+'.json'))
 for(const [p,v] of Object.entries(anteriores))assert.deepEqual(resultado[p],v)
})

test('A sessão exclusiva nativa ainda sem recibo não volta ao escritor nem reinicia indefinidamente',async t=>{
 const c=laboratorio(t)
 let vezes=0
 const fabrica=log=>{
  const worker=operarios()(log),turno=worker.turno
  worker.turno=(ctx,a)=>{
   if(a.papel==='passagem'){vezes++;return {saida:{leitura:'recusado'}}}
   if(a.papel==='codigo')return {saida:{resultado:'HANDOFF',resumo:'Revisar em outra janela'}}
   return turno(ctx,a)
  }
  return worker
 }
 await assert.rejects(exclusivo(c,()=>executar(c,{fabrica})),/não confirmou/)
 const originais=obj(c.estado).atual.revisoes
 const md=join(c.e,'T01/codigo/handoff.md'),antes=ler(md)
 await assert.rejects(exclusivo(c,()=>executar(c,{fabrica,retomar:true,assistido:true})),/não confirmou/)
 assert.equal(vezes,3)
 assert.equal(ler(md),antes)
 assert.deepEqual(obj(c.estado).atual.revisoes,originais)
 assert.equal((await doctor({cwd:c.r})).status,'BLOQUEADO')
})

test('Motor nativo · duas leituras simultâneas preservam os demais pareceres e retomam sem escritor',async t=>{
 const c=laboratorio(t),faltam=['verificacao','seguranca'],chamadas=[]
 const motor=log=>{
   const srv=operarios()(log),turno=srv.turno
   srv.turno=(ctx,a)=>{
     if(faltam.includes(a.papel))return {saida:{resultado:'HANDOFF',proxima:'Conferir o cartão'}}
     if(a.papel==='passagem')return {saida:{leitura:'incorreta'}}
     return turno(ctx,a)
   }
   return srv
 }
 await assert.rejects(exclusivo(c,()=>executar(c,{fabrica:motor})),/não confirmou/)
 const anteriores=obj(c.estado).atual.revisoes
 assert.equal(Object.keys(anteriores).length,2)
 const r=await doctor({cwd:c.r})
 assert.deepEqual(r.revisao?.pendentes?.slice().sort(),faltam.slice().sort(),JSON.stringify(r))
 assert.equal(r.recuperacao,'RECIBO_REVISAO')
 const continua=log=>{
   const srv=operarios()(log),turno=srv.turno
   srv.turno=(ctx,a)=>{
     chamadas.push(a.papel)
     assert.equal(ctx.escrita,false)
     if(a.papel==='passagem')return {saida:{leitura:a.prompt.match(/Leitura ([a-f0-9-]{36})/)[1]}}
     return turno(ctx,a)
   }
   return srv
 }
 const code=await supervisionar({primeiro:r,diagnosticar:()=>doctor({cwd:c.r}),executar:async()=>{
   await exclusivo(c,()=>executar(c,{fabrica:continua,retomar:true,assistido:true}))
   return 0
 }})
 assert.equal(code,0)
 assert.deepEqual(chamadas.sort(),[...faltam,'passagem','passagem'].sort())
 const rs=obj(join(c.e,'T01/revisao-'+r.head+'.json'))
 for(const [papel,v] of Object.entries(anteriores))assert.deepEqual(rs[papel],v)
 assert.equal(obj(c.estado).status,'AGUARDA_ACEITE')
})

function incidente(t,{codigo='INDEX_STALE',modo='repair',deixa=false,inicial=true}={}){
 const p=projeto(t), {git,fab,cmd}=p
 fs.mkdirSync(fab)
 fs.appendFileSync(join(p.root,'.git/info/exclude'),'\n/.factory/\n')
 const head=git('rev-parse','HEAD'),log=join(fab,'log')
 const arquivo=join(fab,'estado.json')
 const evento={schema:1,code:codigo,task:'pedido-812',stage:'gate',head,round:1,requiresHuman:false}
 const estado={id:evento.task,stage:'gate',branch:'main',head,round:1,...(inicial?{factoryIncident:evento}:{})}
 const salvar=()=>fs.writeFileSync(arquivo,JSON.stringify(estado))
 salvar()
 const perfil=JSON.parse(cmd(['init','--json']).stdout).profile
 const base=JSON.parse(fs.readFileSync(perfil))
 const rotina=(nome,acao)=>['node','--input-type=commonjs','-e',
   'const fs=require("fs"),arq=".factory/estado.json",s=JSON.parse(fs.readFileSync(arq)),gravar=()=>fs.writeFileSync(arq,JSON.stringify(s));fs.appendFileSync(".factory/log","'+nome+' ");'+acao]
 const check=rotina('provar','if(s.factoryIncident&&!fs.existsSync(".factory/ok"))process.exit(78)')
 const reparar=rotina('reparar','fs.writeFileSync(".factory/ok","ok")')
 const retomar=rotina('executor','if(!s.factoryIncident){s.factoryIncident='+JSON.stringify(evento)+';gravar();process.exit(1)};'+
   (deixa?'':'delete s.factoryIncident;s.stage="ready";gravar()'))
 const regra={stage:'gate',check:'health',mode:modo,idempotent:true}
 const dados={...base,locks:['.factory/ocupado'],state:'.factory/estado.json',checks:[
   {name:'health',argv:check,prepare:{onExit:[78],automatic:true,argv:reparar}}],
   resume:{stages:['gate'],argv:retomar},doctorRules:{[codigo]:regra}}
 const autorizar=()=>fs.writeFileSync(perfil,JSON.stringify(dados))
 autorizar()
 const trilha=()=>fs.existsSync(log)?fs.readFileSync(log,'utf8').trim():''
 const diagnosticar=()=>JSON.parse(cmd(['doctor','--json']).stdout)
 return {...p,dados,salvar,estado,autorizar,trilha,diagnosticar}
}
test('Evento privado · após uma pausa, A valida, repara, prova e devolve uma vez, sem depender da frase do projeto',t=>{
 const {diagnosticar,trilha,a,cmd,git}=incidente(t,{inicial:false})
 assert.equal(diagnosticar().status,'LIMPO')
 const r=a()
 assert.equal(r.status,0,r.stdout+r.stderr)
 assert.equal(trilha(),'provar executor provar reparar provar executor')
 assert.equal(git('status','--porcelain'),'')
 const logs=JSON.parse(cmd(['doctor','--incidentes','--json']).stdout)
 assert.equal(logs[0].causas[0],'REPARO_PERFIL')
 assert.equal(logs[0].resultado,'ENCERROU')
})
test('Evento persistente · saída zero não prova resolução e outra janela não repete o preparo',t=>{
 const {a,trilha}=incidente(t,{deixa:true})
 const r=a()
 assert.notEqual(r.status,0)
 assert.match(r.stdout+r.stderr,/encerramento do incidente/)
 assert.equal(trilha(),'provar reparar provar executor')
 assert.notEqual(a().status,0)
 assert.equal(trilha(),'provar reparar provar executor')
})
test('Regra vinculada · só uma prova privada pode autorizar o reparo e a tentativa esgotada aparece no diagnóstico',t=>{
 const {diagnosticar,estado,salvar,trilha,a,cmd}=incidente(t,{codigo:'TOOL_UNAVAILABLE',deixa:true})
 const evento=estado.factoryIncident
 for(const outro of [{...evento,code:'UNKNOWN'}, {...evento,task:'outra'}, {...evento,stage:'build'},
  {...evento,requiresHuman:true},{...evento,argv:['bin']},{...evento,round:2},{...evento,head:'0'.repeat(40)}]){
   estado.factoryIncident=outro;salvar()
   assert.equal(diagnosticar().status,'BLOQUEADO')
 }
 estado.factoryIncident=evento;salvar()
 assert.notEqual(cmd(['afk']).status,0)
 assert.equal(trilha(),'')
 const r=diagnosticar()
 assert.equal(r.decisao.modo,'AUTOMATICA')
 assert.equal(r.decisao.tentativasRestantes,1)
 assert.notEqual(a().status,0)
 assert.equal(diagnosticar().codigo,'CIRCUITO_ABERTO')
})
test('Seleção de aplicativo em vez de projeto · novo seletor e nenhum arquivo de projeto no motor',t=>{
 const {root,home,cmd}=projeto(t)
 const pasta=join(home,'Factory extraída')
 fs.mkdirSync(join(pasta,'motor'),{recursive:true})
 fs.writeFileSync(join(pasta,'motor','arquivos.json'),'{}')
 fs.writeFileSync(join(pasta,'motor','fabrica.mjs'),'')
 const r=cmd(['assistente',pasta],root+'\n')
 assert.match(r.stdout+r.stderr,/This is the Factory directory/)
 assert.match(r.stdout,/Project  ·  /)
 assert.ok(!fs.existsSync(join(pasta,'.factory')))
})
test('Serviço de perfil · 2 sondagens com espera e retomada somente depois do serviço responder',async t=>{
 const {dados,autorizar,diagnosticar,fab,root,trilha,home}=incidente(t,{modo:'retry',codigo:'SERVICE_OFFLINE'})
 dados.doctorRules.SERVICE_OFFLINE.onExit=[78]
 delete dados.checks[0].prepare
 dados.checks[0].argv[3]+=';'
 dados.checks[0].argv[3]=dados.checks[0].argv[3].replace('if(s.factoryIncident','if(fs.readFileSync(".factory/log","utf8").length<9&&s.factoryIncident')
 autorizar()
 assert.equal(diagnosticar().decisao.esperaMs,5000)
 const {execFile}=await import('node:child_process')
 const {promisify}=await import('node:util')
 const r=await promisify(execFile)(process.execPath,[cli,'afk','--doctor','--sem-painel','--sem-som'],{
  cwd:root,env:{...process.env,HOME:home,USERPROFILE:home,GIT_CONFIG_GLOBAL:join(home,'sem-config'),GIT_CONFIG_NOSYSTEM:'1'},timeout:35000})
 assert.match(r.stdout,/5 s/)
 assert.match(r.stdout,/10 s/)
 assert.equal(trilha(),'provar provar executor')
 assert.ok(!fs.existsSync(join(fab,'ok')))
})
test('Atividade concorrente, pausa ou regra ambígua · nenhuma ação no projeto',t=>{
 const {dados,autorizar,diagnosticar,fab,a,trilha}=incidente(t)
 for(const [file,modo] of [['ocupado','OBSERVAR'],['PAUSAR','PAUSADA']]){
   const path=join(fab,file)
   fs.writeFileSync(path,'reserva')
   assert.equal(diagnosticar().decisao.modo,modo)
   a()
   assert.equal(fs.readFileSync(path,'utf8'),'reserva')
   assert.equal(trilha(),'')
   fs.unlinkSync(path)
 }
 dados.doctorRules.INDEX_STALE.idempotent=false
 autorizar()
 assert.equal(diagnosticar().status,'BLOQUEADO')
 assert.notEqual(a().status,0)
 assert.equal(trilha(),'')
})
