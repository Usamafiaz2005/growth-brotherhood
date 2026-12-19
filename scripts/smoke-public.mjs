import assert from 'node:assert/strict';

// Run with a local production build. This check only issues GET requests.
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:3000');
const canonical = 'https://growth-brotherhood.vercel.app';
const paths = ['/', '/about', '/services', '/work', '/lab', '/contact', '/links',
  '/work/asset-care-london', '/work/ai-lead-qualification-engine'];
const normalize = (url) => url.replace(/\/$/, '');

async function get(path) {
  const response = await fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200, path);
  return response.text();
}

for (const path of paths) {
  const html = await get(path);
  const declared = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.equal(normalize(declared ?? ''), normalize(canonical + path), `Canonical: ${path}`);
  assert.equal((html.match(/<main(?:\s|>)/g) ?? []).length, 1, `Main landmark: ${path}`);
}
const sitemap = await get('/sitemap.xml');
const entries = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => normalize(match[1])).sort();
assert.deepEqual(entries, paths.map((path) => normalize(canonical + path)).sort());
const robots = await get('/robots.txt');
assert.match(robots, /^Disallow: \/admin$/m);
assert.match(robots, /^Disallow: \/api\/$/m);
assert.ok(robots.includes(`Sitemap: ${canonical}/sitemap.xml`));
assert.doesNotMatch(await get('/links'), /PROVEN ROI|verified ROI/i);
console.log(`Passed: ${paths.length} public routes, canonicals, main landmarks, sitemap, robots and portfolio copy.`);
