import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
const pedidos=['grill-me','write-a-prd','to-prd','to-spec','to-tickets','tdd','find-skills','code-review','code-review-and-quality','clean-code','ponytail','ponytail-review','handoff']
function locais(raiz){
 const aparicoes=new Map()
 let incompleta=false
 const pilha=[[raiz,0]]
 let n=0
 while(pilha.length&&n++<900){
   const [dir,prof]=pilha.pop()
   try{
     const st=fs.lstatSync(dir,{throwIfNoEntry:false})
     if(!st)continue
     if(st.isSymbolicLink()){incompleta=true;continue}
     if(!st.isDirectory())continue
     const skill=join(dir,'SKILL.md')
     const guia=fs.lstatSync(skill,{throwIfNoEntry:false})
     if(guia?.isFile()){
       const fd=fs.openSync(skill,'r')
       try{
         const b=Buffer.alloc(8192)
         const cab=b.subarray(0,fs.readSync(fd,b,0,b.length,0)).toString('utf8').replace(/^\uFEFF/,'').split(/^---\s*$/m)[1]||''
         const nome=cab.match(/^name:\s*['"]?([\w-]+)['"]?\s*$/m)?.[1]
         if(nome)aparicoes.set(nome,(aparicoes.get(nome)||0)+1)
         else incompleta=true
       }finally{fs.closeSync(fd)}
     }else if(prof<4){
       for(const item of fs.readdirSync(dir,{withFileTypes:true})){
         if(item.name.startsWith('.')||item.name==='node_modules')continue
         if(item.isDirectory()||item.isSymbolicLink())pilha.push([join(dir,item.name),prof+1])
       }
     }
   }catch{incompleta=true}
 }
 return {aparicoes,incompleta:incompleta||pilha.length>0}
}
export function inventarioSkills(raiz,home=homedir(),codexHome=process.env.CODEX_HOME||join(home,'.codex')){
 const escopos=[['Usuário',join(home,'.agents','skills')],['Codex local',join(codexHome,'skills')],['Raiz',join(resolve(raiz),'.agents','skills')]]
 const wt=join(raiz,'.factory','wt')
 if(fs.lstatSync(wt,{throwIfNoEntry:false})?.isDirectory())for(const d of fs.readdirSync(wt,{withFileTypes:true})){
   if(d.isDirectory()&&/^s[a-z0-9-]+-t\d{2,3}(-previa)?$/i.test(d.name))escopos.push([d.name,join(wt,d.name,'.agents','skills')])
 }
 const tabela=escopos.map(([local,path])=>{
   const {aparicoes,incompleta}=locais(path)
   return {local,parcial:incompleta,nomes:pedidos.filter(k=>aparicoes.has(k)).map(k=>k+(aparicoes.get(k)>1?' (repetida)':''))}
 })
 return tabela
}
export function exibirSkills(raiz,tr=s=>s){
 console.log(tr('Inventário de arquivos')+' · '+pedidos.join(', '))
 const lista=inventarioSkills(raiz)
 for(const {local,nomes,parcial} of lista)console.log(tr(local)+'  ·  '+(nomes.map(n=>n.replace(' (repetida)',tr(' (repetida)'))).join(', ')||tr('sem correspondência'))+(parcial?'  · '+tr('leitura parcial'):''))
 console.log(tr('O escopo Usuário é compartilhado neste ambiente. As linhas dos worktrees mostram apenas arquivos próprios.'))
 console.log(tr('Não foram seguidos links de pastas. Um arquivo localizado não comprova habilitação. Confirme o catálogo no Codex antes da próxima fila.'))
}
