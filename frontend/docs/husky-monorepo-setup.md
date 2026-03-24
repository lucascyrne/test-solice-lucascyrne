# Husky: ".git can't be found" during install

## Error

When running `npm install` inside `frontend/`, the `prepare` script may fail with:

- `husky - .git can't be found`
- `npm error command failed` when running the `prepare` lifecycle

## Cause

1. **Git root outside the package folder**  
   The repository root is the parent of `frontend/`. If Husky runs with cwd `frontend/`, it may not find `.git`.

2. **`prepare` script**  
   Hooks must be installed from the repo root (or with an explicit path to `.husky`).

## Fix

- **`package.json` (`prepare`)** — From `frontend/`:

  ```json
  "prepare": "cd .. && husky install frontend/.husky"
  ```

- **`.husky/pre-commit`** — Run tooling from the right directory, e.g.:

  ```sh
  ROOT="$(git rev-parse --show-toplevel)"
  cd "$ROOT/frontend" && npx lint-staged
  cd "$ROOT/backend" && npx prettier --check "src/**/*.js"
  ```

## Reference

- [Husky – custom directory / monorepo](https://typicode.github.io/husky/#/?id=custom-directory)
