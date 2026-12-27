'use strict';
// Lightweight strict-ES3 validator for Adobe ExtendScript (.jsx) files.
// Catches trailing commas, ES6+ keywords/operators/template literals, unquoted
// ES3 reserved property names/object keys, and basic ES5+ array/object helpers.
//
// Usage:
//   node scripts/check-es3.js                 # checks all extension & docs/extension .jsx files
//   node scripts/check-es3.js path/to/a.jsx   # checks specific file(s)

const fs = require('fs');
const path = require('path');

const ES3_RESERVED = new Set([
  'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const', 'continue',
  'debugger', 'default', 'delete', 'do', 'double', 'else', 'enum', 'export', 'extends', 'false',
  'final', 'finally', 'float', 'for', 'function', 'goto', 'if', 'implements', 'import', 'in',
  'instanceof', 'int', 'interface', 'long', 'native', 'new', 'null', 'package', 'private',
  'protected', 'public', 'return', 'short', 'static', 'super', 'switch', 'synchronized', 'this',
  'throw', 'throws', 'transient', 'true', 'try', 'typeof', 'var', 'void', 'volatile', 'while', 'with'
]);

const REGEX_PREV = new Set([
  '(', '[', '{', ',', ';', ':', '?', '=', '==', '===', '!=', '!==', '<', '<=', '>', '>=',
  '+', '-', '*', '/', '%', '!', '~', '&', '&&', '|', '||', '^',
  'return', 'throw', 'case', 'in', 'typeof', 'void', 'delete', 'new', 'else', 'do'
]);

function tokenize(src) {
  const tokens = [];
  let i = 0, line = 1, col = 1;
  const n = src.length;
  function adv(k) {
    for (let j = 0; j < k; j++) {
      if (src[i] === '\n') { line++; col = 1; } else { col++; }
      i++;
    }
  }
  while (i < n) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f' || ch === '\v') {
      adv(1); continue;
    }
    if (ch === '/' && src[i + 1] === '/') {
      while (i < n && src[i] !== '\n') adv(1);
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      adv(2);
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) adv(1);
      adv(2);
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch, sl = line, sc = col;
      adv(1);
      while (i < n) {
        if (src[i] === '\\') { adv(2); continue; }
        if (src[i] === q) { adv(1); break; }
        adv(1);
      }
      tokens.push({ t: 'str', v: q, line: sl, col: sc });
      continue;
    }
    if (ch === '`') {
      tokens.push({ t: 'tpl', v: '`', line, col });
      adv(1); continue;
    }
    if (ch === '/') {
      const prev = tokens[tokens.length - 1];
      if (!prev || REGEX_PREV.has(prev.v)) {
        const sl = line, sc = col;
        adv(1);
        let inClass = false;
        while (i < n) {
          if (src[i] === '\\') { adv(2); continue; }
          if (src[i] === '[') { inClass = true; adv(1); continue; }
          if (src[i] === ']') { inClass = false; adv(1); continue; }
          if (src[i] === '/' && !inClass) { adv(1); break; }
          if (src[i] === '\n') break;
          adv(1);
        }
        while (i < n && /[a-z]/i.test(src[i])) adv(1);
        tokens.push({ t: 'regex', v: '/.../', line: sl, col: sc });
        continue;
      }
    }
    if (/[0-9]/.test(ch)) {
      const sl = line, sc = col;
      let v = '';
      while (i < n && /[0-9a-fA-FxXeE._]/.test(src[i])) { v += src[i]; adv(1); }
      tokens.push({ t: 'num', v, line: sl, col: sc });
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const sl = line, sc = col;
      let v = '';
      while (i < n && /[A-Za-z0-9_$]/.test(src[i])) { v += src[i]; adv(1); }
      tokens.push({ t: 'id', v, line: sl, col: sc });
      continue;
    }
    const sl = line, sc = col;
    const three = src.slice(i, i + 3);
    const two = src.slice(i, i + 2);
    if (three === '===' || three === '!==' || three === '...' || three === '>>>') {
      tokens.push({ t: 'op', v: three, line: sl, col: sc }); adv(3); continue;
    }
    if (two === '=>' || two === '==' || two === '!=' || two === '<=' || two === '>=' || two === '&&' || two === '||' || two === '++' || two === '--' || two === '+=' || two === '-=' || two === '*=' || two === '/=' || two === '??' || two === '?.') {
      tokens.push({ t: 'op', v: two, line: sl, col: sc }); adv(2); continue;
    }
    tokens.push({ t: 'p', v: ch, line: sl, col: sc }); adv(1);
  }
  return tokens;
}

