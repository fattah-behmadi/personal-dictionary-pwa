import assert from 'node:assert/strict';
import {readFile,readdir,access} from 'node:fs/promises';
const html=await readFile('dist/index.html','utf8');
const manifest=JSON.parse(await readFile('dist/manifest.webmanifest','utf8'));
assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
for(const icon of manifest.icons){
 const image=await readFile(`dist/${icon.src}`);const size=Number(icon.sizes.split('x')[0]);
 assert.deepEqual([...image.subarray(0,8)],[137,80,78,71,13,10,26,10]);assert.equal(image.readUInt32BE(16),size);assert.equal(image.readUInt32BE(20),size);
}
const assetRefs=[...html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g)].map(m=>m[1]);
for(const relative of assetRefs){await access(`dist/${relative}`);for(const root of ['https://owner.github.io/','https://owner.github.io/dictionary/'])assert(new URL(relative,root).href.startsWith(root));}
await access('dist/.nojekyll');
const sw=await readFile('dist/sw.js','utf8');assert(sw.includes('precacheAndRoute'));assert(!sw.includes('api.mistral.ai'));assert(!sw.includes('5984'));assert(sw.includes('index.html'));assert(sw.includes('icon-192.png'));
for(const name of await readdir('dist/assets'))if(name.endsWith('.js')){
 const js=await readFile(`dist/assets/${name}`,'utf8');assert(!js.includes('__vite-browser-external'),`Unresolved browser dependency in ${name}`);
}
if(process.argv.includes('--http')){
 for(const path of ['/','/manifest.webmanifest','/sw.js','/icon-192.png','/icon-512.png',...assetRefs.map(r=>`/${r.slice(2)}`)]){
  const response=await fetch(`http://127.0.0.1:4173${path}`);assert.equal(response.status,200,`HTTP response for ${path}`);
 }
}
console.log('Production artifact checks passed: relative assets, Pages paths, install manifest, PNG icons, static precache, and browser dependencies.');
