// Produce a single offline file without a bundler or any network requests.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const source = name => new URL(name, import.meta.url);
const read = name => readFileSync(source(name),'utf8');
const out = process.argv[2];
if (!out || !out.endsWith('.html') || resolve(out) === fileURLToPath(source('index.html'))) {
  throw new Error('Choose a new file, e.g. node pack.mjs ../frost-harbor.html');
}

// Blob URLs keep the large texture data out of CSS custom properties.
const images = {};
const css = read('style.css').replace(/url\(assets\/(\w+)\.png\)/g, (_,name) => {
  images[name] = readFileSync(source('assets/'+name+'.png'),'base64');
  return 'var(--image-'+name+')';
});
function mount(textures) {
  for (const [name, data] of Object.entries(textures)) {
    const raw = atob(data);
    const bytes = new Uint8Array(raw.length);
    for(let i=0; i<bytes.length; i++) bytes[i]=raw.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], {type:'image/png'}));
    document.documentElement.style.setProperty('--image-'+name,'url("'+url+'")');
  }
}
const html = read('index.html')
  .replace(/<script src="([\w.-]+\.js)"><\/script>/g, (_,file) =>
    '<script>\n'+read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>')
  .replace('<link rel="stylesheet" href="style.css">', () =>
    '<style>\n'+css+'\n</style>\n<script>('+mount.toString()+')('+JSON.stringify(images)+')</script>');
writeFileSync(out, html);
console.log('Wrote %s (%s MiB)',out,(Buffer.byteLength(html)/1024**2).toFixed(1));
