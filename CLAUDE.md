# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Tasca VueJS is the frontend (Vue 3 SPA built with Vite) for Tasca, a client/scheduling app for small contractors: clients, properties, orders, tasks, scheduling, clock-ins, assets, and backflow testing. The backend is a separate repo, **tasca.lumen** (expected at `../tasca.lumen`). Node 24 (`.nvmrc`).

## Commands

```
npm run serve            # Vite dev server on :8080; proxies /api -> TASCA_API_URL (default http://localhost/), stripping /api
npm run build
npm run lint
npm run test:unit        # Vitest (config in vite.config.mjs); also runs as the pre-commit hook (.githooks, set by `npm install`)
npx vitest run tests/unit/TreeFilter.spec.js                   # one unit test file
npm run test:e2e:full    # Cypress against a fresh tasca_e2e DB (see below)
npm run test:e2e:full -- --spec tests/e2e/specs/smoke.spec.js # one e2e spec
npm run test:e2e:full -- --headed
E2E_KEEP_DB=1 npm run test:e2e:full                           # skip DB reset (~30s faster)
```

E2E (`tests/e2e/run.sh`) needs the tasca.lumen docker-compose stack running (`docker compose -f ../tasca.lumen/docker-compose.yml start`; `../tasca.lumen` or `TASCA_LUMEN_DIR`). It recreates a separate `tasca_e2e` database (the `tasca` dev DB is untouched), seeds it with tasca.lumen's `E2eSeeder` (login `admin@example.com` / `adminpass`), serves the API on port 8001, starts the dev server on 8080 (`E2E_API_PORT`/`E2E_WEB_PORT`; it refuses a port already in use) and runs Cypress 16 (`cypress.config.js`; values go through `Cypress.expose()`, `Cypress.env()` is gone). Other args go to `cypress run`. Tests fail on API 5xx, any `alert()` (the app alerts on failed API calls), uncaught exceptions, and browser console errors.

A change is considered verified when lint, unit, and full e2e all pass.

