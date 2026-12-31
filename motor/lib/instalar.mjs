import {homedir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {local,mkdir,abs,installFile,exists,requireThat} from './perfil-io.mjs'
import base from './iniciar.cjs'
import {prepararCanal} from './distribuicao/canal.mjs'
const {conferir,ler,selecionar,hash}=base
const atalho=Buffer.from(['@echo off','setlocal DisableDelayedExpansion','title Agentic Software Factory',
  'node.exe "%USERPROFILE%\\.agentic-factory\\app\\iniciar.cjs"','set "ret=%errorlevel%"','pause','exit /b %ret%',''].join('\r\n'))
function desktop(){
  const ps=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const s=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',
    "[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);[Console]::Write([Environment]::GetFolderPath('DesktopDirectory'))"],
    {encoding:'utf8',windowsHide:true,timeout:10000})
  if(s.status===0&&s.stdout.trim())return abs(s.stdout.trim())
}
const atalhoCanal=Buffer.from(atalho.toString().replace('iniciar.cjs"','iniciar.cjs" --canal'))
const antigo='3ef64e5310f5d7e3cf426640da3e8c4f7dbef1227c3fb9e5011851e60a59738c'
function copiar(raiz,motor,id,bytes,manifesto){
  const pasta=local(raiz,id)
  mkdir(pasta)
  for(const arq of Object.keys(manifesto.arquivos)){
    const p=local(pasta,arq)
    mkdir(dirname(p))
    installFile(p,ler(motor,arq))
  }
  installFile(local(pasta,'arquivos.json'),bytes)
  conferir(pasta,bytes)
  return pasta
}
function pasta(app,nome){
  const dir=local(app,nome)
  mkdir(dir)
  return dir
}
// Somente sob a reserva da aplicação. Nenhuma operação usa o clone, o perfil de
// execução, o Git ou as travas de outro processo do Doctor.
export function ativar(app,motor,{esperada,automatico=false}={}){
  const bytes=ler(motor,'arquivos.json'),m=conferir(motor,bytes)
  const id=m.versao+'-'+hash(bytes)
  const a=exists(local(app,'ativa.json'))?base.ponteiro(app):null
  if(esperada)requireThat(a?.id===esperada,'A seleção mudou durante a consulta.')
  if(a&&a.id!==id){
    requireThat(base.comparar(m.versao,a.teto||a.id.split('-')[0])>0,'Versão anterior ou conflitante. A instalação atual foi preservada.')
  }
  const destino=copiar(pasta(app,'versoes'),motor,id,bytes,m)
  const bootstrap=ler(destino,'lib/iniciar.cjs')
  const path=local(app,'iniciar.cjs')
  if(exists(path)&&!ler(app,'iniciar.cjs').equals(bootstrap)){
    const salvo=ler(app,'iniciar.cjs')
    requireThat(!automatico&&hash(salvo)===antigo,'Iniciador diferente do esperado. A versão atual foi preservada.')
    installFile(local(app,'iniciar-0310.cjs'),salvo)
    base.gravar(app,'iniciar.cjs',bootstrap)
  }else installFile(path,bootstrap)
  installFile(local(app,'Factory Doctor.cmd'),atalho)
  installFile(local(app,'Atualizacoes.cmd'),atalhoCanal)
  if(a?.id===id)return selecionar(app)
  let anterior
  if(a)try{base.motor(app,a.id);anterior=a.id}catch{}
  if(!anterior||!automatico)copiar(pasta(app,'resgate'),destino,id,bytes,m)
  if(!automatico&&Object.hasOwn(m.arquivos,'lib/distribuicao/cliente.mjs'))
    base.gravar(app,'gestor.json',JSON.stringify({formato:1,id}))
  const ref={formato:1,id,anterior,teto:m.versao}
  base.gravar(app,'reserva.json',JSON.stringify({formato:1,id:anterior||id,teto:m.versao}))
  base.gravar(app,'ativa.json',JSON.stringify(ref))
  return selecionar(app)
}
export function instalar(motor,home,destino){
  requireThat(Number(process.versions.node.split('.')[0])>=24,'Use Node.js 24 ou superior.')
  const bytes=ler(motor,'arquivos.json'),manifesto=conferir(motor,bytes)
  const app=local(abs(home),'.agentic-factory/app')
  mkdir(app)
  const iniciar=base.exclusivo(app,()=>{prepararCanal(app);return ativar(app,motor)})
  const nome='Factory Doctor.cmd'
  let caminho=join(app,nome)
  if(destino){
    try{const p=local(destino,nome);installFile(p,atalho);caminho=p}
    catch{console.warn('Área de trabalho preservada. Use o atalho no perfil.')}
  }
  console.log('Versão '+manifesto.versao+' pronta. Atalho permanente em '+caminho)
  console.log('Gerenciar canal e restauração · '+join(app,'Atualizacoes.cmd'))
  return {iniciar,caminho}
}
const eu=fileURLToPath(import.meta.url)
if(process.argv[1]&&resolve(process.argv[1])===eu){
  try{
    let pasta
    try{pasta=desktop()}catch{}
    instalar(dirname(dirname(eu)),homedir(),pasta)
    console.log('Instalação concluída. Nenhum projeto foi aberto. As sessões em curso continuam com a versão original.')
  }catch(e){console.error('Instalação interrompida. '+(e.code==='ENOENT'?'Extraia o pacote completo em uma pasta separada e abra Instalar.cmd.':e.message));process.exitCode=1}
}
