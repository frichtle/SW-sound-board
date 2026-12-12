import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MYINSTANTS_ORIGIN = 'https://www.myinstants.com';
const ALLOWED_MEDIA_PATH_RE = /^\/media\/sounds\/[A-Za-z0-9._-]+\.(mp3|wav|ogg)$/i;
const MAX_AUDIO_BYTES = 6 * 1024 * 1024; // 6 MB cap per clip
const MAX_CACHE_ENTRIES = 48;

interface CachedAudio {
  buffer: Buffer;
  contentType: string;
}

const audioCache = new Map<string, CachedAudio>();

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

interface MyInstantsItem {
  title: string;
  mediaPath: string;
}

function parseMyInstantsHtml(html: string): MyInstantsItem[] {
  const results: MyInstantsItem[] = [];
  const seen = new Set<string>();

  // Match each sound card block containing play('/media/sounds/...') and its link title
  const cardRe =
    /play\('(\/media\/sounds\/[A-Za-z0-9._-]+\.(?:mp3|wav|ogg))'[\s\S]{0,600}?class="instant-link[^"]*"[^>]*>([^<]{1,120})</gi;

  let match: RegExpExecArray | null;
  while ((match = cardRe.exec(html)) !== null) {
    const mediaPath = match[1];
    const rawTitle = match[2];
    if (!ALLOWED_MEDIA_PATH_RE.test(mediaPath)) continue;
    if (seen.has(mediaPath)) continue;
    seen.add(mediaPath);

    const title = decodeHtmlEntities(rawTitle);
    if (!title) continue;

    results.push({ title, mediaPath });
    if (results.length >= 40) break;
  }

  return results;
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; GalacticSoundboard/1.0)',
        Accept: '*/*',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Search MyInstants Star Wars / sound catalog safely via hardcoded origin
  app.get('/api/myinstants/search', async (req, res) => {
    try {
      const rawQuery = typeof req.query.q === 'string' ? req.query.q : 'star wars';
      const cleaned = rawQuery.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80) || 'star wars';
      const searchUrl = `${MYINSTANTS_ORIGIN}/de/search/?name=${encodeURIComponent(cleaned)}`;

      const upstream = await fetchWithTimeout(searchUrl, 8000);
      if (!upstream.ok || !upstream.url.startsWith(MYINSTANTS_ORIGIN)) {
        res.status(502).json({ error: 'Unable to reach MyInstants right now.' });
        return;
      }

      const html = await upstream.text();
      const items = parseMyInstantsHtml(html);

      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json({ query: cleaned, items });
    } catch (err) {
      console.error('MyInstants search error:', err);
      res.status(502).json({ error: 'Could not load sounds from MyInstants.' });
    }
  });

  // Stream verified MP3 audio files strictly from www.myinstants.com/media/sounds/...
  app.get('/api/myinstants/audio', async (req, res) => {
    try {
      const mediaPath = typeof req.query.path === 'string' ? req.query.path.trim() : '';
      if (!ALLOWED_MEDIA_PATH_RE.test(mediaPath) || mediaPath.includes('..')) {
        res.status(400).json({ error: 'Invalid sound path.' });
        return;
      }

      const cached = audioCache.get(mediaPath);
      if (cached) {
        res.setHeader('Content-Type', cached.contentType);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(cached.buffer);
        return;
      }

      const upstreamUrl = `${MYINSTANTS_ORIGIN}${mediaPath}`;
      const upstream = await fetchWithTimeout(upstreamUrl, 9000);
      if (!upstream.ok || !upstream.url.startsWith(MYINSTANTS_ORIGIN)) {
        res.status(404).json({ error: 'Sound file not found.' });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      if (
        !contentType.toLowerCase().startsWith('audio/') &&
        !contentType.toLowerCase().startsWith('application/octet-stream')
      ) {
        res.status(415).json({ error: 'Unsupported media type.' });
        return;
      }

      const contentLengthHeader = upstream.headers.get('content-length');
      if (contentLengthHeader && Number(contentLengthHeader) > MAX_AUDIO_BYTES) {
        res.status(413).json({ error: 'Sound file is too large.' });
        return;
      }

      const arrayBuf = await upstream.arrayBuffer();
      if (arrayBuf.byteLength > MAX_AUDIO_BYTES) {
        res.status(413).json({ error: 'Sound file is too large.' });
        return;
      }

      const buffer = Buffer.from(arrayBuf);
      if (audioCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = audioCache.keys().next().value;
        if (oldestKey) audioCache.delete(oldestKey);
      }
      audioCache.set(mediaPath, { buffer, contentType });

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buffer);
    } catch (err) {
      console.error('MyInstants audio proxy error:', err);
      res.status(502).json({ error: 'Failed to load audio clip.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Galactic Soundboard server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
