// Ferramenta do mantenedor. Node é a única dependência de execução do terminal.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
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
   const section={'ui/studio.mjs':'STUDIO','ui/mcp.mjs':'MCP','ui/connections.mjs':'CONNECTIONS','ui/run-view.mjs':'RUN_VIEW','ui/workspace.mjs':'WORKSPACE','ui/language.mjs':'LANGUAGE','ui/kanban.mjs':'KANBAN','ui/activity.mjs':'ACTIVITY','ui/preparation.mjs':'PREPARATION'}[arq.replaceAll('\\','/')]
   if(arq.replaceAll('\\','/')==='lib/studio-kit.mjs'){
     const p=join(root,'motor/ui/painel.html'),page=ler(p)
     const pattern=/\/\*STUDIO_KIT_INICIO\*\/[\s\S]*?\/\*STUDIO_KIT_FIM\*\//
     if(!pattern.test(page))throw Error('Studio kit missing')
     gravar(p,page.replace(pattern,()=>'/*STUDIO_KIT_INICIO*/\n'+s.replace(/^export /gm,'')+'/*STUDIO_KIT_FIM*/'))
   }
   if(section){
     const p=join(root,'motor/ui/painel.html'),pagina=ler(p)
     const start='/*'+section+'_INICIO*/',end='/*'+section+'_FIM*/'
     const i=pagina.indexOf(start),j=pagina.indexOf(end)
     if(i<0||j<=i||i!==pagina.lastIndexOf(start)||j!==pagina.lastIndexOf(end))throw Error('Bloco inválido · '+section)
     gravar(p,pagina.slice(0,i)+start+'\n'+s.replace(/^export /gm,'')+pagina.slice(j))
   }else gravar(join(root,'motor',arq),s)
 }
 // Share the native sprite artwork without shipping terminal I/O in the browser.
 const sprites=await import(pathToFileURL(join(dest,'lib/doctor/companion.mjs')).href)
 const art=await import(pathToFileURL(join(dest,'lib/doctor/afk-art.mjs')).href)
 const frames={walk:[3,4,5,6].map(i=>sprites.fabio(i)),wrench:[22,23,24,25,26,27,28,29,30,31,32,33].map(i=>sprites.fabio(i))}
 for(const action of art.actions)frames[action]=Array.from({length:12},(_,i)=>art.afkPixels(action,i+3))
 const colors=Object.fromEntries(Object.entries(sprites.palette).map(([c,rgb])=>[c,'rgb('+rgb.replaceAll(';',',')+')']))
 const animation='const fabioAtlas='+JSON.stringify({frames,colors})+';'
 const panel=join(root,'motor/ui/painel.html')
 const license=ler(join(root,'src/ui/fonts/Inter-LICENSE')).trim()
 const font=fs.readFileSync(join(root,'src/ui/fonts/inter-latin.woff2')).toString('base64')
 const css=ler(join(root,'src/ui/workspace.css')).replace('/*INTER*/',()=>`/* ${license} */
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900;font-display:swap}`)
 const html=ler(panel).replace(/\/\*SPRITES_INICIO\*\/[\s\S]+?\/\*SPRITES_FIM\*\//,()=>'/*SPRITES_INICIO*/\n'+animation+'\n/*SPRITES_FIM*/')
 if(!html.includes(animation))throw Error('Missing sprite atlas')
 if(!html.includes('/*SKIN_INICIO*/')||!html.includes('/*SKIN_FIM*/'))throw Error('Missing workspace stylesheet')
 gravar(panel,html.replace(/\/\*SKIN_INICIO\*\/[\s\S]+?\/\*SKIN_FIM\*\//,()=>'/*SKIN_INICIO*/\n'+css+'/*SKIN_FIM*/'))
}finally{fs.rmSync(dest,{recursive:true,force:true})}
