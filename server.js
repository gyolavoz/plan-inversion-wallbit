// Servidor local (lecturas + orden de compra confirmada) para el Planificador DCA Wallbit.
// Uso: WALLBIT_API_KEY=tu_key node server.js   y abre http://localhost:3000
// La API key queda en tu máquina: nunca se envía al navegador.
const http = require("http"), fs = require("fs"), path = require("path");
const KEY = process.env.WALLBIT_API_KEY, BASE = "https://api.wallbit.io/api/public/v1", PORT = process.env.PORT || 3000;
if (!KEY) { console.error("Falta WALLBIT_API_KEY"); process.exit(1); }
async function wb(p) {
  const r = await fetch(BASE + p, { headers: { "X-API-Key": KEY, Accept: "application/json" } });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t }; }
  if (!r.ok) throw Object.assign(new Error("Wallbit " + r.status + " en " + p), { status: r.status, body: j });
  return j;
}
const asset = s => wb("/assets/" + encodeURIComponent(s)).then(j => j.data).catch(e => ({ symbol: s, error: e.message }));
const send = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(obj)); };
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  try {
    if (req.method === "POST" && u.pathname === "/api/trade") {
      let b = ""; for await (const ch of req) b += ch;
      const o = JSON.parse(b || "{}"), amt = +o.amount;
      if (o.confirm !== true) return send(res, 400, { error: "Falta confirmación" });
      if (!/^[A-Z.\-]{1,10}$/.test(o.symbol || "") || !(amt >= 1 && amt <= 10000)) return send(res, 400, { error: "Símbolo o monto inválido (1 a 10000 USD)" });
      const r = await fetch(BASE + "/trades", { method: "POST", headers: { "X-API-Key": KEY, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ symbol: o.symbol, direction: "BUY", currency: "USD", order_type: "MARKET", amount: amt }) });
      const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { raw: t }; }
      console.log("Orden", o.symbol, amt, "->", r.status);
      return send(res, r.status, r.ok ? j : { error: (j && (j.message || j.error)) || "Wallbit " + r.status, body: j });
    }
    if (req.method !== "GET") return send(res, 405, { error: "Solo lectura" });
    if (u.pathname === "/api/history") {
      const s = (u.searchParams.get("symbol") || "").replace(".", "-"), rg = ["1y", "3y", "5y", "10y"].includes(u.searchParams.get("range")) ? u.searchParams.get("range") : "5y";
      let pts = null, src = "Yahoo Finance";
      try {
        const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=${rg}&interval=1wk`, { headers: { "User-Agent": "Mozilla/5.0" } });
        if (!r.ok) throw new Error("Yahoo " + r.status);
        const d = (await r.json()).chart.result[0], q = d.indicators.quote[0];
        pts = d.timestamp.map((t, i) => [t * 1000, (d.indicators.adjclose && d.indicators.adjclose[0].adjclose[i]) || q.close[i]]).filter(x => x[1] != null);
      } catch (e) {
        // Respaldo: Stooq (CSV semanal)
        console.error("Historial Yahoo falló para", s, e.message, "- probando Stooq");
        const r = await fetch(`https://stooq.com/q/d/l/?s=${encodeURIComponent(s.toLowerCase())}.us&i=w`, { headers: { "User-Agent": "Mozilla/5.0" } });
        const txt = r.ok ? await r.text() : "", from = Date.now() - parseInt(rg) * 365.25 * 864e5;
        pts = txt.split("\n").slice(1).map(l => l.split(",")).filter(c => c.length > 4 && !isNaN(+c[4])).map(c => [Date.parse(c[0]), +c[4]]).filter(p => p[0] >= from);
        src = "Stooq";
      }
      if (!pts || pts.length < 5) return send(res, 502, { error: "Sin historial para " + s });
      return send(res, 200, { symbol: s, source: src, pts });
    }
    if (u.pathname === "/api/summary") {
      const [chk, stk, tx] = await Promise.all([wb("/balance/checking"), wb("/balance/stocks"), wb("/transactions?limit=10").catch(e => ({ error: e.message }))]);
      const held = (stk.data || []).filter(h => h.symbol !== "USD");
      const info = await Promise.all(held.map(h => asset(h.symbol)));
      return send(res, 200, { checking: chk.data || [], stocks: stk.data || [], assets: info, transactions: tx.data || tx });
    }
    if (u.pathname === "/api/search") {
      const q = (u.searchParams.get("q") || "").slice(0, 40);
      const j = await wb("/assets?search=" + encodeURIComponent(q) + "&limit=8");
      return send(res, 200, { data: (j.data || []).map(x => ({ symbol: x.symbol, name: x.name, price: x.price, asset_type: x.asset_type })) });
    }
    if (u.pathname === "/api/deposit") {
      return send(res, 200, await wb("/account-details?country=US&currency=USD"));
    }
    if (u.pathname === "/api/assets") {
      const syms = (u.searchParams.get("symbols") || "").split(",").filter(Boolean).slice(0, 30);
      return send(res, 200, { data: await Promise.all(syms.map(asset)) });
    }
    if (u.pathname === "/" || u.pathname === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return fs.createReadStream(path.join(__dirname, "index.html")).pipe(res);
    }
    send(res, 404, { error: "No encontrado" });
  } catch (e) { console.error(e.message, e.body || ""); send(res, e.status || 500, { error: e.message }); }
}).listen(PORT, () => console.log("Planificador en http://localhost:" + PORT));
