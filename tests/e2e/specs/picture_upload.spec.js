// Picture uploads post a FormData with { 'Content-Type': 'multipart/form-data' }.
// The browser has to replace that header with one that includes the multipart
// boundary, or the API can't find the file. Axios does that itself, and how it does
// it changed between versions (0.21 -> 1.x), so check an upload end to end.
//
// Data: E2eSeeder's backflow assembly E2E-SN-1.

// A 1x1 transparent PNG.
const PNG = Cypress.Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

describe('Picture upload', () => {
  beforeEach(() => {
    cy.login();
  });

  it('uploads a backflow assembly picture as multipart form data', () => {
    cy.api('/backflow_assemblies').then((body) => {
      const assembly = (body.data || body).find((a) => a.serial_number === 'E2E-SN-1');
      cy.intercept('GET', '/api/backflow_pictures*').as('pictures');
      cy.visit(`/backflow_assembly/${assembly.id}`);
      cy.wait('@pictures');

      cy.contains('button', 'Add Pictures').should('not.be.disabled').click();
      cy.get('#upload-pictures input[type=file]').selectFile(
        { contents: PNG, fileName: 'e2e-picture.png', mimeType: 'image/png' },
        { force: true }
      );
      cy.intercept('POST', '/api/backflow_picture').as('upload');
      cy.get('#upload-pictures').contains('button', 'OK').click();

      cy.wait('@upload').then(({ request, response }) => {
        expect(request.headers.authorization, 'login token sent').to.match(/^Bearer \w+/);
        expect(request.headers['content-type']).to.match(/^multipart\/form-data; boundary=/);
        expect(response.statusCode, response.body && JSON.stringify(response.body)).to.eq(201);
        expect(response.body.data.original_filename).to.eq('e2e-picture.png');
        // (the API echoes the posted form field back, as a string)
        expect(String(response.body.data.backflow_assembly_id)).to.eq(String(assembly.id));
      });

      // The form reloads its pictures after the upload.
      cy.api(`/backflow_pictures?backflow_assembly_id=${assembly.id}`).then((pictures) => {
        const names = (pictures.data || pictures).map((p) => p.original_filename);
        expect(names).to.include('e2e-picture.png');
      });
    });
  });
});
