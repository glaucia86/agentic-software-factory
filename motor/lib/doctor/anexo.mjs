import {assertSafeDocument,childEnvironment} from '../privacy.mjs'
import {lstatSync,readdirSync} from 'node:fs'
import {extname,join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {contexto,exclusivo,ok} from '../base.mjs'
import {local,exists,read,newFile,git} from '../perfil-io.mjs'
import {contextoDoctor} from './alvo.mjs'
import {criarRaiz} from './estrutura.mjs'
import {entrada} from './entrada.mjs'
import {appearance} from './visual.mjs'
import {translate} from './locale.mjs'
import {perguntar} from './terminal.mjs'

// A seleção só copia o Markdown. Não delega nem consome uma sessão do Codex.
export async function escolherSpec(){
  if(process.platform==='win32'&&process.stdin.isTTY){
    const script=`Add-Type -AssemblyName System.Windows.Forms
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
    $dlg = New-Object System.Windows.Forms.OpenFileDialog
    $dlg.Title = '${appearance.language==='en'?'Choose a technical specification':'Escolha a especificacao tecnica'}'
    $dlg.Filter = 'Markdown (*.md)|*.md'
    $dlg.RestoreDirectory = $true
    if ($dlg.ShowDialog() -eq 'OK') { [Console]::Write($dlg.FileName) }`
    const ps=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
    const r=spawnSync(ps,['-NoProfile','-STA','-Command',script],{env:childEnvironment('display'),encoding:'utf8',windowsHide:true})
    if(r.status===0)return r.stdout.trim()
  }
  return perguntar(translate(appearance.language,'Arquivo Markdown da SPEC (Enter cancela) > '))
}
export function podeAnexar(r,cwd=process.cwd(),marcas){
  if(r?.tipo!=='git'||r.status!=='LIMPO'||!r.checkpoint||r.recuperacao)return false
  const {c,a,checkpoint}=contextoDoctor(cwd,undefined,marcas)
  const fab=local(c.root,'.factory')
  return checkpoint===r.checkpoint&&a.tipo==='git'&&!exists(c.profile)&&
    (!exists(fab)||readdirSync(fab).every(n=>n==='.gitignore'))&&!git(c.root,'status','--porcelain','--untracked-files=all')&&
    !git(c.root,'branch','--list','factory-local/01')&&!entrada(cwd,marcas)
}
export async function anexar(arquivo,r,cwd=process.cwd()){
  const origem=resolve(arquivo),s=lstatSync(origem)
  ok(extname(origem).toLowerCase()==='.md'&&s.isFile()&&s.size<=300000,'Selecione um arquivo Markdown local de até 300 kB.')
  const bytes=read(origem),md=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  ok(md.trim().length>20&&md.length<=72000&&!md.includes('\0'),'Use uma SPEC em UTF-8 com 21 a 72 mil caracteres.')
  assertSafeDocument(md)
  const c=contexto(cwd,'01')
  return exclusivo(c,async marcas=>{
    ok(podeAnexar(r,cwd,marcas),'Já existe trabalho, uma reserva ou outro documento neste projeto. Confira a origem.')
    criarRaiz(c)
    ok(podeAnexar(r,cwd,marcas),'A pasta mudou durante a seleção. Nenhuma SPEC foi substituída.')
    newFile(local(c.r,'.factory/spec.md'),bytes)
    const inicio=entrada(cwd,marcas)
    ok(inicio?.origem.fonte==='.factory/spec.md'&&inicio.spec===md,'A SPEC copiada diverge do arquivo selecionado. Confira a cópia.')
    return inicio
  })
}
