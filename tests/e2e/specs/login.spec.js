describe('Login', () => {
  it('shows the operating company and signs in', () => {
    cy.visit('/');
    cy.contains('h1', 'E2E Operating Company');
    cy.get('input[placeholder="Login"]').type(Cypress.expose('login')).should('have.value', Cypress.expose('login'));
    cy.get('#inputPassword')
      .type(Cypress.expose('password'), { log: false })
      .should('have.value', Cypress.expose('password'));
    cy.contains('button', 'Sign in').click();
    cy.location('pathname').should('eq', '/clients');
    cy.contains('.navbar', 'Tasca');
    cy.assertNoConsoleErrors();
  });

  it('rejects a wrong password', () => {
    cy.visit('/');
    // A bad login is expected to alert, so drop the global "fail on alert" handler.
    cy.removeAllListeners('window:alert');
    // ...and the app's request promise is then rejected with nothing to catch it.
    cy.on('uncaught:exception', () => false);
    const alerted = cy.stub().as('alert');
    cy.on('window:alert', alerted);
    cy.get('input[placeholder="Login"]').type(Cypress.expose('login'));
    cy.get('#inputPassword').type('wrong-password');
    cy.contains('button', 'Sign in').click();
    cy.get('@alert').should('have.been.calledWith', 'invalid_credentials');
    cy.location('pathname').should('eq', '/');
    cy.assertNoConsoleErrors();
  });
});
