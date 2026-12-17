import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const types = { '.mp3':'audio/mpeg', '.wasm':'application/wasm','.glb':'model/gltf-binary', '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.png':'image/png','.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.pdf':'application/pdf', '.txt':'text/plain' };
const server = http.createServer(async (req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep) || /(?:^|\/)\./.test(pathname) || pathname.startsWith('/inputs') || pathname.startsWith('/reference')) { res.writeHead(403).end('Forbidden'); return; }
    const info = await stat(file);
    if (!info.isFile()) throw new Error('Not a file');
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options':'nosniff' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end('Not found'); }
});
server.on('error', error => { console.error(`Preview server could not start: ${error.code}. You can open portfolio.html directly in your browser instead.`); process.exitCode=1; });
server.listen(Number(process.env.PORT || 5173), '127.0.0.1', () => console.log('Portfolio ready at http://localhost:' + server.address().port));
