// Jest stand-in for reka-ui: bootstrap-vue-next imports it only for components we
// don't use, and its dependencies use package.json "exports" subpaths Jest 27 can't resolve.
module.exports = {};
