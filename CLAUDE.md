# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Tasca VueJS is the frontend (Vue CLI 5 SPA) for Tasca, a client/scheduling app for small contractors: clients, properties, orders, tasks, scheduling, clock-ins, assets, and backflow testing. The backend is a separate repo, **tasca.lumen** (expected at `../tasca.lumen`). Node 24 (`.nvmrc`).

## Commands

```
npm run serve            # dev server; proxies /api -> TASCA_API_URL (default http://localhost/), stripping /api
npm run build
npm run lint
npm run test:unit        # Jest; also runs as the pre-commit hook (.githooks, set by `npm install`)
npx vue-cli-service test:unit tests/unit/TreeFilter.spec.js   # one unit test file
npm run test:e2e:full    # Cypress against a fresh tasca_e2e DB (see below)
npm run test:e2e:full -- --spec tests/e2e/specs/smoke.spec.js # one e2e spec
npm run test:e2e:full -- --headed
E2E_KEEP_DB=1 npm run test:e2e:full                           # skip DB reset (~30s faster)
```

E2E (`tests/e2e/run.sh`) needs the tasca.lumen docker-compose stack running (`docker compose -f ../tasca.lumen/docker-compose.yml start`; `../tasca.lumen` or `TASCA_LUMEN_DIR`). It recreates a separate `tasca_e2e` database (the `tasca` dev DB is untouched), seeds it with tasca.lumen's `E2eSeeder` (login `admin@example.com` / `adminpass`), serves the API on port 8001 and runs Cypress against the dev server. Tests fail on API 5xx, any `alert()` (the app alerts on failed API calls), uncaught exceptions, and browser console errors.

A change is considered verified when lint, unit, and full e2e all pass.

