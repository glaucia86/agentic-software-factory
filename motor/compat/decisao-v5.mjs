// A ficha de compatibilidade identifica a pergunta. Nunca contém uma resposta.
// O V5.2.3 limpa s.sha ao voltar a CONSTRUIR, mas conserva os achados do SHA anterior.
import {requireThat as ok} from '../lib/perfil-io.mjs'
import regra from './pedido-s06.json' with {type:'json'}
export const ficha=Object.freeze(regra)
export function conferirPedido(s,md,sinal,f=ficha){
 const o=s.ocorrencia,tarefa='T'+String(s.n).padStart(2,'0')
 ok(tarefa===f.tarefa&&s.base===f.base&&s.rodada===f.rodada&&s.fase==='CONSTRUIR'&&
   !s.sha&&!s.revisoes.length&&!s.revisaoParalela&&!s.pr&&!s.provasHumanas&&!s.validacaoPendente&&
   !s.pausaManual&&!s.requerHumano&&!s.aguardaDecisao&&sinal==='FILA_PAUSA'&&
   o?.tipo==='BLOQUEIO'&&o.origem==='PRODUTO'&&!o.requerHumano&&!o.pausaManual&&!o.codigo,
   'A fase, a base ou a ocorrência divergem do pedido de exceção conhecido. Consulte H.')
 const linhas=md.split(/\r?\n/)
 const unica=prefixo=>{
   const xs=linhas.filter(x=>x.startsWith(prefixo))
   ok(xs.length===1,'Linha ausente ou ambígua na passagem. Consulte H.')
   return xs[0].slice(prefixo.length)
 }
 const head=/^([a-f0-9]{40}) · alterações pendentes nenhuma identificada$/.exec(unica('- HEAD '))?.[1]
 const id='s06-'+tarefa.toLowerCase()
 ok(head&&head.startsWith(f.anterior)&&head!==s.base&&(!s.locaisSha||s.locaisSha===head)&&(!o.sha||o.sha===head)&&
   linhas[0].endsWith(' · '+tarefa+' · CONSTRUIR · coordenacao')&&
   unica('- Leitura ')===s.passagens.coordenacao.chave&&unica('- Fluxo ').endsWith(' · rodada '+s.rodada)&&
   unica('- Branch ')==='feat/'+id+' · worktree .factory/wt/'+id+' · base '+s.base&&
   unica('- SHA revisado ou candidato ').startsWith('pendente · PR a conferir')&&unica('- Integração ').includes(' · pareceres recebidos 0 · '),
   'O HEAD, a branch, a rodada ou a candidata da passagem não conferem. Preserve o trabalho salvo.')
 const passo=unica('- Próximo passo ')
 ok(s.proxima===f.pedido&&[f.pedido,'BLOQUEADA · '+f.pedido,'BLOQUEADA · '+f.pedido+' · '+f.pedido].includes(passo),
   'O pedido de decisão é diferente do escopo disponível. Use H.')
 const achados=Array.isArray(s.achados)?s.achados:s.achados?.pareceres
 ok(Array.isArray(achados)&&achados.length>0&&achados.every(a=>a.sha===head&&a.base===s.base&&
   ['APROVADO','CORRIGIR'].includes(a.resultado)&&a.conversa?.trim()&&(!a.motivoBloqueio||a.motivoBloqueio==='NENHUM'))&&
   new Set(achados.map(a=>a.papel)).size===achados.length&&new Set(achados.map(a=>a.conversa)).size===achados.length&&
   ['codigo','verificacao'].every(p=>achados.some(a=>a.papel===p&&a.resultado==='CORRIGIR'&&a.resumo?.trim())),
   'Os pedidos de correção da versão anterior não coincidem com o HEAD histórico.')
 return head
}
export function conferirStatus(log,r){
 const ls=log.split(/\r?\n/).map(l=>l.trim().replace(/\s+/g,' ')).filter(Boolean)
 const fixas=[r.tarefa+' · CONSTRUIR · rodada '+r.rodada+'/3','Reservas · sprint livre · Git livre',
   'Ocorrência · BLOQUEIO · PRODUTO','Sem reserva do controlador.']
 const acao=['Próxima ação · afk Ubuntu-24.04','Após conferir o trabalho salvo e resolver eventuais bloqueios · afk Ubuntu-24.04']
 ok(fixas.every(l=>ls.filter(x=>x===l).length===1)&&ls.filter(x=>acao.includes(x)).length===1&&
    ls.every(x=>fixas.includes(x)||acao.includes(x)||/^Fila física · ADIADA V\d{2}(?:-\d+)?(?:, V\d{2}(?:-\d+)?)*$/.test(x)),
   'O status da V5 não confirmou somente esta ocorrência, as reservas livres e a opção AFK. Nenhuma autorização emitida.')
}
