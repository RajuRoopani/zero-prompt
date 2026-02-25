// src/utils.mjs — shared utilities

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

/** Interactive single-line prompt. Returns default if stdin is not a TTY. */
export function prompt(question, defaultValue = '') {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) { resolve(defaultValue); return; }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const display = defaultValue ? `${question} [${defaultValue}]: ` : `${question}: `;
    rl.question(display, (answer) => { rl.close(); resolve(answer.trim() || defaultValue); });
  });
}

/** Yes/no prompt. Returns boolean. */
export async function confirm(question, defaultYes = true) {
  const hint = defaultYes ? 'Y/n' : 'y/N';
  const answer = await prompt(`${question} (${hint})`, defaultYes ? 'y' : 'n');
  return answer.toLowerCase().startsWith('y');
}

/** Read stdin fully. Returns '' if stdin is a TTY. */
export function readStdin() {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) { resolve(''); return; }
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data',  c => { data += c; });
    process.stdin.on('end',   () => resolve(data));
    process.stdin.on('error', () => resolve(''));
  });
}

/** Check if a file/dir exists in cwd. */
export function fileExists(cwd, ...segments) {
  return fs.existsSync(path.join(cwd, ...segments));
}

/** Read + parse JSON. Returns null on error. */
export function readJSON(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch { return null; }
}

/** Read file as string. Returns null if not found. */
export function readFile(filePath) {
  try { return fs.readFileSync(filePath, 'utf8'); } catch { return null; }
}

/** Resolve this package's templates/ directory (works via npx). */
export function templatesDir() {
  const here = new URL(import.meta.url).pathname;
  return path.join(path.dirname(path.dirname(here)), 'templates');
}
