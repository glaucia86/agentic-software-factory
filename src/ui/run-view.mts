import type { Action } from '../lib/doctor/afk-art.mjs'

type JobState = 'past' | 'passed' | 'active' | 'waiting' | 'issue' | 'hold'
type Job = { key: string; label: string; state: JobState; group: number; hint: string; tab: string }
type SnapshotCard = {
  etapa?: string
  rodada?: number
  previa?: boolean
  estado?: string
  revisoes?: { papel: string; resultado: string; recebida?: boolean }[]
  provas?: { resultado: string }[]
  entrega?: {
    humana?: boolean
    remota?: boolean
    incerta?: boolean
    integrada?: string
    remoto?: string
  }
}
type Route = {
  etapas: [string, string, string][]
  chave?: string
  idx: number
  vivo: boolean
  feito?: boolean
  pausa?: boolean
  retro?: boolean
  pedido?: boolean
  pr?: number
}
const reviewJobs = [
  ['verificacao', 'Verificação'],
  ['codigo', 'Código'],
  ['seguranca', 'Segurança'],
  ['limpeza', 'Clareza'],
]
const jobStates: Record<JobState, string> = {
  past: 'Etapa anterior',
  passed: 'Concluído',
  active: 'Em execução',
  waiting: 'Na fila',
  issue: 'Correção solicitada',
  hold: 'Em espera',
}

