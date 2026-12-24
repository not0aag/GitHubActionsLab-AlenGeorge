import { readFileSync } from 'node:fs';

const tag = process.env.GITHUB_REF_NAME ?? process.argv[2];
if (!tag) {
  console.error('Missing release tag. Pass a tag or set GITHUB_REF_NAME.');
  process.exit(1);
}

const expected = tag.startsWith('v') ? tag.slice(1) : tag;
const pkg = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
);

if (pkg.version !== expected) {
  console.error(`Tag ${tag} does not match package.json version ${pkg.version}.`);
  process.exit(1);
}

console.log(`Release version ${pkg.version} matches tag ${tag}.`);
