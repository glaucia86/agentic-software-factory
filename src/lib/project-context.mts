import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

type Source = { stack: string }
type Task = { id: string }
export function inspectProject(root: string, sources: Source[], input = '') {
  const kind = (name: string) => lstatSync(join(root, name), { throwIfNoEntry: false })
  const directory = (name: string) => kind(name)?.isDirectory() === true
  const file = (name: string) => kind(name)?.isFile() === true
  const stacks = [...new Set(sources.map((source) => source.stack))]
  const guides = [
    'AGENTS.md',
    'RULES.md',
    'rules.md',
    ...(directory('docs') ? ['docs/AGENTS.md', 'docs/rules.md'] : []),
  ]
  const seen = new Set<string>()
  const guias = guides.flatMap((name) => {
    const meta = kind(name)
    if (!meta?.isFile() || seen.has(name.toLowerCase())) return []
    seen.add(name.toLowerCase())
    if (meta.size > 65536) return [{ arquivo: name, links: 0, extenso: true }]
    const text = readFileSync(join(root, name), 'utf8')
    return [
      {
        arquivo: name,
        links: (text.match(/\]\((?!https?:|#|\/)[^)\s]+\.md(?:#[^)]*)?\)/gi) ?? []).length,
        extenso: text.split(/\r?\n/).length > 150,
      },
    ]
  })
  const indicios = ['MCP', 'RAG'].filter((pattern) =>
    new RegExp('\\b' + pattern + '\\b', 'i').test(input),
  )
  const ci =
    (directory('.github') && directory('.github/workflows')) ||
    file('.gitlab-ci.yml') ||
    file('azure-pipelines.yml')
  const tests = ['tests', 'test', '__tests__', 'spec'].some(directory)
  return { stacks, guias, indicios, ci, tests }
}
type Report = ReturnType<typeof inspectProject>
export function describeContext(report: Report): string {
  return [
    report.stacks.join(', ') || 'Stack a confirmar',
    report.guias.length + ' guia(s)',
    report.ci ? 'CI detectado' : 'CI a confirmar',
    report.tests ? 'pasta de testes detectada' : 'testes a localizar',
    ...report.indicios,
  ].join(' · ')
}
export function planningNotes(report: Report, tasks: Task[]) {
  const context = [
    '# Contexto do projeto',
    '',
    describeContext(report),
    '',
    'Leia as instruções da raiz primeiro. Consulte guias específicos apenas no escopo do cartão.',
    ...report.guias.map(
      (g) =>
        '- ' + g.arquivo + ' · ' + g.links + ' links locais' + (g.extenso ? ' · revisar extensão' : ''),
    ),
    report.guias.length
      ? ''
      : 'Sem guia na raiz. Documente comandos, limites e links curtos em AGENTS.md.',
    'A detecção usa nomes de arquivos e contagens. Confirme aplicabilidade, permissões e comandos.',
    'Confira to-tickets na fase de planejamento e tdd na implementação. Nenhuma instalação automática.',
    '',
  ]
  const harness = [
    '# Roteiro de verificação',
    '',
    'Os indicadores de testes e CI são pistas locais. Nenhum resultado é presumido.',
    'Antes de implementar, defina a prova pública, o comportamento que falha e um caso de interrupção.',
    ...(report.indicios.includes('RAG')
      ? ['- RAG · corpus fictício, fonte esperada, ausência de evidência e isolamento entre usuários.']
      : []),
    ...(report.indicios.includes('MCP')
      ? [
          '- MCP · contrato de entrada, efeito permitido, recusa e repetição segura com servidor simulado.',
        ]
      : []),
    '',
    ...tasks.map(
      (t) =>
        '- ' +
        t.id +
        ' · conferir tickets/' +
        t.id +
        '.md, teste vermelho, verde, regressão e pareceres no mesmo SHA.',
    ),
    'Registre provas externas como pendentes até confirmação. Proteja a conta, os dados de teste e o destino.',
    '',
  ]
  return { 'operacao/contexto.md': context.join('\n'), 'operacao/harness.md': harness.join('\n') }
}
