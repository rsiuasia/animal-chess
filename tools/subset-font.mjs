// Makes fonts/huninn-small.woff2 from huninn-full.woff2. Run "npm run font" after a change in content/.
import fs from 'node:fs';
import subsetFont from 'subset-font';
import { contentChars } from './content-chars.mjs';
const dir = new URL('../fonts/', import.meta.url);
const small = await subsetFont(fs.readFileSync(new URL('huninn-full.woff2', dir)), [...contentChars()].join(''), { targetFormat: 'woff2' });
fs.writeFileSync(new URL('huninn-small.woff2', dir), small);
console.log(`huninn-small.woff2: ${contentChars().size} characters, ${Math.round(small.length / 1024)} KB`);
