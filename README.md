# Tasca VueJS

Tasca VueJS is a vuejs based frontend for tracking clients and scheduling for small contractors.
You will also need Tasca Lumen to provide the backend.
## Official Documentation

Documentation can be found on the [Github Wiki](https://github.com/unum15/tasca.vuejs/wiki).

Tasca VueJS is open-sourced software licensed under the [GPL 3 License](https://opensource.org/licenses/GPL-3.0)


#Install

git clone git@github.com:unum15/tasca.vuejs.git
cd tasca.vuejs
npm install
npm run build
sudo cp tasca.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/tasca.conf /etc/nginx/sites-enabled
This should be done in the webserver config but NGINX has some issues
ln -s documentroot/tasca.lumen/public/ tasca.vuejs/dist/api

# Tests

```
npm run test:unit       # Jest unit tests
npm run test:e2e:full   # Cypress end-to-end tests
```

The end-to-end tests need the `tasca.lumen` docker-compose stack running (expected at
`../tasca.lumen`, or set `TASCA_LUMEN_DIR`). `tests/e2e/run.sh` recreates a separate
`tasca_e2e` database (your `tasca` dev database is not touched), seeds it with
tasca.lumen's `E2eSeeder` (login `admin@example.com` / `adminpass`), serves it on
port 8001, and runs Cypress against the dev server.

```
npm run test:e2e:full -- --spec tests/e2e/specs/smoke.spec.js   # one spec
npm run test:e2e:full -- --headed                               # watch it
E2E_KEEP_DB=1 npm run test:e2e:full                             # skip DB reset (~30s faster)
```

Tests fail on API errors (>= 500), `alert()` popups (the app alerts on failed API
calls), uncaught exceptions, and browser console errors.