// A downstream stage can establish order, never a green CI check by itself.
export function pipelineJobs(t: SnapshotCard, r: Route, staff: string[] = []) {
  const jobs: Job[] = []
  const delivery = t.entrega
  const live = !!r.vivo && !r.pausa && !r.retro && !r.feito
  for (const [index, [key, title]] of r.etapas.entries()) {
    if (key === 'next') continue
    const current = index === r.idx && !r.feito
    const previous = index < r.idx || !!r.feito
    const state: JobState = previous
      ? 'past'
      : !current
        ? 'waiting'
        : r.retro
          ? 'issue'
          : live
            ? 'active'
            : 'hold'
    if (key === 'review') {
      for (const [role, label] of reviewJobs) {
        const entry = t.revisoes?.find((x) => x.papel === role)
        const result = entry?.resultado
        const verdict: JobState =
          result === 'APROVADO' && entry?.recebida !== false
            ? 'passed'
            : result === 'CORRIGIR' || result === 'REPROVADO'
              ? 'issue'
              : ['BLOQUEADO', 'BLOQUEADA', 'PAUSADO'].includes(result || '')
                ? 'hold'
                : result === 'EM_ANALISE' || staff.includes(role)
                  ? current && live
                    ? 'active'
                    : 'hold'
                  : previous
                    ? 'past'
                    : 'waiting'
        jobs.push({
          key: role,
          label,
          state: verdict,
          group: 1,
          hint: verdict === 'passed' ? 'Aprovado' : jobStates[verdict],
          tab: 'review',
        })
      }
      continue
    }
    const group = ['base', 'build', 'provas'].includes(key)
      ? 0
      : ['pr', 'ci', 'merge'].includes(key)
        ? 2
        : 3
    const confirmed =
      (key === 'merge' && !!delivery?.integrada) ||
      (key === 'pr' && !!r.pr) ||
      (key === 'ci' && delivery?.remoto === 'liberada') ||
      ((key === 'smoke' || key === 'fechar' || key === 'aceite') && !!r.feito) ||
      (key === 'provas' &&
        previous &&
        !!t.provas?.length &&
        t.provas.every((x) => x.resultado === 'PASS'))
    const phase = confirmed ? 'passed' : state
    const hint =
      key === 'merge' && r.pedido && !confirmed
        ? 'Merge solicitado'
        : key === 'ci' && r.retro
          ? 'Conferir PR'
          : current && delivery?.humana
            ? 'Revisão humana'
            : key === 'build' && t.rodada
              ? 'Rodada ' + t.rodada
              : jobStates[phase]
    jobs.push({
      key,
      label: title,
      state: phase,
      hint,
      group,
      tab: key === 'base' || key === 'build' ? 'code' : 'prove',
    })
  }
  return jobs
}
function connector(rows: Job[], reverse = false) {
  const links = rows
    .map(({ state }, i) => {
      const y = rows.length === 1 ? 50 : 12.5 + 25 * i
      const line = reverse ? `M0 ${y} C54 ${y} 46 50 100 50` : `M0 50 C54 50 46 ${y} 100 ${y}`
      return `<path d="${line}" class="edge-${state}" vector-effect="non-scaling-stroke"/>`
    })
    .join('')
  return `<svg aria-hidden="true" class="job-link" viewBox="0 0 100 100" preserveAspectRatio="none">${links}</svg>`
}
export function renderPipeline(
  t: SnapshotCard,
  r: Route,
  selected: string,
  escape: (s: string) => string,
  staff: string[] = [],
) {
  const jobs = pipelineJobs(t, r, staff)
  const groups = [0, 1, 2, 3]
    .map((group) => jobs.filter((x) => x.group === group))
    .filter((g) => g.length)
  const headings = ['Construção', 'Revisões em paralelo', 'Integração', 'Destino']
  const chosen = jobs.find((x) => x.key === selected)
  const focus =
    chosen ??
    jobs.find((x) => x.state === 'active') ??
    jobs.find((x) => x.state === 'issue' || x.state === 'hold') ??
    (r.feito ? jobs.at(-1) : jobs[0])
  const stage = (
    job: Job,
  ) => `<button data-job="${job.key}" class="job phase-${job.state}" aria-pressed="${job === focus}" title="${escape(job.hint)}">
     <i class="job-mark" aria-hidden="true"></i><span><b>${escape(job.label)}</b><small>${escape(job.hint)}</small></span></button>`
  let nodes = ''
  for (const [i, group] of groups.entries()) {
    const prev = groups[i - 1]
    if (prev)
      nodes +=
        group[0].group === 1
          ? connector(group)
          : prev[0].group === 1
            ? connector(
                prev.map((j) => ({ ...j, state: j.state === 'active' ? 'waiting' : j.state })),
                true,
              )
            : connector([group[0]])
    nodes += `<section class="jobs-stack group-${group[0].group}"><h3>${headings[group[0].group]}</h3><div>${group.map(stage).join('')}</div></section>`
  }
  const done = jobs.filter((j) => j.state === 'passed' || j.state === 'past').length
  const foot = focus
    ? `<div class="job-inspect phase-${focus.state}"><i class="job-mark" aria-hidden="true"></i><b>${escape(focus.label)}</b><span>${escape(focus.hint)}</span>
    ${chosen ? '<button data-job="auto">Automático</button>' : ''}
    <button class="inspect-tab" data-inspect="${focus.tab}">${focus.tab === 'code' ? 'Ver código' : focus.tab === 'review' ? 'Ver pareceres' : 'Ver provas'} →</button></div>`
    : ''
  return `<section class="jobs-panel" aria-label="Pipeline"><div class="job-summary"><b>Pipeline</b><span>${done} / ${jobs.length}</span><span>Etapas percorridas</span></div><div class="job-graph">${nodes}</div>${foot}</section>`
}

