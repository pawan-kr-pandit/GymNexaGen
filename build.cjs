require("esbuild").buildSync({
  entryPoints: ["app.jsx"],
  external: ["/font.woff2"],
  bundle: true,
  minify: true,
  outfile: "public/app.js",
  legalComments: "eof",
});
