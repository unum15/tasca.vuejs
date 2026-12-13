module.exports = {
  preset: '@vue/cli-plugin-unit-jest',
  moduleNameMapper: {
    // Jest 27 doesn't resolve package.json "exports" subpaths.
    '^reka-ui$': '<rootDir>/tests/unit/stubs/reka-ui.js',
    '^@vueuse/integrations/useFocusTrap$': '<rootDir>/node_modules/@vueuse/integrations/dist/useFocusTrap.js',
  },
  // bootstrap-vue-next (and its dependencies) ship only ES modules.
  transform: {
    '^.+\\.m?js$': 'babel-jest',
    '^.+\\.vue$': '@vue/vue3-jest',
  },
  transformIgnorePatterns: ['/node_modules/(?!(bootstrap-vue-next|@vueuse|@floating-ui|focus-trap|tabbable)/)'],
};
