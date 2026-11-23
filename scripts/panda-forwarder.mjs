// Minimal HTTP forwarder: 127.0.0.1:8765 -> 127.0.0.1:48710 (Panda Router)
import http from 'node:http';

const FROM = Number(process.env.FROM_PORT || 8765);
const TO = Number(process.env.TO_PORT || 48710);
const TARGET_HOST = '127.0.0.1';

const server = http.createServer((req, res) => {
  const opts = {
    hostname: TARGET_HOST,
    port: TO,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: TARGET_HOST + ':' + TO },
  };
  const proxy = http.request(opts, (pres) => {
    res.writeHead(pres.statusCode, pres.headers);
    pres.pipe(res);
  });
  proxy.on('error', (e) => { if (!res.headersSent) res.writeHead(502); res.end('upstream error: ' + e.message); });
  req.pipe(proxy);
});
server.listen(FROM, '127.0.0.1', () => console.log('forwarder ' + FROM + ' -> ' + TO));
server.on('error', (e) => { console.error('forwarder error:', e); process.exit(1); });
