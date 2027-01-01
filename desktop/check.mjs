import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { launch, binary } from './launch.mjs'
const dir = mkdtempSync(join(tmpdir(), 'factory-window-'))
try {
  for (const args of [
    ['init', '--quiet', '-b', 'sandbox'],
    [
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=test@example.invalid',
      'commit',
      '--allow-empty',
      '-qm',
      'base',
    ],
  ])
    execFileSync('git', args, { cwd: dir })
  for (const folder of [dir, '--demo']) {
    const result = await launch(folder, { smoke: true })
    console.log(
      JSON.stringify({
        fixture: folder === dir ? 'project' : 'demo',
        nativeBytes: statSync(binary()).size,
        ...result,
      }),
    )
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
