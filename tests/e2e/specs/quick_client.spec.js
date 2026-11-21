// Quick Client form: one screen that creates client, contact, property,
// project, order, task and appointment, then opens the client.
describe('Quick Client', () => {
  beforeEach(() => {
    cy.login();
  });

  it('creates a client with a property, order and task', () => {
    const id = Date.now();
    const contact = `Jane E2e${id}`;
    const client = `E2e${id}, Jane`; // filled in from the contact name
    const street = `${id} Test Street`;
    const project = `E2E project ${id}`;
    const order = `E2E order ${id}`;
    const task = `E2E task ${id}`;

    cy.visitForm('/client/quick');

    cy.field('Contact Name').type(contact).blur();
    cy.field('Client Name').should('have.value', client);

    cy.field('Address Line 1').type(street).blur();
    cy.field('City').type('Logan');
    cy.field('Zip').type('84321');

    cy.elSelect('Project Name', project);
    cy.elSelect('Order Name', order);
    cy.elSelect('Task Name', task);

    cy.contains('button', /^Edit$/).click();

    // Saves everything, then navigates to the new client.
    cy.location('pathname', { timeout: 20000 }).should('match', /^\/client\/\d+$/);
    cy.contains(client);

    cy.location('pathname').then((path) => {
      const clientId = path.split('/').pop();

      cy.api(`/client/${clientId}?includes=contacts,properties`).then((body) => {
        const saved = body.data || body;
        expect(saved.name).to.eq(client);
        expect(saved.contacts.map((c) => c.name)).to.include(contact);
        expect(saved.properties.map((p) => p.address1)).to.include(street);
      });

      cy.api(`/projects?client_id=${clientId}`).then((projects) => {
        expect(projects.map((p) => p.name)).to.include(project);
        const projectId = projects.find((p) => p.name === project).id;

        cy.api(`/orders?project_id=${projectId}`).then((orders) => {
          expect(orders.map((o) => o.name)).to.include(order);
          const tasks = orders.find((o) => o.name === order).tasks;
          expect(tasks.map((t) => t.name)).to.include(task);
        });
      });
    });

    cy.assertNoConsoleErrors();
  });
});
