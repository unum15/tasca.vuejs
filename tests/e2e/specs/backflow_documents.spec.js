// The backflow PDF buttons/links open API documents in a new window. The API needs
// the login token, which a plain window.open('/api/...') can't send, so the app
// fetches the document with $http and puts it in the window (mixins/ApiDocuments.js).
//
// window.open is stubbed with a fake window so Cypress stays on the page; each test
// checks the request carried the token, came back 200 with the right content type,
// and that the window was given the document.
//
// Data: E2eSeeder's "E2E Backflow Client" with one assembly and one test report.

const BACKFLOW_CLIENT = 'E2E Backflow Client';

function fakeWindow() {
  const win = {
    closed: false,
    location: { href: '' },
    written: '',
    document: {
      title: '',
      body: { textContent: '' },
      open() {},
      write(html) {
        win.written += html;
      },
      close() {},
    },
    close() {
      win.closed = true;
    },
  };
  return win;
}

// Visit a page with window.open replaced; the opened fake windows collect in `opened`.
function visitWithFakeWindows(path, opened) {
  cy.visit(path, {
    onBeforeLoad(win) {
      cy.stub(win, 'open').callsFake(() => {
        const fake = fakeWindow();
        opened.push(fake);
        return fake;
      });
    },
  });
}

// Click `trigger`, then check the document request and that it reached the window.
function opensDocument(trigger, urlGlob, contentType, opened) {
  cy.intercept('GET', urlGlob).as('document');
  let before;
  cy.then(() => {
    before = opened.length; // read when this runs (earlier steps may open windows too)
  });
  trigger();
  cy.wait('@document').then(({ request, response }) => {
    expect(request.headers.authorization, 'login token sent').to.match(/^Bearer \w+/);
    expect(response.statusCode).to.eq(200);
    expect(response.headers['content-type']).to.contain(contentType);
  });
  cy.wrap(opened).should((list) => {
    expect(list.length, 'window opened').to.eq(before + 1);
    const win = list[list.length - 1];
    expect(win.closed, 'window still open').to.be.false;
    if (contentType === 'application/pdf') {
      expect(win.location.href, 'window shows the PDF').to.match(/^blob:/);
    } else {
      expect(win.written, 'window shows the HTML').to.contain('<');
    }
  });
}

// Tick an assembly's "To Print" box on the client's Backflows tab (the row's last
// checkbox; the first is "Active").
function toPrint(serial) {
  cy.contains('main table:visible tbody tr', serial).find('input[type=checkbox]').last().check({ force: true });
}

function visitClientBackflows(opened) {
  cy.api(`/clients?name=${encodeURIComponent(BACKFLOW_CLIENT)}`).then((body) => {
    const client = (body.data || body)[0];
    visitWithFakeWindows(`/client/${client.id}`, opened);
  });
  cy.contains('main .nav-link', /^\s*Backflows\s*$/).click();
}

describe('Backflow documents open with the login token', () => {
  let opened;
  beforeEach(() => {
    opened = [];
    cy.login();
  });

  it('Backflow Test Reports list: PDF link', () => {
    visitWithFakeWindows('/backflow_test_reports', opened);
    opensDocument(
      () => cy.contains('main a, table a', /^\s*PDF\s*$/).click(),
      '/api/backflow_test_report/*/pdf*',
      'application/pdf',
      opened
    );
    cy.assertNoConsoleErrors();
  });

  it('Backflow Test Report page: PDF and PDF Tag buttons', () => {
    cy.api('/backflow_test_reports').then((body) => {
      const report = (body.data || body)[0];
      visitWithFakeWindows(`/backflow_test_report/${report.id}`, opened);
    });

    // The assembly is included by default, so the PDF / PDF Tag buttons are showing
    opensDocument(
      () => cy.contains('button', /^PDF$/).click(),
      '/api/backflow_test_reports/pdf*',
      'application/pdf',
      opened
    );
    opensDocument(
      () => cy.contains('button', /^PDF Tag$/).click(),
      '/api/backflow_assemblies/tags/pdf*',
      'application/pdf',
      opened
    );
    cy.assertNoConsoleErrors();
  });

  it("Client page Backflows tab: PDF Tag and PDF Report buttons", () => {
    visitClientBackflows(opened);
    toPrint('E2E-SN-1');

    opensDocument(
      () => cy.contains('button', /^PDF Tag$/).click(),
      '/api/backflow_assemblies/tags/pdf*',
      'application/pdf',
      opened
    );
    opensDocument(
      () => cy.contains('button', /^PDF Report$/).click(),
      '/api/backflow_test_reports/pdf*',
      'application/pdf',
      opened
    );
    cy.assertNoConsoleErrors();
  });

  it('Quick test report (by property): PDF Tag and PDF buttons', () => {
    visitWithFakeWindows('/backflow_test_report/quick/property', opened);
    cy.elChoose('Client', BACKFLOW_CLIENT);
    cy.group('Property', 0, 'select').find('select').select('E2E Backflow Property');
    cy.contains('main table tbody tr', 'E2E-SN-1').find('input[type=checkbox]').last().check({ force: true });

    opensDocument(
      () => cy.contains('button', /^PDF Tag$/).click(),
      '/api/backflow_assemblies/tags/pdf*',
      'application/pdf',
      opened
    );
    opensDocument(
      () => cy.contains('button', /^PDF$/).click(),
      '/api/backflow_test_reports/pdf*',
      'application/pdf',
      opened
    );
    cy.assertNoConsoleErrors();
  });

  it('says there is nothing to print when no assembly has a recent test report', () => {
    cy.removeAllListeners('window:alert'); // this case is expected to alert
    const alerted = cy.stub().as('alert');
    cy.on('window:alert', alerted);
    cy.intercept('GET', '/api/backflow_test_reports/pdf*').as('reportPdf');
    cy.intercept('GET', '/api/backflow_assemblies/tags/pdf*').as('tagPdf');

    // E2E-SN-OLD's only report is 90 days old; the page lists the last 30 days.
    cy.api('/backflow_assemblies').then((body) => {
      const assembly = (body.data || body).find((a) => a.serial_number === 'E2E-SN-OLD');
      cy.api(`/backflow_test_reports?backflow_assembly_id=${assembly.id}`).then((reports) => {
        visitWithFakeWindows(`/backflow_test_report/${(reports.data || reports)[0].id}`, opened);
      });
    });
    cy.contains('main table', 'E2E-SN-OLD');

    cy.contains('button', /^PDF$/).click();
    cy.get('@alert').should('have.been.calledWithMatch', /^Nothing to print/);
    cy.contains('button', /^PDF Tag$/).click();
    cy.get('@alert').should('have.been.calledTwice');

    cy.get('@reportPdf.all').should('have.length', 0);
    cy.get('@tagPdf.all').should('have.length', 0);
    cy.wrap(opened).should('have.length', 0);
    cy.assertNoConsoleErrors();
  });
});
