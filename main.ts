import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

async function main() {
  const botDirectory = process.env.MAKEFUN_BOT_DIR ?? '/bot';
  const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const bytes = await readFile(resolve(botDirectory, 'POST.json'));
  const post: unknown = JSON.parse(bytes.toString('utf8'));

  if (
    post === null ||
    typeof post !== 'object' ||
    Array.isArray(post) ||
    Object.keys(post).length !== 1 ||
    !('url' in post) ||
    !Object.hasOwn(post, 'url') ||
    typeof post.url !== 'string' ||
    (post.url !== 'https://x.com/<handle>/status/<id>' &&
      !/^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/[0-9]+$/.test(post.url))
  ) {
    throw new Error('POST.json must contain only a string "url" with an X post address: https://x.com/<handle>/status/<id>.');
  }

  await mkdir(resolve(outputDirectory), { recursive: true });
  await writeFile(resolve(outputDirectory, 'POST.json'), bytes);
}

try {
  await main();
} catch (error) {
  process.stderr.write(`Submission failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
