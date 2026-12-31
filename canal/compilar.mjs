// Ferramenta do mantenedor. Node é a única dependência de execução do terminal.
import fs from 'node:fs'
import {join,relative,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
const root=resolve(import.meta.dirname,'..'),dest=fs.mkdtempSync(join(tmpdir(),'factory-ts-'))
const conferir=process.argv.includes('--conferir')
const ler=p=>fs.readFileSync(p,'utf8')
function gravar(p,s){
 if(conferir){
   if(ler(p)!==s)throw Error('Artefato divergente. Execute npm run build e confira '+relative(root,p))
 }else fs.writeFileSync(p,s)
}
try{
 execFileSync(process.execPath,[join(root,'node_modules/typescript/bin/tsc'),'-p',root,'--outDir',dest],{cwd:root,stdio:'inherit'})
 for(const arq of fs.readdirSync(dest,{recursive:true}).filter(n=>n.endsWith('.mjs'))){
   const src='src/'+arq.replaceAll('\\','/').replace(/\.mjs$/,'.mts')
   const s='// Gerado por TypeScript 7. Edite '+src+'.\n'+ler(join(dest,arq))
   const section={'ui/language.mjs':'LANGUAGE','ui/kanban.mjs':'KANBAN','ui/activity.mjs':'ACTIVITY','ui/preparation.mjs':'PREPARATION'}[arq.replaceAll('\\','/')]
   if(section){
     const p=join(root,'motor/ui/painel.html'),pagina=ler(p)
     const start='/*'+section+'_INICIO*/',end='/*'+section+'_FIM*/'
     const i=pagina.indexOf(start),j=pagina.indexOf(end)
     if(i<0||j<=i||i!==pagina.lastIndexOf(start)||j!==pagina.lastIndexOf(end))throw Error('Bloco inválido · '+section)
     gravar(p,pagina.slice(0,i)+start+'\n'+s.replace(/^export /gm,'')+pagina.slice(j))
   }else gravar(join(root,'motor',arq),s)
 }
}finally{fs.rmSync(dest,{recursive:true,force:true})}
