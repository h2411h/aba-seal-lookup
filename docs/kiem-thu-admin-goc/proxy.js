// Proxy nhỏ: giả lập đường dẫn Supabase (/rest/v1/...) -> PostgREST thật ở :3000, thêm CORS.
const http = require('http');
http.createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': req.headers.origin || '*', 'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] || '*',
                 'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'Access-Control-Expose-Headers': 'Content-Range,Content-Profile,Preference-Applied', 'Access-Control-Max-Age': '600' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (!req.url.startsWith('/rest/v1/')) { res.writeHead(404, { ...cors, 'content-type': 'application/json' }); return res.end('{"msg":"không có (proxy thử nghiệm)"}'); }
  const p = http.request({ host: '127.0.0.1', port: 3000, path: req.url.replace('/rest/v1', ''), method: req.method, headers: { ...req.headers, host: '127.0.0.1:3000' } }, r => {
    const h = {}; for (const [k, v] of Object.entries(r.headers)) if (!k.toLowerCase().startsWith('access-control-')) h[k] = v;
    res.writeHead(r.statusCode, { ...h, ...cors }); r.pipe(res);
  });
  p.on('error', e => { res.writeHead(502, cors); res.end(String(e)); });
  req.pipe(p);
}).listen(54321, '127.0.0.1', () => console.log('proxy :54321'));
