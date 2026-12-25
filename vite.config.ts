import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { pathToFileURL } from 'url';
import dotenv from 'dotenv';
import { defineConfig, type Plugin } from 'vite';

dotenv.config({ path: path.resolve(__dirname, '.env') });

const LOCAL_API_HANDLERS: Record<string, string> = {
  '/api/admin-login': 'netlify/functions/admin-login.mjs',
  '/api/admin-password-reset': 'netlify/functions/admin-password-reset.mjs',
  '/api/admin-users': 'netlify/functions/admin-users.mjs',
  '/api/admin-db': 'netlify/functions/admin-db.mjs',
  '/api/send-contact-email': 'netlify/functions/send-contact-email.mjs',
};

function localFunctionsApiPlugin(): Plugin {
  return {
    name: 'local-functions-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/';
        const pathname = rawUrl.split('?')[0];
        const handlerRel = LOCAL_API_HANDLERS[pathname];
        if (!handlerRel) {
          return next();
        }

        try {
          const chunks: Buffer[] = [];
          await new Promise<void>((resolve, reject) => {
            req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
            req.on('end', () => resolve());
            req.on('error', reject);
          });

          const host = req.headers.host || 'localhost:3000';
          const fullUrl = `http://${host}${rawUrl}`;
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (Array.isArray(v)) {
              v.forEach((item) => headers.append(k, item));
            } else if (typeof v === 'string') {
              headers.set(k, v);
            }
          }

          const method = (req.method || 'GET').toUpperCase();
          const bodyBuf = chunks.length > 0 ? Buffer.concat(chunks) : undefined;
          const webReq = new Request(fullUrl, {
            method,
            headers,
            body: method === 'GET' || method === 'HEAD' ? undefined : bodyBuf,
          });

          const modUrl = pathToFileURL(path.resolve(__dirname, handlerRel)).href + `?t=${Date.now()}`;
          const mod = await import(modUrl);
          const handler = mod.default;
          const webRes: Response = await handler(webReq, {
            site: { url: `http://${host}` },
          });

          res.statusCode = webRes.status;
          webRes.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const outBuf = Buffer.from(await webRes.arrayBuffer());
          res.end(outBuf);
        } catch (err: any) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Erro interno no servidor local.' }));
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), localFunctionsApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
