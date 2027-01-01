import assert from 'node:assert/strict'
import test from 'node:test'
import { checkDocuments, checkPullRequest, checkVersions } from '../tools/check-release.mjs'

const issue = { number: 24, state: 'open', pr: false, created_at: '2027-01-01T01:00:00Z' }
const pr = {
  body: 'Refs #24\r\nSemVer: semver:minor\r\n<!-- semver:patch -->',
  created_at: '2027-01-01T02:00:00Z',
}

test('Only an earlier open issue qualifies for the PR', () => {
  assert.equal(checkPullRequest(pr, issue), 'minor')
  for (const invalid of [
    null,
    { number: 25 },
    { state: 'closed' },
    { pr: true },
    { created_at: '2027-01-01T03:00:00Z' },
  ]) {
    assert.throws(() => checkPullRequest(pr, invalid && { ...issue, ...invalid }), /issue/)
  }
  for (const body of ['semver:minor', 'Refs #0', 'Refs #24\nRefs #25', '<!-- Refs #24 -->']) {
    assert.throws(() => checkPullRequest({ ...pr, body }, issue), /issue/)
  }
})

test('Choose a single SemVer impact and match every product version', () => {
  for (const text of ['', 'semver:maybe', 'semver:minor semver:minor', 'semver:patch semver:minor']) {
    assert.throws(() => checkPullRequest({ ...pr, body: 'Refs #24\n' + text }, issue), /SemVer/)
  }
  for (const [impact, version] of [
    ['none', '0.4.0'],
    ['patch', '0.4.1'],
    ['minor', '0.5.0'],
    ['breaking', '0.5.0'],
  ]) {
    checkVersions(version, { engine: version }, '0.4.0', impact)
  }
  checkVersions('2.0.0', {}, '1.2.3', 'major')
  assert.throws(() => checkVersions('0.4.1', {}, '0.4.0', 'minor'), /impact/)
  assert.throws(() => checkVersions('1.0.0', {}, '0.4.0', 'major'), /impact/)
  assert.throws(() => checkVersions('0.5.0', { desktop: '0.4.1' }), /desktop/)
  assert.throws(() => checkVersions('0.05.0', {}), /version/)
})

test('Code destined for main requires both READMEs, both histories and a real manual source', () => {
  const docs = [
    'README.md',
    'README.pt-BR.md',
    'CHANGELOG.md',
    'CHANGELOG.pt-BR.md',
    'site/chapters.mjs',
  ]
  for (const code of [
    'src/feature.mts',
    'desktop/src/main.rs',
    '.github/workflows/ci.yml',
    'site/app.js',
  ]) {
    checkDocuments([...docs, code], 'main', () => true)
    for (const missing of docs) {
      assert.throws(() =>
        checkDocuments(
          [code, 'site/README.md', ...docs.filter((p) => p !== missing)],
          'main',
          () => true,
        ),
      )
      assert.throws(() => checkDocuments([code, ...docs], 'main', (p) => p !== missing))
    }
  }
  const history = docs.slice(2, 4)
  checkDocuments([...history, 'docs/updates.md'], 'main', () => true)
  checkDocuments([...history, 'src/feature.mts'], 'feat/doctor-windows-041', () => true)
  assert.throws(() => checkDocuments(['CHANGELOG.md'], 'main', () => true), /pt-BR/)
})
