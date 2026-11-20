// Fill in every field of the Quick Client form, click Edit, and check that each
// value was saved and shows up on the client's edit page (General, Contacts,
// Properties and Projects > order > task > appointment tabs).
//
// Drop-downs pick the *last* option of each lookup table, so a value can't pass
// just by being the default (defaults are the first row; see E2eSeeder).

const exact = (text) => new RegExp(`^\\s*${Cypress._.escapeRegExp(text)}\\s*$`);

// Assertions on the edit page, by form-group label.
const hasValue = (label, value, index) =>
  cy.group(label, index, 'input:not([type=checkbox]):not([type=radio]), textarea')
    .find('input, textarea')
    .first()
    .should('have.value', String(value));
// For numeric columns the page shows e.g. "3.00" for 3.
const hasNumber = (label, value) =>
  cy
    .group(label, 0, 'input')
    .find('input')
    .should(($input) => expect(parseFloat($input.val())).to.eq(parseFloat(value)));
const hasSelected = (label, text, index) =>
  cy
    .group(label, index, 'select')
    .find('select option:selected')
    .should(($option) => expect($option.text().trim()).to.eq(text));
const isChecked = (label, on) =>
  cy.group(label).find('input[type=checkbox]').should(on ? 'be.checked' : 'not.be.checked');
const optionChecked = (label, text) =>
  cy.group(label).contains('.custom-control', exact(text)).find('input').should('be.checked');
// A tab/pill link on the page (inside <main>, so not the top navbar's "Projects").
// One cy.contains() query, so Cypress retries it while tabs are still loading.
const tabLink = (text) => cy.contains('main .nav-link', text);
const openTab = (title) => tabLink(exact(title)).click();

const ORDER_STATUS_TYPES = { 1: 'Service Order', 2: 'Pending Work Order', 3: 'Work Order' };

