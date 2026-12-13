// Helper for node tests that read build.js text. build.js keeps its module lists one per line (`const page0Mods=[ ... ];` then
// `const page0=page0Mods.join('')`). collapse() turns each such list back into the old single `const page0=a+b+c;` form, so a test can
// still look for `+body+s4nt+` or split the list on '+'. mods(text,'page0') returns the list entries.
const re = /const (\w+)Mods=\[\n([\s\S]*?)\n\];\nconst \1=\1Mods\.join\(''\);/g;
const entries = body => body.split('\n').map(l => l.replace(/,\s*$/, '').trim()).filter(l => l && !l.startsWith('/*') && !l.startsWith('//'));
module.exports = {
  collapse: t => t.replace(re, (m, n, body) => 'const ' + n + '=' + entries(body).join('+') + ';'),
  mods: (t, n) => { const r = new RegExp('const ' + n + 'Mods=\\[\\n([\\s\\S]*?)\\n\\];'); const m = r.exec(t); return m ? entries(m[1]) : null; },
};
