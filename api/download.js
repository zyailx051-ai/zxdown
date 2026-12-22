const abs = u => { try { return u ? new URL(u, 'https://www.tikwm.com').href : u; } catch (e) { return u; } };

export default async function handler(req, res) {
  const url = req.query.url;
  if (!url) return res.status(400).json({ ok: false, error: 'Link kosong.' });
  let parsed;
  try { parsed = new URL(url); } catch (e) { return res.status(400).json({ ok: false, error: 'Link-nya nggak valid bre.' }); }
  if (!/^https?:$/.test(parsed.protocol)) return res.status(400).json({ ok: false, error: 'Link harus diawali http:// atau https://' });
  try {
    if (/(^|\.)tiktok\.com$/i.test(parsed.hostname) || /(^|\.)vt\.tiktok\.com$/i.test(parsed.hostname)) {
      const r = await fetch('https://www.tikwm.com/api/?url=' + encodeURIComponent(url) + '&hd=1',
        { signal: AbortSignal.timeout(20000) });
      const d = await r.json();
      if (!d || d.code !== 0 || !d.data) throw new Error('Video TikTok ini nggak ketemu. Pastikan link-nya publik dan benar.');
      const v = d.data;
      return res.json({ ok: true, title: v.title, author: v.author ? '@' + v.author.unique_id : '',
        cover: abs(v.cover), video: abs(v.play), hd: abs(v.hdplay || v.play), audio: abs(v.music) });
    }
    // Platform lain: mesin downloader umum (cobalt).
    // Catatan jujur: instance publik cobalt pakai proteksi bot dan bisa menolak
    // request dari web lain; kalau ditolak, error-nya dibalas apa adanya di bawah.
    const r = await fetch('https://api.cobalt.tools/', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ url, videoQuality: '1080', filenameStyle: 'basic' }),
      signal: AbortSignal.timeout(25000)
    });
    const d = await r.json().catch(() => null);
    if (d && (d.url || d.audio)) return res.json({ ok: true, title: 'Hasil download', video: d.url, hd: d.url, audio: d.audio });
    if (d && Array.isArray(d.picker) && d.picker.length)
      return res.json({ ok: true, title: 'Hasil download', cover: d.picker[0].thumb, video: d.picker[0].url, hd: d.picker[0].url, audio: d.audio });
    if (d && d.status === 'error')
      throw new Error('Platform ini lagi nggak bisa diproses dari web ini (mesin download umumnya menolak / butuh izin). TikTok tetap jalan. Coba link TikTok, atau platform lain nanti.');
    throw new Error('Platform atau link ini belum bisa diproses. Coba link publik lain, atau link TikTok.');
  } catch (e) {
    return res.status(502).json({ ok: false, error: e.message || 'Gagal memproses link.' });
  }
}
