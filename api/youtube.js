const CHANNEL_ID = 'UC9vVHpymOE0ts84hXWZMWTQ';

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseYouTubeEntries(xml) {
  const entries = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = entryRegex.exec(xml)) !== null && entries.length < 6) {
    const block = match[1];
    const idMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    if (!idMatch) continue;
    const id = idMatch[1].trim();
    const rawTitle = decodeXmlEntities(titleMatch ? titleMatch[1].trim() : 'DJ DYME Video Mix');
    const parts = rawTitle.split('|').map(p => p.trim()).filter(Boolean);
    const title = parts[0] || rawTitle;
    const rawDesc = (parts[1] && !/^dj\s*dyme$/i.test(parts[1])) ? parts[1] : 'DJ DYME Official Video Mix';
    const desc = rawDesc.replace(/[,;\s]+$/, '').trim() || 'DJ DYME Official Video Mix';
    entries.push({ id, title, desc, duration: 'HD MIX' });
  }
  return entries;
}

module.exports = async function handler(req, res) {
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const upstream = await fetch(feedUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DJDymeSite/1.0)' },
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
      return res.status(200).json({ ok: false, items: [] });
    }

    const xml = await upstream.text();
    const items = parseYouTubeEntries(xml);
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ ok: items.length > 0, items });
  } catch (err) {
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
    return res.status(200).json({ ok: false, items: [] });
  }
}
