module.exports = {
  preset: '@vue/cli-plugin-unit-jest',
  // Same as the app (vue.config.js): Vue 3 compat build, Vue 2 mode by default.
  moduleNameMapper: {
    '^vue$': '@vue/compat',
  },
  globals: {
    'vue-jest': {
      compilerOptions: { compatConfig: { MODE: 2 } },
    },
  },
};
