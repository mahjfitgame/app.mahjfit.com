// file: src/server.ts
import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { createServer as createHttpsServer, request as httpsRequest } from 'node:https';
import { join } from 'node:path';
/* OLDCODE
import { OpenAreaRegistry } from '@area/open/registry';
OLDCODE */
/* NEWCODE */
import { getPublicStaticPaths } from '@area/open/public-paths';
/* NEWCODE */
import { environment } from '../env/env';

const browserDistFolder = join(import.meta.dirname, '../browser');
const app = express();
/* OLDCODE
const angularApp = new AngularNodeAppEngine();
OLDCODE */
/* OLDCODE: one host list for every environment
const angularApp = new AngularNodeAppEngine({
  allowedHosts: [
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    '192.168.0.200',
    '192.168.0.230',
    '192.168.0.231',
            'mahjfit.com',
    'www.mahjfit.com',
        'mahjfit-com.thatsend.dev',
  ],
});
OLDCODE */
/* NEWCODE: production accepts only the public domain, local and staging also accept LAN IPs and the staging domain */
const allowedHosts =
  environment.NODE_ENV === 'production'
    ? ['mahjfit.com', 'www.mahjfit.com']
    : [
        'localhost',
        '127.0.0.1',
        '0.0.0.0',
        '192.168.0.200',
        '192.168.0.230',
        '192.168.0.231',
        'mahjfit-com.thatsend.dev',
      ];
const angularApp = new AngularNodeAppEngine({ allowedHosts });
/* NEWCODE */

// Simple in-memory cache for sitemap.xml (15 minutes)
let cachedSitemapXml = '';
let sitemapCacheExpiresAt = 0;

/* NEWCODE: Local debug proxy for /graphql, /rest, and /socket.io when SSR_HTTPS=true (mirrors proxy/debug.json) */
const wsTarget = new URL(process.env['SSR_WS_TARGET'] || 'https://192.168.0.200:20179');
if (process.env['SSR_HTTPS'] === 'true') {
  const apiTarget = new URL(process.env['SSR_API_TARGET'] || 'https://192.168.0.200:20178');
  const proxyHttp = (target: URL) => (req: express.Request, res: express.Response) => {
    const proxyReq = httpsRequest(
      {
        hostname: target.hostname,
        port: target.port,
        path: req.originalUrl,
        method: req.method,
        headers: { ...req.headers, host: target.host },
        rejectUnauthorized: false,
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res, { end: true });
      },
    );
    proxyReq.on('error', (err) => {
      res.status(502).json({ error: 'Local SSR proxy error', detail: err.message });
    });
    req.pipe(proxyReq, { end: true });
  };

  app.use(['/graphql', '/rest'], proxyHttp(apiTarget));
  app.use('/socket.io', proxyHttp(wsTarget));
}
/* NEWCODE */

/* OLDCODE: Moved to src/app/area/open/public-paths.ts (shared with app.config.ts splash screen check)
function getPublicStaticPaths(): string[] {
  const built = OpenAreaRegistry.build();
  const paths: string[] = [];

  for (const [key, mod] of Object.entries(OpenAreaRegistry.modules)) {
    const path = built.paths.get(key);
    if (mod.definition().isPublic === true && path) {
      paths.push(path);
    }
  }

  return paths;
}
OLDCODE */

