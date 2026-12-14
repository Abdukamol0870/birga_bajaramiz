// Oddiy statik server: index.html va assets/ papkasini beradi.
// Render (yoki boshqa server) PORT o'zgaruvchisini o'zi beradi.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

function send(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Server xatosi');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}

http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split('?')[0]);
  } catch (e) {
    res.writeHead(400);
    return res.end();
  }
  const file = path.normalize(path.join(ROOT, urlPath));

  // Loyiha papkasidan tashqariga chiqishni taqiqlash
  if (!file.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end();
  }

  fs.stat(file, (err, st) => {
    if (!err && st.isFile()) return send(res, file);
    // Topilmagan yo'llar uchun bosh sahifa
    send(res, path.join(ROOT, 'index.html'));
  });
}).listen(PORT, () => {
  console.log('Server ishga tushdi: http://localhost:' + PORT);
});
