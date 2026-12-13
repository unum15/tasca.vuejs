// Vue 3 through @vue/compat (the migration build), in Vue 3 mode (src/compat).
module.exports = {
  configureWebpack: {
    resolve: {
      alias: {
        vue: '@vue/compat',
      },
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