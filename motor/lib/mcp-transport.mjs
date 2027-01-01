// Gerado por TypeScript 7. Edite src/lib/mcp-transport.mts.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { request } from 'node:https';
import { join } from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { checkTarget, ensureMcp } from './mcp-policy.mjs';
import { childEnvironment } from './privacy.mjs';
const limit = 512 * 1024;
// Only responses to our own outstanding request are accepted. Never service
// server-initiated sampling, elicitation, roots, or nested tool calls.
function response(text, id) {
    const obj = JSON.parse(text);
    ensureMcp(obj?.jsonrpc === '2.0', 'PROTOCOL');
    if (obj.method && obj.id === undefined) {
        ensureMcp(obj.method === 'notifications/progress' || obj.method === 'notifications/message', 'PROTOCOL');
        return;
    }
    ensureMcp(obj.id === id && !obj.error && !obj.method && obj.result && typeof obj.result === 'object', 'PROTOCOL');
    return obj.result;
}
export function httpWire(url, secret, signal, post = request) {
    let session = '', version = '';
    return {
        async send(m) {
            signal.throwIfAborted();
            const body = JSON.stringify(m);
            const res = await new Promise((resolve, reject) => {
                const req = post(url, {
                    method: 'POST',
                    agent: false,
                    signal,
                    rejectUnauthorized: true,
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json, text/event-stream',
                        'Content-Length': Buffer.byteLength(body),
                        ...(session ? { 'Mcp-Session-Id': session } : {}),
                        ...(version ? { 'MCP-Protocol-Version': version } : {}),
                        ...(secret ? { Authorization: 'Bearer ' + secret } : {}),
                    },
                }, resolve);
                req.on('error', reject);
                req.end(body);
            });
            try {
                if (m.id === undefined) {
                    ensureMcp(res.statusCode === 202, 'PROTOCOL');
                    return;
                }
                ensureMcp(res.statusCode === 200, 'PROTOCOL');
                const key = res.headers['mcp-session-id'];
                if (key !== undefined) {
                    ensureMcp(typeof key === 'string' &&
                        /^[!-~]{1,256}$/.test(key) &&
                        (m.method === 'initialize' || session === key), 'PROTOCOL');
                    session = key;
                }
                const type = res.headers['content-type']?.split(';')[0].trim();
                ensureMcp(type === 'application/json' || type === 'text/event-stream', 'PROTOCOL');
                let size = 0, buf = '';
                res.setEncoding('utf8');
                const parse = (s) => {
                    const result = response(s, m.id);
                    if (result && m.method === 'initialize')
                        version = result.protocolVersion;
                    return result;
                };
                for await (const chunk of res) {
                    size += Buffer.byteLength(chunk);
                    ensureMcp(size <= limit, 'LIMIT');
                    buf += chunk;
                    if (type === 'text/event-stream') {
                        const events = buf.split(/\r?\n\r?\n/);
                        buf = events.pop();
                        for (const event of events) {
                            const data = event
                                .split(/\r?\n/)
                                .filter((l) => l.startsWith('data:'))
                                .map((l) => l.slice(5).trimStart())
                                .join('\n');
                            if (data) {
                                const result = parse(data);
                                if (result)
                                    return result;
                            }
                        }
                    }
                }
                if (type === 'application/json')
                    return parse(buf);
                throw Error('MCP_PROTOCOL');
            }
            finally {
                res.destroy();
            }
        },
        close() { },
    };
}
export function dockerArgs(image, name) {
    checkTarget({ kind: 'docker', image });
    return [
        '--host',
        process.platform === 'win32' ? 'npipe:////./pipe/docker_engine' : 'unix:///var/run/docker.sock',
        'run',
        '--name',
        name,
        '--rm',
        '-i',
        '--pull=never',
        '--network=none',
        '--read-only',
        '--user=65534:65534',
        '--cap-drop=ALL',
        '--security-opt=no-new-privileges',
        '--memory=256m',
        '--cpus=1',
        '--pids-limit=64',
        '--log-driver=none',
        '--tmpfs',
        '/tmp:rw,noexec,nosuid,size=16m',
        image,
    ];
}
export function stdioWire(proc, signal, cleanup) {
    let pending;
    let buffer = '', size = 0, closed = false;
    // On Windows the child owns a handle on its working directory until 'close'.
    // A successful kill() only signals termination. Wait for the actual exit and pipes.
    const stopped = new Promise((resolve) => proc.once('close', () => resolve()));
    function close() {
        if (closed)
            return stopped;
        closed = true;
        signal.removeEventListener('abort', close);
        pending?.reject(Error('MCP_CLOSED'));
        pending = undefined;
        proc.stdin?.destroy();
        if (proc.exitCode === null && proc.signalCode === null)
            proc.kill('SIGKILL');
        cleanup();
        return stopped;
    }
    proc.once('close', close);
    proc.once('error', close);
    proc.stdin.on('error', close);
    proc.stdout.on('error', close);
    signal.addEventListener('abort', close, { once: true });
    proc.stdout.setEncoding('utf8').on('data', (chunk) => {
        try {
            size += Buffer.byteLength(chunk);
            ensureMcp(size <= limit, 'LIMIT');
            buffer += chunk;
            const lines = buffer.split('\n');
            buffer = lines.pop();
            for (const line of lines) {
                if (!line.trim())
                    continue;
                const result = response(line, pending?.id ?? -1);
                if (result) {
                    ensureMcp(pending, 'PROTOCOL');
                    pending.resolve(result);
                    pending = undefined;
                }
            }
        }
        catch {
            close();
        }
    });
    return {
        close,
        async send(m) {
            ensureMcp(!pending && !closed && !signal.aborted, 'CLOSED');
            return new Promise((resolve, reject) => {
                if (m.id !== undefined)
                    pending = { id: m.id, resolve, reject };
                proc.stdin.write(JSON.stringify(m) + '\n');
                if (m.id === undefined)
                    resolve(undefined);
            });
        },
    };
}
export function openWire(target, key, signal, cwd) {
    checkTarget(target);
    signal.throwIfAborted();
    if (target.kind === 'https')
        return httpWire(target.url, key, signal);
    const docker = process.platform === 'win32'
        ? join(process.env.ProgramFiles || 'C:\\Program Files', 'Docker', 'Docker', 'resources', 'bin', 'docker.exe')
        : existsSync('/usr/bin/docker')
            ? '/usr/bin/docker'
            : '/usr/local/bin/docker';
    const name = 'factory-mcp-' + randomUUID();
    const args = dockerArgs(target.image, name);
    const opts = { env: childEnvironment('display'), cwd, windowsHide: true };
    const proc = spawn(docker, args, { ...opts, stdio: ['pipe', 'pipe', 'ignore'] });
    return stdioWire(proc, signal, () => {
        // A stdio server can ignore EOF. Address only the random container for this connection.
        if (proc.pid)
            execFile(docker, [...args.slice(0, 2), 'rm', '-f', name], { ...opts, timeout: 5000 }, () => { });
    });
}
