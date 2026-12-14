// Custom Cypress commands.

// Log in without typing into the form (login.spec.js tests the form itself): get a
// token from the API, then open the login page with it stored. The page's own
// "already signed in" check (/status) loads settings + user into the app's store
// and goes to /clients, just like after a form login.
Cypress.Commands.add('login', () => {
  cy.request('POST', '/api/auth', { login: Cypress.expose('login'), password: Cypress.expose('password') })
    .its('body.bearer_token')
    .then((token) => {
      cy.visit('/', { onBeforeLoad: (win) => win.localStorage.setItem('bearer_token', token) });
    });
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

// The displayed <b-form-group> (fieldset) whose legend is exactly `label`. Groups in
// inactive tab panes (display: none) are skipped. `has` keeps only groups containing
// that selector (e.g. the phone/email "Type" <select>s vs. the order "Type"
// <el-select>); `index` picks between the remaining groups.
// The whole lookup retries until the group appears (tabs load their data lazily).
Cypress.Commands.add('group', (label, index = 0, has = null) => {
  const re = new RegExp(`^\\s*${Cypress._.escapeRegExp(label)}\\s*$`);
  const matches = ($fieldsets) =>
    $fieldsets.filter((i, el) => {
      const legend = el.querySelector(':scope > legend');
      return Boolean(
        el.getClientRects().length > 0 &&
          legend &&
          re.test(legend.textContent) &&
          (!has || el.querySelector(has))
      );
    });
  return cy
    .get('fieldset', { log: false })
    .should(($fieldsets) => {
      expect(matches($fieldsets).length, `form group "${label}"`).to.be.greaterThan(index);
    })
    .then(($fieldsets) => matches($fieldsets).eq(index));
});

// Pick an existing option (exact text) from the Element UI <el-select> in a group.
Cypress.Commands.add('elChoose', (label, text, index = 0) => {
  // The previous select's dropdown fades out; wait for it to go, so the options
  // below come from this select's dropdown only.
  cy.get('.el-select__popper:visible').should('not.exist');
  cy.group(label, index, '.el-select').find('input').first().click();
  cy.get('.el-select__popper:visible').should('have.length', 1);
  cy.get('.el-select__popper:visible .el-select-dropdown__item')
    .contains(new RegExp(`^\\s*${Cypress._.escapeRegExp(text)}\\s*$`))
    .click();
});

// Pick an option (exact label) from the treeselect in a group.
Cypress.Commands.add('treeChoose', (label, text) => {
  cy.group(label, 0, '.vue3-treeselect').find('.vue3-treeselect__control').click();
  cy.get('.vue3-treeselect__menu .vue3-treeselect__label')
    .contains(new RegExp(`^\\s*${Cypress._.escapeRegExp(text)}\\s*$`))
    .click();
});

// Replace the text in the input/textarea of a group.
Cypress.Commands.add('fill', (label, value, index = 0) => {
  cy.group(label, index, 'input:not([type=checkbox]):not([type=radio]), textarea')
    .find('input, textarea')
    .first()
    .clear()
    .type(String(value))
    .blur();
});

// Visit a Quick Client / Quick Order form and wait until it has loaded the settings
// and the logged-in user: each of those resets the whole form when it arrives, which
// would wipe (and close dropdowns in) anything a test had already filled in.
Cypress.Commands.add('visitForm', (path) => {
  cy.intercept('GET', '/api/settings').as('formSettings');
  cy.visit(path);
  cy.wait('@formSettings');
  cy.window().should((win) => {
    // Vue 3 keeps the app on its mount element; Pinia puts itself on globalProperties.
    const app = win.document.getElementById('app').__vue_app__;
    expect(app, 'app mounted').to.exist;
    expect(app.config.globalProperties.$pinia.state.value.main?.user?.id, 'logged-in user restored').to.exist;
  });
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

// Authenticated API POST (for setting up test data), returns the response body.
Cypress.Commands.add('apiPost', (path, body) => {
  return cy.window().then((win) =>
    cy
      .request({
        method: 'POST',
        url: `/api${path}`,
        body,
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
