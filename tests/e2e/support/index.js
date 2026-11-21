// Loaded before every spec file.
import './commands';

// Problems that should fail any test:
//  - window.alert(): the app's axios interceptor alerts on every failed API call
//  - API responses >= 500
//  - uncaught exceptions (Cypress fails on these by default)
//  - console.error(): Vue logs render/lifecycle errors there instead of throwing
//    (checked by cy.assertNoConsoleErrors(); call it at the end of each test)
let consoleErrors = [];

Cypress.on('window:before:load', (win) => {
  const original = win.console.error;
  win.console.error = (...args) => {
    consoleErrors.push(args.map((a) => (a && a.stack) || String(a)).join(' '));
    original.apply(win.console, args);
  };
});

// When a test fails for another reason, include any console errors in the message.
Cypress.on('fail', (err) => {
  if (consoleErrors.length) {
    err.message += `\n\nBrowser console errors:\n  ${consoleErrors.join('\n  ')}`;
    consoleErrors = [];
  }
  throw err;
});

// Call at the end of a test (a failing afterEach hook would skip the rest of the spec).
Cypress.Commands.add('assertNoConsoleErrors', () => {
  cy.wrap(null, { log: false }).then(() => {
    const errors = consoleErrors;
    consoleErrors = [];
    if (errors.length) {
      return cy.task('log', `console.error in "${Cypress.currentTest.title}":\n  ${errors.join('\n  ')}`).then(() => {
        throw new Error(`${errors.length} console.error call(s); first: ${errors[0].split('\n')[0]}`);
      });
    }
  });
});

beforeEach(() => {
  consoleErrors = [];
  cy.on('window:alert', (message) => {
    throw new Error(`Unexpected alert: ${message}`);
  });

  cy.intercept('/api/**', (req) => {
    req.continue((res) => {
      if (res.statusCode >= 500) {
        throw new Error(`API ${req.method} ${req.url} returned ${res.statusCode}`);
      }
    });
  });
});

// Leave the app at the end of each test, while it is still logged in. Cypress
// clears localStorage (the bearer token) before the next test, and the old page's
// still-running requests would then get 401s; the app answers a 401 by reloading
// '/', which can land in the middle of the next test's login.
afterEach(() => {
  cy.window({ log: false }).then((win) => win.location.replace('about:blank'));
});
