const buildConfig = {
  resolveExtensions: [".mjs", ".js"],
  banner: {
    js: `
      import { createRequire } from 'node:module';

      const require = createRequire(import.meta.url);
      const __filename = import.meta.filename;
      const __dirname = import.meta.dirname;
    `,
  },
};

export default buildConfig;
