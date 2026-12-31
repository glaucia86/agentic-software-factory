// Ponto de entrada estável por usuário. Só executa um diretório conferido.
// Nenhum caminho, comando ou chave vem do projeto selecionado.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {join}=path
const hash=x=>crypto.createHash('sha256').update(x).digest('hex')
const validar=(b,m)=>{if(!b)throw Error(m)}
const versao=/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/
function comparar(a,b){
  validar(versao.test(a)&&versao.test(b),'Versão inválida.')
  const x=a.split('.'),y=b.split('.')
  for(let i=0;i<3;i++)if(+x[i]!==+y[i])return +x[i]-+y[i]
  return 0
}
function nomeSeguro(nome){
  validar(typeof nome==='string'&&nome.length<=220&&nome.split('/').every(n=>
    /^[a-zA-Z0-9_][a-zA-Z0-9_ .-]*$/.test(n)&&!/[ .]$/.test(n)&&
    !/^(con|nul|prn|aux|com\d|lpt\d)(\.|$)/i.test(n)),'Caminho inválido na instalação.')
}
function ler(base,nome){
  nomeSeguro(nome)
  let p=base
  for(const parte of nome.split('/')){
    p=join(p,parte)
    validar(!fs.lstatSync(p).isSymbolicLink(),'A pasta do aplicativo foi redirecionada.')
  }
  validar(fs.lstatSync(p).isFile(),'Arquivo ausente na instalação.')
  return fs.readFileSync(p)
}
function analisar(bytes){
  const lista=JSON.parse(bytes)
  validar(lista.formato===1&&versao.test(lista.versao)&&Object.hasOwn(lista.arquivos,'fabrica.mjs')&&
    Object.hasOwn(lista.arquivos,'package.json')&&Object.hasOwn(lista.arquivos,'lib/iniciar.cjs'),'Manifesto da Factory incompatível.')
  const usados=new Set(['arquivos.json'])
  for(const [nome,h] of Object.entries(lista.arquivos)){
    nomeSeguro(nome)
    validar(!usados.has(nome.toLowerCase())&&typeof h==='string'&&/^[0-9a-f]{64}$/.test(h),'Entrada de manifesto inválida ou repetida.')
    usados.add(nome.toLowerCase())
  }
  return lista
}
function conferir(raiz,bytes){
  const lista=analisar(bytes)
  for(const [nome,digest] of Object.entries(lista.arquivos))
    validar(hash(ler(raiz,nome))===digest,'O pacote mudou em '+nome+'. Preserve a instalação anterior.')
  validar(JSON.parse(ler(raiz,'package.json')).version===lista.versao,'Versão do motor divergente.')
  return lista
}
function validarId(id){
  validar(typeof id==='string'&&/^[.\d]+-[a-f0-9]{64}$/.test(id)&&versao.test(id.split('-')[0]),'Referência de versão inválida.')
  return id.split('-')[0]
}
function ponteiro(app,nome='ativa.json'){
  const a=JSON.parse(ler(app,nome))
  validar(a.formato===1,'Formato de versão inválido.')
  const v=validarId(a.id)
  if(a.anterior)validarId(a.anterior)
  if(a.teto)validar(comparar(a.teto,v)>=0,'Histórico de versões divergente.')
  return a
}
function motor(app,id,pasta='versoes'){
  const v=validarId(id),bytes=ler(app,pasta+'/'+id+'/arquivos.json'),dir=join(app,pasta,id)
  validar(id===v+'-'+hash(bytes),'Manifesto da versão ativa divergente.')
  const lista=conferir(dir,bytes)
  validar(lista.versao===v,'Versão de instalação divergente.')
  return {id,arquivo:join(dir,'fabrica.mjs'),lista}
}
function selecionar(app){return motor(app,ponteiro(app).id).arquivo}
function gravar(app,nome,dados){
  nomeSeguro(nome)
  const alvo=join(app,nome)
  const st=fs.lstatSync(alvo,{throwIfNoEntry:false})
  validar(!st||st.isFile()&&!st.isSymbolicLink(),'Destino de instalação irregular.')
  const p=join(app,crypto.randomUUID()+'.tmp')
  fs.writeFileSync(p,dados,{flag:'wx',mode:0o600,flush:true})
  fs.renameSync(p,alvo)
}
function exclusivo(app,fn){
  const p=join(app,'instalacao.sqlite')
  const st=fs.lstatSync(p,{throwIfNoEntry:false})
  validar(!st||st.isFile()&&!st.isSymbolicLink(),'Reserva inválida.')
  const db=new(require('node:sqlite').DatabaseSync)(p)
  try{
    db.exec('PRAGMA busy_timeout=1400; BEGIN IMMEDIATE')
    return fn()
  }finally{db.close()}
}
function voltar(app){
  return exclusivo(app,()=>{
    const a=ponteiro(app)
    validar(a.anterior,'Não há outra versão instalada para restaurar.')
    const antes=motor(app,a.anterior)
    gravar(app,'ativa.json',JSON.stringify({formato:1,id:antes.id,teto:a.teto||validarId(a.id)}))
    return antes
  })
}
function recuperar(app){
  try{return motor(app,ponteiro(app).id)}
  catch{
    return exclusivo(app,()=>{
      let a
      try{a=ponteiro(app)}catch{a=ponteiro(app,'reserva.json')}
      let v
      try{v=motor(app,a.id)}
      catch{
        try{v=motor(app,a.anterior)}
        catch{
          // A cópia local de contingência não modifica arquivos de processos abertos.
          v=motor(app,a.id,'resgate')
          console.warn('Motor incompleto. Usando a cópia local conferida de '+v.lista.versao+'.')
          return v
        }
      }
      gravar(app,'ativa.json',JSON.stringify({formato:1,id:v.id,teto:a.teto||validarId(a.id)}))
      console.warn('Instalação recuperada. Abrindo versão íntegra '+v.lista.versao+'.')
      return v
    })
  }
}
async function iniciar(app,args){
  if(Number(process.versions.node.split('.')[0])<24)throw Error('Use o Node.js 24 ou superior.')
  if(args[0]==='--voltar'){
    const v=voltar(app)
    console.log('Versão restaurada para as próximas aberturas · '+v.lista.versao)
    return
  }
  let v=recuperar(app)
  const cliente='lib/distribuicao/cliente.mjs'
  let gestor=v
  if(!Object.hasOwn(v.lista.arquivos,cliente)&&fs.existsSync(join(app,'gestor.json'))){
    try{gestor=motor(app,ponteiro(app,'gestor.json').id,'resgate')}catch{}
  }
  if(Object.hasOwn(gestor.lista.arquivos,cliente)){
    const url=require('node:url').pathToFileURL(join(path.dirname(gestor.arquivo),cliente))
    const lib=await import(url.href)
    if(args[0]==='--canal')return lib.configurar(app,args.slice(1))
    if(args[0]!=='--offline'){
      try{await lib.atualizar(app,v.id)}
      catch(e){console.warn('Atualização adiada · '+e.message+' · Versão instalada preservada.')}
      v=recuperar(app)
    }
  }else if(args[0]==='--canal')throw Error('A versão ativa ainda não oferece o gerenciador de atualizações.')
  if(args[0]==='--verificar'){console.log('Versão conferida · '+v.lista.versao);return}
  const p=require('node:child_process').spawnSync(process.execPath,[v.arquivo,'assistente'],{stdio:'inherit',shell:false})
  if(p.error)throw p.error
  process.exitCode=p.status??1
}
module.exports={selecionar,conferir,ler,hash,comparar,ponteiro,motor,gravar,exclusivo,analisar,voltar}
if(require.main===module)iniciar(__dirname,process.argv.slice(2)).catch(e=>{
  console.error('Factory Doctor · '+(e.code==='ENOENT'?'Instalação incompleta. Abra o instalador original extraído fora do projeto.':e.message))
  process.exitCode=1
})
