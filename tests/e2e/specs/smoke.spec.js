// Every main screen loads for a logged-in admin without API errors, alerts or
// uncaught exceptions or console errors (see support/index.js).
const pages = [
  '/clients',
  '/contacts',
  '/properties',
  '/projects/view',
  '/projects/edit',
  '/orders',
  '/tasks',
  '/client',
  '/client/quick',
  '/quick_order',
  '/scheduler',
  '/assignments',
  '/hours',
  '/clock_ins',
  '/clock_in',
  '/timecard',
  '/clock_ins/complex',
  '/assets',
  '/asset',
  '/asset_fuelings',
  '/asset_services',
  '/asset_parts',
  '/asset_repairs',
  '/asset_maintenances',
  '/backflow_assemblies',
  '/backflow_assembly',
  '/backflow_test_reports',
  '/backflow_old',
  '/backflow_water_systems',
  '/labor',
  '/roles',
  '/profile',
  '/settings',
];

describe('Smoke: main screens load', () => {
  beforeEach(() => {
    cy.login();
  });

  pages.forEach((path) => {
    it(path, () => {
      cy.visit(path);
      cy.location('pathname').should('eq', path);
      cy.get('#app').should('not.be.empty');
      // Give the page's initial API calls time to finish (and fail, if they will).
      cy.wait(1000);
      cy.assertNoConsoleErrors();
    });
  });

  // The labels come from each dropdown's button-content slot. (Phree Books only
  // shows when the phreebooks setting is on, which the e2e data doesn't set.)
  it('shows the top menu dropdown labels', () => {
    cy.visit('/clients');
    ['Clients', 'Lists', 'Hours', 'Garage', 'Backflows', 'Settings', 'User'].forEach((label) =>
      cy.contains('nav .dropdown-toggle', new RegExp(`^\\s*${label}\\s*$`)).should('be.visible')
    );
  });
});
