import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import base from '../motor/lib/iniciar.cjs'
import github from './github.cjs'

const raiz = resolve(import.meta.dirname,'..')
const motor = join(raiz,'motor')
const hash = b => createHash('sha256').update(b).digest('hex')
const ler = p => {
  if (!fs.lstatSync(join(raiz,p)).isFile()) throw Error('Arquivo irregular '+p)
  return fs.readFileSync(join(raiz,p))
}
const checar = (ok,msg) => { if (!ok) throw Error(msg) }
export function preparar({conferir=false}={}) {
  const gravar = (nome,b) => {
    if(conferir) checar(ler(nome).equals(Buffer.from(b)),nome+' está desatualizado.')
    else fs.writeFileSync(join(raiz,nome),b)
  }
  const arquivos = {}
  const versao = JSON.parse(ler('motor/package.json')).version
  checar(versao===JSON.parse(ler('package.json')).version,'As versões dos dois pacotes divergem.')
  // A distribuição usa só arquivos já rastreados. Nunca incorpora o perfil local.
  const nomes = execFileSync('git',['ls-files','-z','--','motor'],{cwd:raiz,encoding:'utf8'})
    .split('\0').filter(Boolean).map(n=>n.slice(6)).sort()
  for(const nome of nomes) {
    if(nome==='arquivos.json')continue
    checar(!/(?:^|\/)(?:node_modules|projects|\.factory)\/|\.(?:key|pem|sqlite|log|jsonl|zip)$/i.test(nome),
      'Remova os dados locais do motor.')
    arquivos[nome]=hash(base.ler(motor,nome))
  }
  checar(arquivos['lib/iniciar.cjs']===github.inicio,'Trocar o iniciador requer outra instalação.')
  // Preserva deliberadamente os bytes do manifesto 0.4.0 já distribuído.
  const itens=Object.keys(arquivos).map(n=>JSON.stringify(n)+': '+JSON.stringify(arquivos[n]))
  const conteudo='{"arquivos": {'+itens.join(', ')+'}, "formato": 1, "versao": '+JSON.stringify(versao)+'}'
  base.conferir(motor,Buffer.from(conteudo))
  if (versao==='0.4.0') checar(hash(conteudo)==='35198dc0971f5cfb7534e8a20572142840bdec920632dcf4087a79ea334fcbca',
    'Motor 0.4.0 já distribuído. Incremente a versão antes de alterá-lo.')
  gravar('motor/arquivos.json',conteudo)
  const pacote = {versao}
  for(const n of ['motor/arquivos.json','canal/instalar.mjs','canal/github.cjs']) pacote[n]=hash(ler(n))
  gravar('canal/pacote.json',JSON.stringify(pacote,null,2)+'\n')
  return versao
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log('Motor conferido · '+preparar({conferir:process.argv.includes('--conferir')}))
