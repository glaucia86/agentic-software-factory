import {styleText} from 'node:util'
import {texto} from '../base.mjs'
import pacote from '../../package.json' with {type:'json'}

// A mesma saída deve ser legível no terminal, no modo monocromático e em logs.
export function visual(saida=process.stdout,env=process.env){
  const cor=saida.isTTY&&env.TERM!=='dumb'&&!Object.hasOwn(env,'NO_COLOR')&&env.FORCE_COLOR!=='0'
  const pintar=(estilo,t)=>cor?styleText(estilo,t,{validateStream:false}):t
  const rgb=cor&&(env.WT_SESSION||/^(truecolor|24bit)$/.test(env.COLORTERM)||saida.getColorDepth?.()===24)
  const tituloForte=t=>rgb?'\x1b[1m\x1b[38;2;125;183;255m'+t+'\x1b[39m\x1b[22m':pintar(['bold','blueBright'],t)
  const tecla=t=>pintar(['bold','cyanBright'],t)
  const leve=t=>pintar('gray',t)
  const destaque=t=>pintar(['bold','yellow'],t)
  const ok=t=>pintar(['bold','green'],t)
  const largura=()=>Math.min(98,Math.max(20,(saida.columns||96)-1))
  const divisor=()=>leve('─'.repeat(largura()))
  function quebrar(s,n=largura()-2){
    const linhas=[]
    let atual=''
    for(let palavra of texto(s,4096).split(/\s+/u)){
      if(atual&&atual.length+1+palavra.length>n){linhas.push(atual);atual=''}
      while(palavra.length>n){
        const i=/[\uD800-\uDBFF]/.test(palavra[n-1])?n-1:n
        linhas.push(palavra.slice(0,i));palavra=palavra.slice(i)
      }
      atual=atual?atual+' '+palavra:palavra
    }
    if(atual)linhas.push(atual)
    return linhas
  }
  const corpo=s=>quebrar(s).map(l=>'  '+l).join('\n')
  const titulo=()=>'\n  '+tituloForte(largura()>=36?'Agentic Software Factory':'Agentic Factory')+
    (largura()>=27?'   '+leve('v'+pacote.version):'')+'\n'+divisor()
  const projeto=s=>'  '+tecla('Projeto')+'  ·  '+quebrar(s,largura()-14).join('\n'+' '.repeat(14))
  function diagnostico(r){
    const limite=r.codigo==='LIMITE_V5'
    const escolher=['RELEITURA_V5','RETOMAR_V5'].includes(r.codigo)
    const pronto=r.status==='LIMPO'&&r.retomavel&&r.exclusiva?.leituras?.length
    const estado=limite?'DECISÃO NECESSÁRIA':pronto?'REVISÃO PRONTA PARA RETOMAR':escolher?'AGUARDA SUA ESCOLHA':r.status
    const realcar=r.status==='BLOQUEADO'||r.status==='REPARAVEL'?destaque:ok
    const codigo=texto(r.codigo??'')
    const linhas=['','  '+realcar(texto(estado))+(codigo?(estado.length+codigo.length+6>largura()?'\n  ':'    ')+leve(codigo):'')]
    const dados=limite?['Sprint '+r.sprint,'Fila em pausa']:[r.tipo,r.sprint,r.tarefa,r.etapa,r.branch,r.head?.slice(0,12)]
    if(r.tipo)linhas.push(corpo(dados.filter(Boolean).join(' · ')))
    if(r.motivo)linhas.push(corpo(r.motivo))
    if(r.revisao)linhas.push(corpo(r.revisao.recebidos+' pareceres preservados'+
      (r.revisao.corrigir?.length?' · CORRIGIR '+r.revisao.corrigir.join(', '):'')+
      (r.revisao.pendentes?.length?' · '+(r.revisao.pendentes.length===1?'pendente ':'pendentes ')+r.revisao.pendentes.join(', '):'')))
    for(const g of r.grupos||[])linhas.push(corpo(g.regra+' · '+g.arquivos+' arquivo(s) · '+g.caminho))
    if(r.exclusiva&&r.retomavel)linhas.push(corpo('RECIBO_REVISAO · Recuperar só '+r.revisao.pendentes.join(', ')+' · uma tentativa para esta candidata'))
    else if(r.leitura&&r.retomavel)linhas.push(corpo('O controlador pedirá ao revisor que confirme a leitura.'))
    if(r.incidente&&r.decisao?.modo==='AUTOMATICA')linhas.push(corpo('Recuperação automática · '+r.decisao.tentativasRestantes+' tentativa(s) disponível(is) · '+r.decisao.esperaMs/1000+' s de espera'))
    if(r.backup)linhas.push(corpo(r.preservados+' arquivo(s) preservados em '+r.backup))
    if(r.recibo)linhas.push(corpo('Recibo · '+r.recibo))
    if(r.proxima)linhas.push('', '  '+tecla('Próximo passo'),corpo(r.proxima))
    return linhas.join('\n')
  }
  function menu(r,{novo,anexo,afk,automatica,recuperar,painel,temPasso,instalado,recibo,som}){
    const linhas=['',divisor()]
    const opcao=(k,s)=>'  '+tecla(k)+'   '+quebrar(s,largura()-5-k.length).join('\n'+' '.repeat(k.length+5))
    const item=(k,s)=>linhas.push(opcao(k,s))
    const nota=s=>linhas.push(...quebrar(s,largura()-6).map(l=>'      '+l))
    const pausa=r.codigo==='RETOMAR_V5',releitura=r.codigo==='RELEITURA_V5'
    if(temPasso&&r.status==='BLOQUEADO')item('H','Ler a passagem da coordenação')
    if(automatica)item('X','Conferir a exceção com confirmação escrita')
    if(pausa||releitura){
      item('A',pausa?'Abrir painel e confirmar a retomada da revisão em AFK':'Abrir painel e autorizar uma releitura nesta candidata')
      nota('A V5.2.3 confere a fila antes de guardar caches reconhecidos. Os pareceres, as regras de PR, a integração e o aceite humano ficam preservados.')
    }else if(anexo){
      item('C','Carregar uma especificação Markdown')
      nota('Copia o arquivo para .factory/spec.md. Você também pode salvá-lo como spec.md na raiz ou em docs/.')
      item('A','Preparar .factory e abrir o painel em leitura')
    }else if(novo){
      item('G',novo.existente?'Consultar os cartões salvos':'Gerar apenas o plano e os cartões')
      item('A','Abrir painel e implementar em branches locais')
      nota(novo.existente?'A confere o plano salvo antes de implementar.':'O Codex planeja as fatias em .factory/sprint-01/.')
      nota('A autoriza testes locais em um projeto de confiança. Sem publicação remota.')
    }else if(afk){
      item('A','Abrir painel e supervisionar em AFK')
      if(r.tipo==='v5')nota('A V5.2.3 orienta as revisões em cópia temporária. PR e integração seguem as regras da sprint. Aceite final humano.')
      else nota('Recuperação e execução seguem as autorizações do projeto.')
    }else if(recuperar&&r.tipo==='git')item('A','Abrir painel e guardar só caches conhecidos')
    else item('A','Abrir painel em leitura')
    if(automatica)nota('A mantém a pausa. Só X permite avaliar a exceção.')
    if((pausa||afk)&&r.tipo==='v5'&&!r.vinculado)nota('A também vincula o controlador verificado neste clone.')
    if((afk&&r.tipo==='v5'&&!r.exclusiva)||pausa||releitura)nota('Se a leitura falhar, A permite orientar apenas os revisores pendentes em uma cópia temporária da V5.2.3.')
    if(!novo&&r.tipo==='git'&&['LIMPO','REPARAVEL'].includes(r.status))nota('Em um clone novo, A cria .factory com exclusão local do Git.')
    if(afk||pausa||releitura)nota('Recuperações comprovadas seguem nesta sessão. Pausas manuais e decisões humanas continuam valendo.')
    if(!anexo&&!novo&&r.tipo==='git'&&r.status==='LIMPO')nota('Sem executor vinculado. Salve sua SPEC na raiz para iniciar.')
    if(recuperar)item('R','Guardar caches e conferir o Git sem executar')
    if(recibo)item('V','Devolver os caches do recibo '+recibo.id+' ao worktree')
    if(temPasso&&r.status!=='BLOQUEADO')item('H','Ler a passagem da coordenação')
    const itens=[['D','Diagnóstico · Doctor'],['I','Histórico de recuperações'],['F','Estrutura .factory'],['E','Ferramentas e skills']]
    if(painel)itens.push(['P','Painel em leitura (Ctrl+C)'])
    itens.push(['M','Som '+(som?'ligado':'desligado')+' · alternar'])
    if(instalado)itens.push(['U','Atualizar ou restaurar'])
    itens.push(['Enter','Sair'])
    linhas.push('', '  '+tituloForte('Outras opções'))
    const coluna=Math.floor(largura()/2)
    for(let i=0;i<itens.length;i++){
      const [k,v]=itens[i]
      let l=opcao(k,v)
      if(coluna>=35&&itens[i+1])l+=' '.repeat(coluna-5-k.length-v.length)+opcao(...itens[++i])
      linhas.push(l)
    }
    return linhas.join('\n')+'\n'
  }
  function linha({em,t,papel='Doctor',fase,info}){
    const nomes={verificacao:'Verificação',coordenacao:'Coordenação',seguranca:'Segurança',limpeza:'Clareza',codigo:'Código',implementador:'Engenharia',testes:'Testes','fábrica':'Factory',revisores:'Revisores'}
    const hora=new Date(em??Date.now()).toTimeString().slice(0,8)
    const id=texto(t,12),ator=texto(Object.hasOwn(nomes,papel)?nomes[papel]:papel,20)
    const rotulo=texto(fase,32).replaceAll('_',' ')
    const valor=texto(info,600).replace(/https?:\/\/(?:127\.0\.0\.1|localhost):\d+\/#\S+/gi,'[painel local]')
    const estilo=/BLOQUE|REPROV|ERRO|FALH/.test(rotulo)?v=>pintar(['bold','redBright'],v):
      /CORRIGIR|PAUSA|INTERVEN|ESPERA|ATENÇÃO|AÇÃO NECESSÁRIA/.test(rotulo)?destaque:
      /APROVADO|CONCLU|INTEGRAD|REPARADO/.test(rotulo)?ok:tituloForte
    const w=largura(),coluna=w>=74&&ator.length<=12
    const tarefa=id&&id!=='-'?id:coluna?'   ':''
    const base='  '+leve(hora)+(tarefa?'  '+tecla(tarefa):'')
    const agente=tecla(coluna?ator.padEnd(12):ator)
    const tamanho=10+(tarefa?tarefa.length+2:0)
    let l=base+(tamanho+ator.length+2>w?'\n  ':'  ')+agente
    const prefixo=tamanho+4+(coluna?12:ator.length)
    const n=prefixo+rotulo.length
    if(rotulo)l+=n>w?'\n  '+estilo(rotulo.slice(0,w-2)):'  '+estilo(rotulo)
    if(!valor)return l
    const recuo=n+2
    return w-recuo>=32?l+'  '+quebrar(valor,w-recuo).join('\n'+' '.repeat(recuo)):
      l+'\n    '+quebrar(valor,w-4).join('\n    ')
  }
  function evento(fase,mensagem,jaExibido){
    const atencao=fase==='INTERVENCAO'
    const rotulo=atencao&&cor?'EM PAUSA':texto(fase,36)
    const msg=jaExibido&&atencao?'Aguardando a decisão indicada acima.':texto(mensagem,500)
    if(saida.isTTY)return linha({fase:rotulo,info:msg})
    const pintarFase=atencao?destaque:fase==='CONCLUIDO'?ok:tecla
    if(largura()-rotulo.length<24)return '  '+pintarFase(rotulo)+'\n'+corpo(msg)
    const margem=rotulo.length+5
    return '  '+pintarFase(rotulo)+'   '+quebrar(msg,largura()-margem).join('\n'+' '.repeat(margem))
  }
  return {titulo,projeto,diagnostico,menu,linha,evento,corpo,tecla,leve}
}
export const tela=visual()
