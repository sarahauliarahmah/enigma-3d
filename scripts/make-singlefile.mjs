import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const assetsDir = path.join(distDir, 'assets');
const files = fs.readdirSync(assetsDir);

const cssFile = files.find((f) => f.endsWith('.css'));
const jsFile = files.find((f) => f.endsWith('.js'));

if (!cssFile || !jsFile) {
  throw new Error('Missing built CSS or JS asset in dist/assets');
}

const css = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');
// Escape </script so inline HTML parser never prematurely closes the script tag
const js = fs
  .readFileSync(path.join(assetsDir, jsFile), 'utf8')
  .replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="id" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Enigma I · Simulator Kriptografi 3D</title>
    <style>
${css}
    </style>
  </head>
  <body style="margin:0;padding:0;height:100vh;width:100vw;overflow:hidden;background:#0b0f14;">
    <div id="root" style="height:100%;width:100%;"></div>
    <script type="module">
${js}
    </script>
  </body>
</html>
`;

const outPath = process.argv[2] || path.join(distDir, 'enigma-standalone.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Wrote standalone HTML (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB) -> ${outPath}`);
