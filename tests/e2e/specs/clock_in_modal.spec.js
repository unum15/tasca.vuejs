// The Timecard (/clock_ins/complex) edit modal holds a ClockInComplex, which saves
// the clock-in when the modal's OK is clicked. (It used to listen for that with
// this.$root.$on('bv::modal::hide'), which Vue 3 removes.)
//
// This checks the wiring: OK -> POST /clock_in with the form -> the list reloads.
// A real clock-in also needs a client/project/order/task/appointment chain, so the
// API's answer is stubbed.

describe('Timecard clock-in modal', () => {
  beforeEach(() => {
    cy.login();
  });

  it('saves a new clock-in when OK is clicked', () => {
    cy.intercept('POST', '/api/clock_in', { statusCode: 201, body: { id: 1 } }).as('save');
    cy.intercept('GET', '/api/clock_ins*').as('reload');

    cy.visit('/clock_ins/complex');
    cy.contains('button', 'Add Clock In').click();
    // Employee: the first one offered
    cy.get('#modalEditClockIn select')
      .first()
      .find('option[value]:not([value=""])') // skips "All" (value null: no attribute in Vue 3)
      .first()
      .then((option) => {
        const contactId = option.val();
        cy.get('#modalEditClockIn select').first().select(contactId);
        cy.get('#modalEditClockIn').contains('button', 'OK').click();

        cy.wait('@save').then(({ request }) => {
          expect(request.headers.authorization, 'login token sent').to.match(/^Bearer \w+/);
          expect(String(request.body.contact_id)).to.eq(String(contactId));
        });
        cy.wait('@reload'); // ClockInsComplex reloads the list once saved
      });
  });
});
