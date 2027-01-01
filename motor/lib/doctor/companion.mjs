// Gerado por TypeScript 7. Edite src/lib/doctor/companion.mts.
// Each point is a square pixel. Two rows fit in one terminal cell.
export const spriteWidth = 16;
export const palette = {
    y: '255;211;24',
    o: '238;133;26',
    w: '234;250;253',
    s: '131;173;189',
    f: '255;174;100',
    a: '208;94;51',
    n: '33;26;38',
    b: '169;79;42',
    t: '48;217;182',
    d: '18;115;122',
    p: '42;91;122',
    r: '255;90;84',
};
export const cycle = 80;
const half = cycle / 2;
export function spritePosition(tick, width) {
    const span = Math.max(0, width - spriteWidth);
    const turn = Math.min(4, Math.floor(span / 3));
    const travel = Math.round((span - turn) * Math.max(0, Math.min(1, ((tick % half) - 2) / 16)));
    return tick % cycle < half ? turn + travel : span - turn - travel;
}
export function fabio(tick, tab = 1, stage = 2) {
    const rows = Array.from({ length: spriteWidth }, () => Array(spriteWidth).fill(' '));
    function draw(x, y, ...lines) {
        for (const line of lines) {
            let col = x;
            for (const c of line) {
                if (c !== ' ')
                    rows[y][col] = c;
                col++;
            }
            y++;
        }
    }
    const t = tick % half;
    const walk = t >= 3 && t <= 18;
    const step = walk ? [1, 2, 3, 2][(t - 3) % 4] : 0;
    const working = t >= 22 && t <= 37;
    const down = working ? Math.min(t - 21, 38 - t, 3) : 0;
    const reach = down === 3;
    const turn = reach ? [0, 1, 2, 2, 1, 0][(t - 24) % 6] : 0;
    const blink = t === 20 || t === 39;
    const lean = reach ? 1 : 0;
    const height = down + (walk && step !== 2 ? 1 : 0);
    // An oversized helmet, dark curls and a saffron work light.
    draw(lean, height, '   yyyy', ' yywyyoyy', ' yyyyyoyy', 'oyyyyyyyyyy', ' bbnffffff', blink ? ' bbffoffof' : ' bbffnffnf', blink ? ' ffnfnffnf' : ' ffnfnffnff', '  baffffff', '   afffnnf');
    if (t <= 2 || t === 38 || (tab === 5 && down === 0 && t !== 39))
        draw(lean + 3, height + 4, 'nfnffnf', 'ffnffnf', 'nfffffff', 'ffnffnf', 'affnnf');
    if (tab === 2 || stage === 3)
        draw(lean + 5, height + 1, 'ww', 'ws');
    if (tab === 3)
        draw(lean + 2, height + 2, 'to');
    if (tab === 4)
        draw(lean + 1, height + 3, 'tt');
    if (tab === 5)
        draw(lean + 6, height + 2, 'ow');
    if (reach) {
        draw(1, 12, '  ttttt', ' tttyyttt', 'pppddd ppp', 'bbbpp  bbbb');
        // The jaw stays on the bolt while the grip moves through the arc.
        draw(12, 13, ' ww ', 'wssw', 'w  w');
        if (turn === 0)
            draw(7, 12, 'tttffwww', 'dddaas');
        if (turn === 1)
            draw(7, 11, '  fff', 'ttaasw', 'dd   sw');
        if (turn === 2)
            draw(7, 10, '    ff', '  ttffw', 'ttdd  w', 'dd');
        if (turn === 2 && t % 6 === 2)
            draw(15, 11, 'y');
    }
    else {
        const y = 9 + height;
        draw(2, y, ' tttytyt', 'tttytttyt', 'dttyytttt', ' ddddddd');
        if (down > 0) {
            draw(1, 14, '  pppppppp', ' bbbb  bbbb');
        }
        else if (step === 1 || step === 3) {
            draw(0, 13, step === 1 ? '  pppddddd' : '  dddddppp', step === 1 ? 'oppp   dddob' : 'oddd   pppob', 'bbb      bbb');
        }
        else if (step === 2) {
            draw(2, 13, ' ppddd', 'obpdd', '   boob');
        }
        else {
            draw(2, 13, ' pppddd', ' pp  dd', 'boob boob');
        }
        if (tab === 5 && !walk && down === 0)
            draw(0, y - 3, t % 2 ? ' ff' : 'ff', 'af', 'tt', 'tttt', ' tt');
        else if (tab === 3 && !walk && down === 0)
            draw(0, y - 4, 'ff', 'fa', 'tt', ' tt', ' ttt');
        else if (step === 1)
            draw(0, y, ' tt', 'ttd', 'ff', 'fa');
        else if (step === 3)
            draw(3, y, ' tt', ' dttff', '  ttff');
        else
            draw(1, y, ' tt', 'tttd', ' ff', ' af');
        const up = tab === 2 || tab === 5 ? 1 : 0;
        const tool = 4 + height - up;
        draw(11, tool, 'ww  w', 'sw  w', 'swwww', ' sww', '  w', '  w', '  w', '  w', '  ss');
        draw(9, tool + 5, '   ff', 'tttff', ' dd a');
    }
    return rows.map((row) => (tick % cycle >= half ? row.reverse() : row).join(''));
}
export const ansi = {
    y: 93,
    o: 33,
    w: 97,
    s: 37,
    f: 33,
    a: 31,
    n: 30,
    b: 31,
    t: 96,
    d: 36,
    p: 34,
    r: 91,
};
export function mascotFrame(tick, tab, rgb, stage = 2, full = false) {
    const frame = fabio(tick, tab, stage);
    const pixels = full ? frame : [0, 1, 3, 4, 5, 6, 8, 9, 10, 11, 13, 15].map((y) => frame[y]);
    return pixelLines(pixels, rgb);
}
export function pixelLines(pixels, rgb) {
    const tone = (c, background) => {
        if (c === ' ')
            return background ? '49' : '39';
        if (rgb)
            return (background ? '48' : '38') + ';2;' + palette[c];
        return String(ansi[c] + (background ? 10 : 0));
    };
    return Array.from({ length: pixels.length / 2 }, (_, y) => {
        let previous = '', line = '';
        for (let x = 0; x < pixels[0].length; x++) {
            const top = pixels[y * 2][x], bottom = pixels[y * 2 + 1][x];
            const code = tone(top, false) + ';' + tone(bottom, true);
            const inverse = top === ' ' && bottom !== ' ';
            const style = inverse ? tone(bottom, false) + ';49' : code;
            if (style !== previous)
                line += '\x1b[' + style + 'm';
            line += top === bottom ? ' ' : inverse ? '▄' : '▀';
            previous = style;
        }
        return line + '\x1b[0m';
    });
}
// Suggestions navigate within the reviewed snapshot. They can never return an action key.
export function suggestedTab({ key, summary }, tab) {
    if (tab !== 1)
        return 1;
    if (key === 'C')
        return 5;
    if (key === 'G' && summary.detected.ci && summary.inventory.ambiguous.length)
        return 3;
    return 2;
}
export function suggestion({ key, summary, highRisk, groups }, tab) {
    if (tab === 5)
        return 'Volte ao resumo com 1. Enter sai sem autorizar.';
    if (tab === 4)
        return 'Use 1 para voltar à decisão sem repetir a análise.';
    if (tab === 3)
        return summary.inventory.ambiguous.length
            ? 'Há skills duplicadas. Confira a origem antes de usar.'
            : 'Estar em disco não garante que o Codex usou a skill.';
    if (tab === 2)
        return key === 'A'
            ? 'Use 1 para comparar as provas com as dependências.'
            : 'Estas provas ainda precisam ser executadas.';
    if (key === 'C')
        return 'C faz uma cópia local. O original fica intacto.';
    if (key === 'A') {
        if (highRisk?.length)
            return 'Há risco alto. Confira as provas antes de decidir.';
        if (groups?.some((group) => group.length > 1))
            return 'O sinal + indica cartões que podem avançar em paralelo.';
        return 'Enter guarda o plano. Você pode voltar com N.';
    }
    if (!summary.detected.ci)
        return 'Ainda falta confirmar como validar a integração.';
    if (summary.inventory.ambiguous.length)
        return 'Confira as skills duplicadas em 3.';
    return 'Use 2 para ver como a entrega poderá ser comprovada.';
}
