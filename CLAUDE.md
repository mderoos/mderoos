# CLAUDE.md

This file provides guidance to AI assistants (Claude Code and similar tools) working in this repository.

---

## Repository Overview

- **Owner / Namespace:** `mderoos`
- **Repository:** `mderoos/mderoos`
- **Status:** This repository is in its initial state — no source code has been committed yet.
  Update this section as the codebase grows.

---

## Repository Structure

The repository is currently empty. As files are added, document the top-level layout here.
Example template:

```
mderoos/
├── CLAUDE.md          # AI assistant guidance (this file)
├── README.md          # Human-facing project overview
├── src/               # Source code
├── tests/             # Test suites
└── ...
```

---

## Git Workflow

### Branching Convention

- **Development branches** must follow the pattern:
  `claude/<short-description>-<session-id>`
  Example: `claude/add-claude-documentation-mS9yY`
- **Never** push directly to `main` or `master` without explicit permission.
- Always develop on the designated feature branch for your task.

### Making Changes

1. Confirm you are on the correct branch before making any edits:
   ```bash
   git branch --show-current
   ```
2. Stage only the files relevant to your task (avoid `git add -A` blindly).
3. Write clear, descriptive commit messages focused on the *why*, not just the *what*.
4. Push with upstream tracking:
   ```bash
   git push -u origin <branch-name>
   ```

### Push Retry Policy

If a push fails due to a network error, retry up to **4 times** with exponential backoff:
- Wait 2 s → retry
- Wait 4 s → retry
- Wait 8 s → retry
- Wait 16 s → retry

A 403 HTTP error indicates a wrong branch name — fix the branch, do not retry blindly.

### Commit Message Style

```
<Short imperative summary (≤72 chars)>

<Optional body explaining context or motivation.>
```

---

## Development Conventions

These are the baseline conventions to apply. Update them once the technology stack is chosen.

### General

- Prefer editing existing files over creating new ones.
- Do not add features, abstractions, or error-handling beyond what is explicitly requested.
- Avoid backwards-compatibility shims for code that has no consumers yet.
- Keep solutions simple; avoid premature optimisation.

### Security

- Never commit secrets, credentials, or `.env` files.
- Validate only at system boundaries (user input, external APIs); trust internal code.
- Avoid common vulnerabilities: SQL injection, XSS, command injection (OWASP Top 10).

### Code Style

Document language-specific conventions here once the stack is decided. For example:

- **Python:** PEP 8, type hints on public APIs, `ruff` for linting.
- **JavaScript / TypeScript:** ESLint + Prettier, named exports preferred.
- **Go:** `gofmt`, idiomatic error handling, no global state.

---

## Testing

Document the test runner and commands here once tests exist. Example:

```bash
# Run all tests
<test-command>

# Run a single test file
<test-command> <path/to/test>
```

- Tests must pass before pushing.
- Do not disable or skip tests to force a passing build.

---

## Linting & Formatting

Document linting commands here once tooling is configured. Example:

```bash
# Lint
<lint-command>

# Auto-format
<format-command>
```

---

## Risky Operations — Confirm Before Running

Always pause and confirm with the user before:

- Deleting files, branches, or database tables.
- Force-pushing (`git push --force`).
- Resetting working state (`git reset --hard`, `git checkout .`).
- Modifying CI/CD pipelines or shared infrastructure.
- Sending messages or posting to external services.

---

## Updating This File

When the codebase evolves, keep this file current:

- Add the actual directory structure under **Repository Structure**.
- Fill in the real test and lint commands.
- Document language/framework-specific conventions.
- Record any architectural decisions or non-obvious patterns that future contributors should know.
