// The game's Content-Security-Policy. The page may run exactly one inline script, named by its hash, plus files from its own
// folder (the test walk); it may load nothing from another host; and markup that reaches the page can never run as script.
// The hash changes with every edit of the game, so `npm run build` (and so `npm test`) writes it back into index.html,
// and test/offline.mjs fails if the two ever disagree. GitHub Pages cannot send headers, so the policy is a <meta> tag.
import crypto from 'node:crypto';
const META = /<meta http-equiv="Content-Security-Policy" content="[^"]*">/;
// A browser hashes the script as it reads it, with every line ending already turned into \n, so the same is done here.
export const hashes = html => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => "'sha256-" + crypto.createHash('sha256').update(m[1].replace(/\r\n?/g, '\n'), 'utf8').digest('base64') + "'");
export const policy = html => "default-src 'none'; script-src 'self' " + hashes(html).join(' ') + "; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'";
export const current = html => (html.match(META) || [''])[0];
// the page with its policy brought up to date (unchanged if it already is)
export function withPolicy(html) {
  if (!META.test(html)) throw new Error('index.html has no Content-Security-Policy <meta> tag to bring up to date');
  // every script on the page must be one this file can name: a plain inline <script>, nothing with attributes or a src
  if (hashes(html).length !== (html.match(/<script\b/gi) || []).length) throw new Error('index.html has a <script> tag the policy cannot name: keep plain inline <script> tags only');
  return html.replace(META, '<meta http-equiv="Content-Security-Policy" content="' + policy(html) + '">');
}
