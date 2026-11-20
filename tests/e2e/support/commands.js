// Custom Cypress commands.

// Log in through the login form (also loads settings/user into the app's store).
Cypress.Commands.add('login', () => {
  cy.visit('/');
  cy.get('input[placeholder="Login"]').type(Cypress.env('login'));
  cy.get('#inputPassword').type(Cypress.env('password'), { log: false });
  cy.contains('button', 'Sign in').click();
  cy.location('pathname').should('eq', '/clients');
  // The app saves user + settings to IndexedDB without waiting, and restores them
  // on every page load; wait for the save so the next cy.visit() sees them.
  cy.window().then((win) => waitForStoredLogin(win));
});

function readStored(win, key) {
  return new Promise((resolve) => {
    const open = win.indexedDB.open('tascadb');
    open.onerror = () => resolve(undefined);
    open.onsuccess = () => {
      const db = open.result;
      if (!db.objectStoreNames.contains('user')) {
        db.close();
        return resolve(undefined);
      }
      const request = db.transaction('user', 'readonly').objectStore('user').get(key);
      request.onsuccess = () => {
        db.close();
        resolve(request.result);
      };
      request.onerror = () => {
        db.close();
        resolve(undefined);
      };
    };
  });
}

function waitForStoredLogin(win, attempts = 50) {
  return Promise.all([readStored(win, 'user'), readStored(win, 'settings')]).then(([user, settings]) => {
    if (user && user.id && settings) {
      return;
    }
    if (attempts <= 0) {
      throw new Error('Login did not save user/settings to IndexedDB');
    }
    return new Promise((r) => setTimeout(r, 100)).then(() => waitForStoredLogin(win, attempts - 1));
  });
}

// The input/textarea inside a <b-form-group label="..."> (rendered as fieldset > legend).
Cypress.Commands.add('field', (label) => {
  return cy
    .contains('fieldset legend', new RegExp(`^\\s*${Cypress._.escapeRegExp(label)}\\s*$`))
    .parent()
    .find('input, textarea')
    .first();
});

// Authenticated API GET (through the dev server's /api proxy), returns the response body.
Cypress.Commands.add('api', (path) => {
  return cy.window().then((win) =>
    cy
      .request({
        url: `/api${path}`,
        headers: { Authorization: `Bearer ${win.localStorage.getItem('bearer_token')}` },
      })
      .its('body')
  );
});

// Type a value into a filterable Element UI <el-select> (opens it first; Enter picks
// the first match, or creates the value when the select has allow-create).
Cypress.Commands.add('elSelect', (label, text) => {
  cy.field(label).click();
  cy.field(label).should('not.have.attr', 'readonly');
  cy.field(label).type(`${text}{enter}`);
});
