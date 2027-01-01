import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { runSession, openProject } from '../desktop/launch.mjs'
import { showWindow, webviewEnvironment } from '../desktop/host.mjs'

const url = 'http://127.0.0.1:5014/#' + 'a'.repeat(56)

test('the session owns shutdown on success, asynchronous failure and synchronous launch failure', async () => {
  for (const outcome of ['done', 'rejected', 'thrown']) {
    const events = []
    const open = async (folder) => {
      events.push(folder)
      return {
        url,
        fechar: async () => {
          await Promise.resolve()
          events.push('closed')
        },
      }
    }
    const show = (address) => {
      assert.equal(address, url)
      events.push('shown')
      if (outcome === 'thrown') throw Error('sync')
      return outcome === 'done' ? Promise.resolve() : Promise.reject(Error('async'))
    }
    const result = runSession('project', { open, show })
    if (outcome === 'done') assert.equal(await result, undefined)
    else await assert.rejects(result, outcome === 'thrown' ? /sync/ : /async/)
    assert.deepEqual(events, ['project', 'shown', 'closed'])
  }
})
test('a project selection error never starts a WebView', async () => {
  let started = false
  await assert.rejects(
    runSession('folder', {
      open: async () => {
        throw Error('selection')
      },
      show: () => {
        started = true
      },
    }),
    /selection/,
  )
  assert.equal(started, false)
})
test('the Linux software setting is deliberately scoped to a single child environment', () => {
  const env = {
    FACTORY_DESKTOP_RENDERER: 'software',
    WEBKIT_DISABLE_COMPOSITING_MODE: '2',
    HOME: '/example',
    GH_TOKEN: 'only-for-tests',
    NODE_OPTIONS: 'other',
    DISPLAY: ':91',
  }
  for (const os of ['win32', 'darwin', 'linux']) {
    const result = webviewEnvironment(os, env)
    assert.equal(result.WEBKIT_DISABLE_COMPOSITING_MODE, os === 'linux' ? '1' : undefined)
    assert.equal(result.FACTORY_DESKTOP_RENDERER, undefined)
    assert.equal(result.GH_TOKEN, undefined)
    assert.equal(result.NODE_OPTIONS, undefined)
    assert.equal(result.DISPLAY, env.DISPLAY)
  }
  assert.equal(env.WEBKIT_DISABLE_COMPOSITING_MODE, '2')
  for (const pref of ['auto', '', undefined, '1'])
    assert.equal(
      webviewEnvironment('linux', { ...env, FACTORY_DESKTOP_RENDERER: pref })
        .WEBKIT_DISABLE_COMPOSITING_MODE,
      undefined,
    )
})
test('only a canonical local session can reach the native host', async () => {
  let attempts = 0
  const start = () => {
    attempts++
    throw Error('unexpected start')
  }
  for (const endpoint of [
    url.replace('5014', '80'),
    url.replace('5014', '99999'),
    url.replace('5014', '05014'),
    url.replace('127.0.0.1', 'localhost'),
    url.replace('/#', '/other#'),
    url.slice(0, -1),
    url + '\n',
  ]) {
    await assert.rejects(
      showWindow(endpoint, false, start),
      (e) => e.message.includes('Invalid desktop session') && !e.message.includes('aaaa'),
    )
  }
  assert.equal(attempts, 0)
})
test('the host receives only one URL through stdin, reports smoke metrics and removes signal listeners', async () => {
  const count = () => ['SIGINT', 'SIGTERM'].map((sig) => process.listenerCount(sig))
  const before = count()
  for (const status of ['normal', 'smoke', 'invalid', 'failed', 'error']) {
    let piped = ''
    const smoke = status !== 'normal'
    const start = (file, args, opts) => {
      assert.deepEqual(args, smoke ? ['--smoke'] : [])
      assert.equal(opts.shell, false)
      assert.equal(opts.stdio[0], 'pipe')
      assert.ok(!JSON.stringify([file, args, opts]).includes(url))
      const child = new EventEmitter()
      child.stdin = new PassThrough()
      child.stdout = new PassThrough()
      child.stdin.on('data', (chunk) => {
        piped += chunk
      })
      child.kill = () => child.emit('close', 1)
      queueMicrotask(() => {
        if (status === 'error') return child.emit('error', Error('spawn failed'))
        if (status === 'smoke') child.stdout.write('Factory webview 212 117 23\n')
        child.emit('close', status === 'failed' ? 2 : 0)
      })
      return child
    }
    const result = showWindow(url, smoke, start)
    if (status === 'normal') assert.equal(await result, undefined)
    else if (status === 'smoke')
      assert.deepEqual(await result, {
        navigationToFirstFrameMs: 212,
        openStudioMs: 117,
        viewChanges: 20,
        nextFrameP95Ms: 23,
      })
    else await assert.rejects(result)
    assert.equal(piped, url + '\n')
    assert.deepEqual(count(), before)
  }
})
test('a real demo session serves local HTML and releases its port when the viewer closes', async () => {
  let origin
  const metrics = await runSession('--demo', {
    open: openProject,
    smoke: true,
    show: async (address, smoke) => {
      assert.equal(smoke, true)
      origin = new URL(address).origin
      const response = await fetch(origin)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.ok((await response.text()).includes('<title>Factory'))
      return { nextFrameP95Ms: 2 }
    },
  })
  assert.equal(metrics.nextFrameP95Ms, 2)
  assert.equal(metrics.platform, process.platform)
  assert.ok(metrics.serverMs >= 0)
  await assert.rejects(fetch(origin))
})

test('a timed-out check rejects late metrics and terminates an unresponsive native host', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const responsive of [false, true]) {
    const signals = []
    let released = 0
    const child = new EventEmitter()
    child.stdin = new PassThrough()
    child.stdout = new PassThrough()
    child.kill = (signal = 'SIGTERM') => {
      signals.push(signal)
      if (responsive || signal === 'SIGKILL') child.emit('close', responsive ? 0 : null)
      return true
    }
    const result = runSession('--demo', {
      smoke: true,
      open: async () => ({
        url,
        fechar: () => {
          released++
        },
      }),
      show: (address, smoke) => showWindow(address, smoke, () => child),
    })
    await Promise.resolve()
    child.stdout.write('Factory webview 23 44 16\n')
    t.mock.timers.tick(45000)
    assert.deepEqual(signals, ['SIGTERM'])
    const failed = assert.rejects(result, /timed out/)
    if (responsive) await failed
    t.mock.timers.tick(2000)
    assert.deepEqual(signals, responsive ? ['SIGTERM'] : ['SIGTERM', 'SIGKILL'])
    await failed
    assert.equal(released, 1)
  }
})
