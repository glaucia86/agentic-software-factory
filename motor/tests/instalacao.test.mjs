import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {instalar} from '../lib/instalar.mjs'
import base from '../lib/iniciar.cjs'
import {execFileSync} from 'node:child_process'

test('Atalho estável · a troca entre versões preserva a anterior, projeto e perfil e rejeita pacote incompleto',t=>{
 const home=fs.mkdtempSync(join(tmpdir(),'perfil com espaço ç-'))
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
 const app=join(home,'.agentic-factory/app'),fisico=join(home,'Área de trabalho')
 const perfil=join(home,'.agentic-factory/projects/clone')
 fs.mkdirSync(fisico)
 fs.mkdirSync(perfil,{recursive:true})
 fs.writeFileSync(join(perfil,'evidencia'),'não alterar')
 const pacote=versao=>{
   const dir=join(home,versao)
   fs.mkdirSync(join(dir,'lib'),{recursive:true})
   fs.writeFileSync(join(dir,'package.json'),JSON.stringify({version:versao}))
   fs.writeFileSync(join(dir,'fabrica.mjs'),'console.log('+JSON.stringify(versao)+')')
   fs.copyFileSync(new URL('../lib/iniciar.cjs',import.meta.url),join(dir,'lib/iniciar.cjs'))
   const arquivos=Object.fromEntries(['package.json','fabrica.mjs','lib/iniciar.cjs'].map(a=>[a,base.hash(base.ler(dir,a))]))
   fs.writeFileSync(join(dir,'arquivos.json'),JSON.stringify({formato:1,versao,arquivos}))
   return dir
 }
 const a=pacote('0.3.10'),b=pacote('0.4.0')
 const anterior=instalar(a,home,fisico)
 const ler=p=>fs.readFileSync(p,'utf8')
 assert.equal(anterior.caminho,join(fisico,'Factory Doctor.cmd'))
 assert.deepEqual(instalar(a,home,fisico),anterior)
 const presente=instalar(b,home,fisico)
 assert.equal(presente.caminho,anterior.caminho)
 assert.equal(base.selecionar(app),presente.iniciar)
 assert.match(ler(anterior.iniciar),/0\.3\.10/)
 assert.equal(execFileSync(process.execPath,[join(app,'iniciar.cjs')],{encoding:'utf8'}).trim(),'0.4.0')
 assert.equal(ler(join(perfil,'evidencia')),'não alterar')
 fs.writeFileSync(join(a,'fabrica.mjs'),'mudei')
 assert.throws(()=>instalar(a,home,fisico))
 assert.equal(base.selecionar(app),presente.iniciar)
 fs.writeFileSync(anterior.caminho,'Arquivo de outra ferramenta')
 assert.equal(instalar(b,home,fisico).caminho,join(app,'Factory Doctor.cmd'))
 assert.equal(ler(anterior.caminho),'Arquivo de outra ferramenta')
 fs.writeFileSync(presente.iniciar,'alterado')
 assert.throws(()=>base.selecionar(app))
})
