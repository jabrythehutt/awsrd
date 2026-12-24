const buildConfig = {
  resolveExtensions: [".mjs", ".js"],
  define: {
    "import.meta.url": "import_meta_url",
  },
  banner: {
    js: `
      const import_meta_url =
        require('node:url').pathToFileURL(__filename).href;
    `,
  },
};

export default buildConfig;
