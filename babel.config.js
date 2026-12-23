module.exports = function (api) {
  api.cache(true);
  return {
    // zustand's ESM build uses import.meta, which breaks the web bundle unless it is transformed
    presets: [['babel-preset-expo', { unstable_transformImportMeta: true }]],
  };
};
