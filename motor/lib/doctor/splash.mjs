// Gerado por TypeScript 7. Edite src/lib/doctor/splash.mts.
import { fabio, mascotFrame, palette, spriteWidth } from './companion.mjs';
import metadata from '../../package.json' with { type: 'json' };
// Each terminal cell represents two vertically stacked pixels.
const color = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, u))));
const yellow = [255, 223, 0], white = [249, 249, 249];
const clamp = (v) => Math.max(0, Math.min(1, v));
// The terminal and the interactive preview share a single timeline, measured in logo widths.
export const arrivalDuration = 2900;
export function arrival(t) {
    const walk = clamp(t / 0.29);
    const enter = clamp((t - 0.47) / 0.3);
    const door = clamp((t - 0.39) / 0.13) - clamp((t - 0.74) / 0.095);
    const knock = t >= 0.29 && t < 0.47;
    const tick = knock ? 24 + (Math.floor(((t - 0.29) * 12) / 0.18) % 6) : 3 + (Math.floor(t * 28) % 16);
    return {
        tick,
        door,
        size: 0.43 - 0.21 * clamp(enter * 1.6),
        x: -0.62 + 0.5 * walk + 0.77 * enter,
        foot: 0.805 - 0.034 * enter,
        visible: t < 0.77,
        smoke: clamp((t - 0.71) / 0.27),
        spark: knock && tick === 26,
    };
}
function sample(x, y, t, smoke = t) {
    const corner = Math.hypot(Math.max(0, Math.abs(x - 0.5) - 0.26), Math.max(0, Math.abs(y - 0.5) - 0.26));
    if (corner > 0.24)
        return '';
    const surface = x + 0.58 * y;
    let rgb = color([3, 5, 10], [41, 49, 66], 0.96 - x - y);
    if (corner > 0.207)
        rgb = color(rgb, [176, 192, 217], 0.28 + Math.abs(x + y - 1) * 0.54);
    if (x + 0.85 * y < 0.48)
        rgb = color(rgb, white, 0.9 - 1.95 * (x + y));
    const chimney = x > 0.28 && x < 0.37 && y > 0.35 && y < 0.55;
    // Lift the three squares from the chimney and settle them on the diagonal.
    for (let i = 0; i < 3; i++) {
        const age = clamp((smoke - 0.18 - 0.085 * i) * 4.1);
        if (!age)
            continue;
        const u = 1 - (1 - age) ** 3;
        if (Math.abs(x - 0.325 - (0.07 + i * 0.098) * u) < 0.038 &&
            Math.abs(y - 0.345 + (0.063 + i * 0.071) * u) < 0.038)
            rgb = color(rgb, white, age * 2);
    }
    const factory = x >= 0.23 &&
        x <= 0.77 &&
        y <= 0.8 &&
        y >= (x < 0.57 ? 0.56 - (x - 0.23) * 0.58 : 0.49 - (x - 0.57) * 0.64);
    if (factory || chimney) {
        const edge = x < 0.255 || x > 0.75 || y > 0.778;
        const material = factory ? (edge ? [255, 237, 91] : yellow) : white;
        rgb = color(rgb, material, (t - 0.42 * (0.82 - y) - 0.11 * x) * 11);
    }
    const reflection = Math.max(0, 1 - Math.abs(surface - (t - 0.43) * 3.8) / 0.116);
    return color(rgb, white, reflection ** 2 * 0.58).join(';');
}
// A hand-tuned small grid keeps all three puffs of smoke and both roof peaks.
// Two pixels share a character cell, including its foreground and background.
const mark = [
    '  +======+  ',
    ' +     w  + ',
    '=    w     =',
    '=  w       =',
    '= w   y  y =',
    '= w  yy yy =',
    '= wyyyyyyy =',
    '= yyyyyyyy =',
    ' +yyyyyyyy+ ',
    '  +======+  ',
];
export function compactMark(rgb, t = 1) {
    const palette = {
        ' ': '2;6;9;15',
        '=': '2;59;70;87',
        '+': '2;109;121;139',
        w: '2;249;249;249',
        y: '2;255;223;0',
    };
    const paint = (c, bg) => {
        if (rgb)
            return (bg ? '48' : '38') + ';' + palette[c];
        return String((bg ? 40 : 30) + (c === 'y' ? 3 : c === 'w' ? 7 : 0));
    };
    const pixel = (x, y) => {
        const c = mark[y][x];
        if (c === 'w' && y < 4 && t < 0.24 + 0.105 * (3 - y))
            return ' ';
        if (c === 'y' && t < 0.045 * (9 - y) + 0.01 * x)
            return ' ';
        return c === 'y' && Math.abs(x + 0.5 * y - (t - 0.39) * 30) < 1.25 ? 'w' : c;
    };
    return Array.from({ length: 5 }, (_, i) => {
        let line = '', last = '';
        for (let x = 0; x < 12; x++) {
            const a = pixel(x, 2 * i), b = pixel(x, 2 * i + 1);
            const code = paint(a, false) + ';' + paint(b, true);
            if (code !== last)
                line += '\x1b[' + code + 'm';
            line += a === b ? ' ' : '▀';
            last = code;
        }
        return line + '\x1b[0m';
    });
}
const center = (s, n) => ' '.repeat(Math.max(0, Math.floor((n - s.length) / 2)));
export function renderFrame(t, n = 36, greeting, language = 'pt-BR') {
    const name = 'Agentic Software Factory', caption = 'v' + metadata.version + (language === 'en' ? '  ·  Space skips' : '  ·  Espaço pula');
    const entrance = greeting === 'enter' ? arrival(t) : undefined;
    const actor = entrance?.visible ? fabio(entrance.tick) : undefined;
    const margin = entrance ? Math.ceil(0.64 * n) : 0;
    function point(col, row) {
        const x = (col + 0.5) / n, y = (row + 0.5) / n;
        if (entrance) {
            const { door, size, foot, visible, spark } = entrance;
            const px = Math.floor(((x - entrance.x) * 16) / size);
            const py = Math.floor(((y - foot + size) * 16) / size);
            if (visible && x < 0.64) {
                const pixel = actor?.[py]?.[px];
                if (pixel && pixel !== ' ')
                    return palette[pixel];
            }
            if (spark && Math.abs(x - 0.3) + Math.abs(y - 0.72) < 0.045)
                return palette.w;
            if (door > 0 && x >= 0.42 && x < 0.64 && y < 0.78 && y > 0.78 - 0.225 * door)
                return y < 0.805 - 0.225 * door ? palette.o : '18;28;43';
        }
        return sample(x, y, t, entrance?.smoke);
    }
    const lines = Array.from({ length: n / 2 }, (_, i) => {
        let l = '', previous = '';
        for (let j = -margin; j < n; j++) {
            const a = point(j, 2 * i), b = point(j, 2 * i + 1);
            // The upper half of an empty cell must remain the terminal background.
            const lowerOnly = !a && b;
            const color = lowerOnly
                ? '38;2;' + b + ';49'
                : (a ? '38;2;' + a : '39') + ';' + (b ? '48;2;' + b : '49');
            if (color !== previous)
                l += '\x1b[' + color + 'm';
            l += lowerOnly ? '▄' : a ? '▀' : ' ';
            previous = color;
        }
        return l + '\x1b[0m';
    });
    if (greeting === 'still' && n >= 16) {
        const still = mascotFrame(0, 1, true, 2, true);
        still.forEach((line, i) => {
            lines[lines.length - still.length + i] += ' ' + line;
        });
    }
    const title = color(yellow, white, (t - 0.53) * 4);
    return [
        ...lines,
        '',
        ' '.repeat(margin) + center(name, n) + '\x1b[1;38;2;' + title.join(';') + 'm' + name + '\x1b[0m',
        ' '.repeat(margin) + center(caption, n) + '\x1b[90m' + caption + '\x1b[0m',
    ];
}
export async function playSplash({ entrada: input = process.stdin, saida: output = process.stdout, env = process.env, duracao, language = 'pt-BR', companion = true, motion = true, } = {}) {
    if (!input.isTTY ||
        !output.isTTY ||
        !input.setRawMode ||
        !(output.columns >= 26 && output.rows >= 10) ||
        env.FACTORY_MOTION === '0' ||
        env.CI ||
        env.TERM === 'dumb' ||
        'NO_COLOR' in env ||
        env.FORCE_COLOR === '0')
        return true;
    const raw = !!input.isRaw, flowing = input.readableFlowing === true;
    const rgb = Boolean(env.WT_SESSION || /^(truecolor|24bit)$/.test(env.COLORTERM || '') || output.getColorDepth?.() === 24);
    const small = !rgb || output.rows < 18 || output.columns < 34;
    const n = small
        ? 24
        : Math.min(companion && motion && output.columns >= 60
            ? Math.min(48, 2 * Math.floor((output.columns - 2) / 4.6))
            : 48, 2 * Math.floor((output.columns - 2) / 2), 2 * Math.floor(output.rows * 0.67), 2 * (output.rows - 5));
    const y = Math.floor((output.rows - (small ? 5 : n / 2) - 3) / 2) + 1;
    const origin = Math.floor((output.columns - n) / 2) + 1;
    const extra = Math.ceil(n * 0.64);
    const greeting = !small && companion
        ? motion
            ? origin > extra
                ? 'enter'
                : undefined
            : origin + n + spriteWidth < output.columns
                ? 'still'
                : undefined
        : undefined;
    const x = origin - (greeting === 'enter' ? extra : 0);
    const duration = duracao ?? (greeting === 'enter' ? arrivalDuration : 1350);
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
                    const current = small
                        ? [
                            ...compactMark(rgb, t).map((row) => '      ' + row),
                            '',
                            '\x1b[1mAgentic Software Factory\x1b[0m',
                            language === 'en' ? '      Space skips' : '      Espaço pula',
                        ]
                        : renderFrame(t, n, greeting, language);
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
                timer = setTimeout(draw, 40);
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
