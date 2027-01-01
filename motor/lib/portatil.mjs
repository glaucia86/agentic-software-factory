import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const ler=x=>readFileSync(new URL(x,import.meta.url),'utf8').replace(/\r\n/g,'\n')
const digest=x=>createHash('sha256').update(x).digest('base64')
export function gerarHTML(pacote){
 const ui=ler('../ui/painel.html')
 const comum=ler('./telemetria.mjs').replaceAll('export function ','function ')
 const extrato=comum+'\n'+ler('../compat/v5-leitura.mjs').replace(/^import .*telemetria.*\n/,'').replace('export function revisoesV5','function revisoesV5').replace('export async function lerV5','async function lerV5')
 const codigo=ler('../ui/pasta-local.js')
 const down=pacote?'<a class="btn down" download="ai-soft-factory-local-0.4.1.tgz" href="data:application/gzip;base64,'+pacote.toString('base64')+'">Salvar pacote .tgz</a>':''
 // The offline observer only keeps preferences in memory.
 const pagina=ui.replace('/*PORTATIL*/false','true')
    .replace(/\/\*STUDIO_KIT_INICIO\*\/[\s\S]*?\/\*STUDIO_FIM\*\//,'function mountStudio(){document.getElementById("studioButton")?.setAttribute("hidden","")}')
    .replace(/\/\*CONNECTIONS_INICIO\*\/[\s\S]*?\/\*CONNECTIONS_FIM\*\//,'function mountConnections(){document.getElementById("privacyButton")?.setAttribute("hidden","")}')
    .replace(/\/\*PREFERENCES\*\/.*?\/\*END_PREFERENCES\*\//g,'')
    .replace('<title>Factory · Painel local</title>','<title>Lubbli · Sprint 06 · Observador V5</title>')
    .replace('<button class="btn" id="notify"',()=>down+'<button class="btn" id="mudar" hidden>Trocar pasta</button><button class="btn" id="notify"')
    .replace(/const res=await fetch\(.*?novo=await res\.json\(\)/s,"throw Error('Leitura externa desabilitada.')")
    .replace("const gravacao=/*GRAVACAO*/null",()=>extrato+'\n'+codigo+'\nconst gravacao=null')
 const css=digest(pagina.match(/<style>([\s\S]*?)<\/style>/)[1])
 const js=digest(pagina.match(/<script>([\s\S]*?)<\/script>/)[1])
 const regra="default-src 'none'; connect-src 'none'; form-action 'none'; base-uri 'none'; img-src data:; font-src data:; script-src 'sha256-"+js+"'; style-src 'sha256-"+css+"'"
 return pagina.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+regra+'">')
}
