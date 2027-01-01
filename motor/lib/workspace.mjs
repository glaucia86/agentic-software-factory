// A coordenação de vários clones é intencionalmente de planejamento.
// Nenhum campo do manifesto pode fornecer comandos, remoto ou permissões.
import fs from 'node:fs'
import {join} from 'node:path'
import {abs,same} from './perfil-io.mjs'
import {hash,git,ok,segDir,contexto,ler,serial,sha} from './base.mjs'
const nome='factory.workspace.json'
const chave=x=>x.normalize('NFC').trim().toLowerCase()
const regular=x=>fs.lstatSync(x,{throwIfNoEntry:false})
const existe=x=>!!regular(x)
const codigo=x=>typeof x==='string'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,35}$/.test(x)
export const detectar=r=>existe(join(r,nome))&&!existe(join(r,'.git'))
function ondas(rs){
  const saida=[],feitos=new Set()
  while(feitos.size<rs.length){
    const livres=rs.filter(x=>!feitos.has(x.id)&&x.depende.every(y=>feitos.has(y)))
    ok(livres.length,'Ciclo entre repositórios. Divida a mudança de contrato em etapas compatíveis.')
    const a=livres[0],b=livres.slice(1).find(x=>x.recursos&&a.recursos&&!x.recursos.some(r=>a.recursos.map(chave).includes(chave(r))))
    const grupo=b?[a.id,b.id]:[a.id]
    grupo.forEach(y=>feitos.add(y));saida.push(grupo)
  }
  return saida
}
// One atomic Git report avoids spawning three processes per repository on Windows.
export function workspaceStatus(dir){
  const parts=git(dir,'status','--porcelain=v2','--branch','-z','--untracked-files=all').split('\0')
  const head=parts.find(x=>x.startsWith('# branch.oid '))?.slice(13)
  const branch=parts.find(x=>x.startsWith('# branch.head '))?.slice(14)
  ok(sha(head)&&branch&&branch!=='(detached)','Use uma branch com commit de base.')
  return {head,branch,situacao:parts.some(x=>x&&!x.startsWith('# '))?'ALTERACOES':'LIMPO'}
}
export function mapear(raiz,registrar=false){
  const r=abs(raiz),p=join(r,nome),st=regular(p)
  ok(detectar(r)&&st.isFile()&&st.size<65536,'Use uma pasta de coordenação separada com '+nome+'.')
  const doc=ler(p),m=JSON.parse(doc),lista=m.repositorios
  ok(m.versao===1&&Array.isArray(lista)&&lista.length>=2&&lista.length<=30,'Informe de 2 a 30 repositórios e versao 1.')
  const ids=lista.map(x=>x.id)
  ok(ids.every(codigo)&&new Set(ids.map(chave)).size===ids.length,'Use IDs curtos, distintos e sem espaços.')
  const vistos=new Set()
  const repositorios=lista.map(({id,pasta,depende,recursos})=>{
    ok(typeof pasta==='string'&&/^[\p{L}\d_][\p{L}\d._ -]{0,99}$/u.test(pasta)&&!/[ .]$/.test(pasta),'Pasta inválida. Use o nome de uma subpasta direta.')
    ok(Array.isArray(depende)&&depende.every(x=>ids.includes(x)&&x!==id)&&new Set(depende).size===depende.length,'Confira dependências de '+id+'.')
    ok(recursos===undefined||Array.isArray(recursos)&&recursos.every(x=>typeof x==='string'&&x.trim()&&x.length<96),'Recursos inválidos em '+id+'.')
    const dir=segDir(r,pasta)
    ok(existe(join(dir,'.git')),'Falta o clone de '+id+'.')
    const c=contexto(dir,'01')
    // Git for Windows may expand a short user path, even under a temporary directory.
    const common=abs(c.common)
    ok(same(abs(c.r),abs(dir))&&![...vistos].some(other=>same(other,common)),'Clone repetido ou raiz incorreta · '+id)
    vistos.add(common)
    const {branch,head,situacao:workingCopy}=workspaceStatus(dir)
    const ativo=existe(c.lock)||existe(join(c.common,'agentic-factory.lock'))||
      existe(join(segDir(c.r,'.factory','sprint-06','execucao'),'s06-auto.lock'))
    const situacao=ativo?'RESERVADA':workingCopy
    return {id,pasta,depende,recursos,branch,head,situacao}
  })
  const plano={somenteLeitura:true,manifesto:hash(doc),repositorios,ondas:ondas(repositorios)}
  const dados=serial(plano),arquivo='coord-'+hash(dados).slice(0,20)+'.json'
  if(registrar){
    const dir=segDir(r,'.factory'),destino=join(dir,arquivo)
    fs.mkdirSync(dir,{recursive:true})
    if(existe(destino))ok(regular(destino).isFile()&&ler(destino)===dados,'Plano prévio alterado. Preservado.')
    else fs.writeFileSync(destino,dados,{flag:'wx',mode:0o600,flush:true})
  }
  return {...plano,arquivo}
}
export function visao(plano,escolha){
  const rs=plano.repositorios,id=x=>'T'+String(rs.findIndex(y=>y.id===x)+1).padStart(2,'0')
  const itens=rs.map(x=>({id:id(x.id),titulo:x.id,branch:x.branch,sha:x.head.slice(0,12),estado:x.situacao,depende:x.depende.map(id),
    onda:plano.ondas.findIndex(g=>g.includes(x.id))+1,recursos:x.recursos,provas:[],arquivos:[],revisoes:[]}))
  ok(!escolha||itens.some(x=>x.id===escolha),'Repositório desconhecido.')
  return {id:'Multi',workspace:true,itens,ondas:plano.ondas,atual:escolha||'T01',foco:'T01',status:'MAPA',eventos:[]}
}
export async function abrirWorkspace(dir,web=true,waitForMenu){
  const p=mapear(dir,true)
  console.log('Planejamento multi-repo · sem execução ou autorização de merge')
  p.ondas.forEach((x,i)=>console.log('Onda '+(i+1)+' · '+x.join(' + ')))
  console.log('Fotografia inicial · .factory/'+p.arquivo)
  if(!web)return
  const {painelWeb,servir,abrir}=await import('./dashboard.mjs')
  let ate=0,atual=p
  const read=(_,escolha)=>{
    if(Date.now()>ate){
      const novo=mapear(dir)
      ok(novo.manifesto===p.manifesto,'Manifesto mudou. Reabra o painel.')
      atual=novo;ate=Date.now()+12000
    }
    return visao(atual,escolha)
  }
  if(waitForMenu){
    const panel=await servir({studioRoot:dir},read)
    try{abrir(panel.url);await waitForMenu(panel.url)}
    finally{await panel.fechar()}
    return
  }
  await painelWeb({studioRoot:dir},true,read)
  console.log('Ctrl+C fecha a leitura. Nenhum executor foi iniciado.')
}
