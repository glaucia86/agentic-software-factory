import fs from 'node:fs'
import {join,dirname} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import base from '../iniciar.cjs'
import {ativar} from '../instalar.mjs'
import {newFile,mkdir,local,requireThat as exigir} from '../perfil-io.mjs'
import {lerCanal,validar,obter,verificar} from './canal.mjs'
const registrar=(app,evento,versao,motivo)=>{
  try{fs.appendFileSync(local(app,'atualizacoes.jsonl'),JSON.stringify({em:new Date().toISOString(),evento,versao,motivo})+'\n',{mode:0o600})}catch{}
}
function materializar(app,pacote){
  const dir=fs.mkdtempSync(join(app,'candidata-'))
  try{
    for(const [nome,b] of pacote.arquivos){
      const p=local(dir,nome)
      mkdir(dirname(p))
      newFile(p,b)
    }
    newFile(join(dir,'arquivos.json'),pacote.manifesto)
    base.conferir(dir,pacote.manifesto)
    exigir(['lib/distribuicao/cliente.mjs','lib/doctor/assistente.mjs','lib/dashboard.mjs'].every(n=>pacote.arquivos.has(n)),
      'Faltam componentes do aplicativo.')
    exigir(base.ler(app,'iniciar.cjs').equals(base.ler(dir,'lib/iniciar.cjs')),'A release exige outro iniciador.')
    const r=spawnSync(process.execPath,[join(dir,'fabrica.mjs'),'--version'],{
      cwd:dir,encoding:'utf8',windowsHide:true,timeout:8000,maxBuffer:1024*64})
    exigir(r.status===0&&r.stdout.trim()===pacote.v,'Autoteste de abertura reprovado.')
    const importa=spawnSync(process.execPath,['--input-type=module','-e',
      "const {atualizar}=await import('./lib/distribuicao/cliente.mjs');const {assistente}=await import('./lib/doctor/assistente.mjs');await import('./lib/dashboard.mjs');if([atualizar,assistente].some(f=>typeof f!=='function'))process.exitCode=1"],
      {cwd:dir,encoding:'utf8',windowsHide:true,timeout:8000,maxBuffer:1024*64})
    exigir(importa.status===0,'Autoteste dos módulos reprovado.')
    base.conferir(dir,pacote.manifesto)
    return dir
  }catch(e){fs.rmSync(dir,{recursive:true,force:true});throw e}
}
export async function atualizar(app,esperada){
  let motivo='CONFIGURACAO'
  const orientacoes={
    CONFIGURACAO:'Confira a origem e a chave pública em Atualizacoes.cmd.',
    ORIGEM:'Canal indisponível. Nova consulta na próxima abertura.',
    ASSINATURA:'Confira o pacote assinado com o editor. A chave configurada foi mantida.',
    AUTOTESTE:'A candidata falhou na preparação ou no autoteste. Confira o pacote com o editor.',
    ATIVACAO:'A instalação mudou ou está ocupada. Nova consulta na próxima abertura.'
  }
  try{
    const c=lerCanal(app)
    if(!c.ativo)return
    motivo='ORIGEM'
    const bytes=await obter(c)
    if(!bytes)return
    motivo='ASSINATURA'
    const pacote=verificar(bytes,c.publica)
    const atual=base.ponteiro(app)
    if(base.comparar(pacote.v,atual.teto||atual.id.split('-')[0])<=0)return
    motivo='AUTOTESTE'
    const dir=materializar(app,pacote)
    try{
      motivo='ATIVACAO'
      base.exclusivo(app,()=>{
        exigir(JSON.stringify(c)===JSON.stringify(lerCanal(app)),'O canal mudou durante a consulta.')
        ativar(app,dir,{esperada,automatico:true})
      })
    }finally{try{fs.rmSync(dir,{recursive:true,force:true})}catch{console.warn('Pasta temporária de atualização em uso.')}}
    registrar(app,'ATIVADA',pacote.v)
    console.log('Factory atualizada · '+pacote.v+' · sessões abertas preservadas.')
  }catch(e){
    registrar(app,'ADIADA',esperada.split('-')[0],motivo)
    throw Error(motivo+' · '+orientacoes[motivo])
  }
}
function exibir(app,c){
  console.log('Factory Doctor · '+base.ponteiro(app).id.split('-')[0])
  console.log('Atualização automática · '+(c.ativo?'ligada':'desligada')+' · '+c.tipo)
  console.log('Origem · '+c.origem+'\nChave pública confiável · '+c.publica)
}
export async function configurar(app,args){
  let c=lerCanal(app)
  exibir(app,c)
  let rl
  if(!args.length){
    rl=createInterface({input:process.stdin,output:process.stdout})
    try{
      console.log('\n  C   Trocar canal     V   Voltar à versão anterior\n  A   Ativar           D   Desativar     Enter   Sair')
      const k=(await rl.question('Escolha > ')).trim().toLowerCase()
      if(!k)return
      if(k==='v'){
        if((await rl.question('Restaurar a versão anterior para as próximas aberturas? Digite VOLTAR > ')).trim()!=='VOLTAR')return
        console.log('Versão ativa · '+base.voltar(app).lista.versao)
        return
      }
      if(k==='c'){
        console.log('Use apenas a chave pública que você conferiu com o responsável pela distribuição.')
        const origem=(await rl.question('Pasta local ou endereço HTTPS do arquivo de release > ')).trim().replace(/^"(.*)"$/,'$1')
        const publica=(await rl.question('Chave pública Ed25519 em base64 > ')).trim()
        if(!origem||!publica)return
        args=['usar',origem,publica]
      }else if(['a','d'].includes(k))args=[k==='a'?'ativar':'desativar']
      else return
    }finally{rl.close()}
  }
  const [acao,origem,publica]=args
  if(acao==='status')return
  exigir(['ativar','desativar','usar'].includes(acao),'Escolha ativar, desativar, status ou usar ORIGEM CHAVE.')
  const antes=JSON.stringify(c)
  if(acao==='usar')c={formato:1,ativo:true,tipo:/^https:/i.test(origem)?'https':'pasta',origem,publica}
  else c.ativo=acao==='ativar'
  validar(c)
  base.exclusivo(app,()=>{
    exigir(JSON.stringify(lerCanal(app))===antes,'Canal alterado por outra sessão.')
    base.gravar(app,'canal.json',JSON.stringify(c))
  })
  exibir(app,c)
}
