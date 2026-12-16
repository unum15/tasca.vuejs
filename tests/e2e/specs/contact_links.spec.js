// A contact's properties and a property's contacts survive editing them after
// "Add New Contact" / "Add New Property". Those buttons rebuild all the tabs, and the
// forms then sent blank ids, which made the API delete the links and fail.
import { exact, openTab, tabLink } from '../support/form';

describe('Contact and property links', () => {
  beforeEach(() => {
    cy.login();
  });

  it('stay when a record is edited after adding a new one', () => {
    const id = Date.now();
    const contactName = `Linked Contact ${id}`;
    const propertyName = `Linked Place ${id}`;
    const lookups = {};
    cy.api('/contact_types').then((rows) => (lookups.contact_type_id = rows[0].id));
    cy.api('/property_types').then((rows) => (lookups.property_type_id = rows[0].id));
    cy.api('/activity_levels').then((rows) => (lookups.activity_level_id = rows[0].id));
    cy.api('/client_types').then((rows) => (lookups.client_type_id = rows[0].id));
    cy.then(() =>
      cy.apiPost('/client', {
        name: `Links ${id}`,
        client_type_id: lookups.client_type_id,
        activity_level_id: lookups.activity_level_id,
      })
    ).then((client) => {
      cy.apiPost('/contact', { name: contactName, client_id: client.id, contact_type_id: lookups.contact_type_id, activity_level_id: lookups.activity_level_id }).then((contact) => {
        cy.apiPost('/property', {
          name: propertyName,
          client_id: client.id,
          property_type_id: lookups.property_type_id,
          activity_level_id: lookups.activity_level_id,
          work_property: true,
          billing_property: true,
          contacts: [contact.id],
        }).then((property) => {
          const linked = () =>
            cy.api(`/client/${client.id}`).then((body) => {
              expect(body.contacts.find((c) => c.id === contact.id).properties.map((p) => p.id)).to.deep.eq([property.id]);
              expect(body.properties.find((p) => p.id === property.id).contacts.map((c) => c.id)).to.deep.eq([contact.id]);
            });
          linked();
          cy.visit(`/client/${client.id}`);

          const editAfterAdding = (tab, button, name, url, field, ids) => {
            cy.intercept('PATCH', url).as('save');
            openTab(tab);
            tabLink(exact(name)).should('be.visible');
            cy.contains('button', button).click();
            tabLink(exact(name)).click();
            cy.get('main textarea:visible').last().type('x');
            cy.wait('@save').then(({ request, response }) => {
              expect(request.body[field]).to.deep.eq(ids);
              expect(response.statusCode, JSON.stringify(response.body)).to.eq(200);
            });
            linked();
          };
          editAfterAdding('Contacts', 'Add New Contact', contactName, `/api/contact/${contact.id}`, 'properties', [property.id]);
          editAfterAdding('Properties', 'Add New Property', propertyName, `/api/property/${property.id}`, 'contacts', [contact.id]);

          // The PhreeBooks pages link to these.
          const opensOn = (path, tab) => {
            cy.visit(`/client/${client.id}/${path}`);
            cy.contains('main .nav-link.active', exact(tab)).should('be.visible');
          };
          opensOn(`contact/${contact.id}`, 'Contacts');
          opensOn(`property/${property.id}`, 'Properties');
        });
      });
    });
  });
});
