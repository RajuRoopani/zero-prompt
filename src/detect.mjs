// src/detect.mjs — tech stack detection from filesystem signals

import fs from 'node:fs';
import path from 'node:path';
import { readJSON, fileExists } from './utils.mjs';

/**
 * Detect the tech stack from files present in cwd.
 * Returns: { language, framework, runtime, profiles, signals, projectName, packageJson }
 */
export function detectStack(cwd) {
  const result = {
    language: 'unknown', framework: null, runtime: null,
    profiles: [], signals: [],
    packageJson: null, projectName: path.basename(cwd),
  };

  // ── Node.js ───────────────────────────────────────────────────────────────
  const pkgPath = path.join(cwd, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = readJSON(pkgPath);
    result.packageJson = pkg;
    if (pkg?.name) result.projectName = pkg.name;
    result.runtime = 'node';

    const deps = { ...pkg?.dependencies, ...pkg?.devDependencies, ...pkg?.peerDependencies };

    result.language = (deps?.typescript || fileExists(cwd, 'tsconfig.json'))
      ? 'typescript' : 'javascript';
    result.signals.push(`${result.language === 'typescript' ? 'TypeScript' : 'JavaScript'} (package.json)`);

    if (deps?.next) {
      result.framework = 'nextjs';
      result.signals.push('Next.js (next dep)');
      result.profiles.push('nextjs-typescript');
    } else if (deps?.react) {
      result.framework = 'react';
      result.signals.push('React (react dep)');
      result.profiles.push('nextjs-typescript');
    } else if (deps?.['@nestjs/core']) {
      result.framework = 'nestjs';
      result.signals.push('NestJS (@nestjs/core dep)');
    } else if (deps?.express || deps?.fastify || deps?.hono) {
      const f = deps?.express ? 'Express' : deps?.fastify ? 'Fastify' : 'Hono';
      result.framework = 'node-api';
      result.signals.push(`${f} API server`);
    }
  }

  // ── Python ────────────────────────────────────────────────────────────────
  const pyFiles = [
    fileExists(cwd, 'pyproject.toml') ? fs.readFileSync(path.join(cwd, 'pyproject.toml'), 'utf8') : '',
    fileExists(cwd, 'requirements.txt') ? fs.readFileSync(path.join(cwd, 'requirements.txt'), 'utf8') : '',
  ].join('\n').toLowerCase();

  if (fileExists(cwd, 'pyproject.toml') || fileExists(cwd, 'requirements.txt') ||
      fileExists(cwd, 'setup.py') || fileExists(cwd, 'Pipfile')) {
    result.runtime = 'python';
    result.language = 'python';
    result.signals.push('Python project');

    if (pyFiles.includes('fastapi'))     { result.framework = 'fastapi';  result.signals.push('FastAPI');  result.profiles.push('python-fastapi'); }
    else if (pyFiles.includes('django')) { result.framework = 'django';   result.signals.push('Django');   result.profiles.push('python-fastapi'); }
    else if (pyFiles.includes('flask'))  { result.framework = 'flask';    result.signals.push('Flask');    result.profiles.push('python-fastapi'); }
  }

  // ── .NET ──────────────────────────────────────────────────────────────────
  const csprojFiles = fs.readdirSync(cwd).filter(f => f.endsWith('.csproj') || f.endsWith('.sln'));
  if (csprojFiles.length > 0) {
    result.runtime = 'dotnet'; result.language = 'csharp'; result.framework = 'dotnet';
    result.signals.push(`.NET project (${csprojFiles[0]})`);
    result.profiles.push('microsoft-dotnet');
  }

  // ── Go ────────────────────────────────────────────────────────────────────
  if (fileExists(cwd, 'go.mod')) {
    result.runtime = 'go'; result.language = 'go'; result.framework = 'go';
    result.signals.push('Go module (go.mod)');
  }

  // ── Rust ──────────────────────────────────────────────────────────────────
  if (fileExists(cwd, 'Cargo.toml')) {
    result.runtime = 'rust'; result.language = 'rust'; result.framework = 'rust';
    result.signals.push('Rust project (Cargo.toml)');
  }

  // Always add security-baseline
  if (!result.profiles.includes('security-baseline')) {
    result.profiles.push('security-baseline');
  }

  return result;
}
