import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';
import { getContentFeed } from './scripts/content-feed.mjs';

function figmaAssetFallback(): Plugin {
  const virtualPrefix = '\0figma-asset:';

  return {
    name: 'figma-asset-fallback',
    resolveId(source) {
      if (source.startsWith('figma:asset/')) {
        return `${virtualPrefix}${source}`;
      }
    },
    load(id) {
      if (id.startsWith(virtualPrefix)) {
        return 'export default "/images/cutout.png";';
      }
    },
  };
}

function contentFeedProxy(): Plugin {
  let cachedFeed: Awaited<ReturnType<typeof getContentFeed>> | null = null;
  let cacheExpiresAt = 0;

  return {
    name: 'decent-content-feed',
    configureServer(server) {
      server.middlewares.use('/api/content-feed', async (_request, response) => {
        try {
          if (!cachedFeed || Date.now() >= cacheExpiresAt) {
            cachedFeed = await getContentFeed();
            cacheExpiresAt = Date.now() + 15 * 60 * 1000;
          }
          response.statusCode = 200;
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.setHeader('Cache-Control', 'public, max-age=300');
          response.end(JSON.stringify(cachedFeed));
        } catch (error) {
          response.statusCode = 502;
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Feed unavailable' }));
        }
      });
    },
  };
}

function cacheStaticAssets(): Plugin {
  const applyCacheHeaders = (requestUrl: string | undefined, setHeader: (name: string, value: string) => void) => {
    if (!requestUrl) return;
    if (/\.(?:avif|webp|png|jpe?g|woff2?|ttf|glb|mp4)(?:\?|$)/i.test(requestUrl)) {
      setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  };

  return {
    name: 'decent-static-cache-headers',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        applyCacheHeaders(request.url, response.setHeader.bind(response));
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        applyCacheHeaders(request.url, response.setHeader.bind(response));
        next();
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [figmaAssetFallback(), contentFeedProxy(), cacheStaticAssets(), react(), tailwindcss()],
});
