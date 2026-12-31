// Menu de decisão separado de A, --fix, perfis em lote e da API HTTP.
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {unlinkSync} from 'node:fs'
import {homedir} from 'node:os'
import {basename} from 'node:path'
import {ficha,conferirPedido,conferirStatus} from './decisao-v5.mjs'
import {comporDecisao} from './turno-decisao-v5.mjs'
import {PIN,LEGADO,verificarProcessosV5} from './doctor-v5.mjs'
import {read,newFile,local,hash,json,fileId,exists,git,now,requireThat as ok,abs,same,str} from '../lib/perfil-io.mjs'
import {lease} from '../lib/perfis.mjs'
import {contextoDoctor} from '../lib/doctor/alvo.mjs'
import {verificarHistorico} from '../lib/doctor/index.mjs'
import {historico} from '../lib/doctor/memoria.mjs'
import {apresentar,confirmacao,consumir,registro,documento} from '../lib/doctor/decisao.mjs'
import {perguntar} from '../lib/doctor/terminal.mjs'

function status(arquivo,digest,r){
  ok(fileId(arquivo)===digest,'O controlador mudou.')
  const t=spawnSync(process.execPath,[arquivo,'status'],{encoding:'utf8',windowsHide:true,timeout:45000})
  ok(t.status===0&&!t.error&&fileId(arquivo)===digest,'O controlador não confirmou o estado. Fila preservada.')
  conferirStatus(t.stdout,r)
}
function situacao(proprias){
  ok(process.platform==='win32'&&process.stdin.isTTY&&process.stdout.isTTY,'A decisão requer o terminal interativo do Windows.')
  verificarProcessosV5()
  const {c,a,selo}=contextoDoctor(process.cwd(),LEGADO,proprias,conferirPedido)
  ok(a.tipo==='v5'&&a.vinculado&&!a.retomavel&&same(local(abs(homedir()),'.agentic-factory/projects/'+basename(c.dir)),c.dir),
    'A decisão exige a V5 vinculada no perfil local.')
  verificarHistorico(local(c.dir,'doctor'))
  ok(!historico().some(x=>x.incompleto),'Recuperação anterior sem encerramento confirmado. Preserve os comprovantes.')
  const p=json(c.profile),controller=local(c.dir,p.controller)
  ok(p.controllerHash===PIN&&fileId(controller)===PIN&&p.distro==='Ubuntu-24.04','Confira o controlador V5.2.3 vinculado.')
  ok(!git(a.wt,'status','--porcelain=v1','--untracked-files=all','--ignore-submodules=none'),'Há alterações locais no worktree. Preserve os arquivos.')
  const recibo=registro(c,a)
  ok(![recibo,recibo+'.estado',recibo+'.uso'].some(exists),'Tentativa já registrada ou interrompida. Não repetir esta construção.')
  const r={...a,selo,escopo:ficha.escopo,recibo,estadoId:fileId(a.estado),estadoHash:hash(str(a.estado)),
    handHash:hash(str(a.docs[1])),filaHash:hash(str(a.docs[2])),passagem:json(a.estado).atual.passagens.coordenacao.digest}
  return {r,controller,c}
}

export async function consultarDecisao(){
  const {r,c,controller}=situacao()
  status(controller,PIN,r)
  const quando=now(),reciboHash=hash(documento(r,quando))
  const fonte=read(controller)
  ok(hash(fonte)===PIN,'A versão original mudou.')
  const codigo=comporDecisao(fonte.toString('utf8'),{...r,reciboHash})
  const sintaxe=spawnSync(process.execPath,['--input-type=module','--check'],{input:codigo,timeout:15000,windowsHide:true})
  ok(sintaxe.status===0,'A sintaxe da cópia temporária não foi confirmada. Nada iniciado.')
  console.log('\n'+apresentar(r)+'\nA decisão será enviada à coordenação em uma cópia temporária da V5.2.3. O original será preservado.')
  const resposta=await perguntar('Para autorizar e iniciar AFK, digite '+confirmacao(r)+' ou Enter para manter a pausa > ')
  if(resposta!==confirmacao(r)){console.log('Sem confirmação. Pausa preservada.');return}
  const instante=now()
  return emitir=>{
    const trava=lease(c.mutex)
    const arq=local(c.dir,'decisao-'+randomUUID()+'.mjs'),digest=hash(codigo)
    let criado=false
    try{
      const checar=()=>{
        const atual=situacao(new Map([[c.mutex,trava.owner]]))
        ok(trava.valid()&&atual.r.selo===r.selo&&atual.controller===controller&&atual.r.recibo===r.recibo&&
          fileId(arq)===digest&&Date.now()-Date.parse(instante)<120000,'O checkpoint mudou ou a confirmação expirou.')
      }
      newFile(arq,codigo);criado=true
      checar()
      status(controller,PIN,r);status(arq,digest,r)
      checar()
      const recibo=consumir(c,r,resposta,quando)
      ok(fileId(recibo)===reciboHash&&fileId(arq)===digest&&fileId(controller)===PIN&&trava.valid(),'A entrega da decisão não foi confirmada.')
      verificarProcessosV5()
      emitir('EXECUTAR','Uma construção autorizada nesta rodada. Aguardando a coordenação da V5.2.3.')
      const res=spawnSync(process.execPath,[arq,'afk','Ubuntu-24.04'],{stdio:'inherit',shell:false})
      ok(!res.error&&Number.isInteger(res.status)&&exists(recibo+'.uso'),'Sem confirmação de partida ou de encerramento. Não repita a decisão.')
      return res.status
    }finally{
      try{if(criado&&exists(arq)&&fileId(arq)===digest)unlinkSync(arq)}finally{trava.close()}
    }
  }
}
