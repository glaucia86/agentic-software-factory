import {styleText} from 'node:util'
import {texto} from '../base.mjs'
import pacote from '../../package.json' with {type:'json'}

// A mesma saída deve ser legível no terminal, no modo monocromático e em logs.
export function visual(saida=process.stdout,env=process.env){
  const cor=saida.isTTY&&env.TERM!=='dumb'&&!Object.hasOwn(env,'NO_COLOR')&&env.FORCE_COLOR!=='0'
  const pintar=(estilo,t)=>cor?styleText(estilo,t,{validateStream:false}):t
  const rgb=cor&&(env.WT_SESSION||/^(truecolor|24bit)$/.test(env.COLORTERM)||saida.getColorDepth?.()===24)
  const tituloForte=t=>rgb?'\x1b[1m\x1b[38;2;246;143;84m'+t+'\x1b[39m\x1b[22m':pintar(['bold','yellowBright'],t)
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
  const titulo=()=>'\n  '+tituloForte('Agentic Factory')+'   '+leve('v'+pacote.version)+
    (largura()>=48?'     '+tecla('Factory Doctor'):'')+'\n'+divisor()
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
  function menu(r,{novo,afk,automatica,recuperar,painel,temPasso,instalado,recibo,som}){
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
    }else if(novo){
      item('A','Abrir painel e implementar em branches locais')
      nota(novo.existente?'Conferir o plano existente.':'O Codex completa os documentos e gera implementation-slices.md.')
      nota('Use em projetos de confiança. A autoriza os testes locais. Sem publicação remota.')
    }else if(afk){
      item('A','Abrir painel e supervisionar em AFK')
      if(r.tipo==='v5')nota('A V5.2.3 orienta as revisões em cópia temporária. PR e integração seguem as regras da sprint. Aceite final humano.')
      else nota('Recuperação e execução seguem as autorizações do projeto.')
    }else if(recuperar&&r.tipo==='git')item('A','Abrir painel e guardar só caches conhecidos')
    else item('A','Abrir painel em leitura')
    if(automatica)nota('A mantém a pausa. Só X permite avaliar a exceção.')
    if((pausa||afk)&&r.tipo==='v5'&&!r.vinculado)nota('A também vincula o controlador verificado neste clone.')
    if((afk&&r.tipo==='v5'&&!r.exclusiva)||pausa||releitura)nota('Se a leitura falhar, A permite orientar apenas os revisores pendentes em uma cópia temporária da V5.2.3.')
    if(novo||r.tipo==='git'&&['LIMPO','REPARAVEL'].includes(r.status))nota('Em um clone novo, A cria .factory com exclusão local do Git.')
    if(afk||novo||pausa||releitura)nota('Recuperações comprovadas seguem nesta sessão. Pausas manuais e decisões humanas continuam valendo.')
    if(!novo&&r.tipo==='git'&&r.status==='LIMPO')nota('Sem executor vinculado. Salve sua SPEC na raiz para iniciar.')
    if(recuperar)item('R','Guardar caches e conferir o Git sem executar')
    if(recibo)item('V','Devolver os caches do recibo '+recibo.id+' ao worktree')
    if(temPasso&&r.status!=='BLOQUEADO')item('H','Ler a passagem da coordenação')
    const itens=[['D','Diagnosticar de novo'],['I','Histórico de recuperações'],['F','Estrutura .factory'],['E','Ferramentas e skills']]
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
  function evento(fase,mensagem,jaExibido){
    const atencao=fase==='INTERVENCAO'
    const rotulo=atencao&&cor?'EM PAUSA':texto(fase,36)
    const msg=jaExibido&&atencao?'Aguardando a decisão indicada acima.':texto(mensagem,500)
    const pintarFase=atencao?destaque:fase==='CONCLUIDO'?ok:tecla
    if(largura()-rotulo.length<24)return '  '+pintarFase(rotulo)+'\n'+corpo(msg)
    const margem=rotulo.length+5
    return '  '+pintarFase(rotulo)+'   '+quebrar(msg,largura()-margem).join('\n'+' '.repeat(margem))
  }
  return {titulo,projeto,diagnostico,menu,evento,corpo,tecla,leve}
}
export const tela=visual()