- E2E builds in production mode by default. Add `-- --mode development` for a dev build (Vue warnings, `el.__vueParentComponent` on DOM nodes); it is much slower, and under heavy disk I/O its login/IndexedDB waits can time out, so rerun a lone timeout before treating it as a failure.
- The unit tests print known, harmless noise: a `CONFIG_WHITESPACE` deprecation (specs with runtime templates) and unresolved `b-*` components (LoginForm spec, which doesn't install BootstrapVue).

## Vue 3 migration state (read before touching components)

The app is mid-migration from Vue 2 to Vue 3; `UPGRADE_PLAN.md` has the full plan and progress. Current setup:

- **`vue` is aliased to `@vue/compat`** (in `vue.config.js` and `jest.config.js`). Our components and templates run in **Vue 3 mode** (`compatConfig: { MODE: 3 }`). Write Vue 3 code; lint rules forbid the old Vue 2 patterns (`slot`/`slot-scope`, `.native`, `$on`/`$off`, filters, `$listeners`, `$scopedSlots`).
- **BootstrapVue 2 still runs in Vue 2 mode**: `vue.config.js` aliases `vue` for `node_modules/bootstrap-vue|portal-vue` to `build/bootstrap-vue-mode.js`. `src/compat/config.js` lists every remaining global Vue 2 exception and why each is there — all exist only for BootstrapVue. `src/compat` must be imported first (main.js, `tests/unit/setup.js`).
- **bootstrap-vue-next replaces BootstrapVue one component type at a time** via `src/bootstrapVueNext.js`. Components registered there on the app shadow BootstrapVue's global ones, so templates keep using the same `<b-*>` tags. Migrated so far: layout, buttons, inputs, selects, checkboxes/radios, tabs, navbar, dropdowns, modals, form groups, alerts, cards, list groups, badges, pagination, input-group-append, tables, file inputs, popovers and the `v-b-tooltip`/`v-b-popover` directives; many through local wrappers there that keep BootstrapVue's props, events and defaults. No BootstrapVue components are left (`b-calendar` became a date input, `b-form-file` a native file input). BootstrapVue's CSS is still loaded and styles some bootstrap-vue-next markup (e.g. table sort icons).
- When migrating a component type to bootstrap-vue-next, check every prop/event/ref our templates use against it, not just the tag:
  - Its form inputs emit only `update:modelValue`. Our `@input`/`@change`/`@blur` listeners fall through to the native element: they still run after `v-model` updates, but get the DOM event instead of the value.
  - It exposes fewer methods on refs (e.g. no `select()` on inputs; use `$refs.x.$el`). Grep dynamic `$refs[...]` calls too.
  - Compare the CSS classes it emits with BootstrapVue's for the prop values we use (e.g. bare boolean-style props).
  - To confirm which library renders a tag, use a dev build: `el.__vueParentComponent.type`; BootstrapVue components carry `compatConfig.MODE === 2`.
- CSS is **Bootstrap 4** (`bootstrap4` = npm alias of bootstrap@4.6.2) while BootstrapVue is present; the `bootstrap` package (5.x) is only bootstrap-vue-next's peer. bootstrap-vue-next components emitting Bootstrap 5-only classes need shims.
- `src/compat/legacyModelDirective.js` replaces compat's `model` directive for BootstrapVue's render functions (compat's threw on `b-form-select` changes).
- Element Plus (only `el-select`/`el-option`) and `@zanmato/vue3-treeselect` are also used. `.npmrc` sets `legacy-peer-deps` because BootstrapVue/portal-vue declare a Vue 2 peer.

## Architecture

- **Routing**: `src/router/index.js` maps ~100 routes directly to components in `src/components/` (flat directory, ~100 SFCs). Naming convention: `View*` (lists/detail pages), `Edit*` (forms, often nested — e.g. `EditClient` → `EditContacts` → `EditContact`), `Quick*` (fast-entry flows), `Create*`, `PhreeBooks*` (legacy accounting import views). `/` is the login page.
- **API**: `src/backend/vue-axios/axios.js` is the single axios instance (base URL `/api`), installed as `this.$http`. It adds `Authorization: Bearer <localStorage.bearer_token>` and handles errors globally with `alert()` (401 → redirect to `/` unless the body has an `error`; 422 → shows validation text, including from Blob responses). Components therefore generally don't handle API errors themselves.
- **Documents/PDFs**: the API only accepts the token in the header, so generated documents are fetched as blobs via `src/mixins/ApiDocuments.js` (`openApiDocument`, `openApiDocumentFor`) and written into a pre-opened window — don't use plain `window.open('/api/...')` or `<a href="/api/...">`.
- **State**: Vuex 4 (`src/store/index.js`) holds only `settings`, `user`, and saved filters, persisted to IndexedDB (`src/store/idb.js`, DB `tascadb`; bump `DB_VERSION` and extend `onupgradeneeded` when changing stores). Values must be cloned to plain JSON before storing (reactive Proxies can't be cloned). `main.js` dispatches `restoreData` on load unless on `/`. Most page data is fetched directly by components, not kept in the store.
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
  - the bundle served by `https://staging.tasca.waterscontracting.com/` (`js/app.<hash>.js`);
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

- Run `npx vue-cli-service serve --port <port>` and drive it with playwright-core using the system `/usr/bin/chromium`.
- To log in without the form, insert a temporary token. Make one with `openssl rand -hex 32`, then: `insert into log_ins (contact_id, bearer_token, user_agent, host) values (<contact>, '<token>'::bytea, '<label>', 'local')`.
- Set `localStorage.bearer_token`, load `/`, and wait for `/clients`. Delete the `log_ins` row afterwards.
- Hide `#webpack-dev-server-client-overlay` before clicking.
- `el-select` options need a click (Enter only works with `default-first-option`).
- In a `b-modal`, click the title first so an open dropdown doesn't swallow the OK click.
- Playwright's `fill()` on a date input already fires `change`; don't dispatch another.
- Tests that change local data must restore it.

## Known issues (intentionally not fixed)

- `PhreeBooksContacts.vue` / `PhreeBooksAddresses.vue`: the `b-table` slot `name` never renders (BootstrapVue 2 expects `cell(name)`); enabling it would link to the wrong records.
