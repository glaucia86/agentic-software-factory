import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assertSafeDocument,
  checkTextFields,
  displayValue,
  childEnvironment,
  redact,
} from '../motor/lib/privacy.mjs'
import { bindGitHub } from '../motor/lib/github-binding.mjs'
import { servir } from '../motor/lib/dashboard.mjs'
import { anexar } from '../motor/lib/doctor/anexo.mjs'
import { join } from 'node:path'
import { mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
const sample = 'exampleFixtureOnly'
test('projects and UI do not inherit provider or user-defined secrets', () => {
  const source = {
    Path: 'bin',
    HOME: '/home/test',
    GH_TOKEN: sample,
    GITHUB_TOKEN: sample,
    EXAMPLE_PASSWORD: sample,
    FABRICA_NTFY_TOKEN: sample,
    CODEX_HOME: 'client',
    OPENAI_API_KEY: sample,
    SECRET: sample,
    UNRELATED: sample,
    Java_Home: 'jdk',
  }
  for (const target of ['checks', 'codex', 'display', 'browser']) {
    const env = childEnvironment(target, source)
    assert.equal(env.Path, 'bin')
    assert.equal(env.CODEX_HOME, target === 'codex' ? 'client' : undefined)
    assert.equal(env.Java_Home, ['display', 'browser'].includes(target) ? undefined : 'jdk')
    assert.ok(!JSON.stringify(env).includes(sample))
  }
})
test('redaction preserves ordinary status messages and rejects sensitive input before copying', async (t) => {
  for (const input of [
    '{"password":"' + sample + '"}',
    'client_secret = "' + sample + '"',
    'http://localhost:1234/#' + sample,
    'Bearer ' + sample,
    'GH_TOKEN=' + sample,
    'OPENAI_API_KEY=' + sample,
    'postgres://fixture:' + sample + '@db.local/a',
  ]) {
    assert.throws(() => assertSafeDocument(input), /Possível credencial/)
    assert.ok(!redact(input).includes(sample))
  }
  assert.equal(redact('T02 · 65% · PROVAS'), 'T02 · 65% · PROVAS')
  assert.doesNotThrow(() =>
    assertSafeDocument('O usuário escolhe uma senha. Guarde a variável DATABASE_URL fora do código.'),
  )
  const root = mkdtempSync(join(tmpdir(), 'private-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const spec = join(root, 'source.md')
  writeFileSync(spec, 'Documento fictício de exemplo. password=' + sample)
  await assert.rejects(anexar(spec, {}, root), /Possível credencial/)
  assert.ok(!existsSync(join(root, '.factory')))
})
test('the dashboard does not repeat private fields in an authenticated response', async (t) => {
  const data = {
    token: sample,
    info: 'C:\\Users\\' + sample + '\\projects ' + sample + '@example.test',
    nested: [{ label: 'senha = ' + sample }],
    status: 'LOCAL',
  }
  assert.ok(!JSON.stringify(data, displayValue).includes(sample))
  const server = await servir({}, async () => data)
  t.after(() => server.fechar())
  const url = new URL(server.url)
  const res = await fetch(url.origin + '/dados', { headers: { 'X-Fabrica': url.hash.slice(1) } })
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('x-frame-options'), 'DENY')
  for (const permission of ['camera', 'microphone', 'geolocation', 'display-capture', 'usb', 'payment'])
    assert.ok(
      res.headers
        .get('permissions-policy')
        ?.split(', ')
        .includes(permission + '=()'),
    )
  const out = await res.text()
  assert.match(out, /LOCAL/)
  assert.ok(!out.includes(sample))
})
test('a remote write needs the same gh account, repository id, destination, visibility and permission', () => {
  const repo = {
    id: 7,
    private: true,
    full_name: 'demo/project',
    visibility: 'private',
    permissions: { push: true },
  }
  const user = { id: 3 }
  const binding = bindGitHub(user, repo, 'Demo/Project')
  assert.equal(binding, bindGitHub(user, repo, 'demo/project', binding))
  assert.throws(() => bindGitHub({ id: 4 }, repo, 'demo/project', binding))
  for (const change of [
    { id: 8 },
    { id: 0 },
    { private: false, visibility: 'public' },
    { visibility: 'internal' },
    { full_name: 'demo/other' },
    { permissions: { push: false } },
  ]) {
    assert.throws(() => bindGitHub(user, { ...repo, ...change }, 'demo/project', binding))
  }
})
test('credentials for one integration stay out of the others', () => {
  const source = {
    GH_TOKEN: 'github-example',
    GH_CONFIG_DIR: 'client-state',
    FABRICA_NTFY_TOKEN: 'push-example',
    OPENAI_API_KEY: sample,
    CODEX_HOME: 'provider',
    GH_DEBUG: 'api',
    PERSONAL: sample,
  }
  const gh = childEnvironment('github', source)
  const push = childEnvironment('alerts', source)
  const codex = childEnvironment('codex', source)
  assert.equal(gh.GH_TOKEN, source.GH_TOKEN)
  assert.equal(gh.GH_DEBUG, undefined)
  assert.equal(push.FABRICA_NTFY_TOKEN, source.FABRICA_NTFY_TOKEN)
  assert.equal(codex.CODEX_HOME, 'provider')
  for (const [name, env] of Object.entries({ github: gh, alerts: push, codex })) {
    assert.ok(!JSON.stringify(env).includes(sample))
    if (name !== 'github') assert.equal(env.GH_TOKEN, undefined)
    if (name !== 'alerts') assert.equal(env.FABRICA_NTFY_TOKEN, undefined)
    if (name !== 'codex') assert.equal(env.CODEX_HOME, undefined)
  }
  assert.ok(!JSON.stringify(source, displayValue).includes('github-example'))
  assert.ok(!JSON.stringify(source, displayValue).includes('push-example'))
})

test('document intake, nested data and displayed text consistently protect private links and service fields', () => {
  const messages = [
    'https://files.example.invalid/' + sample + '?version=6&X-Amz-Signature=fixture',
    'https://files.example.invalid/' + sample + '?X-Goog-Signature=fixture&Expires=1',
    'https://files.example.invalid/' + sample + '?sv=1&sig=fixture',
    'https://files.example.invalid/' + sample + '?access_token=fixture',
    'Server=sample;AccountKey=' + sample + ';Mode=local',
    'SharedAccessSignature=sv=1&sig=' + sample,
    'Proxy-Authorization: Basic ' + sample,
    'Cookie: id=example; theme=blue; extra=' + sample,
    'Set-Cookie: theme=blue; path=/' + sample,
    'x-api-\u001b[32mkey\u001b[0m: ' + sample,
    'AWS_SECRET_ACCESS_KEY=' + sample,
  ]
  for (const message of messages) {
    const safeError = (e) => e.message.includes('Possível credencial') && !e.message.includes(sample)
    assert.throws(() => assertSafeDocument(message), safeError)
    assert.throws(() => checkTextFields({ rules: [{ note: message }] }), safeError)
    const masked = redact('T02 ' + message + '\nT03 ready')
    assert.ok(masked.startsWith('T02 ') && masked.endsWith('\nT03 ready') && !masked.includes(sample))
  }
  for (const field of [
    'Cookie',
    'set-cookie',
    'proxy-authorization',
    'X-API-Key',
    'AccountKey',
    'SharedAccessKey',
    'aws_session_token',
    'x-amz-signature',
    'x-goog-signature',
    'private_key',
  ]) {
    const body = { response: [{ [field]: [sample] }], status: 'ready' }
    assert.throws(() => checkTextFields(body), /recusado/)
    assert.equal(
      JSON.stringify(body, displayValue),
      JSON.stringify({ response: [{ [field]: '[omitido]' }], status: 'ready' }),
    )
  }
  const ordinary =
    'Inspect the header X-API-Key. See https://docs.example.invalid/api?q=signature&version=3. T02 ready.'
  assert.doesNotThrow(() => assertSafeDocument('Inspect the X-API-Key header.'))
  assert.doesNotThrow(() => assertSafeDocument(ordinary))
  assert.equal(redact(ordinary), ordinary)
})

test('ordinary references to headers and token usage survive display without exposing assigned values', () => {
  for (const sentence of [
    'Inspect the X-API-Key header.',
    'Track the token budget.',
    'Compare the token count with the last session.',
    'Confira o cabeçalho X-API-Key.',
    'Compare a quantidade de tokens.',
  ]) {
    assert.equal(redact(sentence), sentence)
    assert.equal(displayValue('note', sentence), sentence)
  }
  for (const message of [
    'Inspect the X-API-Key header. X-API-Key: ' + sample,
    'Track the token budget. token ' + sample,
    'Inspect the X-API-Key ' + sample,
    'Track the token budget' + sample,
    'the token=' + sample,
    'the token ' + sample,
    'token budget',
    'token count',
    'api_key header',
  ]) {
    assert.match(redact(message), /\[omitido\]/)
    assert.ok(!redact(message).includes(sample))
  }
})

for (const [field, separator, newline, truncated] of [
  ['private_key', ': ', '\n', false],
  ['PRIVATE_KEY', '=', '\r\n', false],
  ['PRIVATE_KEY', '=', '\n', true],
]) {
  test('assigned multiline PEM · ' + field + (truncated ? ' truncated' : ' complete'), () => {
    const lines = [
      'T01 ready',
      field + separator + '-----BEGIN PRIVATE KEY-----',
      'fictional first line',
      'fictional second line',
    ]
    if (!truncated) lines.push('-----END PRIVATE KEY-----', 'T02 ready')
    const input = lines.join(newline)
    assert.throws(() => assertSafeDocument(input), /Possível credencial/)
    for (const output of [redact(input), displayValue('note', input)]) {
      assert.ok(output.startsWith('T01 ready' + newline))
      assert.ok(output.includes('[omitido]'))
      assert.ok(!/fictional|BEGIN PRIVATE KEY|END PRIVATE KEY/.test(output))
      if (!truncated) assert.ok(output.endsWith(newline + 'T02 ready'))
    }
  })
}
