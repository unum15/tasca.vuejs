module.exports = {
  configureWebpack: {
    // Cosmetic vue-loader 15 + webpack 5 notice for <style> blocks (CSS is still
    // extracted). Goes away with Vue 3 / vue-loader 17.
    ignoreWarnings: [/export 'default' \(imported as 'style0'\) was not found/],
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