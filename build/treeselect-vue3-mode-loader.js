// @zanmato/vue3-treeselect defines its components as plain objects (no
// defineComponent), so build/vue3-mode.js can't mark them; add the same
// `compatConfig: { MODE: 3 }` to each component definition (`name:"vue3-treeselect…"`).
// Wired up in vue.config.js.
module.exports = function treeselectVue3ModeLoader(source) {
  const marked = source.replace(/\bname:"vue3-treeselect/g, 'compatConfig:{MODE:3},name:"vue3-treeselect');
  if (marked === source) {
    this.emitWarning(new Error('treeselect-vue3-mode-loader: no components found to mark'));
  }
  return marked;
};
