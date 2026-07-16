import { XMLParser } from 'fast-xml-parser';

const BLOG_FEED_URL = 'https://fast.decentespresso.com/blog/decent_espresso_blog_en.rss';
const YOUTUBE_CHANNEL_ID = 'UCCXojfo44Qhwdg3zmOWIJ7A';
const YOUTUBE_FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE_CHANNEL_ID}`;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  processEntities: true,
  trimValues: true,
});

function asArray(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function textValue(value) {
  const raw = typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : value && typeof value === 'object'
      ? String(value['#text'] ?? '')
      : '';
  const decoded = raw
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
  return /Ã|â|Â/.test(decoded) ? Buffer.from(decoded, 'latin1').toString('utf8') : decoded;
}

function firstLink(value) {
  return asArray(value)
    .map((link) => (typeof link === 'string' ? link : link?.['@_href'] ?? link?.['#text']))
    .find(Boolean) ?? '';
}

function absoluteUrl(value, baseUrl) {
  if (!value) return '';
  try {
    return new URL(value, baseUrl).href;
  } catch {
    return '';
  }
}

function stripMarkup(value) {
  return textValue(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_#>`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function summarize(value, maxLength = 180) {
  const clean = stripMarkup(value);
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).replace(/\s+\S*$/, '')}...`;
}

function extractBlogImage(item) {
  const thumbnails = asArray(item['media:thumbnail']);
  const mediaImage = thumbnails
    .map((thumbnail) => thumbnail?.['@_url'] ?? thumbnail?.url)
    .find(Boolean);
  if (mediaImage) return absoluteUrl(mediaImage, 'https://decentespresso.com');

  const source = `${textValue(item['source:markdown'])} ${textValue(item.description)}`;
  const markdownImage = source.match(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/i)?.[1];
  const htmlImage = source.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
  return absoluteUrl(markdownImage ?? htmlImage ?? '', 'https://decentespresso.com');
}

async function fetchXml(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'DecentWebsiteFeed/1.0' },
  });
  if (!response.ok) throw new Error(`Feed request failed (${response.status}): ${url}`);
  return parser.parse(await response.text());
}

export async function getContentFeed() {
  const [blogXml, youtubeXml] = await Promise.all([
    fetchXml(BLOG_FEED_URL),
    fetchXml(YOUTUBE_FEED_URL),
  ]);

  const blogItems = asArray(blogXml?.rss?.channel?.item).slice(0, 6);
  const videoEntries = asArray(youtubeXml?.feed?.entry).slice(0, 4);

  return {
    generatedAt: new Date().toISOString(),
    videos: videoEntries.map((entry) => {
      const media = entry['media:group'] ?? {};
      const videoId = textValue(entry['yt:videoId']) || textValue(entry.id).split(':').pop();
      return {
        id: videoId,
        title: textValue(entry.title),
        url: firstLink(entry.link) || `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: media['media:thumbnail']?.['@_url'] || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        publishedAt: textValue(entry.published),
      };
    }),
    blogPosts: blogItems.map((item) => ({
      title: textValue(item.title),
      url: firstLink(item.link) || textValue(item.guid),
      summary: summarize(item.description || item['source:markdown']),
      thumbnail: extractBlogImage(item),
      publishedAt: textValue(item.pubDate),
    })),
  };
}
