import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', md: 'text/plain' };
const publicFile = /^\/(?:index\.html|main\.js|(?:style|paper)\.css|(?:engine|eyes|ui|animals)\/[\w-]+\.js|copy\/[\w-]+\.md)$/;

export function gameServer(store) {
  return createServer(async (req, res) => {
    function finish(status, body, type = 'text/plain') {
      res.writeHead(status, {
        'Content-Type': type + '; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store'
      });
      res.end(body);
    }
    try {
      const path = req.url.split('?')[0].replace(/^\/$/, '/index.html');
      if (path === '/api/events' && req.method === 'POST') {
        if (req.headers['sec-fetch-site'] === 'cross-site') return finish(403);
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') return finish(415);
        let size = 0;
        const chunks = [];
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 2048) return finish(413);
          chunks.push(chunk);
        }
        let event;
        try { event = JSON.parse(Buffer.concat(chunks).toString()); }
        catch { return finish(400); }
        return finish(store.record(event) ? 204 : 400);
      }
      if (req.method !== 'GET' || !publicFile.test(path)) return finish(404);
      let text = await readFile(new URL('..' + path, import.meta.url), 'utf8');
      if (path === '/index.html') {
        text = text.replace('<body>', '<body data-collection>').replace('</body>',
          '<footer class="wrap"><p>We collect anonymous game results and exit survey totals. No names or player IDs are saved.</p></footer></body>');
      }
      finish(200, text, types[path.split('.').at(-1)]);
    } catch (error) {
      if (error.code !== 'ENOENT') console.error(error.code ?? 'Request failed');
      finish(error.code === 'ENOENT' ? 404 : 500);
    }
  });
}
