import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evidencia, notas } from '../canal/evidencia.mjs'
import { repo } from '../canal/github.cjs'

const head = 'a'.repeat(40)
const merge = 'b'.repeat(40)
const branch = { ref: 'main', repo: { full_name: repo } }
const context = 'Check progressive disclosure'
const install = 'Verify fresh installation, shell, diagnostics and offline demo'
function fixture() {
  const pr = {
    number: 29,
    base: branch,
    head: { ...branch, sha: head },
    merged_at: '2027-01-01T00:00:00Z',
    merge_commit_sha: merge,
  }
  const push = {
    id: 10,
    status: 'completed',
    conclusion: 'success',
    head_branch: 'main',
    head_sha: merge,
    event: 'push',
  }
  const review = {
    ...push,
    id: 9,
    head_branch: 'release',
    head_sha: head,
    event: 'pull_request',
    pull_requests: [pr],
  }
  const jobs = (isPR) =>
    [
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
      'Factory PR gate',
    ].map((name) => ({
      name,
      conclusion: !isPR && name === 'Factory PR gate' ? 'skipped' : 'success',
      steps: [{ name: name.startsWith('Tauri') ? install : context, conclusion: 'success' }],
    }))
  const runs = { 9: jobs(true), 10: jobs(false) }
  const byBranch = []
  const gh = (args) => {
    assert.deepEqual(args.slice(0, 3), ['api', '--hostname', 'github.com'])
    const route = args[3].slice(('repos/' + repo).length)
    if (route === '/commits/' + merge + '/pulls?per_page=100') return JSON.stringify([pr])
    if (route === '/pulls?state=all&head=glaucia86%3Arelease%2F0.5.0&per_page=100')
      return JSON.stringify(byBranch)
    for (const run of [push, review]) {
      if (
        route ===
        '/actions/workflows/windows-preview.yml/runs?event=' +
          run.event +
          '&head_sha=' +
          run.head_sha +
          '&per_page=1'
      )
        return JSON.stringify({ workflow_runs: [run] })
      if (route === '/actions/runs/' + run.id + '/jobs?filter=latest&per_page=100')
        return JSON.stringify({ total_count: runs[run.id].length, jobs: runs[run.id] })
    }
    throw Error('Unexpected route')
  }
  return { pr, push, review, runs, byBranch, gh }
}

function afterMerge() {
  const f = fixture()
  const source = { id: 1518911089, full_name: repo }
  const ref = 'release/0.5.0'
  Object.assign(f.pr, {
    base: { ...branch, repo: source },
    head: { ref, sha: head, repo: source },
    created_at: '2026-12-31T23:00:00Z',
    closed_at: f.pr.merged_at,
  })
  Object.assign(f.review, {
    pull_requests: [],
    repository: source,
    head_repository: source,
    head_branch: ref,
    head_commit: { id: head },
    path: '.github/workflows/windows-preview.yml',
    created_at: '2026-12-31T23:01:00Z',
    updated_at: '2026-12-31T23:05:00Z',
  })
  f.byBranch.push(structuredClone(f.pr))
  return f
}

test('After merge an empty Actions link requires a unique PR open on that branch during the run', () => {
  const f = afterMerge()
  f.byBranch.push({
    ...f.pr,
    number: 28,
    closed_at: '2026-12-31T22:00:00Z',
    created_at: '2026-12-31T21:00:00Z',
  })
  assert.deepEqual(evidencia(f.gh, merge), { number: 29, sha: merge, review: 9, push: 10 })
})

test('Ambiguous or conflicting evidence never substitutes for the approved run', () => {
  for (const change of [
    (f) => (f.review.pull_requests = undefined),
    (f) => (f.review.pull_requests = [{ ...f.pr, number: 30 }]),
    (f) => (f.review.pull_requests = [f.pr, { ...f.pr, number: 30 }]),
    (f) => (f.review.head_commit.id = merge),
    (f) => (f.review.head_branch = 'other'),
    (f) => (f.review.head_repository = { ...f.pr.head.repo, id: 42 }),
    (f) => (f.review.repository = { ...f.pr.base.repo, id: 42 }),
    (f) => (f.review.path = '.github/workflows/other.yml'),
    (f) => (f.review.created_at = '2026-12-31T22:59:59Z'),
    (f) => (f.review.updated_at = '2027-01-01T00:01:00Z'),
    (f) => (f.review.updated_at = undefined),
    (f) => f.byBranch.pop(),
    (f) => f.byBranch.push(...Array(99).fill({ closed_at: '2026-12-31T22:00:00Z' })),
    (f) => f.byBranch.push({ ...f.pr, number: 28, closed_at: null, base: { ref: 'other' } }),
    (f) => (f.byBranch[0].head.sha = merge),
    (f) => (f.byBranch[0].merge_commit_sha = head),
    (f) => (f.byBranch[0].base.ref = 'other'),
    (f) => (f.byBranch[0].number = 30),
    (f) => (f.byBranch[0].head.repo.id = 42),
    (f) => (f.byBranch[0].created_at = undefined),
    (f) => (f.byBranch[0].merged_at = null),
    (f) => (f.runs[9].find((j) => j.name === 'Factory PR gate').conclusion = 'skipped'),
    (f) => (f.push.conclusion = 'failure'),
  ]) {
    const f = afterMerge()
    change(f)
    assert.throws(() => evidencia(f.gh, merge), /Verificação|execução/, String(change))
  }
})

test('Stable notes in both languages link the exact main merge to both verified runs', () => {
  const proof = evidencia(fixture().gh, merge)
  const body = notas(
    readFileSync(new URL('../docs/release-notes/v0.5.0.md', import.meta.url), 'utf8'),
    proof,
  )
  for (const link of ['/commit/' + merge, '/pull/29', '/actions/runs/9', '/actions/runs/10'])
    assert.ok(body.includes(link))
  assert.throws(() => notas('## English\nExample', proof))
})

test('A skipped check, another revision or a direct push cannot authorize a signed release', () => {
  for (const change of [
    (f) => (f.pr.merged_at = null),
    (f) => (f.pr.merge_commit_sha = head),
    (f) => (f.push.head_branch = 'other'),
    (f) => (f.review.conclusion = 'cancelled'),
    (f) => (f.review.pull_requests = []),
    (f) => (f.push.status = 'in_progress'),
    (f) => f.runs[9].pop(),
    (f) => (f.runs[10].find((j) => j.name.startsWith('Tauri')).steps[0].conclusion = 'skipped'),
    (f) => (f.runs[10].find((j) => j.name.startsWith('Regressão')).steps[0].conclusion = 'skipped'),
    (f) => (f.runs[10].find((j) => j.name.startsWith('Documentation')).conclusion = 'failure'),
  ]) {
    const f = fixture()
    change(f)
    assert.throws(() => evidencia(f.gh, merge), /Confirme|Verificação|Etapa|execução/)
  }
})
