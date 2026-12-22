// Copies the libraries the phone page needs from node_modules into phone/vendor, because GitHub Pages
// serves only the repo's own files. Run it again after updating @supabase/supabase-js or qrcode-generator:
//   node scripts/vendor-phone.js
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const modules = path.join(root, 'node_modules');
const out = path.join(root, 'phone', 'vendor');

fs.rmSync(out, { recursive: true, force: true });

fs.mkdirSync(path.join(out, 'supabase'), { recursive: true });
const supabase = path.join(modules, '@supabase/supabase-js');
fs.copyFileSync(path.join(supabase, 'dist/umd/supabase.js'), path.join(out, 'supabase', 'supabase.js'));
fs.copyFileSync(path.join(supabase, 'LICENSE'), path.join(out, 'supabase', 'LICENSE'));

// Its license (MIT) is in the comment at the top of the file.
fs.mkdirSync(path.join(out, 'qrcode'), { recursive: true });
fs.copyFileSync(path.join(modules, 'qrcode-generator/dist/qrcode.js'), path.join(out, 'qrcode', 'qrcode.js'));

console.log('Copied supabase.js and qrcode.js into phone/vendor');
