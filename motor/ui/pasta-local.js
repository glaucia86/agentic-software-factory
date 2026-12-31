// Esta edição usa exclusivamente handles com permissão de leitura do navegador.
async function pastaFilha(raiz,...nomes){
 let pasta=raiz
 for(const nome of nomes)pasta=await pasta.getDirectoryHandle(nome,{create:false})
 return pasta
}
async function abrirArquivo(pasta,nome,limite=16*1024*1024,cauda=false){
 try{
   const handle=await pasta.getFileHandle(nome,{create:false})
   const f=await handle.getFile()
   if(!cauda&&f.size>limite)throw Error('Arquivo acima do limite.')
   let s=await f.slice(Math.max(0,f.size-limite)).text()
   if(cauda&&f.size>limite)s=s.slice(s.indexOf('\n')+1)
   return s.replace(/^\uFEFF/,'')
 }catch(e){if(e.name==='NotFoundError')return null;throw e}
}
async function abrirPastaV5(raiz){
 const apenasExecucao=raiz.name.toLowerCase()==='execucao'
 const e=apenasExecucao?raiz:await pastaFilha(raiz,'.factory','sprint-06','execucao')
 const d=await pastaFilha(e,'continuidade-04-22')
 let g=null
 if(!apenasExecucao)try{g=await pastaFilha(raiz,'.git')}catch{}
 return {
   ler:(nome,tipo)=>abrirArquivo(nome==='fila.csv'?e:d,nome,tipo==='log'?384*1024:16*1024*1024,tipo==='log'),
   digest:async texto=>{
     const arr=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(texto))
     return [...new Uint8Array(arr)].map(x=>x.toString(16).padStart(2,'0')).join('')
   },
   reservas:async()=>{
     const sprint=await abrirArquivo(e,'s06-auto.lock',16384)
     const pausar=(await abrirArquivo(d,'PAUSAR',16384))!==null
     let git=null,extra=null,restrito=!g
     if(g)try{
       git=await abrirArquivo(g,'fabrica-afk.lock',16384)
       extra=await abrirArquivo(g,'agentic-factory.lock',16384)
     }catch{restrito=true}
     return {sprint,git,extra,pausar,restrito}
   }
 }
}
function iniciarLocal(){
 $('app').innerHTML='<div class="card start"><div class="caps">Sprint 06 · Observador V5</div><h1>Acompanhar o Lubbli</h1><p>Veja o cartão, os pareceres, a fila física e os sinais do controlador. A leitura continua mesmo quando a execução está em pausa.</p><p>Escolha a raiz <code>C:\\Labs\\lubbli</code>. Para limitar a leitura à fila, selecione <code>.factory\\sprint-06\\execucao</code>. Nesse modo as reservas do Git não são conferidas.</p><button id="escolher" class="btn down">'+icon('link')+' Abrir pasta do Lubbli</button><p class="muted">Somente leitura · atualização a cada 2 segundos · sem envio de dados. Para inspecionar o diff, use a versão Node do pacote.</p></div>'
 $('connection').textContent='Aguardando pasta'
 const selecionar=async()=>{
   if(typeof window.showDirectoryPicker!=='function'||!window.isSecureContext){aviso('Salve este HTML e abra-o diretamente no Edge ou Chrome. Se o seletor estiver indisponível, use o pacote Node.');return}
   try{
     const handle=await window.showDirectoryPicker({mode:'read',id:'asf-v5'})
     const origem=await abrirPastaV5(handle)
     await lerV5(origem)
     pedido++;origemLocal=origem;escolha='';estado=null;ultimo='';enviada='';alertas=false
     $('mudar').hidden=false;$('notify').hidden=false;botao();aviso('')
     await carregar(true)
   }catch(e){
     if(e.name!=='AbortError')aviso('Não consegui ler a fila V5. Escolha a raiz do Lubbli ou a pasta execucao da Sprint 06 e permita a leitura.')
   }
 }
 $('escolher').onclick=selecionar
 $('mudar').onclick=selecionar
 let lendo=false
 setInterval(async()=>{if(!origemLocal||lendo)return;lendo=true;try{await carregar()}finally{lendo=false}},2000)
}