// The animated companion consumes typed stage codes, never free text or commands.
export function companionAction(t: SnapshotCard, r: Partial<Route>, event = ''): Action {
  if (t.etapa === 'LIMITE' || t.estado === 'BLOQUEADA') return 'stop'
  if (r.feito) return 'verified'
  if (t.entrega?.humana || t.entrega?.remoto === 'humana' || t.etapa === 'ACEITE') return 'human'
  if (!r.vivo || r.pausa || r.retro) return 'pause'
  if (event === 'preparar_handoff' || event === 'corte' || event === 'handoff') return 'handoff'
  if (event === 'handoff_lido' || event === 'releitura') return 'read'
  if (event === 'checkpoint') return 'save'
  if (t.previa && t.etapa === 'PROVAR') return 'wait'
  if (t.etapa === 'RED') return 'red'
  if (r.chave === 'build' && (t.rodada ?? 0) > 1) return 'repair'
  const phases: Record<string, Action> = {
    base: 'isolate',
    build: 'build',
    provas: 'prove',
    review: 'review',
    pr: 'ship',
    ci: 'wait',
    merge: r.pedido ? 'wait' : 'ship',
    smoke: 'smoke',
    qualificar: 'prove',
  }
  return r.chave && Object.hasOwn(phases, r.chave) ? phases[r.chave] : 'start'
}

type Atlas = { frames: Record<Action | 'walk' | 'wrench', string[][]>; colors: Record<string, string> }
export function animateCompanion(atlas: Atlas) {
  const canvas = document.getElementById('mechanic') as HTMLCanvasElement | null
  const rail = document.getElementById('walkway')
  const button = document.getElementById('petToggle')
  if (!canvas || !rail || !button) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let action: Action = 'start',
    key = '',
    visible = false,
    enabled = true,
    tick = 0,
    offset = 0,
    direction = 1,
    celebrate = 0
  let timer: number | undefined
  const update = () => {
    window.clearTimeout(timer)
    if (document.querySelector?.('dialog[open]')) return
    const frozen = !enabled || reduced.matches || document.documentElement.dataset.stale === 'true'
    const playing = visible && !document.hidden && !frozen
    const walking = playing && !['human', 'pause', 'stop', 'verified', 'start'].includes(action)
    const span = Math.max(0, rail.clientWidth - canvas.clientWidth)
    offset = Math.max(0, Math.min(span, offset))
    const cycle = tick % 84
    const stride = walking && cycle >= 10 && cycle < 63
    const pose =
      celebrate && walking
        ? 'verified'
        : stride
          ? 'walk'
          : walking && cycle >= 63 && cycle < 79
            ? 'wrench'
            : action
    if (stride && !celebrate) {
      offset += direction * Math.max(3, Math.min(12, span / 85))
      if (offset >= span || offset <= 0) direction *= -1
      offset = Math.max(0, Math.min(span, offset))
    }
    const set = atlas.frames[pose]
    const frame = set[playing ? tick % set.length : 0]
    ctx.clearRect(0, 0, 32, 16)
    for (const [y, row] of frame.entries()) {
      let x = frame.length === 16 && row.length === 16 ? 8 : 0
      for (const c of row) {
        if (c !== ' ' && atlas.colors[c]) {
          ctx.fillStyle = atlas.colors[c]
          ctx.fillRect(x, y, 1, 1)
        }
        x++
      }
    }
    canvas.style.transform = `translateX(${Math.round(offset)}px) scaleX(${direction})`
    canvas.dataset.pose = pose
    if (playing && (walking || action === 'verified' || action === 'start')) {
      if (celebrate) celebrate--
      tick++
      timer = window.setTimeout(update, 100)
    }
  }
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  })
  watch.observe(rail)
  new ResizeObserver(() => update()).observe(rail)
  new MutationObserver(() => update()).observe(document.documentElement, {
    attributeFilter: ['data-stale'],
  })
  reduced.addEventListener('change', update)
  document.addEventListener('visibilitychange', update)
  document.addEventListener('close', update, true)
  button.onclick = () => {
    enabled = !enabled
    button.setAttribute('aria-pressed', String(enabled))
    rail.hidden = !enabled
    update()
  }
  return (next: Action, identity: string, verified = false) => {
    if (key === identity && action === next && !verified) return
    if (verified) celebrate = 12
    key = identity
    tick = 0
    action = next
    canvas.dataset.event = next
    update()
  }
}
