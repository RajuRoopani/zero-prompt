# zero-prompt

> `create-react-app` for Claude Code — detect your stack, generate a tailored `CLAUDE.md` + `.claude/settings.json`, and install profile packages with opinionated hooks in one command.

```bash
npx zero-prompt init
```

---

## The problem

Every developer using Claude Code starts from scratch:
- Writing `CLAUDE.md` by hand (what goes in it?)
- Figuring out which hooks to install (where do you even start?)
- Copying settings from blog posts and hoping they work

**zero-prompt fixes this in 30 seconds.**

---

## What it does

```
$ cd my-nextjs-app
$ npx zero-prompt init

Detecting stack...
  • TypeScript (package.json)
  • Next.js (next dep)

Suggested profiles: nextjs-typescript, security-baseline

Install profile 'nextjs-typescript'? [Y/n] Y
  Installing nextjs-typescript... done
Install profile 'security-baseline'? [Y/n] Y
  Installing security-baseline... done

Project name [my-nextjs-app]: My App
One-line description: SaaS dashboard for ...
Protected files: schema.prisma, .env.vault
Off-limits services: prod-db, stripe-live

Generating CLAUDE.md...
Enhancing with Claude API... done

Done!
  CLAUDE.md
  .claude/settings.json
  .claude/hooks/  (2 profiles)
```

---

## Commands

| Command | Description |
|---|---|
| `zero-prompt init` | Full interactive setup (detect + install + generate) |
| `zero-prompt init --yes` | Non-interactive, use all defaults |
| `zero-prompt install <profile>` | Install a single profile |
| `zero-prompt list` | List available + installed profiles |
| `zero-prompt add <feature>` | Add a feature snippet to existing CLAUDE.md |

---

## Profiles

Profiles are npm packages (`zero-prompt-profile-*`) containing a `CLAUDE.md`, `settings.json`, and `hooks/`.

| Profile | Hook | Key conventions |
|---|---|---|
| `nextjs-typescript` | `pre-edit-check.sh` (tsc --noEmit) | App Router, `use client` rules, strict TS |
| `python-fastapi` | `lint-check.sh` (Ruff) | Pydantic v2, async patterns, repository pattern |
| `security-baseline` | `no-secrets.sh` (blocks writes) | No hardcoded secrets, OWASP basics |
| `microsoft-dotnet` | `build-check.sh` (dotnet build) | Nullable refs, EF Core, DI conventions |

**Stack auto-detection:**

| File present | Detected | Profiles suggested |
|---|---|---|
| `package.json` + `next` dep | Next.js + TypeScript | nextjs-typescript + security-baseline |
| `requirements.txt` with `fastapi` | FastAPI | python-fastapi + security-baseline |
| `*.csproj` or `*.sln` | .NET | microsoft-dotnet + security-baseline |
| `go.mod` | Go | security-baseline |
| `Cargo.toml` | Rust | security-baseline |

---

## Features (`zero-prompt add`)

Inline snippets — no npm needed. Idempotent (safe to run twice).

```bash
zero-prompt add no-secrets          # Block hardcoded secrets in CLAUDE.md
zero-prompt add require-tests       # Require tests for new features
zero-prompt add conventional-commits # Enforce Conventional Commits format
zero-prompt add no-direct-db        # Prevent direct DB access from controllers
```

---

## AI-enhanced CLAUDE.md

If `ANTHROPIC_API_KEY` is set, `zero-prompt init` calls `claude-sonnet-4-6` to generate project-specific coding conventions tailored to your exact stack and description. The result is woven into your `CLAUDE.md` automatically.

---

## Writing your own profile

```
zero-prompt-profile-my-stack/
├── package.json        # name: "zero-prompt-profile-my-stack", type: "module"
├── profile.json        # { name, displayName, description, tags, compatibleStacks }
├── CLAUDE.md           # Stack-specific conventions
├── settings.json       # { permissions, hooks }
└── hooks/
    └── my-check.sh     # chmod +x
```

Publish to npm and it's automatically available via `zero-prompt install my-stack`.

---

## How profiles are installed

Profiles are installed with **zero footprint** — they don't appear in your `package.json`:

1. `npm install zero-prompt-profile-<name>` into a temp directory
2. Hook scripts copied to `.claude/hooks/` and `chmod +x`'d
3. Settings merged into `.claude/settings.json` (hooks deduplicated)
4. Temp directory deleted

---

## Related projects

- [agent-handoff](https://github.com/RajuRoopani/agent-handoff) — Session memory for Claude Code: capture context on stop, inject on start
- [claude-hooks](https://github.com/RajuRoopani/claude-hooks) — Org-wide policy enforcement hooks (ICM, Kusto blocking)

---

## License

MIT
