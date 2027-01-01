import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

function requireCheck(condition, message) {
  if (!condition) throw Error(message)
}

export function checkPullRequest(pr, issue) {
  const body = (pr.body ?? '').replace(/<!--[\s\S]*?-->/g, '')
  const refs = [...body.matchAll(/^Refs[ \t]+#([1-9]\d*)[ \t]*$/gim)]
  requireCheck(refs.length === 1 && Number(refs[0][1]) === issue?.number, 'Link one issue with Refs #N')
  requireCheck(
    issue.state === 'open' &&
      issue.pr === false &&
      Date.parse(issue.created_at) < Date.parse(pr.created_at),
    'The linked issue must be open, predate this PR and be an issue in this repository',
  )
  const impacts = [...body.matchAll(/\bsemver:([\w-]+)/gi)]
  const impact = impacts[0]?.[1]
  requireCheck(
    impacts.length === 1 && ['none', 'patch', 'minor', 'major', 'breaking'].includes(impact),
    'Declare exactly one SemVer impact in the PR body',
  )
  return impact
}

const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
export function checkVersions(version, components, previous, impact) {
  requireCheck(stable.test(version), 'Expected a plain stable product version')
  for (const [name, value] of Object.entries(components)) {
    requireCheck(value === version, 'Synchronize the version in ' + name)
  }
  // Only a promotion to main aggregates the impact against the stable base.
  if (!impact) return
  requireCheck(stable.test(previous), 'Missing stable base version')
  const [major, minor, patch] = previous.split('.').map(Number)
  const next = {
    none: previous,
    patch: [major, minor, patch + 1].join('.'),
    minor: [major, minor + 1, 0].join('.'),
    breaking: major === 0 ? [major, minor + 1, 0].join('.') : undefined,
    major: major > 0 ? [major + 1, 0, 0].join('.') : undefined,
  }
  requireCheck(
    version === next[impact],
    'Check the combined SemVer impact from ' + previous + ' to ' + version,
  )
}

// Both languages share these sources. The handbook build verifies the rendered pages separately.
const guide = /^site\/(chapters|operating-guide)\.mjs$/
export function checkDocuments(paths, target, readable) {
  const required = ['CHANGELOG.md', 'CHANGELOG.pt-BR.md']
  const code = paths.some(
    (path) => !path.endsWith('.md') && !guide.test(path) && !/^docs\/.*\.(gif|png|webp|svg)$/.test(path),
  )
  if (target === 'main' && code) {
    required.push('README.md', 'README.pt-BR.md')
    requireCheck(
      paths.some((path) => guide.test(path) && readable(path)),
      'Update the bilingual site manual',
    )
  }
  for (const path of required) {
    requireCheck(paths.includes(path) && readable(path), 'Update ' + path)
  }
}

if (import.meta.main) {
  const read = (file) => readFileSync(file, 'utf8')
  const json = (file) => JSON.parse(read(file))
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
  const event = json(process.env.GITHUB_EVENT_PATH)
  const pr = event.pull_request
  const target = pr?.base.ref ?? process.env.GITHUB_REF_NAME
  const base = pr?.base.sha ?? event.before
  const head = process.env.GITHUB_SHA
  requireCheck(
    [base, head].every((sha) => /^[a-f0-9]{40}$/.test(sha)),
    'Missing commit for comparison',
  )
  requireCheck(git('rev-parse', 'HEAD').trim() === head, 'Wrong checkout')
  const impact = pr && checkPullRequest(pr, json(join(process.env.RUNNER_TEMP, 'issue.json')))
  const paths = git('diff', '--no-renames', '--name-only', '-z', base, head, '--')
    .split('\0')
    .filter(Boolean)
  checkDocuments(paths, target, (file) => Boolean(read(file).trim()))
  const lock = json('package-lock.json')
  const version = json('package.json').version
  checkVersions(
    version,
    {
      'package-lock.json': lock.version,
      'package-lock.json (root)': lock.packages[''].version,
      'motor/package.json': json('motor/package.json').version,
      'motor/arquivos.json': json('motor/arquivos.json').versao,
      'canal/pacote.json': json('canal/pacote.json').versao,
      'desktop/tauri.conf.json': json('desktop/tauri.conf.json').version,
      'desktop/Cargo.toml': read('desktop/Cargo.toml').match(/^version = "([^"]+)"/m)?.[1],
      'desktop/Cargo.lock': read('desktop/Cargo.lock').match(
        /^name = "factory-desktop"\r?\nversion = "([^"]+)"/m,
      )?.[1],
    },
    JSON.parse(git('show', base + ':package.json')).version,
    target === 'main' && impact,
  )
  console.log('Verified documentation and product version', version, 'for', head)
}
