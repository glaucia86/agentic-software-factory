import { createStudio } from '../studio.mjs'
import { studioKit } from '../studio-kit.mjs'
import { appearance } from './visual.mjs'
import { opcao, perguntar } from './terminal.mjs'
import { detectar } from '../workspace.mjs'
import { root } from '../base.mjs'

export async function studioMenu(dir, options = {}) {
  const en = (options.language ?? appearance.language) === 'en'
  const k = studioKit(en),
    { t } = k
  const out = options.write ?? console.log
  const key = options.key ?? ((s) => opcao(s, true))
  const ask = options.input ?? perguntar
  const ok = async () =>
    (await key(t('  S confirms · Enter cancels > ', '  S confirma · Enter cancela > '))) === 'S'
  const studio = options.studio ?? createStudio(detectar(dir) ? dir : root(dir))
  const choose = async (items, label, display = (x) => x.label) => {
    items.forEach((x, i) => out('  ' + (i + 1) + '  ' + display(x)))
    if (!items.length) return
    return items[Number(await ask('  ' + label + ' > ')) - 1]
  }
  const pick = async (items, defaults, label, display) => {
    items.forEach((x, i) =>
      out('  ' + (i + 1) + (defaults.includes(x.id) ? '  ✓  ' : '     ') + display(x)),
    )
    const input = await ask(
      '  ' +
        label +
        t(
          ' · Numbers separated by commas · Enter keeps ✓ > ',
          ' · Números separados por vírgula · Enter mantém ✓ > ',
        ),
    )
    if (!input) return defaults
    const ids = input.split(',').map((n) => items[Number(n.trim()) - 1]?.id)
    if (!ids.length || !ids.every(Boolean) || new Set(ids).size !== ids.length)
      throw Error('STUDIO_INPUT')
    return ids
  }
  const repoName = (p) =>
    p.label +
    ' · ' +
    (p.stacks.join(', ') || t('Other stack', 'Outra stack')) +
    ' · ' +
    p.head.slice(0, 8) +
    (p.depends.length ? ' ← ' + p.depends.join(', ') : '') +
    (p.status === 'LIMPO' ? '' : t(' · Check local changes', ' · Verifique a cópia local'))
  const title = t('Instruction studio', 'Ateliê de instruções')
  let selected = '',
    team = options.team
  const tty = options.key || (process.stdin.isTTY && process.stdout.isTTY)
  try {
    for (;;) {
      const s = studio.view()
      const v = s.history.find((x) => k.link(x) === selected) ?? s.history[0]
      const projects = s.projects
      out(
        '\n  ◆  ' +
          title +
          '  /  ' +
          (s.multi ? t('Workspace', 'Vários repositórios') : projects[0].label),
      )
      out(
        t(
          '  Set one rule. Pick where it applies. Check what happened.',
          '  Escreva uma regra, escolha onde ela vale e confira o resultado.',
        ),
      )
      if (team) {
        for (const [, label, task] of k.roles) out('  ' + label + ' · ' + task)
        team = false
      }
      const request = (action, data = {}) =>
        studio.request({ action, revision: s.revision, key: v ? k.link(v) : '', ...data })
      const scoped = projects.filter((x) => v?.scope.includes(x.id))
      if (v) {
        const status = k.progress(s, v)
        out(
          '  v' +
            v.version +
            ' · ' +
            v.rule +
            '\n  ' +
            t('Expected', 'Resultado esperado') +
            ' · ' +
            v.proof,
        )
        scoped.forEach((p) =>
          out(
            '  ' +
              repoName(p) +
              (p.queued ? t(' · Linked to next plan', ' · Reservada para o próximo plano') : ''),
          ),
        )
        out('  ' + t('Team', 'Equipe') + ' · ' + v.roles.map((id) => k.role(id)[1]).join(' + '))
        out(
          '  ' +
            k.statusLabel(status.status) +
            ' · ' +
            status.missing.length +
            ' ' +
            t('missing results', 'resultados pendentes'),
        )
        for (const n of status.notes.slice(0, 8))
          out(
            '  ' +
              (n.repo === '*' ? t('Joint test', 'Prova conjunta') : n.repo) +
              ' · ' +
              (n.role
                ? k.role(n.role)[1]
                : n.kind === 'pass'
                  ? t('Pass', 'Passou')
                  : t('Fail', 'Falhou')) +
              ' · ' +
              n.note,
          )
      } else {
        out(t('  No saved rules. Create one with N.', '  Nenhuma regra salva. Comece com N.'))
        for (const p of projects) out('  ' + repoName(p))
      }
      const local = projects.find((x) => x.queuedRule)
      if (local)
        out(
          '  ' +
            t('Reserved for next plan', 'Reservada para o próximo plano') +
            ' · ' +
            local.queuedRule +
            ' · ' +
            local.queuedProof +
            '\n  U  ' +
            t('Remove reservation', 'Remover reserva'),
        )
      if (!tty) return
      out(
        t('  N  New rule', '  N  Nova regra') +
          (v
            ? t(
                '    L  Library    E  New version\n  A  Ask one agent    R  Record test    P  Next plan',
                '    L  Biblioteca    E  Nova versão\n  A  Consultar um agente    R  Registrar teste    P  Próximo plano',
              )
            : ''),
      )
      const cmd = await key(t('  Choose · Enter goes back > ', '  Escolha · Enter volta > '))
      if (!cmd) return
      try {
        if (cmd === 'N' || (cmd === 'E' && v)) {
          const old = cmd === 'E' ? v : null
          out('\n  1/3 · ' + t('What should happen?', 'O que deve acontecer?'))
          const base = old ?? (await choose(k.templates, t('Starting point', 'Ponto de partida')))
          if (!base) continue
          if (base.rule) out('  ' + base.rule)
          const rule =
            (await ask(
              t('  Rule · Enter keeps the example > ', '  Regra · Enter mantém o exemplo > '),
            )) || base.rule
          if (base.proof) out('  ' + base.proof)
          const proof =
            (await ask(t('  How will you verify it? > ', '  Como você vai conferir? > '))) || base.proof
          if (!rule || !proof) continue
          out('\n  2/3 · ' + t('Where does it apply?', 'Onde vale?'))
          const topic = old?.topic ?? base.id
          const scope = await pick(
            projects,
            old
              ? old.scope.filter((id) => projects.some((p) => p.id === id))
              : projects.map((r) => r.id),
            t('Repositories', 'Repositórios'),
            repoName,
          )
          const { downstream, needed } = k.impact(projects, scope)
          if (downstream.length || needed.length)
            out(
              t(
                '  Outside selection · check dependencies',
                '  Fora da seleção · confira as dependências',
              ) +
                ' · ' +
                [...new Set([...downstream, ...needed].map((p) => p.label))].join(', '),
            )
          out('\n  3/3 · ' + t('Who can help?', 'Quem pode ajudar?'))
          const roles = await pick(
            k.roles.map(([id, label, task]) => ({ id, label, task })),
            old?.roles ?? k.recommend(topic, scope),
            t('Roles', 'Papéis'),
            (r) => r.label + ' · ' + r.task,
          )
          out(
            '  ' +
              rule +
              '\n  ' +
              proof +
              '\n  ' +
              scope.join(', ') +
              ' · ' +
              roles.map((x) => k.role(x)[1]).join(', '),
          )
          out(
            t(
              '  Save locally? No model call or change to the repositories.',
              '  Salvar localmente? Nenhuma consulta ao modelo ou alteração nos repositórios.',
            ),
          )
          if (await ok()) {
            const saved = await request('save', {
              key: old ? k.link(old) : '',
              draft: { rule, proof, scope, roles, topic },
            })
            selected = k.link(saved.history[0])
          }
          continue
        }
        if (cmd === 'U' && local) {
          if (await ok()) await request('unpin', { key: '', repo: local.id })
          continue
        }
        if (!v) continue
        if (cmd === 'L') {
          const choice = await choose(
            s.history,
            t('Select version', 'Selecionar versão'),
            (x) => 'v' + x.version + ' · ' + x.rule,
          )
          if (choice) selected = k.link(choice)
          continue
        }
        if (!['A', 'R', 'P'].includes(cmd)) continue
        const candidates =
          cmd === 'R' && scoped.length > 1
            ? [...scoped, { id: '*', label: t('All together', 'Todos juntos') }]
            : scoped
        const p =
          candidates.length === 1
            ? candidates[0]
            : await choose(candidates, t('Which project?', 'Qual projeto?'))
        if (!p) continue
        const repo = p.id
        if (cmd === 'R') {
          const outcome = await key(
            t(
              '  1  Passed    2  Failed · Enter cancels > ',
              '  1  Passou    2  Falhou · Enter cancela > ',
            ),
          )
          if (!['1', '2'].includes(outcome)) continue
          const note = await ask(
            t(
              '  Reference and observed result, no secrets > ',
              '  Referência e resultado observado, sem segredos > ',
            ),
          )
          out(
            t(
              '  Save your observation? This is not automated verification.',
              '  Guardar sua observação? Esta é uma declaração manual.',
            ),
          )
          if (await ok())
            await request('record', { repo, kind: outcome === '1' ? 'pass' : 'fail', note })
          continue
        }
        if (cmd === 'P' && p.queued) {
          out(
            t(
              '  Unlink the pending rule for this project?',
              '  Remover a regra reservada para este projeto?',
            ),
          )
          if (await ok()) await request('unpin', { repo })
          continue
        }
        if (!p.provider) {
          out(
            t(
              '  Set up a model for this clone in K first.',
              '  Configure primeiro o modelo deste clone em K.',
            ),
          )
          continue
        }
        out('  ' + p.label + ' → ' + p.host + ' · ' + p.model)
        if (cmd === 'P') {
          out(
            t(
              '  Include this rule in the next new guided plan after planning approval. The approved sprint keeps that version.',
              '  Incluir a regra no próximo plano guiado após a autorização do planejamento. A sprint aprovada mantém essa versão.',
            ),
          )
          if (await ok()) await request('pin', { repo })
        } else {
          const role = await choose(
            v.roles,
            t('Select one role', 'Escolha um papel'),
            (id) => k.role(id)[1] + ' · ' + k.role(id)[2],
          )
          if (!role) continue
          const { preview } = await request('preview', { repo, role, language: en ? 'en' : 'pt-BR' })
          out('\n' + preview.prompt + '\n')
          out(k.notice(p))
          if (await ok()) await request('ask', { repo, ticket: preview.ticket })
        }
      } catch (e) {
        out('  ' + k.error(e.message))
      }
    }
  } finally {
    studio.close()
  }
}
