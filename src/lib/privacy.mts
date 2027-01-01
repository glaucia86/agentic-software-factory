import { stripVTControlCharacters } from 'node:util'

// Display and document intake share the same set of recognizable credential fields.
const serviceFields = String.raw`(?:proxy[_-]?authorization|set[_-]?cookie|x[_-]?api[_-]?key|private[_-]?key|account[_-]?key|shared[_-]?access[_-]?(?:signature|key)|aws[_-](?:secret[_-]access[_-]key|session[_-]token)|x[_-](?:amz|goog)[_-]signature)`
const sensitiveName = String.raw`(?:${serviceFields}|authorization|cookie|(?:gh|github|npm|fabrica_ntfy)[_-]token|(?:openai|anthropic)[_-]api[_-]key|database[_-]url|session[_-]?id|access[_-]?token|refresh[_-]?token|client[_-]?secret|token|password|secret|senha|api[_ -]?key)`
const sensitiveKey = new RegExp('^' + sensitiveName + '$', 'i')
const assignment = new RegExp(
  '\\b' +
    sensitiveName +
    String.raw`["']?\s*[=:]\s*(?:"[^"\r\n]+"|'[^'\r\n]+'|(?:bearer\s+|basic\s+)?[^\s,;}]+)`,
  'i',
)
// An object name or query parameter may itself identify a customer. Remove the entire URL.
const webLink = /\bhttps?:\/\/[^\s<>"']+/gi
const signedQuery =
  /[?&](?:sig|signature|x-(?:amz|goog)-signature|access_token|token|api[_-]?key)=[^&#\s]/i
function containsPrivateLink(text: string): boolean {
  for (const [link] of text.matchAll(webLink)) if (signedQuery.test(link)) return true
  return false
}
const patterns = [
  // Mask the full block before a header or assignment can consume its opening delimiter.
  /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|$)/,
  // Cookies and authorization headers can carry several values separated by spaces or semicolons.
  /\b(?:(?:set-)?cookie|(?:proxy-)?authorization)[\t ]*:[\t ]*[^\r\n]+/i,
  assignment,
  /\b(?:https?|postgres(?:ql)?|mongodb(?:\+srv)?|mysql|redis):\/\/[^\s/]+@[^\s]+/i,
  /https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/[^\s]*#[^\s]+/i,
  /\bbearer\s+[\w.~+/-]{5,}={0,2}/i,
  /\b(?:github_pat_|sk-|gh[pousr]_)[a-z0-9_-]{5,}/i,
]
const displayPatterns = patterns.map((pattern) => new RegExp(pattern.source, pattern.flags + 'g'))
// The loose display heuristic also runs on Studio rules. Keep these exact noun
// phrases readable only after explicit assignments and headers were filtered.
const displayHint =
  /\b(the (?:token (?:budget|count)|X-API-Key header))(?=[.!?]?(?:\s|$))|\b(?:token|password|secret|senha|api[_ -]?key)\s+[^\s,]{5,}/gi
export function redact(value: string): string {
  let text = stripVTControlCharacters(value).replace(webLink, (link) =>
    signedQuery.test(link) ? '[omitido]' : link,
  )
  for (const pattern of displayPatterns) text = text.replace(pattern, '[omitido]')
  return text
    .replace(displayHint, (_match, phrase: string | undefined) => phrase ?? '[omitido]')
    .replace(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi, '[email]')
    .replace(/([a-z]:[\\/]users[\\/]|\/(?:home|users)\/)[^\\/\s]+/gi, '$1[usuario]')
}
export function displayValue(key: string, value: unknown): unknown {
  if (sensitiveKey.test(stripVTControlCharacters(key).trim())) return '[omitido]'
  return typeof value === 'string' ? redact(value) : value
}
export function assertSafeDocument(text: string): void {
  const clean = stripVTControlCharacters(text)
  if (containsPrivateLink(clean) || patterns.some((pattern) => pattern.test(clean)))
    throw Error(
      'Possível credencial ou link privado na entrada. Use exemplos fictícios ou referências sem valor. Revise localmente antes de continuar.',
    )
}
export function checkTextFields(value: unknown): void {
  if (typeof value === 'string') assertSafeDocument(value)
  else if (value && typeof value === 'object')
    for (const [key, field] of Object.entries(value)) {
      if (sensitiveKey.test(stripVTControlCharacters(key).trim()))
        throw Error('Campo de credencial recusado. Revise o documento localmente.')
      checkTextFields(field)
    }
}
type Target = 'codex' | 'checks' | 'display' | 'alerts' | 'browser' | 'github'
const shared =
  /^(?:PATH|PATHEXT|HOME|USERPROFILE|USERNAME|USER|LOGNAME|SYSTEMROOT|WINDIR|SYSTEMDRIVE|PROGRAMFILES(?:\(X86\))?|PROGRAMDATA|LOCALAPPDATA|APPDATA|HOMEDRIVE|HOMEPATH|COMSPEC|TMP|TEMP|TMPDIR|LANG|LC_(?:ALL|TIME|MESSAGES|NUMERIC|CTYPE|COLLATE|MONETARY)|TZ|TERM|COLORTERM|NO_COLOR|FORCE_COLOR|XDG_(?:CONFIG|CACHE|DATA|RUNTIME)_HOME|XDG_RUNTIME_DIR|CI|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE)$/i
const build =
  /^(?:JAVA_HOME|ANDROID_(?:HOME|SDK_ROOT|NDK_HOME)|GRADLE_USER_HOME|CARGO_HOME|RUSTUP_HOME|GOPATH|GOROOT|GOCACHE|DOTNET_ROOT|VIRTUAL_ENV|NVM_HOME|NVM_SYMLINK|NPM_CONFIG_CACHE|PNPM_HOME|PLAYWRIGHT_BROWSERS_PATH)$/i
// The authenticated client owns its login. Do not proxy arbitrary parent variables.
export function childEnvironment(
  target: Target,
  source: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const result: NodeJS.ProcessEnv = {}
  for (const [key, value] of Object.entries(source)) {
    if (
      shared.test(key) ||
      ((target === 'checks' || target === 'codex') && build.test(key)) ||
      (target === 'codex' && /^CODEX_HOME$/i.test(key)) ||
      (target === 'github' && /^(GH_TOKEN|GITHUB_TOKEN|GH_CONFIG_DIR)$/i.test(key)) ||
      (target === 'alerts' && /^FABRICA_NTFY_(TOKEN|URL|TOPIC)$/i.test(key)) ||
      (target === 'browser' &&
        /^(DISPLAY|WAYLAND_DISPLAY|DBUS_SESSION_BUS_ADDRESS|XAUTHORITY)$/i.test(key))
    )
      result[key] = value
  }
  return {
    ...result,
    NoDefaultCurrentDirectoryInExePath: '1',
    GIT_TERMINAL_PROMPT: '0',
    GH_PROMPT_DISABLED: '1',
    CI: 'true',
    PYTHONDONTWRITEBYTECODE: '1',
  }
}
