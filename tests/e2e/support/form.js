// Assertions and navigation for the edit pages, by <b-form-group> label
// (see cy.group in commands.js). Shared by the quick_*_edit specs.

export const exact = (text) => new RegExp(`^\\s*${Cypress._.escapeRegExp(text)}\\s*$`);

const TEXT_INPUT = 'input:not([type=checkbox]):not([type=radio]), textarea';

export const hasValue = (label, value, index) =>
  cy.group(label, index, TEXT_INPUT).find('input, textarea').first().should('have.value', String(value));

// For numeric columns the page shows e.g. "3.00" for 3.
export const hasNumber = (label, value) =>
  cy
    .group(label, 0, 'input')
    .find('input')
    .should(($input) => expect(parseFloat($input.val())).to.eq(parseFloat(value)));

export const hasSelected = (label, text, index) =>
  cy
    .group(label, index, 'select')
    .find('select option:selected')
    .should(($option) => expect($option.text().trim()).to.eq(text));

export const isChecked = (label, on) =>
  cy.group(label).find('input[type=checkbox]').should(on ? 'be.checked' : 'not.be.checked');

// A checkbox/radio option (by its label text) inside a group is checked.
export const optionChecked = (label, text) =>
  cy.group(label).contains('.custom-control', exact(text)).find('input').should('be.checked');

// A tab/pill link on the page (inside <main>, so not the top navbar's "Projects").
// One cy.contains() query, so Cypress retries it while tabs are still loading.
export const tabLink = (text) => cy.contains('main .nav-link', text);
export const openTab = (title) => tabLink(exact(title)).click();

export const ORDER_STATUS_TYPES = { 1: 'Service Order', 2: 'Pending Work Order', 3: 'Work Order' };
