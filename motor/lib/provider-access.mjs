// Gerado por TypeScript 7. Edite src/lib/provider-access.mts.
import { checkTarget } from './mcp-policy.mjs';
import { spawnSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import fs from 'node:fs';
import { authorize, checkProvider, localStamp, requireAccess } from './connections.mjs';
import { assertSafeDocument, checkTextFields, childEnvironment } from './privacy.mjs';
const denied = 'No secure credential store available · Cofre indisponível. Nenhum arquivo de chave em texto puro.';
const stopped = 'Provider unavailable. No fallback · Provedor indisponível. Nenhuma troca automática.';
// A pwsh caller can export its own PSModulePath. The vault must load its matching,
// built-in Security and Utility modules, even when the parent terminal has a different version.
export function windowsVaultHost(file) {
    const modern = join(process.env.ProgramFiles || 'C:\\Program Files', 'PowerShell', '7');
    const current = fs.existsSync(join(modern, 'pwsh.exe'));
    const folder = current
        ? modern
        : join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0');
    return {
        program: join(folder, current ? 'pwsh.exe' : 'powershell.exe'),
        env: {
            ...childEnvironment('display'),
            PSModulePath: join(folder, 'Modules'),
            FACTORY_DPAPI_PATH: file,
        },
    };
}
// The Windows prompt and DPAPI operation run in the same process. No secret is passed on argv or stdin.
// The Windows runner uses this exact write path with a synthetic SecureString in place of the prompt.
export const protectWindowsEntry = 'if($v.Length -lt 1 -or $v.Length -gt 4096){exit 2};' +
    '$bytes=[Text.Encoding]::ASCII.GetBytes((ConvertFrom-SecureString -SecureString $v));' +
    "$f=[System.IO.File]::Open($env:FACTORY_DPAPI_PATH,'CreateNew','Write','None');" +
    'try{$f.Write($bytes,0,$bytes.Length)}finally{$f.Dispose()}';
// A vendor login never enters this module. Only dedicated, per-grant API credentials use this vault.
// The OS utility owns the interactive prompt. Never accept a key on argv, HTTP or in the policy.
export function vault(store, provider, op) {
    checkProvider(provider);
    requireAccess(provider.auth === 'vault' && provider.ref);
    return secureEntry(store, provider.id, provider.ref, op);
}
export function mcpKey(store, target, op) {
    checkTarget(target);
    requireAccess(target.kind === 'https' && target.ref);
    return secureEntry(store, 'MCP', target.ref, op);
}
function secureEntry(store, label, ref, op) {
    if (op === 'create')
        requireAccess(process.stdin.isTTY && process.stdout.isTTY, denied);
    store.prepare();
    const win = process.platform === 'win32', mac = process.platform === 'darwin';
    const file = join(store.dir, ref + '.dpapi');
    const { program, env } = win
        ? windowsVaultHost(file)
        : {
            program: mac ? '/usr/bin/security' : '/usr/bin/secret-tool',
            env: childEnvironment('browser'),
        };
    if (win && op === 'remove') {
        if (fs.existsSync(file))
            fs.unlinkSync(file);
        return '';
    }
    const args = win
        ? [
            '-NoProfile',
            '-NoLogo',
            ...(op === 'read' ? ['-NonInteractive'] : []),
            '-Command',
            "$ErrorActionPreference='Stop';" +
                (op === 'create'
                    ? "$v=Read-Host 'API key' -AsSecureString;" + protectWindowsEntry
                    : "$s=ConvertTo-SecureString -String ([System.IO.File]::ReadAllText($env:FACTORY_DPAPI_PATH)); [Console]::Write([System.Net.NetworkCredential]::new('', $s).Password)"),
        ]
        : mac
            ? [
                { create: 'add', read: 'find', remove: 'delete' }[op] + '-generic-password',
                '-s',
                'AgenticFactory',
                '-a',
                ref,
                ...(op === 'remove' ? [] : ['-w']),
            ]
            : [
                { create: 'store', read: 'lookup', remove: 'clear' }[op],
                ...(op === 'create' ? ['--label=Agentic Factory · ' + label] : []),
                'service',
                'AgenticFactory',
                'grant',
                ref,
            ];
    if (win && op === 'read') {
        const stat = fs.lstatSync(file, { throwIfNoEntry: false });
        requireAccess(stat?.isFile() && stat.nlink === 1 && stat.size <= 65536, denied);
    }
    const out = spawnSync(program, args, {
        cwd: store.dir,
        encoding: 'utf8',
        env,
        timeout: op === 'create' ? 120000 : win ? 30000 : 12000,
        maxBuffer: 65536,
        stdio: op === 'create' ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    });
    requireAccess(!out.error && out.status === 0, denied);
    const data = (out.stdout || '').trim();
    if (op === 'create') {
        // Verify the protected entry before connecting it to a usable grant.
        try {
            secureEntry(store, label, ref, 'read');
        }
        catch {
            secureEntry(store, label, ref, 'remove');
            throw Error(denied);
        }
    }
    if (op === 'read') {
        requireAccess(/^[!-~]{1,4096}$/.test(data), denied);
        return data;
    }
    return '';
}
export function removeAccessKey(store, v) {
    if (v && 'auth' in v && v.auth === 'vault')
        vault(store, v, 'remove');
}
export function modelRequest(v, content, secret) {
    checkProvider(v);
    const anthropic = v.id === 'claude';
    requireAccess(v.auth === 'none' ? secret === '' : /^[!-~]{1,4096}$/.test(secret), denied);
    const headers = { 'Content-Type': 'application/json' };
    if (anthropic) {
        headers['x-api-key'] = secret;
        headers['anthropic-version'] = '2023-06-01';
    }
    else if (secret)
        headers.Authorization = 'Bearer ' + secret;
    return {
        method: 'POST',
        redirect: 'error',
        credentials: 'omit',
        cache: 'no-store',
        headers,
        body: JSON.stringify({
            model: v.model,
            messages: [{ role: 'user', content }],
            ...(anthropic ? { max_tokens: 16000 } : {}),
        }),
    };
}
async function limitedBody(r) {
    requireAccess(r.ok && r.body && !r.redirected, stopped);
    const reader = r.body.getReader();
    const chunks = [];
    let length = 0;
    try {
        for (;;) {
            const { done, value } = await reader.read();
            if (done)
                break;
            length += value.length;
            requireAccess(length <= 1024 * 1024, stopped);
            chunks.push(value);
        }
    }
    finally {
        await reader.cancel().catch(() => { });
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function isolatedArgs(v) {
    checkProvider(v);
    requireAccess(localStamp(v.file) === v.stamp, 'GGUF changed · Modelo alterado.');
    const socket = process.platform === 'win32' ? 'npipe:////./pipe/docker_engine' : 'unix:///var/run/docker.sock';
    return [
        '--host',
        socket,
        'run',
        '--pull=never',
        '--network=none',
        '--read-only',
        '--rm',
        '-i',
        '--cap-drop=ALL',
        '--security-opt=no-new-privileges',
        '--user=65534:65534',
        '--tmpfs',
        '/tmp:rw,noexec,nosuid,size=16m',
        '--mount',
        'type=bind,src=' + v.file + ',dst=/model.gguf,readonly',
        '--entrypoint',
        '/bin/sh',
        v.image,
        '-c',
        'cat > /tmp/prompt && exec /app/llama-cli -m /model.gguf -f /tmp/prompt --no-display-prompt --simple-io --single-turn -n 8192',
    ];
}
async function onDevice(v, input, signal) {
    const args = isolatedArgs(v);
    const env = childEnvironment('display');
    const command = process.platform === 'win32'
        ? join(process.env.ProgramFiles || 'C:\\Program Files', 'Docker', 'Docker', 'resources', 'bin', 'docker.exe')
        : process.platform === 'darwin'
            ? '/usr/local/bin/docker'
            : '/usr/bin/docker';
    // Use only the local daemon and an immutable, already installed image. No checkout mount.
    const proc = promisify(execFile)(command, args, {
        env,
        signal,
        timeout: 900000,
        maxBuffer: 1024 * 1024,
        windowsHide: true,
        encoding: 'utf8',
    });
    proc.child.stdin?.on('error', () => { }).end(input);
    return (await proc).stdout;
}
export async function planWithProvider(store, revision, prompt, schema, send = fetch, abort) {
    const check = () => {
        const policy = store.read();
        requireAccess(policy.revision === revision, 'Connections changed · Confira as conexões antes de retomar.');
        const v = authorize(policy, 'plan');
        requireAccess(v.id !== 'codex');
        return v;
    };
    const v = check();
    const content = prompt +
        '\nUse only the material above. No tools. Return one JSON object matching this schema.\n' +
        JSON.stringify(schema);
    assertSafeDocument(content);
    requireAccess(Buffer.byteLength(content) <= 512 * 1024, 'Planning input too large · Entrada de planejamento muito grande.');
    const secret = 'auth' in v && v.auth === 'vault' ? vault(store, v, 'read') : '';
    const controller = new AbortController();
    const interval = setInterval(() => {
        try {
            check();
        }
        catch {
            controller.abort();
        }
    }, 500);
    const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(900000),
        ...(abort ? [abort] : []),
    ]);
    try {
        signal.throwIfAborted();
        store.record(revision, 'plan', Buffer.byteLength(content));
        check();
        let text;
        if (v.id === 'local')
            text = await onDevice(v, content, signal);
        else {
            const response = await send(v.endpoint, { ...modelRequest(v, content, secret), signal });
            const body = await limitedBody(response);
            text =
                v.id === 'claude'
                    ? body.content?.find((part) => part.type === 'text')?.text
                    : body.choices?.[0]?.message?.content;
        }
        requireAccess(typeof text === 'string' && (!secret || !text.includes(secret)));
        const json = JSON.parse(text
            .trim()
            .replace(/^```(?:json)?\s*/, '')
            .replace(/\s*```$/, ''));
        requireAccess(json && typeof json === 'object' && !Array.isArray(json));
        checkTextFields(json);
        check();
        return json;
    }
    catch {
        throw Error(v.id === 'local'
            ? 'Local model unavailable. Check Docker and GGUF · Sem modelo local isolado. Nenhum envio à nuvem.'
            : stopped);
    }
    finally {
        clearInterval(interval);
    }
}
