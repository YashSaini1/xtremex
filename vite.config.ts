import { copyFileSync, cpSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const notFoundHtmlPath = resolve(rootDir, 'index.html');
const x101HtmlPath = resolve(rootDir, 'x101/index.html');

const RESERVED_DIRS = new Set([
  'assets',
  'assets-src',
  'dist',
  'hero',
  'media',
  'node_modules',
  'public',
  'reference',
  'scripts',
  'src',
]);

function splitUrl(url = '/') {
  const q = url.indexOf('?');
  const rawPath = q === -1 ? url : url.slice(0, q);
  const search = q === -1 ? '' : url.slice(q);
  let pathname = rawPath;
  try {
    pathname = decodeURIComponent(rawPath);
  } catch {
    // keep rawPath if malformed percent-encoding
  }
  return { pathname, search };
}

function matchFolderPage(baseDir: string, pathname: string) {
  const m = pathname.match(/^\/([a-zA-Z0-9_-]+)(?:(\/)(?:index\.html)?)?$/);
  if (!m) return null;
  const folder = m[1];
  if (RESERVED_DIRS.has(folder) || folder.startsWith('.')) return null;
  const indexPath = resolve(baseDir, folder, 'index.html');
  if (!existsSync(indexPath)) return null;
  return { folder, hasSlash: m[2] === '/', indexPath };
}

function listStaticPageDirs() {
  return readdirSync(rootDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'x101' && !RESERVED_DIRS.has(d.name) && !d.name.startsWith('.'))
    .map((d) => d.name)
    .filter((name) => existsSync(resolve(rootDir, name, 'index.html')));
}

function wantsHtml(headers: Record<string, string | string[] | undefined>, pathname: string) {
  if (pathname === '/favicon.ico') return false;
  const dest = headers['sec-fetch-dest'];
  if (dest === 'script' || dest === 'style' || dest === 'image' || dest === 'video' || dest === 'audio' || dest === 'font') {
    return false;
  }
  const ext = extname(pathname);
  if (ext && ext !== '.html') return false;
  const accept = typeof headers.accept === 'string' ? headers.accept : '';
  return accept === '' || accept.includes('text/html') || accept.includes('*/*');
}

async function sendDevNotFound(
  server: ViteDevServer,
  req: { method?: string; originalUrl?: string; url?: string },
  res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (chunk?: string | Buffer) => void },
  transformUrl: string,
) {
  const raw = readFileSync(notFoundHtmlPath, 'utf-8');
  const html = await server.transformIndexHtml(transformUrl, raw, req.originalUrl);
  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(req.method === 'HEAD' ? undefined : html);
}

function x101RoutePlugin(): Plugin {
  let outDir = resolve(rootDir, 'dist');
  let isBuild = false;

  return {
    name: 'x101-routes',
    configResolved(config) {
      outDir = resolve(rootDir, config.build.outDir);
      isBuild = config.command === 'build';
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        const { pathname, search } = splitUrl(req.url);

        const page = matchFolderPage(rootDir, pathname);
        if (page) {
          if (page.folder === 'x101') {
            req.url = `/x101/index.html${search}`;
            return next();
          }
          // Static folder sites use relative "assets/..." paths, so redirect /<dir> -> /<dir>/
          if (!page.hasSlash) {
            res.statusCode = 302;
            res.setHeader('Location', `/${page.folder}/${search}`);
            res.end();
            return;
          }
          const html = readFileSync(page.indexPath);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(req.method === 'HEAD' ? undefined : html);
          return;
        }

        if (pathname === '/' || pathname === '/index.html' || pathname === '/404.html') {
          try {
            await sendDevNotFound(server, req, res, pathname === '/' ? '/index.html' : pathname);
            return;
          } catch (err) {
            return next(err);
          }
        }

        next();
      });

      return () => {
        server.middlewares.use(async (req, res, next) => {
          if (res.writableEnded) return next();
          if (req.method !== 'GET' && req.method !== 'HEAD') return next();
          const { pathname } = splitUrl(req.url);
          if (pathname === '/x101/index.html') return next();
          if (!wantsHtml(req.headers, pathname)) return next();

          try {
            await sendDevNotFound(server, req, res, '/404.html');
          } catch (err) {
            next(err);
          }
        });
      };
    },
    configurePreviewServer(server) {
      const sendPreviewNotFound = (
        req: { method?: string },
        res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (chunk?: string | Buffer) => void },
      ) => {
        const dist404 = resolve(outDir, '404.html');
        const distIndex = resolve(outDir, 'index.html');
        const file = existsSync(dist404) ? dist404 : distIndex;
        if (!existsSync(file)) return false;
        const html = readFileSync(file);
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(req.method === 'HEAD' ? undefined : html);
        return true;
      };

      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        const { pathname, search } = splitUrl(req.url);

        const page = matchFolderPage(outDir, pathname);
        if (page) {
          if (page.folder !== 'x101' && !page.hasSlash) {
            res.statusCode = 302;
            res.setHeader('Location', `/${page.folder}/${search}`);
            res.end();
            return;
          }
          req.url = `/${page.folder}/index.html${search}`;
          return next();
        }

        if (pathname === '/' || pathname === '/index.html' || pathname === '/404.html') {
          if (sendPreviewNotFound(req, res)) return;
        }

        next();
      });

      return () => {
        server.middlewares.use((req, res, next) => {
          if (res.writableEnded) return next();
          if (req.method !== 'GET' && req.method !== 'HEAD') return next();
          const { pathname } = splitUrl(req.url);
          if (!wantsHtml(req.headers, pathname)) return next();

          if (sendPreviewNotFound(req, res)) return;
          next();
        });
      };
    },
    closeBundle() {
      if (!isBuild) return;
      const distIndex = resolve(outDir, 'index.html');
      const dist404 = resolve(outDir, '404.html');
      if (existsSync(distIndex)) copyFileSync(distIndex, dist404);

      for (const dir of listStaticPageDirs()) {
        const src = resolve(rootDir, dir);
        const dst = resolve(outDir, dir);
        const skipDocs = resolve(src, 'docs');
        const skipServe = resolve(src, 'serve.js');
        cpSync(src, dst, {
          recursive: true,
          filter: (p) => p !== skipDocs && p !== skipServe,
        });
      }
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [x101RoutePlugin()],
  server: { port: 5173, host: 'localhost', open: false },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        notFound: notFoundHtmlPath,
        x101: x101HtmlPath,
      },
    },
  },
});
