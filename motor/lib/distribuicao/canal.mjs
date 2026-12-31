import fs from 'node:fs'
import {dirname,isAbsolute} from 'node:path'
import {generateKeyPairSync,createPublicKey,createPrivateKey,verify,sign} from 'node:crypto'
import {local,exists,mkdir,newFile,requireThat as exigir} from '../perfil-io.mjs'
import base from '../iniciar.cjs'
export const arquivo='factory-release.json'
export const max=8*1024*1024
const marca='agentic-factory/estavel/v1'
const b64=x=>x.toString('base64')
export const publica=priv=>b64(createPublicKey(priv).export({type:'spki',format:'der'}))
function chave(valor){
  exigir(typeof valor==='string'&&valor.length===60,'Chave pública Ed25519 inválida.')
  const k=createPublicKey({key:Buffer.from(valor,'base64'),format:'der',type:'spki'})
  exigir(k.asymmetricKeyType==='ed25519'&&b64(k.export({format:'der',type:'spki'}))===valor,'Chave pública divergente.')
  return k
}
export function validar(c){
  exigir(c?.formato===1&&typeof c.ativo==='boolean'&&typeof c.origem==='string'&&c.origem.length<1800&&
    !/[\x00-\x1f\x7f]/.test(c.origem),'Confira a configuração do canal.')
  chave(c.publica)
  if(c.tipo==='https'){
    const u=new URL(c.origem)
    exigir(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash,'Use uma URL HTTPS direta sem credenciais ou parâmetros.')
  }else exigir(c.tipo==='pasta'&&isAbsolute(c.origem),'Use uma pasta local absoluta ou uma URL HTTPS.')
  return c
}
export function lerCanal(app){return validar(JSON.parse(base.ler(app,'canal.json')))}
export function prepararCanal(app){
  if(exists(local(app,'canal.json')))return
  const priv=dirname(app),dir=local(priv,'editor'),origem=local(priv,'receber')
  mkdir(dir);mkdir(origem)
  const p=local(dir,'assinatura.pem')
  if(!exists(p)){
    const {privateKey}=generateKeyPairSync('ed25519')
    newFile(p,privateKey.export({type:'pkcs8',format:'pem'}))
  }
  const pub=publica(createPrivateKey(base.ler(dir,'assinatura.pem')))
  const c=validar({formato:1,ativo:true,tipo:'pasta',origem,publica:pub})
  base.gravar(app,'canal.json',JSON.stringify(c))
}
export function assinar(motor,priv){
  const bytes=base.ler(motor,'arquivos.json'),m=base.conferir(motor,bytes)
  const arquivos=Object.entries(m.arquivos).map(([nome,h])=>{
    const b=base.ler(motor,nome)
    exigir(base.hash(b)===h,'Motor alterado durante a publicação.')
    return [nome,b64(b)]
  })
  const dados=Buffer.from(JSON.stringify({marca,manifesto:b64(bytes),arquivos}))
  const pacote=Buffer.from(JSON.stringify({dados:b64(dados),assinatura:b64(sign(null,dados,priv))}))
  exigir(pacote.length<=max,'Release maior que o limite do canal.')
  return pacote
}
export function verificar(bytes,pub){
  exigir(bytes.length<=max,'Release acima do limite.')
  const {dados,assinatura}=JSON.parse(bytes)
  exigir(typeof dados==='string'&&typeof assinatura==='string','Release sem assinatura.')
  const b=Buffer.from(dados,'base64')
  exigir(verify(null,b,chave(pub),Buffer.from(assinatura,'base64')),'Assinatura não reconhecida.')
  const obj=JSON.parse(b)
  exigir(obj.marca===marca&&Array.isArray(obj.arquivos)&&obj.arquivos.length<=1000,'Formato incorreto.')
  const manifesto=Buffer.from(obj.manifesto,'base64'),m=base.analisar(manifesto)
  const entradas=new Map(obj.arquivos)
  exigir(entradas.size===obj.arquivos.length&&entradas.size===Object.keys(m.arquivos).length,'Inventário divergente.')
  const arquivos=new Map()
  for(const [nome,h] of Object.entries(m.arquivos)){
    const v=entradas.get(nome)
    exigir(typeof v==='string','Arquivo ausente no pacote.')
    const conteudo=Buffer.from(v,'base64')
    exigir(base.hash(conteudo)===h,'Conteúdo da atualização divergente.')
    arquivos.set(nome,conteudo)
  }
  return {v:m.versao,arquivos,manifesto}
}
export async function obter(c){
  if(c.tipo==='pasta'){
    const p=local(c.origem,arquivo)
    if(!exists(p))return
    const st=fs.lstatSync(p)
    exigir(st.isFile()&&st.size<=max,'Release inválida ou muito grande.')
    return base.ler(c.origem,arquivo)
  }
  const res=await fetch(c.origem,{signal:AbortSignal.timeout(6500),redirect:'error',credentials:'omit',cache:'no-store'})
  exigir(res.status===200&&res.body,'Canal indisponível.')
  const lista=[]
  let n=0
  for await(const parte of res.body){
    n+=parte.length
    exigir(n<=max,'Resposta maior que o limite.')
    lista.push(parte)
  }
  return Buffer.concat(lista)
}
