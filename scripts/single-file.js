// Packs the planner into one file you can double-click: dist/2027-planner.html
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(R, f));
const mime = { webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2' }, data = f => `data:${mime[f.split('.').pop()]};base64,${rd(f).toString('base64')}`;
let h = rd('index.html').toString(), css = rd('styles.css').toString().replace(/url\((assets\/[^)]+)\)/g, (_, f) => `url(${data(f)})`);
const map = Object.fromEntries(fs.readdirSync(path.join(R, 'assets')).filter(f => /^(body|pill)-/.test(f)).map(f => ['assets/' + f, data('assets/' + f)]));
h = h.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`).replace(/src="(assets\/[^"]+)"/g, (_, f) => `src="${data(f)}"`)
  .replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, f) => { let s = rd(f).toString(); if (f === 'js/app.js') s = `const ASSET=${JSON.stringify(map)};\n` + s.replace("n.innerHTML = V[U.view]();", "n.innerHTML = V[U.view]().replace(/assets\\/[\\w-]+\\.webp/g, f => ASSET[f] || f);").replace("  dl.showModal();", "  dl.querySelectorAll('img').forEach(i => { i.src = ASSET[i.getAttribute('src')] || i.src; });\n  dl.showModal();"); return `<script>${s.replace(/<\/script/g, '<\\/script')}</script>`; });
fs.mkdirSync(path.join(R, 'dist'), { recursive: true }); fs.writeFileSync(path.join(R, 'dist/2027-planner.html'), h); console.log('dist/2027-planner.html', Math.round(h.length / 1024) + ' KB');
