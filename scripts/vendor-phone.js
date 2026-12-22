// Copies the libraries the phone page needs from node_modules into phone/vendor, because GitHub Pages
// serves only the repo's own files. Run it again after updating @noble/curves, @supabase/supabase-js or qrcode-generator:
//   node scripts/vendor-phone.js
//
// The noble files are copied as they are, following their imports from ed25519.js. Their imports of
// "@noble/hashes/..." become relative paths, since a browser can't look up package names.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const modules = path.join(root, 'node_modules');
const out = path.join(root, 'phone', 'vendor');

fs.rmSync(out, { recursive: true, force: true });

const copied = new Set();
function copyNoble(file) {
  if (copied.has(file)) return;
  copied.add(file);
  const rel = path.relative(path.join(modules, '@noble'), file); // e.g. curves/ed25519.js
  const dest = path.join(out, 'noble', rel);
  let source = fs.readFileSync(file, 'utf8');
  source = source.replace(/(from\s*)(["'])([^"']+)\2/g, (whole, from, quote, spec) => {
    let target;
    if (spec.startsWith('.')) target = path.resolve(path.dirname(file), spec);
    else if (spec.startsWith('@noble/')) target = path.join(modules, spec);
    else throw new Error(`${rel} imports ${spec}, which isn't copied`);
    copyNoble(target);
    let relative = path.relative(path.dirname(file), target).split(path.sep).join('/');
    if (!relative.startsWith('.')) relative = `./${relative}`;
    return `${from}${quote}${relative}${quote}`;
  });
  source = source.replace(/\n\/\/# sourceMappingURL=.*$/, '\n');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, source);
}
copyNoble(path.join(modules, '@noble/curves/ed25519.js'));
for (const lib of ['curves', 'hashes']) {
  fs.copyFileSync(path.join(modules, '@noble', lib, 'LICENSE'), path.join(out, 'noble', lib, 'LICENSE'));
}

fs.mkdirSync(path.join(out, 'supabase'), { recursive: true });
const supabase = path.join(modules, '@supabase/supabase-js');
fs.copyFileSync(path.join(supabase, 'dist/umd/supabase.js'), path.join(out, 'supabase', 'supabase.js'));
fs.copyFileSync(path.join(supabase, 'LICENSE'), path.join(out, 'supabase', 'LICENSE'));

// Its license (MIT) is in the comment at the top of the file.
fs.mkdirSync(path.join(out, 'qrcode'), { recursive: true });
fs.copyFileSync(path.join(modules, 'qrcode-generator/dist/qrcode.js'), path.join(out, 'qrcode', 'qrcode.js'));

console.log(`Copied ${copied.size} noble files, supabase.js and qrcode.js into phone/vendor`);
