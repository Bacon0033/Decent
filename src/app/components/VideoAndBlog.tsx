import { useEffect, useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { publicAsset } from '../lib/publicAsset';

interface FeedVideo {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  publishedAt: string;
}

interface FeedBlogPost {
  title: string;
  url: string;
  summary: string;
  thumbnail: string;
  publishedAt: string;
}

interface ContentFeed {
  generatedAt: string;
  videos: FeedVideo[];
  blogPosts: FeedBlogPost[];
}

async function fetchContentFeed(signal: AbortSignal) {
  const feedUrls = import.meta.env.DEV
    ? ['/api/content-feed', publicAsset('/content-feed.json')]
    : [publicAsset('/content-feed.json')];
  for (const url of feedUrls) {
    try {
      const response = await fetch(url, { signal });
      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.includes('application/json')) continue;
      const feed = await response.json() as ContentFeed;
      if (feed.videos?.length && feed.blogPosts?.length) return feed;
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  throw new Error('Content feed is unavailable');
}

export function VideoAndBlog() {
  const [feed, setFeed] = useState<ContentFeed | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchContentFeed(controller.signal).then(setFeed).catch(() => undefined);
    return () => controller.abort();
  }, []);

  const primaryVideo = feed?.videos[0];
  const secondaryVideos = feed?.videos.slice(1, 4) ?? [];
  const blogPosts = feed?.blogPosts.slice(0, 4) ?? [];

  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="grid gap-10 sm:gap-12 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="flex items-end justify-between gap-5">
              <h2 className="text-2xl text-primary sm:text-3xl">Our latest videos</h2>
              <a
                href="https://www.youtube.com/@decentespresso/videos"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
              >
                All videos <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            {primaryVideo ? (
              <a
                href={primaryVideo.url}
                target="_blank"
                rel="noreferrer"
                className="group relative block overflow-hidden rounded-lg shadow-lg transition-shadow hover:shadow-xl"
                aria-label={`Watch ${primaryVideo.title} on YouTube`}
              >
                <img
                  src={primaryVideo.thumbnail}
                  alt=""
                  width="480"
                  height="360"
                  loading="lazy"
                  decoding="async"
                  crossOrigin="anonymous"
                  className="h-64 w-full object-cover sm:h-80"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition-colors group-hover:bg-black/20">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-white/90">
                    <Play className="ml-1 h-8 w-8 text-primary" />
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-16 sm:p-6">
                  <h3 className="text-lg text-white sm:text-xl">{primaryVideo.title}</h3>
                </div>
              </a>
            ) : (
              <div className="h-64 animate-pulse rounded-lg bg-gray-100 sm:h-80" aria-label="Loading latest videos" />
            )}

            <div className="grid grid-cols-3 gap-4">
              {secondaryVideos.map((video) => (
                <a
                  key={video.id}
                  href={video.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative block overflow-hidden rounded-lg"
                  aria-label={`Watch ${video.title} on YouTube`}
                  title={video.title}
                >
                  <img src={video.thumbnail} alt="" width="480" height="360" loading="lazy" decoding="async" crossOrigin="anonymous" className="h-24 w-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition-colors group-hover:bg-black/20">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-white/90">
                      <Play className="ml-0.5 h-5 w-5 text-primary" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-end justify-between gap-5">
              <h2 className="text-2xl text-primary sm:text-3xl">From our blog</h2>
              <a
                href="https://decentespresso.com/blog/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
              >
                All articles <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="space-y-3">
              {blogPosts.length ? blogPosts.map((post) => (
                <a
                  key={post.url}
                  href={post.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex gap-3 rounded-lg px-0 py-3 transition-colors hover:bg-gray-50 sm:gap-4 sm:p-3"
                >
                  <img
                    src={post.thumbnail || publicAsset('/images/decent/de1pro_v146_360.avif')}
                    alt=""
                    width="600"
                    height="450"
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                      const image = event.currentTarget;
                      if (image.dataset.fallbackApplied === 'true') return;
                      image.dataset.fallbackApplied = 'true';
                      image.src = publicAsset('/images/decent/de1pro_v146_360.avif');
                    }}
                    className="h-20 w-24 flex-shrink-0 rounded-md object-cover sm:h-24 sm:w-28"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h3 className="line-clamp-2 text-primary transition-colors group-hover:text-accent">
                      {post.title}
                    </h3>
                    <p className="line-clamp-2 text-sm leading-5 text-primary/70">{post.summary}</p>
                  </div>
                </a>
              )) : Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="flex gap-4 p-3" aria-hidden="true">
                  <div className="h-24 w-28 flex-shrink-0 animate-pulse rounded-md bg-gray-100" />
                  <div className="flex-1 space-y-3 py-1">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-gray-100" />
                    <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
                    <div className="h-3 w-2/3 animate-pulse rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
