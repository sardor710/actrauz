// Makes site/assets/photos/*.webp from the originals on Unsplash, in one common colour look.
// node photos.mjs <folder for the originals>
import { execFileSync } from 'node:child_process';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { siteRoot } from './serve.mjs';

export const photos = {
  hero: ['photo-1646649851800-48dba35edc76', '@vincenzomorelli', 'Padel player on a blue court'],
  'sunset-court': ['photo-1554068865-24cecd4e34b8', '@arnok', 'Serve on a clay court'],
  net: ['photo-1692288720754-743fbd1f2155', '@alexviau', 'Net on a blue court'],
  floodlights: ['photo-1431324155629-1a6deb1dec8d', '@akeenster', 'Football under one floodlight'],
  'five-a-side': ['photo-1630420598913-44208d36f9af', '@falaqkun', 'Five-a-side at night'],
  'venue-morning': ['photo-1689942963385-f5bd03f3b270', '@alecuffia', 'Courts from above'],
  'courts-above': ['photo-1673266893352-6de89e258064', '@p_squared', 'Lit courts at night from above'],
  tashkent: ['photo-1648731009796-1b37953dd8c5', '@sultanikromov', 'Tashkent at sunset'],
  almaty: ['photo-1655444099262-c56de96c448d', '@starkie_pics', 'Almaty and the mountains'],
  astana: ['photo-1703690693312-2c18e6e2631f', '@smalltown_boy', 'Astana at dusk'],
};
const limits = { 800: 90, 1800: 260 };
const out = path.join(siteRoot, 'assets/photos');

if (process.argv[2]) {
  const raw = path.resolve(process.argv[2]);
  await mkdir(raw, { recursive: true });
  await mkdir(out, { recursive: true });
  let total = 0;
  await Promise.all(Object.entries(photos).map(async ([name, [id]]) => {
    const original = path.join(raw, `${name}.jpg`);
    if (!(await stat(original).catch(() => null))) {
      const r = await fetch(`https://images.unsplash.com/${id}?w=1800&h=1200&fit=crop&fm=jpg&q=82`);
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      await writeFile(original, Buffer.from(await r.arrayBuffer()));
    }
    total += (await stat(original)).size;
    for (const [width, limit] of Object.entries(limits)) for (let q = 80; ; q -= 8) {
      const file = path.join(out, `${name}-${width}.webp`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', original, '-vf',
        `scale=${width}:-2:flags=lanczos,eq=contrast=1.06:saturation=.94,colorbalance=rs=-.03:bs=.05:bm=.015`, '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', file]);
      const kb = (await stat(file)).size / 1024;
      if (kb <= limit) { console.log(`${name}-${width} ${kb.toFixed(0)} KB q${q}`); break; }
      if (q < 40) throw new Error(`${name}-${width} stays at ${kb.toFixed(0)} KB`);
    }
  }));
  console.log(`originals ${(total / 1e6).toFixed(1)} MB`);
  await writeFile(path.join(siteRoot, 'assets/CREDITS.md'), `# Credits

## Photos

[Unsplash License](https://unsplash.com/license): free to use, also commercially. Resized and colour-adjusted. The people shown are not Actra customers.

| File | What | Photographer | Original |
|---|---|---|---|
${Object.entries(photos).map(([n, [id, who, what]]) => `| \`photos/${n}-*.webp\` | ${what} | [${who}](https://unsplash.com/${who}) | [${id}](https://images.unsplash.com/${id}) |`).join('\n')}

## Font

Onest, SIL Open Font License 1.1 (\`fonts/Onest-OFL.txt\`), from https://github.com/google/fonts/tree/main/ofl/onest, reduced to the letters the site needs.

## App screens

Taken from the Actra app running on sample data. Names, venues and prices in them are examples.
`);
}
