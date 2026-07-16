import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getContentFeed } from './content-feed.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = resolve(root, 'public', 'content-feed.json');

try {
  const feed = await getContentFeed();
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(feed, null, 2)}\n`, 'utf8');
  console.log(`Updated content feed: ${feed.videos.length} videos, ${feed.blogPosts.length} posts`);
} catch (error) {
  try {
    await readFile(outputPath, 'utf8');
    console.warn(`Feed refresh failed; keeping the existing snapshot. ${error.message}`);
  } catch {
    throw error;
  }
}
