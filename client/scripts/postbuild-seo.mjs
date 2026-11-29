import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeSiteUrl, replaceSiteUrlPlaceholder } from './siteUrlHelper.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');

const rawSiteUrl = (process.env.VITE_SITE_URL ?? '').trim();
const isDeployedBuild = Boolean(process.env.RENDER || process.env.CI);

if (!rawSiteUrl) {
  if (isDeployedBuild) {
    console.error('Error: VITE_SITE_URL is required when building in RENDER or CI.');
    process.exit(1);
  }
  console.warn(
    'Warning: VITE_SITE_URL is not set; leaving __SITE_URL__ placeholder in dist/robots.txt and dist/sitemap.xml.',
  );
  process.exit(0);
}

const normalizedOrigin = normalizeSiteUrl(rawSiteUrl);
if (!normalizedOrigin) {
  console.error(
    'Error: VITE_SITE_URL must be a valid https:// origin with no path, query, or credentials (e.g. https://www.example.com).',
  );
  process.exit(1);
}

for (const filename of ['robots.txt', 'sitemap.xml']) {
  const filePath = path.join(distDir, filename);
  if (!fs.existsSync(filePath)) {
    console.error(`Error: Expected build output file missing: ${filePath}`);
    process.exit(1);
  }
  const original = fs.readFileSync(filePath, 'utf8');
  const updated = replaceSiteUrlPlaceholder(original, normalizedOrigin);
  fs.writeFileSync(filePath, updated, 'utf8');
}
