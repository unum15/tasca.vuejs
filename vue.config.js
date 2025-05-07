module.exports = {
  devServer: {
	  host: 'tasca.app',
	  https: true,
	  cert: '/var/lib/dehydrated/certs/tasca.app/cert.pem',
	  key: '/var/lib/dehydrated/certs/tasca.app/privkey.pem',
    proxy: {
      '^/api': {
        target: 'https://staging.tasca.waterscontracting.com/api',
        changeOrigin: true,
        pathRewrite: {
          '^/api': ''
        }
      },
    },
  },
};
