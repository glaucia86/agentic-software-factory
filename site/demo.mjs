import { createHash } from 'node:crypto'
import { lstatSync, readFileSync } from 'node:fs'

const recording = new URL('../Demonstracao.html', import.meta.url)
const settings = /\/\*PREFERENCES\*\/.*?\/\*END_PREFERENCES\*\//g

function sourceHash(html, tag) {
  const blocks = [...html.matchAll(new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>', 'g'))]
  if (blocks.length !== 1) throw Error('Unexpected demo markup.')
  return "'sha256-" + createHash('sha256').update(blocks[0][1]).digest('base64') + "'"
}

// Keep the walkthrough self-contained. It never inherits a live dashboard session or browser preferences.
export function demo(pt) {
  if (!lstatSync(recording).isFile()) throw Error('Expected a local recording.')
  const source = readFileSync(recording, 'utf8').replace(/\r\n?/g, '\n')
  const line = source.match(/^const gravacao=(\[.+\])$/m)
  if (!line) throw Error('Missing sample recording.')
  const scenes = JSON.parse(line[1])
  if (!scenes.length || !scenes.every((scene) => scene?.dados?.simulacao === true))
    throw Error('The walkthrough only accepts simulated scenes.')
  if (source.match(settings)?.length !== 2 || !source.includes('<meta charset="utf-8">'))
    throw Error('Unexpected demo configuration.')
  const language = pt ? 'pt-BR' : 'en'
  const memory =
    ", () => ({ getItem: key => key === 'factory.language' ? '" + language + "' : null, setItem() {} })"
  const html = source
    .replace(settings, memory)
    .replace('<html lang="en">', '<html lang="' + language + '">')
  const policy = [
    "default-src 'none'",
    "connect-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    'font-src data:',
    'img-src data:',
    'script-src ' + sourceHash(html, 'script'),
    'style-src ' + sourceHash(html, 'style'),
  ].join('; ')
  return html.replace(
    '<meta charset="utf-8">',
    (charset) =>
      charset +
      '<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '">',
  )
}
