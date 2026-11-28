// Fill in every field of the Quick Order form for an existing client, click Edit,
// and check that each value was saved and shows up on the edit page it opens
// (client > Projects > order > task > appointment).
//
// The client is created through the API with two contacts and two properties (one
// with a unit), and the test picks the second of each, so nothing passes just by
// being the form's default. Drop-downs pick the *last* lookup row for the same
// reason (defaults are the first row; see E2eSeeder).

import {
  exact,
  hasValue,
  hasNumber,
  hasSelected,
  optionChecked,
  tabLink,
  openTab,
  ORDER_STATUS_TYPES,
} from '../support/form';

describe('Quick Order -> Edit', () => {
  beforeEach(() => {
    cy.login();
  });

  it('saves every field and shows it on the edit page', () => {
    const id = Date.now();
    const data = {
      client: `E2e Order Client ${id}`,
      contacts: [`Ann E2e${id}`, `Bob E2e${id}`],
      properties: [`E2e${id} Home`, `E2e${id} Shop`],
      unit: `Unit ${id}`,
      project: `E2E order project ${id}`,
      order: `E2E quick order ${id}`,
      task: `E2E quick task ${id}`,
      orderDescription: `Order description ${id}`,
      taskDescription: `Task description ${id}`,
      orderDate: '2026-04-01',
      approvalDate: '2026-04-02',
      startDate: '2026-04-06',
      serviceWindow: 6,
      appointmentDate: '2026-04-07',
      appointmentSortOrder: '4',
      appointmentTime: '13:15',
      crewHours: '4',
      manHours: '3',
      budget: '456.78',
      budgetPlusMinus: 9,
      location: `Side yard ${id}`,
      instructions: `Instructions ${id}`,
      orderNotes: `Order notes ${id}`,
      appointmentNotes: `Appointment notes ${id}`,
    };
    const pick = {};
    const last = (rows) => rows[rows.length - 1];

    cy.visit('/clients');

    // ---- An existing client with 2 contacts and 2 properties ----
    const first = {};
    ['/client_types', '/contact_methods', '/activity_levels'].forEach((path) =>
      cy.api(path).then((rows) => (first[path] = rows[0].id))
    );
    cy.api('/contact_types').then((types) => {
      cy.apiPost('/client', {
        name: data.client,
        client_type_id: first['/client_types'],
        contact_method_id: first['/contact_methods'],
        activity_level_id: first['/activity_levels'],
      }).then((client) => {
        pick.client = client;
        data.contacts.forEach((name) =>
          cy.apiPost('/contact', { name, client_id: client.id, contact_type_id: types[0].id })
        );
      });
    });
    cy.api('/property_types').then((types) => {
      cy.api(`/contacts?client_id=${pick.client.id}`).then((contacts) => {
        data.properties.forEach((name, i) =>
          cy.apiPost('/property', {
            name,
            client_id: pick.client.id,
            property_type_id: types[0].id,
            activity_level_id: first['/activity_levels'],
            address1: `${id + i} Order Street`,
            city: 'Logan',
            state: 'UT',
            zip: '84321',
            work_property: true,
            billing_property: i === 0,
            contacts: contacts.map((c) => c.id),
          })
        );
      });
    });
    cy.then(() =>
      cy.api(`/properties?client_id=${pick.client.id}`).then((properties) => {
        const property = properties.find((p) => p.name === data.properties[1]);
        cy.apiPost('/property_unit', { property_id: property.id, name: data.unit, number: `#${id % 1000}` });
      })
    );

    // ---- Lookup rows to choose from ----
    const lookups = {
      orderCategory: '/order_categories',
      orderPriority: '/order_priorities',
      orderType: '/order_types',
      crew: '/crews',
      appointmentStatus: '/appointment_statuses',
    };
    Object.entries(lookups).forEach(([key, path]) => {
      cy.api(path).then((rows) => {
        expect(rows, path).to.have.length.greaterThan(0);
        pick[key] = last(rows);
      });
    });
    cy.api('/labor_types').then((body) => {
      pick.laborType = body.data.find((t) => t.name === 'Billing');
    });
    cy.api('/labor_assignments').then((body) => {
      pick.assignment = last(body.data.filter((a) => a.labor_type_id === pick.laborType.id));
    });
    cy.api('/task_statuses').then((rows) => {
      pick.taskStatus = last(rows.filter((s) => s.labor_types.some((t) => t.id === pick.laborType.id)));
    });
    cy.api('/task_actions').then((rows) => {
      pick.taskAction = last(rows.filter((a) => a.labor_types.some((t) => t.id === pick.laborType.id)));
    });

    // ---- Fill in the Quick Order form ----
    cy.visitForm('/quick_order');
    cy.then(() => {
      cy.elChoose('Client', data.client);
      cy.group('Property', 0, 'select').find('select').select(data.properties[1]);
      cy.group('Property Unit', 0, 'select').find('select').select(data.unit);
      cy.group('Contact', 0, 'select').find('select').select(data.contacts[1]);
      // Project stays "New Project"; name the new one.
      cy.elSelect('Project Name', data.project);

      cy.elSelect('Order Name', data.order);
      cy.elSelect('Task Name', data.task);
      cy.fill('Order Description', data.orderDescription);
      cy.fill('Task Description', data.taskDescription);

      cy.elChoose('Order Category', pick.orderCategory.name);
      cy.elChoose('Order Priority', pick.orderPriority.name);
      cy.elChoose('Order Type', pick.orderType.name);

      // Labor type first: changing it resets assignment, status and action.
      cy.group('Labor Types').contains('label', exact(pick.laborType.name)).click();
      cy.treeChoose('Labor Assignment', pick.assignment.name);
      cy.elChoose('Task Status', pick.taskStatus.name);
      cy.elChoose('Task Action', pick.taskAction.name);

      cy.fill('Order Date', data.orderDate);
      cy.fill('Approval Date', data.approvalDate);
      cy.fill('Start Date', data.startDate);
      cy.fill('Service Window', data.serviceWindow);

      cy.fill('Appointment Date', data.appointmentDate);
      cy.fill('Sort Order', data.appointmentSortOrder);
      cy.fill('Time', data.appointmentTime);
      cy.group('Appointment Status', 0, 'select').find('select').select(pick.appointmentStatus.name);

      cy.group('Crew', 0, 'select').find('select').select(pick.crew.name);
      cy.fill('Crew Hours', data.crewHours);
      cy.fill('Man Hours', data.manHours);
      cy.fill('Budget', data.budget);
      cy.fill('Budget +/-', data.budgetPlusMinus);

      cy.fill('Order Location', data.location);
      cy.fill('Order Instructions', data.instructions);
      cy.fill('Order Notes', data.orderNotes);
      cy.fill('Appointment Notes', data.appointmentNotes);
    });

    cy.contains('button', /^Edit$/).click();
    cy.location('pathname', { timeout: 20000 }).should('match', /^\/client\/\d+\/project\/\d+\/order\/\d+$/);
    cy.contains('h1', data.client);

    cy.location('pathname').then((path) => {
      const [, , clientId, , projectId, , orderId] = path.split('/');
      expect(Number(clientId)).to.eq(pick.client.id);
      cy.api(`/orders?project_id=${projectId}`).then((orders) => {
        pick.savedOrder = orders.find((o) => String(o.id) === orderId);
        expect(pick.savedOrder, 'saved order').to.exist;
      });
    });

    // ---- Edit page: the link opens Projects > this project > this order ----
    cy.then(() => {
      const order = pick.savedOrder;
      tabLink(exact('Projects')).should('have.class', 'active');
      // The project's pill (first visible active pill) shows a shortened name.
      cy.get('main .nav-pills .nav-link.active:visible')
        .first()
        .should(($pill) => expect(data.project.startsWith($pill.text().trim()), $pill.text()).to.be.true);
      hasValue('Project Name', data.project);
      hasSelected('Contact', data.contacts[1]);

      tabLink(exact(ORDER_STATUS_TYPES[order.order_status_type_id])).should('have.class', 'active');
      tabLink(exact(data.order)).should('have.class', 'active');

      // Order header + Detail tab
      hasSelected('Property', data.properties[1]);
      hasSelected('Property Unit', data.unit);
      hasSelected('Contact', data.contacts[1], 1); // #0 is the project's Contact
      hasValue('Order Name', data.order);
      hasValue('Description', data.orderDescription);
      hasSelected('Category', pick.orderCategory.name);
      hasSelected('Priority', pick.orderPriority.name);
      hasSelected('Type', pick.orderType.name);

      openTab('Calendar');
      hasValue('Order Date', data.orderDate);
      hasValue('Approval Date', data.approvalDate);
      hasValue('Start Date', data.startDate);
      hasNumber('Service Window', data.serviceWindow);

      openTab('Comments');
      hasValue('Location', data.location);
      hasValue('Instructions', data.instructions);
      hasValue('Notes', data.orderNotes);

      openTab('Billing');
      hasNumber('Budget', data.budget);
      hasNumber('Budget +/-', data.budgetPlusMinus);

      // ---- Task ----
      openTab('Tasks');
      tabLink(data.task).should('have.class', 'active');
      optionChecked('Labor Type', pick.laborType.name);
      cy.group('Contacts').find('.el-select__selection').should('contain.text', data.contacts[1]);
      hasValue('Name', data.task);
      hasValue('Description', data.taskDescription);
      cy.group('Assignment').find('.vue3-treeselect__single-value').should('have.text', pick.assignment.name);
      hasSelected('Status', pick.taskStatus.name);
      hasSelected('Action', pick.taskAction.name);
      hasNumber('Man Hours', data.manHours);
      hasSelected('Crew', pick.crew.name);
      hasNumber('Crew Hours', data.crewHours);

      // ---- Appointment ----
      hasValue('Date', data.appointmentDate);
      cy.group('Time').find('input').invoke('val').should('match', new RegExp(`^${data.appointmentTime}`));
      hasValue('Sort Order', data.appointmentSortOrder);
      hasValue('Appointment Notes', data.appointmentNotes);
    });

    // The edit page has no field for the appointment status; check it via the API.
    cy.then(() => {
      const task = pick.savedOrder.tasks.find((t) => t.name === data.task);
      cy.api(`/appointments?task_id=${task.id}`).then((body) => {
        const appointments = body.data || body;
        expect(appointments.map((a) => a.appointment_status_id)).to.include(pick.appointmentStatus.id);
      });
    });

    cy.assertNoConsoleErrors();
  });

  it('stays on the form when Edit is clicked without an Order Name', () => {
    // This case is expected to alert, so drop the global "fail on alert" handler.
    cy.removeAllListeners('window:alert');
    const alerted = cy.stub().as('alert');
    cy.on('window:alert', alerted);

    cy.visitForm('/quick_order');
    cy.group('Order Name', 0, '.el-select'); // form has rendered
    cy.intercept('POST', '/api/**').as('save');

    cy.contains('button', /^Edit$/).click();

    cy.get('@alert').should('have.been.calledWith', 'Enter an Order Name before clicking Edit.');
    cy.location('pathname').should('eq', '/quick_order');
    cy.get('@save.all').should('have.length', 0);
    cy.assertNoConsoleErrors();
  });

  // Focusing a description selects its text, so typing replaces it.
  it('selects the description text when the field is focused', () => {
    cy.visitForm('/quick_order');
    ['Order Description', 'Task Description'].forEach((label) => {
      cy.fill(label, `${label} text`);
      cy.group(label, 0, 'textarea').find('textarea').focus();
      cy.group(label, 0, 'textarea')
        .find('textarea')
        .should(($el) => {
          const el = $el[0];
          expect(el.selectionStart, `${label} selection start`).to.eq(0);
          expect(el.selectionEnd, `${label} selection end`).to.eq(el.value.length);
        });
    });
  });
});
