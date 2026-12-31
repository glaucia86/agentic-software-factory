// As regras reconhecem formatos de ferramentas. O nome do repositório nunca
// participa da decisão. Pastas vazias não têm o mesmo significado que arquivos.
import fs from 'node:fs'
import {join,posix as path} from 'node:path'
import {hash,local} from '../perfil-io.mjs'
import {exigir} from './erros.mjs'

const gradle=/^(?:[0-9]+(?:\.[0-9]+){1,3}(?:-rc-\d+)?\/(?:checksums\/(?:checksums\.lock|(?:md5|sha1|sha256|sha512)-checksums\.bin)|fileChanges\/last-build\.bin|fileHashes\/(?:fileHashes\.(?:bin|lock)|resourceHashesCache\.bin)|executionHistory\/executionHistory\.(?:bin|lock)|gc\.properties)|buildOutputCleanup\/(?:buildOutputCleanup\.lock|cache\.properties|outputFiles\.bin)|vcs-\d+\/gc\.properties)$/
const py=/^([\p{L}\p{N}_-]+)\.(?:cpython-\d{2,3}t?|pypy\d+)(?:\.opt-[12])?\.pyc$/u
const pastaProibida=/^(?:\.git|\.factory|\.agents|\.codex|\.ssh|\.env.*|\.github|node_modules|vendor)$/i
const seguro=n=>n.length<=512 && n.split('/').every(x=>x&&!/[\\:\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]|[ .]$/.test(x)&&!pastaProibida.test(x))
export function grupo(n){
  if(!seguro(n))return null
  const partes=n.split('/')
  for(const [i,x] of partes.entries()){
    if(x==='.gradle'||x==='__pycache__'){
      const nome=partes.slice(i+1).join('/')
      const regra=x==='.gradle'?'gradle':'python'
      if(!(regra==='gradle'?gradle:py).test(nome))return null
      return {regra,caminho:partes.slice(0,i+1).join('/')}
    }
  }
  if(/^[\p{L}\p{N}_.-]+\.tsbuildinfo$/u.test(path.basename(n)))return {regra:'typescript',caminho:n}
  return null
}
const travar=(v,m)=>exigir(v,'CACHE_DESCONHECIDO',m,'Confira o caminho indicado. O Doctor preservou os arquivos fora das regras.')
const filho=(p,n)=>path.join(path.dirname(p),n)
function confirmar(g,lista,rastreados){
  if(g.regra==='gradle'){
    const projeto=['build.gradle','build.gradle.kts','settings.gradle','settings.gradle.kts','gradlew'].some(n=>rastreados.has(filho(g.caminho,n)))
    const assinatura=lista.some(n=>n.endsWith('/fileHashes/fileHashes.bin')) &&
      lista.some(n=>n.endsWith('/checksums/checksums.lock')) && lista.includes('buildOutputCleanup/cache.properties')
    travar(projeto||assinatura,'Faltam marcadores de um cache Gradle em '+g.caminho)
  }
  if(g.regra==='typescript'){
    const base=path.basename(g.caminho,'.tsbuildinfo')
    travar(['tsconfig.json',base+'.json'].some(n=>rastreados.has(filho(g.caminho,n))),'Configuração TypeScript ausente em '+g.caminho)
  }
}
// Caminho pode estar na área de recuperação. Os marcadores são sempre os da árvore Git original.
export function catalogar(base,g,rastreados){
  const p=local(base,g.caminho), arquivos=[],pastas=[]
  let bytes=0
  function visitar(arq,n){
    const st=fs.lstatSync(arq)
    travar(!st.isSymbolicLink()&&st.nlink>0,'Link ou caminho irregular em '+g.caminho+'/'+n)
    if(st.isDirectory()){
      travar(g.regra!=='typescript' && pastas.length<512 && n.split('/').length<24,'Pasta inesperada ou profunda demais.')
      pastas.push(n)
      for(const x of fs.readdirSync(arq).sort()){
        const sub=n?n+'/'+x:x
        travar(seguro(sub),'Caminho reservado ou irregular dentro de '+g.caminho)
        visitar(join(arq,x),sub)
      }
      return
    }
    travar(st.isFile()&&st.nlink===1&&st.size<=64*1024*1024&&(bytes+=st.size)<=128*1024*1024&&arquivos.length<2048,'Arquivo especial, vinculado ou grande demais em '+g.caminho)
    const completo=n?g.caminho+'/'+n:g.caminho
    const regra=grupo(completo)
    travar(regra?.caminho===g.caminho&&regra.regra===g.regra,'Arquivo sem classificação segura em '+completo)
    const b=fs.readFileSync(arq)
    if(g.regra==='python'){
      const fonte=filho(g.caminho,n.match(py)[1]+'.py')
      travar(b.length>16&&b[2]===13&&b[3]===10&&rastreados.has(fonte),'Bytecode sem fonte rastreada ou cabeçalho reconhecido.')
    }
    if(g.regra==='typescript'){
      let json
      try{json=JSON.parse(b)}catch{}
      const meta=json?.program??json
      travar(/^\d+\.\d+\.\d+/.test(json?.version)&&Array.isArray(meta?.fileNames)&&Array.isArray(meta?.fileInfos),'Metadados TypeScript não reconhecidos.')
    }
    arquivos.push({nome:n,sha256:hash(b),bytes:b.length})
  }
  visitar(p,'')
  travar(arquivos.length>0,'Cache sem arquivos. Consulte o estado mais uma vez.')
  confirmar(g,arquivos.map(a=>a.nome),rastreados)
  return {regra:g.regra,caminho:g.caminho,pastas,arquivos,bytes}
}
export function planoPara(w,linhas,rastreados){
  const grupos=new Map(), outros=[]
  for(const row of linhas){
    const arq=row.slice(3), g=row.startsWith('?? ')?grupo(arq):null
    if(!g){outros.push(row);continue}
    grupos.set(g.caminho,g)
  }
  exigir(!outros.length,'TRABALHO_LOCAL',outros.length+' mudança(s) fora das regras de cache. '+outros.slice(0,5).join(' • '),
    'Confira o diff e os arquivos novos. Nenhuma alteração parcial foi autorizada.')
  travar(grupos.size<=100,'Há mais de cem grupos de cache.')
  const plano=[]
  for(const g of grupos.values()){
    travar(![...rastreados].some(x=>x===g.caminho||x.startsWith(g.caminho+'/')),'O cache contém arquivos versionados em '+g.caminho)
    const item=catalogar(w,g,rastreados)
    // Inclusive conteúdo ignorado, que o status comum não listaria.
    const visiveis=new Set(linhas.map(row=>row.slice(3)))
    travar(item.arquivos.every(x=>visiveis.has(x.nome?g.caminho+'/'+x.nome:g.caminho)),'Há arquivos ignorados dentro de '+g.caminho)
    plano.push(item)
  }
  return plano
}
