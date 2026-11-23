#!/usr/bin/env node
// Local CORS proxy: browser -> localhost:4318 -> OmniRoute node (avoids PNA/CORS issues)
import http from 'node:http';

const PORT = Number(process.env.PROXY_PORT || 4318);
const TARGET = (process.env.PROXY_TARGET || 'http://192.168.0.15:20128').replace(/\/$/, '');

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '*';
  const cors = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] || 'content-type, authorization, x-api-key',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors);
    res.end();
    return;
  }

  try {
    const url = TARGET + (req.url || '/');
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const headers = { ...req.headers };
    delete headers.host;
    delete headers.origin;
    delete headers.referer;
    delete headers['content-length'];
    headers['content-length'] = String(body.length);

    const upstream = await fetch(url, {
      method: req.method,
      headers,
      body: ['GET','HEAD'].includes(req.method || 'GET') ? undefined : body,
    });
    const respBody = Buffer.from(await upstream.arrayBuffer());
    const outHeaders = { ...cors };
    upstream.headers.forEach((v, k) => {
      const lk = k.toLowerCase();
      if (['content-encoding','transfer-encoding','content-length','connection','access-control-allow-origin'].includes(lk)) return;
      outHeaders[k] = v;
    });
    outHeaders['content-length'] = String(respBody.length);
    res.writeHead(upstream.status, outHeaders);
    res.end(respBody);
  } catch (e) {
    res.writeHead(502, { ...cors, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: String(e && e.message || e), target: TARGET } }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`local-omniroute-proxy listening on http://127.0.0.1:${PORT} -> ${TARGET}`);
});
