// Vue 3 through @vue/compat (the migration build), so that BootstrapVue 2 keeps
// working: the app runs in Vue 3 mode, BootstrapVue in Vue 2 mode
// (src/compat/config.js, build/bootstrap-vue-mode.js).
const path = require('path');

module.exports = {
  configureWebpack: {
    resolve: {
      alias: {
        vue: '@vue/compat',
      },
    },
    module: {
      rules: [
        // BootstrapVue and portal-vue: their components run in Vue 2 mode.
        {
          test: /\.m?js$/,
          include: /node_modules[\\/](bootstrap-vue|portal-vue)[\\/]/,
          resolve: { alias: { vue$: path.resolve(__dirname, 'build/bootstrap-vue-mode.js') } },
        },
      ],
    },
  },
  chainWebpack: (config) => {
    config.module
      .rule('vue')
      .use('vue-loader')
      .tap((options) => ({
        ...options,
        compilerOptions: {
          ...(options && options.compilerOptions),
          compatConfig: { MODE: 3 }, // our templates need no Vue 2 compiler behaviour
        },
      }));
  },
  devServer: {
    proxy: {
      '^/api': {
        // e2e tests point this at a separate API (see tests/e2e/run.sh)
        target: process.env.TASCA_API_URL || 'http://localhost/',
        changeOrigin: true,
        pathRewrite: {
          '^/api': ''
        }
      },
    },
  },
};