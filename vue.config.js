module.exports = {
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