describe('Quick Client -> Edit', () => {
  beforeEach(() => {
    cy.login();
  });

  it('saves every field and shows it on the edit page', () => {
    const id = Date.now();
    const data = {
      contact: `Jane E2e${id}`,
      client: `E2e${id}, Jane`, // filled in from the contact name
      referredBy: `Referrer ${id}`,
      propertyName: `E2e${id} Place`,
      address1: `${id} Test Street`,
      address2: `Suite ${id % 1000}`,
      city: 'Logan',
      state: 'ID',
      zip: '84321',
      project: `E2E project ${id}`,
      order: `E2E order ${id}`,
      task: `E2E task ${id}`,
      orderDescription: `Order description ${id}`,
      taskDescription: `Task description ${id}`,
      orderDate: '2026-03-02',
      approvalDate: '2026-03-03',
      startDate: '2026-03-09',
      serviceWindow: 6,
      appointmentDate: '2026-03-10',
      appointmentSortOrder: '3',
      appointmentTime: '09:30',
      crewHours: '3',
      manHours: '2',
      budget: '123.45',
      budgetPlusMinus: 7,
      location: `Back yard ${id}`,
      instructions: `Instructions ${id}`,
      orderNotes: `Order notes ${id}`,
      appointmentNotes: `Appointment notes ${id}`,
    };

    cy.visit('/client/quick');

    // Lookup rows to choose from (the last of each, so never the default).
    const pick = {};
    const last = (rows) => rows[rows.length - 1];
    const lookups = {
      clientType: '/client_types',
      contactType: '/contact_types',
      contactMethod: '/contact_methods',
      propertyType: '/property_types',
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

    // ---- Fill in the Quick Client form ----
    cy.then(() => {
      cy.fill('Contact Name', data.contact);
      cy.group('Client Name').find('input').should('have.value', data.client);
      cy.elChoose('Contact Type', pick.contactType.name);
      cy.elChoose('Contact Method', pick.contactMethod.name);
      cy.elSelect('Referred By', data.referredBy);
      cy.elChoose('Client Type', pick.clientType.name);
      cy.elChoose('Property Type', pick.propertyType.name);
      cy.fill('Property Name', data.propertyName);
      // Work/Billing Property both default to checked; uncheck one.
      cy.group('Billing Property').find('input[type=checkbox]').uncheck({ force: true });

      cy.fill('Address Line 1', data.address1);
      cy.fill('Address Line 2', data.address2);
      cy.fill('City', data.city);
      cy.fill('State', data.state);
      cy.fill('Zip', data.zip);

      cy.elSelect('Project Name', data.project);
      cy.elSelect('Order Name', data.order);
      cy.elSelect('Task Name', data.task);
      cy.fill('Order Description', data.orderDescription);
      cy.fill('Task Description', data.taskDescription);

      cy.elChoose('Category', pick.orderCategory.name);
      cy.elChoose('Priority', pick.orderPriority.name);
      cy.elChoose('Type', pick.orderType.name);

      // Labor type first: changing it resets assignment, status and action.
      cy.group('Labor Types').contains('label', exact(pick.laborType.name)).click();
      cy.treeChoose('Assignment', pick.assignment.name);
      cy.elChoose('Status', pick.taskStatus.name); // the task's; the appointment's is a <select>
      cy.elChoose('Action', pick.taskAction.name);

      cy.fill('Order Date', data.orderDate);
      cy.fill('Approval Date', data.approvalDate);
      cy.fill('Start Date', data.startDate);
      cy.fill('Service Window', data.serviceWindow);

      cy.fill('Appointment Date', data.appointmentDate);
      cy.fill('Sort Order', data.appointmentSortOrder);
      cy.fill('Time', data.appointmentTime);
      cy.group('Status', 0, 'select').find('select').select(pick.appointmentStatus.name);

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
    cy.location('pathname', { timeout: 20000 }).should('match', /^\/client\/\d+$/);
    cy.contains('h1', data.client);

    // ---- Edit page: General tab ----
    cy.then(() => {
      hasSelected('Client Type', pick.clientType.name);
      hasValue('Client Name', data.client);
      hasSelected('Main Mailing Property', data.propertyName);
      hasSelected('Billing Contact', data.contact);
      hasValue('Referred By', data.referredBy);

      // ---- Contacts tab ----
      openTab('Contacts');
      hasValue('Contact Name', data.contact);
      hasSelected('Contact Type', pick.contactType.name);
      hasSelected('Contact Method', pick.contactMethod.name);
      optionChecked('Properties', data.propertyName);

      // ---- Properties tab ----
      openTab('Properties');
      hasValue('Property Name', data.propertyName);
      hasSelected('Property Type', pick.propertyType.name);
      isChecked('Work Property', true);
      isChecked('Billing Property', false);
      hasValue('Address Line 1', data.address1);
      hasValue('Address Line 2', data.address2);
      hasValue('City', data.city);
      hasValue('State', data.state);
      hasValue('Zip', data.zip);
      optionChecked('Contacts', data.contact);

      // ---- Projects tab: project ----
      openTab('Projects');
      hasValue('Project Name', data.project);
      hasSelected('Contact', data.contact);
      hasValue('Open Date', data.orderDate);
    });

    // Which order tab (Service Order / Pending / Work Order) the order landed in
    // depends on its start date; ask the API.
    cy.location('pathname').then((path) => {
      const clientId = path.split('/').pop();
      cy.api(`/projects?client_id=${clientId}`).then((projects) => {
        const project = projects.find((p) => p.name === data.project);
        cy.api(`/orders?project_id=${project.id}`).then((orders) => {
          pick.savedOrder = orders.find((o) => o.name === data.order);
        });
      });
    });

    cy.then(() => {
      const order = pick.savedOrder;
      openTab(ORDER_STATUS_TYPES[order.order_status_type_id]);
      tabLink(exact(data.order)).should('have.class', 'active');

      // Order header + Detail tab
      if (order.order_status_type_id === 1) {
        cy.group('Properties').find('select option:selected').should('contain.text', data.propertyName);
      } else {
        hasSelected('Property', data.propertyName);
      }
      hasSelected('Contact', data.contact, 1); // #0 is the project's Contact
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
      cy.group('Contacts').find('.el-select__tags').should('contain.text', data.contact);
      hasValue('Name', data.task);
      hasValue('Description', data.taskDescription);
      cy.group('Assignment').find('.vue-treeselect__single-value').should('have.text', pick.assignment.name);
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
});
