module.exports = {
  preset: '@vue/cli-plugin-unit-jest',
  // Same as the app (vue.config.js, src/compat/config.js): Vue 3 compat build,
  // our components in Vue 3 mode.
  moduleNameMapper: {
    '^vue$': '@vue/compat',
  },
  setupFiles: ['<rootDir>/tests/unit/setup.js'],
  globals: {
    'vue-jest': {
      compilerOptions: { compatConfig: { MODE: 3 } },
    },
  },
};
