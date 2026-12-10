const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8099;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const SAVE_DIR = path.join(ROOT, '.tools');

const server = http.createServer((req, res) => {
  // 本机保存端点：仅接受来自 127.0.0.1 页面的二进制写入，落盘目录固定为 .tools。
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }
  if (req.method === 'POST' && req.url.startsWith('/__save/')) {
    const name = path.basename(decodeURIComponent(req.url.slice('/__save/'.length)));
    if (!/^[\w.-]+$/.test(name)) { res.writeHead(400); res.end('bad name'); return; }
    fs.mkdirSync(SAVE_DIR, { recursive: true });
    const out = fs.createWriteStream(path.join(SAVE_DIR, name));
    let size = 0;
    req.on('data', chunk => { size += chunk.length; });
    req.pipe(out);
    out.on('finish', () => {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ saved: name, size }));
    });
    req.on('error', () => { res.writeHead(500); res.end('error'); });
    return;
  }

  let reqPath = decodeURI(req.url.split('?')[0]);
  if (reqPath === '/') reqPath = '/index.html';

  const filePath = path.join(ROOT, reqPath);
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Server listening on http://127.0.0.1:${PORT}`);
});
