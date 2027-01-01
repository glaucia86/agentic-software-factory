// O Markdown é uma projeção do plano validado. Nunca é uma fonte de comandos.
const campo=x=>String(x).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ')
  .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/([\\\x60\[\]*_])/g,'\\$1')
const codigo=x=>'    '+JSON.stringify(x).replaceAll('\u2028',' ')
export function implementation(p,id,tarefas,ondas){
  const total=tarefas.length===1?'1 fatia selecionada.':tarefas.length+' fatias selecionadas.'
  const out=['# Plano de implementação · '+id,'','Base Git **'+campo(p.base)+'** · '+total,
    '','Este plano descreve a intenção inicial. O painel mostra o estado de execução, as provas e os pareceres.','','## Ordem de execução','']
  for(const [i,ids] of ondas.entries())out.push('- Onda '+(i+1)+' · '+ids.join(' e ')+(ids.length>1?' em paralelo, com integração na ordem indicada.':''))
  if(p.studio)out.push('','## Studio · v'+Number(p.studio.version),'',campo(p.studio.rule),'','- [ ] '+campo(p.studio.proof))
  if(p.antecipar)out.push('','## Antes de cada commit','','Rode o teste congelado e os critérios locais. Cada reprovação em revisão requer uma nova regressão que falhe na versão recusada. Repita as provas no SHA candidato.')
  if(p.validacoesFinais?.length)out.push('','## Validações no ambiente integrado','','Pendentes até a confirmação no ambiente indicado.',...p.validacoesFinais.map(x=>'- [ ] '+campo(x)))
  for(const t of tarefas){
    out.push('','## '+t.id+' · '+campo(t.titulo),'','**Referência** — '+campo(t.referencia),
      '','**Quem** — '+campo(t.quem),'','**Antes** — '+campo(t.antes),'','**Resultado esperado** — '+campo(t.depois),
      '','**Fora do escopo** — '+campo(t.fora),'','**Risco** — '+t.risco,
      '','**Depende de** — '+(t.depende.join(', ')||'Nenhuma tarefa anterior'),
      '','**Recursos compartilhados** — '+(t.recursos?.map(campo).join(', ')||(t.recursos?'Nenhum declarado':'Não mapeados')),
      '','**Arquivos permitidos** — '+t.arquivos.map(campo).join(', '),'','### Critérios de aceite','')
    for(const v of t.provas)out.push('- '+campo(v.criterio)+' — saída esperada “'+campo(v.esperado)+'”.','', '    '+codigo(v.comando),'')
    out.push('### Teste de regressão','','Escreva '+campo(t.teste)+'. Confirme a falha “'+campo(t.falha)+'” na base e repita o teste após a mudança.','',codigo(t.redGreen),
      '','**Reversão** — '+campo(t.reversao))
  }
  out.push('','## Validação do conjunto','','### Preparação e suíte','',...[...p.preparar,...p.suite].map(codigo),
    '','### Teste da integração','',codigo(p.smoke),'','A entrega exige as provas do plano e as revisões da candidata. O aceite final é humano.','')
  return out.join('\n')
}

// Uma única fonte. Cartões e roteiro são projeções estáticas do plano da sprint.
export function materiais(p,id,tarefas,ondas,{prd='',spec='',interview=false}={}){
  const docs={}
  const lista=[]
  for(const t of tarefas){
    const ticket=implementation(p,id,[t],[[t.id]])
    const corpo=ticket.slice(ticket.indexOf('## '+t.id+' · '),ticket.indexOf('## Validação do conjunto'))
    const onda=ondas.findIndex(ids=>ids.includes(t.id))+1
    docs['tickets/'+t.id+'.md']='# Sprint '+id+' · Onda '+onda+'\n\n'+corpo+
      '### Contexto da sessão\n\nComece em uma janela nova. Aos 50% salve o progresso, aos 60% prepare a passagem e aos 65% interrompa o turno. A medição vem do Codex durante a execução.\n\n'+
      '[Plano da sprint](../implementation-slices.md)\n'
    lista.push('- ['+t.id+'](tickets/'+t.id+'.md) · '+campo(t.titulo)+' · onda '+onda)
  }
  const fluxo='FLUXO-S'+id+'.md'
  const sourceLink=/\]\(\s*<?(?:\.\/)?respostas-grill-me\.md(?:#[^\s)>]*)?>?\s*\)/i
  const notice=!interview&&(sourceLink.test(prd)||sourceLink.test(spec))?[
    '',
    '> The linked file `respostas-grill-me.md` is outside this sprint. Check the original document. Get permission before copying a private interview.',
    '>',
    '> A referência a `respostas-grill-me.md` está fora desta sprint. Confira o documento de origem. Peça autorização antes de copiar uma entrevista privada.',
  ]:[]
  docs['LEIA-ME.md']=['# Sprint '+id,'','[Especificação](spec.md) · [Plano](implementation-slices.md) · [Fluxo]('+fluxo+') · [Validação](operacao/validacao.md)',
    ...notice,
    '','Os cartões são projeções do plano inicial. A fila e os pareceres correntes ficam em execucao. Use o painel para acompanhar a candidata.','','## Cartões','',...lista,''].join('\n')
  docs[fluxo]=['# Fluxo da sprint '+id,'','Base '+campo(p.base)+'. Antes de implementar, confira as dependências e as reservas.',
    '',...ondas.map((ids,i)=>'- Onda '+(i+1)+' · '+ids.join(' e ')),'',
    'Cada cartão passa pelo teste de regressão, implementação, provas e revisão independente. Uma mudança de candidata exige provas válidas para a nova versão.',
    '','Em caso de interrupção, confira a última passagem e a versão no Git. A aprovação final cabe a uma pessoa.',''].join('\n')
  docs['operacao/fabrica.md']=['# Operação local','','Abra o Doctor na raiz do clone. Use A para supervisionar ou P para observar uma fila existente.',
    '','Consulte o estado em execucao/estado.json e a passagem em execucao/HANDOFF-SESSION.md. Esses arquivos surgem durante a execução.',
    '','O Doctor preserva as reservas e as evidências. Não edite o estado para reiniciar uma tarefa. Use I para consultar incidentes.',
    '','O plano validado define os comandos e os limites de cada tarefa. Scripts desta pasta não são executados pela supervisão.',''].join('\n')
  docs['operacao/validacao.md']=['# Verificação da sprint '+id,'','Cada critério precisa de evidência atribuída à candidata. Os comandos abaixo descrevem o plano inicial.','',
    ...tarefas.flatMap(t=>['## '+t.id+' · '+campo(t.titulo),'',...t.provas.map(v=>'- '+campo(v.criterio)+' · '+campo(v.esperado)),'']),
    '## Suíte e integração','',...[...p.suite,p.smoke].map(codigo),''].join('\n')
  docs['execucao/aceite-MODELO.md']=['# Aceite humano · Sprint '+id,'','Modelo sem valor de aprovação. Registre a decisão no fluxo autorizado.','',
    '- Candidata e ambiente','- Evidências verificadas','- Critérios ainda pendentes','- Responsável e decisão',''].join('\n')
  return docs
}
