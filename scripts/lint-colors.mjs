#!/usr/bin/env node
/**
 * Colour lint for the portfolio stylesheets.
 *
 * The theme lives in src/styles/global.css as custom properties, in two blocks:
 * `:root` for light and `[data-theme='dark']` for dark. This check keeps it that way:
 *
 *   1. No hard-coded colour in a colour-bearing declaration (color, background, border,
 *      outline, fill, stroke, …). Use var(--token), or add the token to global.css.
 *      Shadows, filters and backdrop-filters are exempt: they carry geometry too, so a
 *      colour-only token would not be reusable.
 *   2. Every var(--token) used anywhere is declared in global.css — a typo there makes the
 *      browser drop the declaration silently.
 *   3. Token colours are 6-digit lowercase hex (#rrggbb) or rgb()/rgba().
 *   4. Text tokens stay readable: WCAG AA (4.5:1) for each pair below, in both themes.
 *
 * Run: npm run lint:colors
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const stylesDir = join(root, 'src', 'styles');
const tokensFile = join(stylesDir, 'global.css');

/** Property groups a colour may be written for, and the ones allowed to keep literals. */
const COLOUR_PROPERTY =
    /^(color|background|background-color|border|border-(top|right|bottom|left)(-color)?|border-color|outline|outline-color|fill|stroke|caret-color|accent-color|column-rule|column-rule-color|text-decoration-color)$/;
const EXEMPT_PROPERTY = /^(box-shadow|text-shadow|filter|backdrop-filter|-webkit-backdrop-filter)$/;

const DECLARATION = /(?:^|[;{])\s*([-a-zA-Z]+)\s*:\s*([^;{}]+)/g;
const LITERAL = /(#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\()/;
const TOKEN_USE = /var\(\s*(--[A-Za-z0-9-]+)/g;
const THEME_BLOCK = /(:root|\[data-theme='dark'\])\s*\{([^}]*)\}/g;

/** Text/background pairs that must stay readable, checked in both themes. */
const CONTRAST_PAIRS = [
    ['--text-primary', '--background'],
    ['--text-primary', '--surface'],
    ['--text-primary', '--button-background'],
    ['--text-secondary', '--background'],
    ['--text-secondary', '--surface'],
    ['--text-secondary', '--button-background'],
    ['--on-accent', '--primary-accent'],
    // Code samples: every syntax colour has to stay readable on the code background.
    ['--code-text', '--code-background'],
    ['--code-comment', '--code-background'],
    ['--code-keyword', '--code-background'],
    ['--code-string', '--code-background'],
    ['--code-number', '--code-background'],
    ['--code-function', '--code-background'],
    ['--code-type', '--code-background'],
];
const MIN_CONTRAST = 4.5;

/** Blanks out comments but keeps newlines, so reported line numbers stay correct. */
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));

const lineAt = (text, index) => text.slice(0, index).split('\n').length;

const tokensCss = stripComments(readFileSync(tokensFile, 'utf8'));

const themes = { light: {}, dark: {} };
for (const [, selector, body] of tokensCss.matchAll(THEME_BLOCK)) {
    const theme = selector === ':root' ? 'light' : 'dark';
    for (const [, name, value] of body.matchAll(/(--[A-Za-z0-9-]+)\s*:\s*([^;]+)/g)) {
        themes[theme][name] = value.trim();
    }
}

const declared = new Set(Object.keys(themes.light));
for (const name of Object.keys(themes.dark)) declared.add(name);

const problems = [];
const report = (file, text, index, message) => {
    problems.push(`${file}:${lineAt(text, index)}  ${message}`);
};

const files = readdirSync(stylesDir)
    .filter((name) => name.endsWith('.css'))
    .sort();

for (const name of files) {
    const text = stripComments(readFileSync(join(stylesDir, name), 'utf8'));

    for (const match of text.matchAll(DECLARATION)) {
        const [whole, property, rawValue] = match;
        const value = rawValue.trim();
        const start = match.index + whole.length - rawValue.length - 1;

        if (property.startsWith('--')) {
            for (const hex of value.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []) {
                if (!/^#[0-9a-f]{6}$/.test(hex)) {
                    report(name, text, start, `${property}: ${hex} — write token colours as 6-digit lowercase hex (#rrggbb) or rgb()/rgba().`);
                }
            }
            continue;
        }

        const literal = LITERAL.exec(value);
        if (!literal) continue;
        if (!COLOUR_PROPERTY.test(property) || EXEMPT_PROPERTY.test(property)) continue;

        report(
            name,
            text,
            start,
            `${property}: ${value} — hard-coded colour ${literal[1]}; use a var(--token) or add one to src/styles/global.css.`
        );
    }

    for (const match of text.matchAll(TOKEN_USE)) {
        if (!declared.has(match[1])) {
            report(name, text, match.index, `var(${match[1]}) is not declared in src/styles/global.css.`);
        }
    }
}

const toRgb = (value) => {
    const hex = /^#([0-9a-f]{6})$/i.exec(value.trim());
    if (hex) {
        const number = Number.parseInt(hex[1], 16);
        return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
    }

    const short = /^#([0-9a-f]{3})$/i.exec(value.trim());
    if (!short) return null;

    return [...short[1]].map((digit) => Number.parseInt(digit + digit, 16));
};

const luminance = ([red, green, blue]) => {
    const channel = (value) => {
        const scaled = value / 255;
        return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
    };

    return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
};

const contrast = (first, second) => {
    const a = luminance(first);
    const b = luminance(second);
    const [lighter, darker] = a >= b ? [a, b] : [b, a];
    return (lighter + 0.05) / (darker + 0.05);
};

const contrasts = [];
for (const theme of ['light', 'dark']) {
    const values = { ...themes.light, ...(theme === 'dark' ? themes.dark : {}) };

    for (const [foreground, background] of CONTRAST_PAIRS) {
        const fg = toRgb(values[foreground] ?? '');
        const bg = toRgb(values[background] ?? '');

        if (!fg || !bg) {
            problems.push(`contrast  ${foreground} / ${background} (${theme}) — one of the tokens is missing or not a hex colour.`);
            continue;
        }

        const ratio = contrast(fg, bg);
        const entry = { theme, foreground, background, ratio, ok: ratio >= MIN_CONTRAST };
        contrasts.push(entry);

        if (!entry.ok) {
            problems.push(
                `contrast  ${theme}  ${foreground} on ${background} — ${ratio.toFixed(2)}:1, needs ${MIN_CONTRAST}:1 for body text.`
            );
        }
    }
}

const passed = contrasts.filter((entry) => entry.ok).length;

if (problems.length > 0) {
    console.error(`Colour lint: ${problems.length} problem${problems.length === 1 ? '' : 's'}\n`);
    for (const problem of problems) console.error(`  ${problem}`);
    console.error('');
}

console.log(`Colour lint: ${files.length} stylesheets, ${declared.size} tokens, ${passed}/${contrasts.length} contrast checks passed.`);

process.exitCode = problems.length > 0 ? 1 : 0;
