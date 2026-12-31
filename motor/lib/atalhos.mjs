import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {local,read,exists,abs,installFile,requireThat,same} from './perfil-io.mjs'

const nome='Agentic Factory'
export const comandoCanal=Buffer.from(['@echo off','setlocal DisableDelayedExpansion',
  'title Agentic Software Factory','node.exe "%USERPROFILE%\\.agentic-factory\\app\\github.cjs"',
  'set "ret=%errorlevel%"','pause','exit /b %ret%',''].join('\r\n'))

// A entrada aponta sempre para o canal permanente. Nenhum caminho vem de um projeto.
// O Shell monta o link em uma pasta vazia e o relê antes da cópia para cada destino.
const criar=String.raw`
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$shell = New-Object -ComObject WScript.Shell
$link = $shell.CreateShortcut($env:FACTORY_LINK)
$link.TargetPath = $env:FACTORY_TARGET
$link.WorkingDirectory = [System.IO.Path]::GetDirectoryName($env:FACTORY_TARGET)
$link.IconLocation = $env:FACTORY_ICON + ',0'
$link.Description = 'Agentic Software Factory'
$link.Save()
$check = $shell.CreateShortcut($env:FACTORY_LINK)
if ($check.TargetPath -ne $env:FACTORY_TARGET) { exit 21 }
if ($check.Arguments) { exit 22 }
if (($check.IconLocation -replace ',\s*0$','') -ne $env:FACTORY_ICON) { exit 23 }
$dirs = @{
 programas = [Environment]::GetFolderPath('Programs')
 desktop = [Environment]::GetFolderPath('DesktopDirectory')
}
[Console]::Write(($dirs | ConvertTo-Json -Compress))
`
function shell({app,alvo,icone}){
  requireThat(process.platform==='win32','Atalho nativo disponível no Windows.')
  const pasta=fs.mkdtempSync(join(app,'atalho-'))
  try{
    const p=join(pasta,nome+'.lnk')
    const ps=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
    // O Shell expande nomes curtos (8.3) ao reler o atalho. Envie os caminhos completos já validados.
    const r=spawnSync(ps,['-NoProfile','-NonInteractive','-STA','-Command',criar],{
      windowsHide:true,timeout:15000,encoding:'utf8',
      env:{...process.env,FACTORY_TARGET:abs(alvo),FACTORY_LINK:p,FACTORY_ICON:abs(icone)}})
    requireThat(r.status!==21,'O destino do atalho relido pelo Windows diverge do lançador.')
    requireThat(r.status!==22,'O Windows devolveu um atalho com argumentos inesperados.')
    requireThat(r.status!==23,'O ícone do atalho relido pelo Windows diverge do original.')
    requireThat(r.status===0,'O Windows não confirmou a criação do atalho.')
    return {...JSON.parse(r.stdout),bytes:read(p)}
  }finally{fs.rmSync(pasta,{recursive:true,force:true})}
}
export function atalhosWindows(app,origem,gerar=shell,destinos){
  const alvo=local(app,nome+'.cmd'),icone=local(app,nome+'.ico')
  requireThat(read(alvo).equals(comandoCanal),'Lançador personalizado preservado.')
  installFile(icone,read(origem))
  const resultado=gerar({app,alvo,icone})
  const {programas,desktop:area}=destinos??resultado
  function gravar(dir){
    if(!dir)return
    try{
      const p=local(abs(dir),nome+'.lnk')
      installFile(p,resultado.bytes)
      return p
    }catch{return undefined}
  }
  const menu=gravar(programas),desktop=gravar(area)
  let backup
  // Só migre o .cmd idêntico da instalação antiga se o novo .lnk tiver sido salvo.
  if(desktop)try{
    const antigo=local(abs(area),nome+'.cmd')
    if(!same(antigo,alvo)&&exists(antigo)&&read(antigo).equals(comandoCanal)){
      const dir=fs.mkdtempSync(join(app,'atalho-anterior-'))
      const p=join(dir,nome+'.cmd')
      fs.renameSync(antigo,p)
      backup=p
    }
  }catch{/* OneDrive ou outra unidade indisponível. Mantenha o original. */}
  if(menu||desktop)installFile(local(app,'atalhos-v1.ok'),Buffer.from('1'))
  return {menu,desktop,backup}
}

// O canal assinado entrega o motor sem executar novamente Instalar.cmd.
export function primeiroInicio(app,icone,gerar=shell){
  if(exists(local(app,'atalhos-v1.ok'))||!exists(local(app,nome+'.cmd')))return
  return atalhosWindows(app,icone,gerar)
}
