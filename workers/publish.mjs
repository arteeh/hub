import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const sites = {
  hub: '.',
  square: 'square',
  lounge: 'lounge',
  '100avatars': 'avatars/100avatars',
  vrmc: 'avatars/vrmc',
  commons: 'avatars/commons',
  directory: 'directory',
  garden: 'garden'
};

function publish(site) {
  if (!Object.hasOwn(sites, site)) throw Error('Unknown site');
  const source = sites[site];
  const output = resolve(root, 'workers', site, 'public');
  rmSync(output, {recursive: true, force: true});
  mkdirSync(output, {recursive: true});
  function copy(path, name = path) {
    cpSync(resolve(root, path), resolve(output, name), {recursive: true});
  }
  if (site === 'hub') {
    for (const file of ['index.html', 'world.json', 'js/world.js', 'assets', 'portal.glb', '.well-known']) copy(file);
    const rules = ['/avatars https://square.a-worlds.org/#avatars 301', '/avatars/ https://square.a-worlds.org/#avatars 301', '/avatars/world.json https://square.a-worlds.org/world.json 301'];
    for (const [name, folder] of Object.entries(sites)) {
      if (name === 'hub') continue;
      const base = 'https://' + name + '.a-worlds.org/';
      rules.push('/' + folder + ' ' + base + ' 301', '/' + folder + '/* ' + base + ':splat 301');
    }
    writeFileSync(resolve(output, '_redirects'), rules.join('\n') + '\n');
  } else {
    copy(source, '.');
    const page = resolve(output, 'index.html');
    writeFileSync(page, readFileSync(page, 'utf8').replace('/' + source + '/world.json', '/world.json').replaceAll(/(?:\.\.\/)+/gu, '/'));
  }
  if (!['garden', 'directory'].includes(site)) {
    for (const path of ['js/aw', 'favicon.ico', 'favicons', 'style.css']) copy(path);
    const manifest = JSON.parse(readFileSync(resolve(output, 'world.json')));
    const icon = resolve(output, 'favicons/site.webmanifest');
    const meta = JSON.parse(readFileSync(icon));
    if (site !== 'hub') {
      meta.name = manifest.name;
      meta.short_name = site;
      writeFileSync(icon, JSON.stringify(meta));
    }
  }
  if (site === 'square') copy('assets/portals/greenhouse.jpg');
  if (['lounge', 'square'].includes(site)) copy('avatars/previews');
  if (source.startsWith('avatars/')) {
    copy('avatars/previews', 'previews');
    copy('avatars/loading.js', 'loading.js');
  }
  copy('directory.json');
  const files = ['index.html', 'directory.json'];
  if (site === 'directory') files.push('directories/community-atlas.json', 'directories/orbital-index.json');
  else if (site !== 'garden') files.push('world.json');
  if (site === 'hub') files.push('js/world.js');
  for (const file of files) {
    const path = resolve(output, file);
    let text = readFileSync(path, 'utf8').replaceAll('greenhouse.arteeh.com', 'greenhouse.a-worlds.org');
    for (const [name, folder] of Object.entries(sites)) {
      if (name !== 'hub') text = text.replaceAll('https://arteeh.com/' + folder + '/', 'https://' + name + '.a-worlds.org/');
    }
    writeFileSync(path, text);
  }
  writeFileSync(resolve(output, '_headers'), '/*\n  Access-Control-Allow-Origin: *\n  X-AW-Site: ' + site + '\n');
}

for (const name of process.argv[2] ? [process.argv[2]] : Object.keys(sites)) publish(name);
