// Gerado por TypeScript 7. Edite src/lib/doctor/afk-art.mts.
import { ansi, fabio, palette, spritePosition } from './companion.mjs';
export const actions = [
    'start',
    'isolate',
    'red',
    'build',
    'repair',
    'save',
    'handoff',
    'read',
    'prove',
    'review',
    'ship',
    'wait',
    'smoke',
    'verified',
    'pause',
    'stop',
    'human',
];
export const stageWidth = 32;
// Pixel coordinates, independent of cursor movement, ANSI color depth and the executor.
export function afkPixels(action, tick) {
    const pixels = Array.from({ length: 16 }, () => Array(stageWidth).fill(' '));
    const put = (x, y, ...lines) => {
        for (const line of lines) {
            for (let i = 0; i < line.length; i++)
                if (line[i] !== ' ')
                    pixels[y][x + i] = line[i];
            y++;
        }
    };
    const t = tick % 40, blink = t === 18 || t === 37, beat = Math.floor(tick / 3);
    const bob = beat % 2, wave = beat % 4, sweep = [0, 1, 2, 3, 4, 3, 2, 1][Math.floor(tick / 2) % 8];
    const star = (x, y, color = 'y') => {
        if (bob)
            put(x - 1, y - 1, ' ' + color, color + 'w' + color, ' ' + color);
        else
            put(x, y, color);
    };
    if (action === 'build' || action === 'repair') {
        const repair = action === 'repair';
        // Lock the open jaw to the same bolt during a turn.
        const frame = repair ? 24 + (tick % 12) : tick;
        const x = spritePosition(frame, stageWidth);
        put(1, 15, 'ss');
        put(stageWidth - 3, 15, 'ss');
        put(x, 0, ...fabio(frame, repair ? 2 : 1));
        if (repair) {
            put(x + 4, 7, 'pppppppp', bob ? 'pstppstp' : 'pwtppwtp', 'ppdppdpp');
            put(2, 11, 'pppppppppp', 'poyoyoyoyp', 'pppppppppp', ' s      s', ' s      s');
        }
        if (frame % 40 === 26 || frame % 40 === 32)
            star(frame % 80 < 40 ? 30 : 1, 8);
        return pixels.map((row) => row.join(''));
    }
    // Reuse the approved helmet, face, boots and arm poses. A new prop replaces the wrench.
    const carrying = action === 'handoff';
    const walk = carrying && t >= 3 && t <= 18;
    const left = carrying && tick % 80 >= 40;
    const x = carrying ? Math.floor(((Math.min(18, Math.max(2, t)) - 2) * 10) / 16) + 1 : 2;
    const friendly = action === 'human' || action === 'verified' || action === 'start';
    const pose = walk ? t : blink ? 20 : friendly ? bob : 19;
    const figure = fabio(pose, action === 'human' || action === 'start' ? 5 : 1, action === 'smoke' || action === 'prove' ? 3 : 2);
    const hasTool = action === 'start' || action === 'isolate' || action === 'verified' || action === 'stop';
    put(x, 0, ...figure.map((row) => (hasTool ? row : row.slice(0, 11))));
    if (!hasTool)
        put(x + 10, 10, 'ttff', 'ttff', 'dd');
    switch (action) {
        case 'start':
            put(20, 7, ' w', ' w  y   y', ' w yy  yy', ' wyyyyyyy', 'yyyyyyyyy', 'yyyyyyyyy', 'yyyyyyyyy');
            for (let k = 0; k < 3; k++)
                if (wave >= k)
                    put(21 + 2 * k, 5 - 2 * k, 'w');
            break;
        case 'isolate':
            put(20, 7, '   oo', '   oo', '  wwww', '  oooo', ' oooooo', ' wwwwww', 'oooooooo', 'oooooooo', 'pppppppp');
            put(20 - sweep, 10, 'yoyoy'.slice(0, sweep + 1));
            break;
        case 'red':
            put(15, 2, 's', 's', 's', 's', 's', 's', 's', 's', 's', 's', 's', 's', 's');
            put(16, 2, 'rrrrrrr', 'rrwrrrw', 'rrrwrwr', 'rrrrwrr', 'rrrwrwr', 'rrwrrrw', 'rrrrrrr');
            put(23, 2 + bob, 'rrr', 'rrr', 'rrr', 'rrr', 'rrr', 'rrr', 'rrr');
            break;
        case 'save':
            put(15, 4, 'ppppppppp', 'pwwwwwwwpp', 'pwppppppwp', 'pwwwwwwwwp', 'pppppppppp', 'ppttttttpp', 'pptttpttpp', 'pptttpttpp', 'pppppppppp');
            put(16, 8, 'y'.repeat(1 + (tick % 8)));
            break;
        case 'handoff': {
            const y = walk && t % 2 ? 1 : 0;
            put(x + 11, 7 + y, 'wwwwwwwww', 'wppwwwppw', 'wwwpppwww', 'wwwwwwwww', 'wwwwwwwww', 'sssssssss');
            put(x + 10, 10 + y, 'tff', 'tff');
            if (t > 20)
                star(x + 16, 4, 't');
            break;
        }
        case 'read':
            put(13, 6, 'wwww ssssw', 'wwwwwwwwww', 'wppwwwpppw', 'wwwwswwwww', 'wppwswpppw', 'wwwwswwwww', 'ssss sssss');
            put(13 + sweep, 5, 'yy');
            put(13, 10, 'ff', 'ff');
            break;
        case 'prove':
            put(21, 11, 'ssppssppss', 'ppssppsspp', 'ssppssppss', 'ppssppsspp');
            put(15 + sweep, 2, '  tttt', ' twwwst', 'twssssst', 'twssssst', 'tsssssst', ' tsssst', '  tttt');
            for (let i = 0; i < 4 + sweep; i++)
                put(14 + i, 10 - Math.floor((i * 3) / (4 + sweep)), 'pp');
            put(14, 10, 'ff', 'ff');
            break;
        case 'review':
            put(17, 2, '   ssss', ' ooswwsoo', ' owwwwwwo', ' owpwwwwo', ' owppppwo', ' owwwwwwo', ' owpppwwo', ' owwwwwwo', ' owppppwo', ' owwwwwwo', ' oooooooo');
            put(14, 8 + Math.floor(sweep / 2), '    n', '  yyo', 'yyo');
            put(13, 10, 'ff', 'ff');
            break;
        case 'ship': {
            const dx = Math.floor(tick / 2) % 8;
            put(15 + dx, 6, ' ooooooo', 'oyyywyyyo', 'oyyywyyyo', 'oyyywyyyo', 'oyyyyyyyo', 'oyyyyyyyo', 'ooooooooo');
            put(15, 13, 'ssssssssssssssss', 'pppppppppppppppp', 'dddddddddddddddd');
            for (let i = 0; i < 5; i++)
                put(15 + 3 * i + bob, 14, 'w');
            break;
        }
        case 'wait': {
            // A repeating hourglass represents waiting, never a CI progress estimate.
            const glass = [
                'ooooooooo',
                ' swwwwws',
                '  swwws',
                '   sws',
                '    w',
                '   sws',
                '  swwws',
                ' swwwwws',
                'ooooooooo',
            ];
            const sand = Math.floor((tick % 18) / 4);
            for (let i = 0; i < 3; i++)
                glass[1 + i] = glass[1 + i].replaceAll('w', i < sand ? 'w' : 'y');
            for (let i = 0; i < sand; i++)
                glass[7 - i] = glass[7 - i].replaceAll('w', 'y');
            if (sand === 4)
                put(17, 4, 'o       o', 'ow     wo', 'oyw   wwo', 'oyyw wwwo', 'oyyyowwwo', 'oyyw wwwo', 'oyw   wwo', 'ow     wo', 'o       o');
            else {
                put(17, 4, ...glass);
                put(21, 8 + bob, 'o');
            }
            break;
        }
        case 'smoke':
            put(16, 4, 'pppppppppppppp', 'pddddddddddddp', 'pddddddddddddp', 'pddddddddddddp', 'pddddddddddddp', 'pddddddddddddp', 'pddddddddddddp', 'pddddddddddddp', 'pppppppppppppp', '      ss', '    ssssss');
            for (let i = 0; i < 12; i++)
                put(17 + i, 8 + [0, 0, 0, -1, -3, 0, 2, 1, 0, 0, 0, 0][(i + tick) % 12], 'w');
            break;
        case 'verified':
            put(19, 4, '       t', '      tt', '     tt', 't   tt', 'tt tt', ' ttt', '  t');
            star(15, 1);
            star(28, 11, 't');
            break;
        case 'pause':
            put(14, 9, 'wwwwwww', 'wbbbbbwss', 'wwwwwww s', 'wtytytwss', 'wwwwwww', ' sssss');
            for (let k = 0; k < 3; k++)
                put(15 + 2 * k, 5 - ((k + beat) % 3), bob ? 's' : ' s', bob ? ' s' : 's', 's');
            break;
        case 'stop':
            put(20, 4, '  rrrrr', ' rrwwwrr', 'rrrwwwrrr', 'rrrwwwrrr', 'rrrrwrrrr', 'rrrrrrrrr', 'rrrwwwrrr', ' rrwwwrr', '  rrrrr', '    s', '    s', '   sss');
            put(0, 6 + bob, 'fff', 'fff', ' tt', ' ttt');
            break;
        case 'human':
            put(15, 1 + bob, ' yyyyyyyy', 'yyyppppyyy', 'yypyyyypyy', 'yyyyyyppyy', 'yyyyppyyyy', 'yyyyyyyyyy', 'yyyyppyyyy', ' yyyyyyyy', ' yy', ' y');
            break;
    }
    return pixels.map((row) => (left ? row.reverse() : row).join(''));
}
const mirrored = {
    '▚': '▞',
    '▞': '▚',
    '▖': '▗',
    '▗': '▖',
    '▝': '▘',
    '▘': '▝',
    '▟': '▙',
    '▙': '▟',
    '╰': '╯',
    '╯': '╰',
    '╭': '╮',
    '╮': '╭',
    '┌': '┐',
    '┐': '┌',
    '└': '┘',
    '┘': '└',
    '╱': '╲',
    '╲': '╱',
    '◖': '◗',
    '◗': '◖',
};
// The head and boots occupy exactly two rows, even at the turn. Each prop fits three columns.
export function compactStrip(action, tick, width, rgb) {
    const travel = width - 9, steps = Math.max(1, Math.ceil(travel / 2));
    const span = steps + 12, phase = tick % span, left = Math.floor(tick / span) % 2 === 1;
    const stop = action === 'pause' ||
        action === 'human' ||
        action === 'stop' ||
        action === 'wait' ||
        action === 'verified';
    const step = stop ? 0 : Math.min(steps, phase);
    const offset = stop
        ? Math.floor(travel / 2)
        : Math.round(travel * (left ? 1 - step / steps : step / steps));
    const walk = !stop && phase > 0 && phase < steps;
    const beat = Math.floor(tick / 3) % 2;
    const eye = tick % 37 === 20 ? '▁' : '╻';
    const foot = walk ? tick % 4 : 0;
    const prop = {
        start: ['╰┬╯', '╹  ', 'w'],
        isolate: [' ▄ ', '▟█▙', 'o'],
        red: ['┌██', '│  ', 'r'],
        build: !walk && beat ? ['   ', '╲╥╱', 'w'] : ['╰┬╯', ' ╹ ', 'w'],
        repair: beat ? ['   ', '╲╥╱', 'w'] : ['╰┬╯', ' ╹ ', 'y'],
        save: ['▟▀▙', '▙▄▟', 't'],
        handoff: ['╭─╮', '╰▼╯', 'w'],
        read: ['┌┬┐', '└┴┘', 'w'],
        prove: [beat ? ' ○ ' : '  ○', beat ? '╱  ' : ' ╱ ', 't'],
        review: ['┌─┐', '└╱┘', 'y'],
        ship: ['┌┬┐', '└─┘', 'o'],
        wait: beat ? ['╲ ╱', '╱▄╲', 'y'] : ['╲▄╱', '╱ ╲', 'y'],
        smoke: ['┌─┐', '└╨┘', 't'],
        verified: [' ✓ ', '   ', 't'],
        pause: [' ≈ ', '▜█╮', 'w'],
        stop: [' ! ', '▔▔▔', 'r'],
        human: [' ? ', '   ', 'y'],
    };
    const [upper, lower, c] = prop[action];
    const tone = (k, bg = false) => !k ? (bg ? 49 : 39) : rgb ? (bg ? '48' : '38') + ';2;' + palette[k] : ansi[k] + (bg ? 10 : 0);
    const ink = (glyph, fg, bg = '') => '\x1b[' + tone(fg) + ';' + tone(bg, true) + 'm' + (left && !stop ? mirrored[glyph] || glyph : glyph);
    const tool = (s) => [...s].map((v) => ink(v, c));
    const head = [
        ink('▟', 'y'),
        ink('▀', 'y', 'b'),
        ink(eye, 'n', 'y'),
        ink('▀', 'y', 'f'),
        ink(eye, 'n', 'y'),
        ink('▀', 'y', 'f'),
        ...tool(upper),
    ];
    const boots = [
        ink(foot === 1 ? '▚' : action === 'human' ? '▝' : '▗', 't'),
        ink('▀', 't', foot === 1 ? 'd' : ''),
        ink('▀', 'f', foot === 2 ? '' : 'd'),
        ink('▀', 'f', foot === 1 || foot === 3 ? 't' : ''),
        ink('▀', 'f', foot === 3 ? '' : 't'),
        ink(foot === 3 ? '▚' : '▘', 't'),
        ...tool(lower),
    ];
    return [head, boots].map((row, i) => {
        const line = i ? '▁' : '▔', rail = rgb ? '\x1b[38;2;65;82;102m' : '\x1b[90m';
        const sprite = left && !stop ? row.reverse() : row;
        return (rail +
            line.repeat(offset) +
            sprite.join('') +
            '\x1b[0m' +
            rail +
            line.repeat(travel - offset) +
            '\x1b[0m');
    });
}