app.get('/sitemap.xml', async (_req, res) => {
  const now = Date.now();
  if (cachedSitemapXml && now < sitemapCacheExpiresAt) {
    res.header('Content-Type', 'application/xml');
    res.send(cachedSitemapXml);
    return;
  }

  /* OLDCODE
  const baseUrl = 'https://app.mahjfit.com';
  OLDCODE */
  /* NEWCODE */
  /* OLDCODE
  const baseUrl = 'https://mahjfit.com';
  OLDCODE */
  /* NEWCODE */
  const baseUrl = environment.APP_HOST_WEBSITE_DOMAIN;
  /* NEWCODE */
  /* OLDCODE
  const staticPaths = [
    '/',
    '/how-to-play',
    '/faq',
    '/premium-plan',
    '/contact-us',
    '/privacy-policy',
    '/terms-of-service',
    '/cookie-policy',
  ];
  OLDCODE */
  /* NEWCODE */
  const staticPaths = getPublicStaticPaths();
  /* NEWCODE */

  const dynamicItems: Array<{ slug: string; updatedAt?: string }> = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    // Uncomment once BFW API public sitemap endpoint is ready:
    // const apiRes = await fetch('https://api-mahjfit-com.thatsend.dev/public/seo/sitemap', { signal: controller.signal });
    // if (apiRes.ok) {
    //   const data = (await apiRes.json()) as Array<{ slug: string; updatedAt?: string }>;
    //   dynamicItems.push(...data);
    // }
    clearTimeout(timer);
  } catch {
    // Fallback to static paths if BFW API is temporarily unreachable
  }

  const staticXml = staticPaths
    .map((path) => `<url><loc>${baseUrl}${path}</loc></url>`)
    .join('');

  const dynamicXml = dynamicItems
    .map((item) => {
      const lastmod = item.updatedAt ? `<lastmod>${item.updatedAt}</lastmod>` : '';
      return `<url><loc>${baseUrl}${item.slug}</loc>${lastmod}</url>`;
    })
    .join('');

  cachedSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${staticXml}
  ${dynamicXml}
</urlset>`;
  sitemapCacheExpiresAt = now + 15 * 60 * 1000;

  res.header('Content-Type', 'application/xml');
  res.send(cachedSitemapXml);
});

/* OLDCODE
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);
OLDCODE */
/* NEWCODE: cache only files with a content hash for a year. The service worker,
   manifest, translations and icons keep their names, so browsers must recheck them. */
const hashedFile = /[\\/](chunk|main|styles|polyfills|scripts|worker|worker-chunk)-[\w-]{8}\.(js|css)$/;
/* NEWCODE: landing and sign-in media have no hash, so cache them for 30 days.
   To change one of these files, give it a new name. Game assets are not included. */
const publicMedia =
  /[\\/](assets[\\/](home|signin)|open[\\/]assets)[\\/].+\.(webp|png|jpe?g|svg|gif|ico|mp4)$/;
/* NEWCODE */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
    setHeaders: (res, filePath) => {
      /* OLDCODE
      if (!hashedFile.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache');
      }
      OLDCODE */
      /* NEWCODE */
      if (publicMedia.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=2592000');
      } else if (!hashedFile.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache');
      }
      /* NEWCODE */
    },
  }),
);
/* NEWCODE */

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

/* OLDCODE
if (isMainModule(import.meta.url)) {
OLDCODE */
/* NEWCODE: PM2 loads the file through its own wrapper, so isMainModule() is false there */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  /* NEWCODE */
  const port = Number(process.env['PORT'] || 4000);
  const useHttps = process.env['SSR_HTTPS'] === 'true';
  const keyPath = join(process.cwd(), 'ssl/localhost-key.pem');
  const certPath = join(process.cwd(), 'ssl/localhost-crt.pem');

  if (useHttps && existsSync(keyPath) && existsSync(certPath)) {
    const httpsServer = createHttpsServer(
      { key: readFileSync(keyPath), cert: readFileSync(certPath) },
      app,
    );

    // Forward WebSocket upgrades (/socket.io) to local WS backend
    httpsServer.on('upgrade', (req, socket, head) => {
      const proxyReq = httpsRequest({
        hostname: wsTarget.hostname,
        port: wsTarget.port,
        path: req.url,
        method: req.method,
        headers: { ...req.headers, host: wsTarget.host },
        rejectUnauthorized: false,
      });
      proxyReq.on('upgrade', (proxyRes, proxySocket, proxyHead) => {
        socket.write(
          `HTTP/1.1 101 Switching Protocols\r\n` +
            Object.entries(proxyRes.headers)
              .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
              .join('\r\n') +
            '\r\n\r\n',
        );
        if (proxyHead.length) socket.write(proxyHead);
        proxySocket.pipe(socket);
        socket.pipe(proxySocket);
      });
      proxyReq.on('error', () => socket.destroy());
      if (head.length) proxyReq.write(head);
      proxyReq.end();
    });

    httpsServer.listen(port, '0.0.0.0', () => {
      console.log(`Mahjfit SSR HTTPS server listening on https://0.0.0.0:${port}`);
    });
  } else {
    app.listen(port, () => {
      console.log(`Mahjfit SSR server listening on http://localhost:${port}`);
    });
  }
}

export const reqHandler = createNodeRequestHandler(app);