- E2E runs a production build (`vite build`, served by `vite preview`, like the deployed app). Add `-- --mode development` to test the Vite dev server instead (Vue warnings, `el.__vueParentComponent` on DOM nodes); under heavy disk I/O its login/IndexedDB waits can time out, so rerun a lone timeout before treating it as a failure.
- The unit tests print known, harmless noise: unresolved `b-*` components (LoginForm spec, which doesn't install bootstrap-vue-next).

## Vue 3 migration state (read before touching components)

The app has moved from Vue 2 to Vue 3; `UPGRADE_PLAN.md` has the plan and what is left. Current setup:

- Plain **Vue 3** (no `@vue/compat`). Lint (ESLint 10, flat config in `eslint.config.js`; `npm run lint` is plain `eslint .`, nothing lints on save) forbids the old Vue 2 patterns (`slot`/`slot-scope`, `.native`, `$on`/`$off`, filters, `$listeners`, `$scopedSlots`).
- **bootstrap-vue-next** provides every `<b-*>` component and the `v-b-tooltip`/`v-b-popover` directives, registered in `src/bootstrapVueNext.js` under BootstrapVue 2's tag names (our templates were written for BootstrapVue 2, which is gone). Many go through local wrappers there that keep BootstrapVue's props, events and defaults (e.g. `b-table`, `b-alert`, `b-popover`, `b-form-file` as a native file input). `b-calendar` became a date input.
- bootstrap-vue-next differs from BootstrapVue in ways the wrappers don't cover:
  - Its form inputs emit only `update:modelValue`. Our `@input`/`@change`/`@blur` listeners fall through to the native element: they still run after `v-model` updates, but get the DOM event instead of the value.
  - It exposes fewer methods on refs (e.g. no `select()` on inputs; use `$refs.x.$el`).
- CSS is **Bootstrap 5** plus bootstrap-vue-next's CSS. Use Bootstrap 5 class names (`ms-*`/`me-*`, `text-start`/`text-end`, `form-select`, …), not Bootstrap 4's (`ml-*`, `mr-*`, `text-left`, `custom-select`, …). `src/assets/main.css` keeps Bootstrap 4's look where the pages depend on it: form-group spacing, `.form-row`/horizontal-group gutters, 30px grid gutters, rows' non-col children at their own width, checkboxes next to centred labels, link underline on hover only, card and table cell padding, and BootstrapVue's small table sort icons.
- Element Plus (only `el-select`/`el-option`) and `@zanmato/vue3-treeselect` are also used.

## Architecture

- **Routing**: `src/router/index.js` maps ~100 routes directly to components in `src/components/` (flat directory, ~100 SFCs). Naming convention: `View*` (lists/detail pages), `Edit*` (forms, often nested — e.g. `EditClient` → `EditContacts` → `EditContact`), `Quick*` (fast-entry flows), `Create*`, `PhreeBooks*` (legacy accounting import views). `/` is the login page.
- **API**: `src/backend/vue-axios/axios.js` is the single axios instance (base URL `/api`), installed as `this.$http`. It adds `Authorization: Bearer <localStorage.bearer_token>` and handles errors globally with `alert()` (401 → redirect to `/` unless the body has an `error`; 422 → shows validation text, including from Blob responses). Components therefore generally don't handle API errors themselves.
- **Documents/PDFs**: the API only accepts the token in the header, so generated documents are fetched as blobs via `src/mixins/ApiDocuments.js` (`openApiDocument`, `openApiDocumentFor`) and written into a pre-opened window — don't use plain `window.open('/api/...')` or `<a href="/api/...">`.
- **State**: one Pinia store, `useMainStore` (`src/store/index.js`), holds only `settings` and `user`; its actions also read/write saved filters and queued API calls. All of it is persisted to IndexedDB (`src/store/idb.js`, DB `tascadb`; bump `DB_VERSION` and extend `onupgradeneeded` when changing stores). Values must be cloned to plain JSON before storing (reactive Proxies can't be cloned). `main.js` calls `restoreData` on load unless on `/`. Components use `useMainStore().user` (methods, `data()`) or `mapState(useMainStore, {...})` from `pinia` (computed); unit tests that mount a component using it need `global.plugins: [createPinia()]` and a `vi.mock('@/store/idb')`. Dates use dayjs (immutable: use the result of `add`/`subtract`). Most page data is fetched directly by components, not kept in the store.
- **Mixins** (`src/mixins`): `Filters` (per-column regex table filters, persisted per page name via the store), `Sorting` (`sortCompare` for `b-table`, date/time-aware), `ApiDocuments`.
- **`src/common`**: framework-free logic with unit tests — `Backflows.js`, and `TreeFilter`/`TreeNormalizer`/`LogicNode` (tree-structured filter expressions).
- **`Filters` mixin details**: `filtersInit(name, keys, defaults)` — `defaults` apply only when nothing is saved for `name`, so give each page its own name. Column formatters may be functions as well as method names.
- **`b-table`** (bootstrap-vue-next's BTable behind a wrapper keeping BootstrapVue's API: `formatter(value, key, item)` or a method name of the component whose template has the table, path keys like `order.properties[0].name`, `sort-by`/`sort-desc`/`sort-compare`, an items function as provider, `row-details`/`toggleDetails`/`_showDetails`, `row-selected(items)`, `selectRow()`). Slot names containing dots fail lint (`vue/valid-v-slot`); put the name in data and use `v-slot:[name]`.
- **`EditTask`** autosaves each field on change (`autosave: false` for dialogs that save on OK via `store()`). It saves on open only for a new task. PATCHes are queued one at a time with at most one waiting, so a late response can't undo a newer save. Date fields go through `saveDate`, because a native date input fires `change` on every keystroke (typing a year passes through 0002, 0020, 0202) and reports `''` while half-typed (`validity.badInput`).

## Workflow

- Don't commit, merge, push or deploy unless asked; never bypass the pre-commit hook (`--no-verify`).
- Work on a branch (migration steps use `upgrade/*`), then merge into `main` with `--no-ff`.
- Bug fixes: a `fix/*` branch per fix (based on `main`, or on another unmerged fix branch that touches the same lines), merged with `--no-ff` into a `staging` branch, which exists in both repos. Paul tests on staging. Fixes reach `main`/production only when asked. Check that a branch merges cleanly with `git merge-tree --write-tree staging <branch>`.
- `UPGRADE_PLAN.md` is intentionally untracked: keep it updated, never commit it.
- Deploys: `~/bin/tasca-deploy staging` (or `prod`). It deploys the branch currently checked out in **both** tasca.vuejs and `../tasca.lumen`, so put both on `staging` first. Then verify:
  - the server checkouts (`ssh tasca.app`, under `/var/www/paul/waterscontracting/tasca/staging/`);
  - the bundle served by `https://staging.tasca.waterscontracting.com/` (`assets/index-<hash>.js`);
  - that `/api/backflow_assemblies` answers 401 without a login.
- Remotes: `origin` (the deploy server pulls from it) and `github` (a mirror of `main`).
- Trac (`https://trac.tasca.app/tasca`): once a fix is on staging, move its ticket to `testing` with a comment for Paul saying what changed and how to test it: `~/bin/trac-ticket update N comment.txt --send` (a dry run without `--send`; `trac-ticket show N` lists a ticket's fields and allowed actions). It logs in with `~/.netrc`.

## tasca.lumen (API) notes

- Tests: `docker compose exec -T php php -d memory_limit=-1 vendor/bin/phpunit --no-coverage [--filter X] [tests/File.php]` in `../tasca.lumen`. Its pre-commit hook runs the full suite (~3 min).
- The tests run against the **local dev database** (`tasca`), not a fresh one. So:
  - Tests must not assume the tables are empty. Check by id, not by random factory names, which repeat.
  - The schema must match the checked-out code. If the DB has a migration that the branch being committed lacks (e.g. one that is only on `staging`), the hook fails. Roll that migration back from the branch that has it (`php artisan migrate:rollback --step=1`), commit, then `php artisan migrate --force` back on staging.
- DB shell: `docker compose exec -T db psql -U postgres -d tasca -Atc "..."`. `-c` with several statements returns only the last result.
- Validation skips `''` for non-implicit rules, so `nullable|integer` lets `''` through and Postgres then rejects it (a 500). Convert `''` to null before saving (see `TaskController::emptyToNull`).
- Permissions use `Contact::can()` (role permissions). Locally, contact 1 has no roles; use an admin-role contact when a test needs edit rights.
- The backflow assemblies by-date query (`test_date`) joins orders, tasks and appointments. Select `backflow_assemblies.*` plus only the joined columns you need, or the joined tables' `id`, `notes`, `contact_id` etc. overwrite the assembly's.

## Browser testing against the local stack

- Run `TASCA_API_URL=http://localhost/ npx vite --port <port>` and drive it with playwright-core using the system `/usr/bin/chromium`.
- To log in without the form, insert a temporary token. Make one with `openssl rand -hex 32`, then: `insert into log_ins (contact_id, bearer_token, user_agent, host) values (<contact>, '<token>'::bytea, '<label>', 'local')`.
- Set `localStorage.bearer_token`, load `/`, and wait for `/clients`. Delete the `log_ins` row afterwards.
- Vite shows build errors in a `vite-error-overlay` element; hide it before clicking.
- `el-select` options need a click (Enter only works with `default-first-option`).
- In a `b-modal`, click the title first so an open dropdown doesn't swallow the OK click.
- Playwright's `fill()` on a date input already fires `change`; don't dispatch another.
- Tests that change local data must restore it.

## Known issues (intentionally not fixed)

- `PhreeBooksContacts.vue` / `PhreeBooksAddresses.vue`: the `b-table` slot `name` never renders (`b-table` expects `cell(name)`); enabling it would link to the wrong records.
