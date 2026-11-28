// Vue 3 in compatibility mode (@vue/compat, the migration build): Vue 2 code keeps
// working and logs a warning for each Vue 2 pattern it meets.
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
        // Vue 3 libraries run their components in Vue 3 mode (see build/vue3-mode.js).
        {
          test: /\.m?js$/,
          include: /node_modules[\\/](element-plus|@element-plus[\\/]icons-vue)[\\/]/,
          resolve: { alias: { vue$: path.resolve(__dirname, 'build/vue3-mode.js') } },
        },
        {
          test: /\.m?js$/,
          include: /node_modules[\\/]@zanmato[\\/]vue3-treeselect[\\/]/,
          use: path.resolve(__dirname, 'build/treeselect-vue3-mode-loader.js'),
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
          compatConfig: { MODE: 2 },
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