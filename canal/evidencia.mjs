// Only the publisher reads this evidence. A review or CI run never invokes the signer.
import github from './github.cjs'

const assert = (value, message) => {
  if (!value) throw Error(message)
}
const get = (gh, path) => JSON.parse(github.api(gh, path))
const required = [
  'Windows Server 2025 · Node 24',
  'Windows · ConPTY and stacks',
  'Windows · Product and technical approvals',
  'Windows · Handoffs and recovery',
  'Motor em Linux · Node 24',
  'Regressão em Linux · Node 24',
  'Documentation & Release Gate',
  'Tauri · windows-2025',
  'Tauri · macos-15',
  'Tauri · ubuntu-24.04',
]

function reviewed(gh, run, pr) {
  if (!Array.isArray(run.pull_requests)) return false
  if (run.pull_requests.length) {
    const [link] = run.pull_requests
    return (
      run.pull_requests.length === 1 &&
      link?.number === pr.number &&
      link.base?.ref === 'main' &&
      link.head?.sha === pr.head.sha
    )
  }

  // Actions can drop the PR link after merge. Only reconstruct an explicitly empty link.
  const { head, base } = pr
  const started = Date.parse(run.created_at)
  const finished = Date.parse(run.updated_at)
  const sameRepo = (repo) => repo?.full_name === github.repo && repo.id === base.repo.id
  if (
    !Number.isSafeInteger(base.repo.id) ||
    ![head.repo, run.repository, run.head_repository].every(sameRepo) ||
    !head.ref ||
    run.head_branch !== head.ref ||
    run.head_commit?.id !== head.sha ||
    run.path !== '.github/workflows/windows-preview.yml' ||
    !(
      Date.parse(pr.created_at) <= started &&
      started <= finished &&
      finished <= Date.parse(pr.merged_at)
    )
  )
    return false

  // Include other base branches. A concurrent PR or an incomplete page makes attribution unsafe.
  const source = encodeURIComponent(github.repo.split('/')[0] + ':' + head.ref)
  const history = get(gh, '/pulls?state=all&head=' + source + '&per_page=100')
  if (!Array.isArray(history) || history.length >= 100) return false
  const candidates = history.filter(
    (p) => !(Date.parse(p.created_at) > finished || Date.parse(p.closed_at) < started),
  )
  const [match] = candidates
  return (
    candidates.length === 1 &&
    match.number === pr.number &&
    match.created_at === pr.created_at &&
    match.merged_at === pr.merged_at &&
    match.closed_at === pr.merged_at &&
    match.merge_commit_sha === pr.merge_commit_sha &&
    match.base?.ref === 'main' &&
    sameRepo(match.base.repo) &&
    sameRepo(match.head?.repo) &&
    match.head.ref === head.ref &&
    match.head.sha === head.sha
  )
}

function ci(gh, event, sha, pr) {
  const path =
    '/actions/workflows/windows-preview.yml/runs?event=' + event + '&head_sha=' + sha + '&per_page=1'
  const run = get(gh, path).workflow_runs?.[0]
  assert(
    run?.event === event &&
      run.head_sha === sha &&
      run.status === 'completed' &&
      run.conclusion === 'success' &&
      Number.isSafeInteger(run.id) &&
      (event === 'push' ? run.head_branch === 'main' : reviewed(gh, run, pr)),
    'Falta a execução aprovada para ' + event + ' no commit esperado.',
  )
  const { jobs, total_count } = get(gh, '/actions/runs/' + run.id + '/jobs?filter=latest&per_page=100')
  assert(Array.isArray(jobs) && jobs.length === total_count, 'Lista de verificações incompleta.')
  const checks = pr ? [...required, 'Factory PR gate'] : required
  for (const name of checks) {
    const found = jobs.filter((j) => j.name === name)
    assert(
      found.length === 1 && found[0].conclusion === 'success',
      'Verificação ausente ou pendente · ' + name,
    )
    if (name === 'Regressão em Linux · Node 24' || name.startsWith('Tauri')) {
      const step = name.startsWith('Tauri')
        ? 'Verify fresh installation, shell, diagnostics and offline demo'
        : 'Check progressive disclosure'
      assert(
        found[0].steps?.some((s) => s.name === step && s.conclusion === 'success'),
        'Etapa pendente · ' + step,
      )
    }
  }
  return run.id
}

export function evidencia(gh, sha) {
  const prs = get(gh, '/commits/' + sha + '/pulls?per_page=100').filter(
    (p) =>
      p.merged_at &&
      p.merge_commit_sha === sha &&
      p.base?.ref === 'main' &&
      p.base?.repo?.full_name === github.repo &&
      p.head?.repo?.full_name === github.repo,
  )
  assert(
    prs.length === 1 && Number.isSafeInteger(prs[0].number) && /^[0-9a-f]{40}$/.test(prs[0].head?.sha),
    'Confirme a PR de integração na main.',
  )
  const { number, head } = prs[0]
  return { number, sha, review: ci(gh, 'pull_request', head.sha, prs[0]), push: ci(gh, 'push', sha) }
}

export function notas(text, { number, sha, review, push }) {
  const repo = 'https://github.com/' + github.repo
  assert(
    /^## English$/m.test(text) &&
      /^## Português do Brasil$/m.test(text) &&
      text.indexOf('## English') < text.indexOf('## Português do Brasil'),
    'Confira as notas nos dois idiomas.',
  )
  const evidence =
    '[PR #' +
    number +
    '](' +
    repo +
    '/pull/' +
    number +
    ') · [' +
    sha +
    '](' +
    repo +
    '/commit/' +
    sha +
    ') · ' +
    '[CI · PR](' +
    repo +
    '/actions/runs/' +
    review +
    ') · [CI · main](' +
    repo +
    '/actions/runs/' +
    push +
    ')'
  return text.trim() + '\n\n' + evidence
}
