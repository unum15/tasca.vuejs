const { defineConfig } = require('cypress');

// Run through tests/e2e/run.sh (npm run test:e2e:full), which starts the API and
// the dev server and passes baseUrl.
module.exports = defineConfig({
  video: false,
  viewportWidth: 1400,
  viewportHeight: 900,
  defaultCommandTimeout: 10000,
  fixturesFolder: 'tests/e2e/fixtures',
  screenshotsFolder: 'tests/e2e/screenshots',
  videosFolder: 'tests/e2e/videos',
  downloadsFolder: 'tests/e2e/downloads',
  // The seeded e2e login (database/seeders/E2eSeeder.php in tasca.lumen).
  expose: {
    login: 'admin@example.com',
    password: 'adminpass',
  },
  e2e: {
    specPattern: 'tests/e2e/specs/**/*.spec.js',
    supportFile: 'tests/e2e/support/index.js',
    setupNodeEvents(on) {
      // Lets specs print to the terminal (used to report browser console errors).
      on('task', {
        log(message) {
          console.log(message);
          return null;
        },
      });
    },
  },
});
