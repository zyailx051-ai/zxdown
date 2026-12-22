// Bypass link pendek: ikuti redirect + gali link tujuan yang disembunyikan di halaman iklan.
// Domain yang dikenali (termasuk subdomain-nya, mis. xxx.sfl.gl):
const KNOWN = [
  'sfl.gl','safelinku.com','safelinku.net','sfe.ad','safelinkearn.com','move2link.co','arahlink.com','vuotlink.com',
  'exe.io','ouo.io','ouo.press','adf.ly','shorte.st','sh.st','bc.vc','j.gs','q.gs','za.gl','adyou.me','oke.io',
  'linkshrink.net','urlcash.net','uskip.me','spaste.com','short.am','gestyy.com','viid.me','festyy.com','ceesty.com',
  'clk.sh','fc.lc','shrinkme.io','shrinkme.click','gplinks.co','gplinks.in','linkvertise.com','direct-link.net',
  'lootlinks.co','lootlabs.io','aylink.co','ay.live','boost.ink','mboost.me','bst.gg','cpmlink.co','cpmlink.pro',
  'earnlinks.in','shortxlinks.in','shortxlinks.com','srnky.com','clksz.com','oii.la','tpi.li','shrinkearn.com',
  'bit.ly','tinyurl.com','cutt.ly','rb.gy','s.id','ilang.in','intip.in','shorturl.at','t.ly','is.gd','v.gd','rebrand.ly'
];
const isKnown = host => KNOWN.some(d => host === d || host.endsWith('.' + d));
// Jangan pernah fetch alamat lokal/privat dari server (anti SSRF).
const isPrivateHost = host => {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) { const a = +m[1], b = +m[2];
    return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 169 && b === 254) || a >= 224; }
  return h === '::1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd');
};

function tryDecode(s) {
  try {
    const t = decodeURIComponent(s);
    if (/^https?:\/\//i.test(t)) return t;
    const b = Buffer.from(t.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    if (/^https?:\/\//i.test(b)) return b;
  } catch (e) {}
  return null;
}
function extract(html, base) {
  const pats = [
    /http-equiv=["']refresh["'][^>]*url=([^"'>\s]+)/i,
    /location\.(?:href|replace)\s*=?\s*\(?\s*["'](https?:[^"']+)["']/i,
    /(?:data-url|data-href|data-target|data-destination)=["'](https?:[^"']+)["']/i,
    /<a[^>]+(?:id|class)=["'][^"']*(?:get-link|getlink|skip|continue|download|btn)[^"']*["'][^>]*href=["'](https?:[^"']+)["']/i,
    /<a[^>]+href=["'](https?:[^"']+)["'][^>]*(?:id|class)=["'][^"']*(?:get-link|getlink|skip|continue|download|btn)/i,
    /["'](?:url|link|destination|target|redirect)["']\s*:\s*["'](https?:[^"']+)["']/i,
    /window\.open\(\s*["'](https?:[^"']+)["']/i
  ];
  for (const p of pats) {
    const m = html.match(p);
    if (m) { try { return new URL(m[1].replace(/&amp;/g, '&').replace(/\\\//g, '/'), base).href; } catch (e) {} }
  }
  // parameter ?url= / ?r= / ?to= yang isinya link asli atau base64
  try {
    const u = new URL(base);
    for (const k of ['url','r','to','target','destination','redirect','u','link']) {
      const v = u.searchParams.get(k);
      if (v) { const d = tryDecode(v); if (d && d !== base) return d; }
    }
  } catch (e) {}
  return null;
}

export default async function handler(req, res) {
  let url = req.query.url;
  if (!url) return res.status(400).json({ ok: false, error: 'Link kosong.' });
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  const chain = [url];
  try {
    for (let i = 0; i < 15; i++) {
      const u = new URL(url);
      if (!/^https?:$/.test(u.protocol) || isPrivateHost(u.hostname))
        throw new Error('Link itu nggak boleh dibuka dari sini bre.');
      const host = u.hostname;
      const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', Referer: 'https://www.google.com/' } });
      const loc = r.headers.get('location');
      if (loc && r.status >= 300 && r.status < 400) {
        const next = new URL(loc, url).href;
        if (next === url) break;
        url = next; chain.push(url); continue;
      }
      const html = (await r.text()).slice(0, 1000000);
      const next = extract(html, url);
      if (next && next !== url && !chain.includes(next)) { url = next; chain.push(url); continue; }
      if (/captcha|verify you are human|turnstile|hcaptcha|recaptcha/i.test(html))
        throw new Error('Link ' + host + ' pakai captcha dari servernya, nggak bisa dilewati otomatis. Buka sekali manual, atau minta link langsungnya.');
      if (isKnown(host) && chain.length === 1)
        throw new Error('Link ' + host + ' ini lagi nggak bisa dibuka sampai akhir dari server, mungkin timer atau tugas wajib. Coba lagi nanti, atau kirim contoh link-nya ke pembuat web biar ditambahin polanya.');
      return res.json({ ok: true, final: url, chain, known: isKnown(new URL(chain[0]).hostname) });
    }
    return res.json({ ok: true, final: url, chain });
  } catch (e) {
    return res.status(502).json({ ok: false, error: e.message || 'Link nggak bisa dibuka.' });
  }
}
