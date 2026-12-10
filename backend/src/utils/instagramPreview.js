import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

const MAX_REMOTE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const FETCH_TIMEOUT_MS = 9000;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
};

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

/**
 * Validasi & ekstrak shortcode dari URL postingan Instagram (/p/..., /reel/..., /tv/...).
 */
export function parseInstagramPostUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (host !== 'instagram.com' && host !== 'instagr.am') {
    return null;
  }

  const match = parsed.pathname.match(/\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
  if (!match) return null;

  const type = match[1].toLowerCase() === 'reels' ? 'reel' : match[1].toLowerCase();
  const shortcode = match[2];
  return {
    type,
    shortcode,
    canonicalUrl: `https://www.instagram.com/${type}/${shortcode}/`,
    embedUrl: `https://www.instagram.com/${type}/${shortcode}/embed/captioned/`,
  };
}

function extractMetaContent(html, propertyName) {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${propertyName}["'][^>]+content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${propertyName}["']`,
    'i'
  );
  const match = html.match(regex);
  return match ? decodeHtmlEntities(match[1] || match[2] || '').trim() : '';
}

function extractFromEmbedHtml(html) {
  let imageUrl = '';
  let caption = '';

  // 1. Cari <img class="EmbeddedMediaImage" ... src="...">
  const embedImgMatch =
    html.match(/<img[^>]*class=["'][^"']*EmbeddedMediaImage[^"']*["'][^>]*src=["']([^"']+)["']/i) ||
    html.match(/<img[^>]*src=["']([^"']+)["'][^>]*class=["'][^"']*EmbeddedMediaImage[^"']*["']/i);
  if (embedImgMatch?.[1]) {
    imageUrl = decodeHtmlEntities(embedImgMatch[1]);
  }

  // 2. Fallback: cari og:image atau display_url di JSON tersemat
  if (!imageUrl) {
    imageUrl = extractMetaContent(html, 'og:image');
  }
  if (!imageUrl) {
    const jsonImgMatch = html.match(/"display_url"\s*:\s*"([^"]+)"/);
    if (jsonImgMatch?.[1]) {
      imageUrl = jsonImgMatch[1]
        .replace(/\\u0026/g, '&')
        .replace(/\\\//g, '/');
    }
  }

  // 3. Ekstrak caption dari blok <div class="Caption">
  const captionBlockMatch = html.match(
    /<div[^>]*class=["'][^"']*Caption[^"']*["'][^>]*>([\s\S]*?)<\/div>/i
  );
  if (captionBlockMatch?.[1]) {
    const cleaned = decodeHtmlEntities(
      captionBlockMatch[1]
        .replace(/<a[^>]*class=["'][^"']*CaptionUsername[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, '')
        .replace(/<div[^>]*class=["'][^"']*CaptionComments[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, '')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    );
    if (cleaned) caption = cleaned;
  }

  // 4. Fallback caption dari og:description / og:title
  if (!caption) {
    const ogDesc = extractMetaContent(html, 'og:description');
    if (ogDesc) {
      // Format umum og:description Instagram: `123 likes, 4 comments - mpmkmunand on ...: "Caption di sini"`
      const quoted = ogDesc.match(/:\s*["“]([\s\S]+?)["”]\.?\s*$/);
      caption = quoted ? quoted[1].trim() : ogDesc;
    }
  }

  // Rapikan & batasi panjang caption agar pas di kartu 2x2
  if (caption.length > 220) {
    caption = `${caption.slice(0, 217).trim()}...`;
  }

  return { imageUrl, caption };
}

async function fetchTextWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: BROWSER_HEADERS,
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

async function downloadImageLocally(imageUrl) {
  if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(imageUrl, {
      headers: {
        'User-Agent': BROWSER_HEADERS['User-Agent'],
        Accept: 'image/avif,image/webp,image/jpeg,image/png,*/*',
        Referer: 'https://www.instagram.com/',
      },
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!res.ok) return '';
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    let ext = '.jpg';
    if (contentType.includes('png')) ext = '.png';
    else if (contentType.includes('webp')) ext = '.webp';
    else if (!contentType.includes('jpeg') && !contentType.includes('jpg')) {
      return '';
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length === 0 || buffer.length > MAX_REMOTE_IMAGE_BYTES) {
      return '';
    }

    await fs.mkdir(UPLOADS_ROOT, { recursive: true });
    const filename = `ig-link-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const fullPath = path.join(UPLOADS_ROOT, filename);
    await fs.writeFile(fullPath, buffer);

    return `/uploads/${filename}`;
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ambil data thumbnail (di-cache lokal di /uploads/) & caption dari link postingan Instagram.
 */
export async function fetchInstagramPostPreview(rawUrl) {
  const parsed = parseInstagramPostUrl(rawUrl);
  if (!parsed) {
    return {
      ok: false,
      error:
        'Link Instagram tidak valid. Gunakan format https://www.instagram.com/p/... atau /reel/...',
    };
  }

  let imageUrl = '';
  let caption = '';

  // Percobaan 1: halaman embed/captioned (paling sering membuka thumbnail & caption tanpa login)
  const embedHtml = await fetchTextWithTimeout(parsed.embedUrl);
  if (embedHtml) {
    const extracted = extractFromEmbedHtml(embedHtml);
    imageUrl = extracted.imageUrl;
    caption = extracted.caption;
  }

  // Percobaan 2: halaman postingan langsung (untuk og:image / og:description)
  if (!imageUrl || !caption) {
    const directHtml = await fetchTextWithTimeout(parsed.canonicalUrl);
    if (directHtml) {
      const extracted = extractFromEmbedHtml(directHtml);
      if (!imageUrl) imageUrl = extracted.imageUrl;
      if (!caption) caption = extracted.caption;
    }
  }

  let localPhotoUrl = '';
  if (imageUrl) {
    localPhotoUrl = await downloadImageLocally(imageUrl);
  }

  return {
    ok: true,
    post_url: parsed.canonicalUrl,
    shortcode: parsed.shortcode,
    foto_url: localPhotoUrl,
    caption,
    fetched: Boolean(localPhotoUrl || caption),
  };
}
