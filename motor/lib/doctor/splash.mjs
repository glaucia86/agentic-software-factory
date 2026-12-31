// Gerado por TypeScript 7. Edite src/lib/doctor/splash.mts.
import metadata from '../../package.json' with { type: 'json' };
// Each terminal cell represents two vertically stacked pixels.
const color = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, u))));
const ice = [151, 226, 255], white = [248, 251, 255];
function sample(x, y, t) {
    const corner = Math.hypot(Math.max(0, Math.abs(x - 0.5) - 0.28), Math.max(0, Math.abs(y - 0.5) - 0.28));
    if (corner > 0.22)
        return '';
    const surface = x + 0.58 * y;
    let rgb = color([6, 32, 151], [20, 101, 236], 1 - 1.1 * y + 0.53 * x);
    if (corner > 0.195)
        rgb = color(rgb, ice, 0.38);
    if (x + 0.85 * y < 0.46)
        rgb = color(rgb, ice, 0.46 - 0.57 * (x + y));
    const chimney = x > 0.225 && x < 0.316 && y > 0.33 && y < 0.63;
    const pixel = [0, 1, 2].find((i) => Math.abs(x - 0.33 - i * 0.099) < 0.038 && Math.abs(y - 0.284 + i * 0.069) < 0.038);
    const factory = x >= 0.17 &&
        x <= 0.83 &&
        y <= 0.835 &&
        y >= (x < 0.57 ? 0.594 - (x - 0.17) * 0.575 : 0.54 - (x - 0.57) * 0.68);
    if (factory || chimney)
        rgb = color(rgb, factory ? white : ice, (t - 0.44 * (0.845 - y) - 0.12 * x) * 9);
    if (pixel != null)
        rgb = color(rgb, ice, 12 * (t - 0.3 - pixel * 0.095));
    const reflection = Math.max(0, 1 - Math.abs(surface - (t - 0.48) * 3.8) / 0.115);
    return color(rgb, white, reflection * 0.47).join(';');
}
const center = (s, n) => ' '.repeat(Math.max(0, Math.floor((n - s.length) / 2)));
export function renderFrame(t, n = 36) {
    const name = 'Agentic Software Factory', caption = 'v' + metadata.version + '  ·  Espaço pula';
    const lines = Array.from({ length: n / 2 }, (_, i) => {
        let l = '', previous = '';
        for (let j = 0; j < n; j++) {
            const x = (j + 0.5) / n, a = sample(x, (2 * i + 0.5) / n, t), b = sample(x, (2 * i + 1.5) / n, t);
            const color = (a ? '38;2;' + a : '39') + ';' + (b ? '48;2;' + b : '49');
            if (color !== previous)
                l += '\x1b[' + color + 'm';
            l += a || b ? '▀' : ' ';
            previous = color;
        }
        return l + '\x1b[0m';
    });
    const title = color([115, 182, 255], white, (t - 0.53) * 4);
    return [
        ...lines,
        '',
        center(name, n) + '\x1b[1;38;2;' + title.join(';') + 'm' + name + '\x1b[0m',
        center(caption, n) + '\x1b[90m' + caption + '\x1b[0m',
    ];
}
export async function playSplash({ entrada: input = process.stdin, saida: output = process.stdout, env = process.env, duracao: duration = 1180, } = {}) {
    if (!input.isTTY ||
        !output.isTTY ||
        !input.setRawMode ||
        !(output.columns >= 58 && output.rows >= 18) ||
        env.FACTORY_MOTION === '0' ||
        env.CI ||
        env.TERM === 'dumb' ||
        'NO_COLOR' in env ||
        env.FORCE_COLOR === '0' ||
        !(env.WT_SESSION ||
            /^(truecolor|24bit)$/.test(env.COLORTERM || '') ||
            output.getColorDepth?.() === 24))
        return true;
    const raw = !!input.isRaw, flowing = input.readableFlowing === true;
    const n = Math.min(48, 2 * Math.floor(output.rows * 0.67), 2 * (output.rows - 5));
    const y = Math.floor((output.rows - n / 2 - 3) / 2) + 1, x = Math.floor((output.columns - n) / 2) + 1;
    let previous = [];
    let timer, finish;
    const onKey = (b) => finish(!String(b).includes('\x03'));
    const skip = () => finish(true);
    const cancel = () => finish(false);
    try {
        input.setRawMode(true);
        output.write('\x1b[?1049h\x1b[?25l\x1b[2J');
        return await new Promise((resolve) => {
            finish = resolve;
            input.once('data', onKey);
            input.once('end', cancel);
            output.once('resize', skip);
            input.resume();
            const start = performance.now();
            function draw() {
                const t = Math.min(1, (performance.now() - start) / duration);
                if (t >= 1)
                    return skip();
                try {
                    const current = renderFrame(t, n);
                    const changes = current
                        .map((l, i) => (l === previous[i] ? '' : '\x1b[' + (y + i) + ';' + x + 'H' + l))
                        .join('');
                    if (changes)
                        output.write(changes);
                    previous = current;
                }
                catch {
                    return skip();
                }
                timer = setTimeout(draw, 50);
            }
            draw();
        });
    }
    finally {
        clearTimeout(timer);
        input.off('data', onKey);
        input.off('end', cancel);
        output.off('resize', skip);
        try {
            if (!flowing)
                input.pause();
            input.setRawMode(raw);
        }
        finally {
            output.write('\x1b[0m\x1b[?25h\x1b[?1049l');
        }
    }
}
