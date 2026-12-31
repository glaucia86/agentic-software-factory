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
   if(arq.replaceAll('\\','/')==='ui/kanban.mjs'){
     const p=join(root,'motor/ui/painel.html'),pagina=ler(p)
     const marker=/\/\*KANBAN_INICIO\*\/[\s\S]*?\/\*KANBAN_FIM\*\//
     if(!marker.test(pagina))throw Error('Bloco Kanban ausente.')
     gravar(p,pagina.replace(marker,()=>'/*KANBAN_INICIO*/\n'+s.replace(/^export /gm,'')+'/*KANBAN_FIM*/'))
   }else gravar(join(root,'motor',arq),s)
 }
}finally{fs.rmSync(dest,{recursive:true,force:true})}
