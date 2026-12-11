import 'dotenv/config';
import http from 'node:http';
import { createApp } from './src/server/app.ts';

async function startServer() {
  const app = createApp();
  const httpServer = http.createServer(app);

  if (process.env['NODE_ENV'] !== 'production') {
    const hmrDisabled = process.env['DISABLE_HMR'] === 'true';
    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(
          `const sheets = new Map();
export function updateStyle(id, content) {
  let style = sheets.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheets.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheets.get(id);
  if (style) {
    style.remove();
    sheets.delete(id);
  }
}
export function createHotContext() {
  return { accept(){}, dispose(){}, prune(){}, invalidate(){}, on(){}, off(){}, send(){}, data: {} };
}
export function injectQuery(url) { return url; }
`,
        );
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env['PORT'] || 3000);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ONE MORE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