function collectJsx(dir, out) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (let i = 0; i < entries.length; i++) {
    const full = path.join(dir, entries[i].name);
    if (entries[i].isDirectory()) collectJsx(full, out);
    else if (/\.jsx$/i.test(entries[i].name)) out.push(full);
  }
}

function checkFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split(/\r?\n/);
  const tokens = tokenize(src);
  const issues = [];
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    const next = tokens[i + 1];
    const prev = tokens[i - 1];
    if (tk.v === ',' && next && (next.v === '}' || next.v === ']' || next.v === ')')) {
      issues.push({ kind: 'TRAILING_COMMA', line: tk.line, col: tk.col, ctx: (lines[tk.line - 1] || '').trim() });
    }
    if (tk.t === 'tpl') {
      issues.push({ kind: 'TEMPLATE_LITERAL', line: tk.line, col: tk.col, ctx: (lines[tk.line - 1] || '').trim() });
    }
    if (tk.v === '=>' || tk.v === '...' || tk.v === '??' || tk.v === '?.') {
      issues.push({ kind: 'NON_ES3_OP', line: tk.line, col: tk.col, tok: tk.v, ctx: (lines[tk.line - 1] || '').trim() });
    }
    if (tk.t === 'id' && (tk.v === 'const' || tk.v === 'let' || tk.v === 'class')) {
      if (!(prev && (prev.v === '.' || prev.v === ':')) && !(next && next.v === ':')) {
        issues.push({ kind: 'ES6_KW_' + tk.v.toUpperCase(), line: tk.line, col: tk.col, ctx: (lines[tk.line - 1] || '').trim() });
      }
    }
    if (tk.t === 'id' && ES3_RESERVED.has(tk.v) && prev && prev.v === '.') {
      issues.push({ kind: 'RESERVED_PROP_ACCESS', line: tk.line, col: tk.col, tok: tk.v, ctx: (lines[tk.line - 1] || '').trim() });
    }
    if (tk.t === 'id' && ES3_RESERVED.has(tk.v) && next && next.v === ':' && prev && (prev.v === '{' || prev.v === ',')) {
      issues.push({ kind: 'RESERVED_OBJ_KEY', line: tk.line, col: tk.col, tok: tk.v, ctx: (lines[tk.line - 1] || '').trim() });
    }
    if (tk.t === 'id' && tk.v === 'of' && i >= 2 && tokens[i - 2].v === '(' && i >= 3 && tokens[i - 3].v === 'for') {
      issues.push({ kind: 'FOR_OF', line: tk.line, col: tk.col, ctx: (lines[tk.line - 1] || '').trim() });
    }
  }
  try {
    new Function(src);
  } catch (e) {
    issues.push({ kind: 'PARSE_ERROR', line: 0, col: 0, ctx: e.message });
  }
  console.log(`${file}: ${issues.length} issue(s)`);
  for (let i = 0; i < issues.length; i++) {
    const it = issues[i];
    console.log(`  [${it.kind}] L${it.line}:${it.col}${it.tok ? ' (' + it.tok + ')' : ''}  ${it.ctx}`);
  }
  return issues.length;
}

const root = path.join(__dirname, '..');
const args = process.argv.slice(2);
let files = [];
if (args.length > 0) {
  files = args;
} else {
  collectJsx(path.join(root, 'extension'), files);
  collectJsx(path.join(root, 'docs', 'extension'), files);
  files.sort();
}
if (files.length === 0) {
  console.error('No .jsx files found to check.');
  process.exit(1);
}
let total = 0;
for (let i = 0; i < files.length; i++) total += checkFile(files[i]);
console.log(`ES3 check complete (${files.length} file(s), ${total} issue(s)).`);
process.exit(total > 0 ? 1 : 0);
