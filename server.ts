import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const IMAGES_DIR = path.join(UPLOADS_DIR, 'images');
const FILES_DIR = path.join(UPLOADS_DIR, 'files');

fs.mkdirSync(IMAGES_DIR, { recursive: true });
fs.mkdirSync(FILES_DIR, { recursive: true });

const ALLOWED_IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

const imageUploadSchema = z.object({
  filename: z.string().min(1).max(200),
  mimeType: z.string().min(1).max(100),
  base64Data: z.string().min(1),
});

const fileUploadSchema = z.object({
  filename: z.string().min(1).max(200),
  mimeType: z.string().max(100).optional(),
  base64Data: z.string().min(1),
});

function sanitizeDownloadFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.length > 0 ? base.slice(0, 120) : 'download.bin';
}

function formatBytesServer(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function stripDataUrlPrefix(input: string): string {
  const commaIdx = input.indexOf(',');
  if (input.startsWith('data:') && commaIdx !== -1) {
    return input.slice(commaIdx + 1);
  }
  return input;
}

const DEMO_PACKAGES: Record<
  string,
  { title: string; version: string; format: string; size: string; filename: string; notes: string }
> = {
  'king-of-fighters': {
    title: 'King of Fighters',
    version: '1.4.0',
    format: 'TXT',
    size: '2.2 KB',
    filename: 'King-of-Fighters-v1.4.0-Game-Package.txt',
    notes: 'King of Fighters arcade fighting game starter manifest. Replace this download link from the Admin Panel with your hosted game file URL or direct upload.',
  },
  'pulse-runner': {
    title: 'Pulse Runner',
    version: '1.7.3',
    format: 'TXT',
    size: '1.9 KB',
    filename: 'Pulse-Runner-v1.7.3-Android-Package.txt',
    notes: 'Pulse Runner Android parkour action game starter package info and controller mapping.',
  },
  'prism-mod-manager': {
    title: 'Prism Mod Manager',
    version: '2.6.0',
    format: 'JSON',
    size: '2.8 KB',
    filename: 'Prism-Mod-Manager-v2.6.0-Presets.json',
    notes: 'Shader preset manifest and safe profile configuration for PC game modding.',
  },
  'orbital-drift': {
    title: 'Orbital Drift',
    version: '1.4.2',
    format: 'TXT',
    size: '2.4 KB',
    filename: 'Orbital-Drift-v1.4.2-Launcher-Package.txt',
    notes: 'Sci-fi orbital exploration starter manifest with verification checksum and launch checklist.',
  },
  'apex-rally': {
    title: 'Apex Rally',
    version: '2.1.0',
    format: 'TXT',
    size: '2.1 KB',
    filename: 'Apex-Rally-v2.1.0-Package-Info.txt',
    notes: 'Alpine mountain rally simulation package descriptor and controller profile notes.',
  },
  'iron-citadel': {
    title: 'Iron Citadel',
    version: '1.8.5',
    format: 'TXT',
    size: '2.3 KB',
    filename: 'Iron-Citadel-v1.8.5-Release-Notes.txt',
    notes: 'Turn-based tactical citadel strategy release manifest and map pack summary.',
  },
  tidebound: {
    title: 'Tidebound',
    version: '1.1.0',
    format: 'TXT',
    size: '1.9 KB',
    filename: 'Tidebound-v1.1.0-Indie-Build-Info.txt',
    notes: 'Coastal lighthouse adventure indie build package info and audio setup notes.',
  },
  'nova-studio-toolkit': {
    title: 'Nova Studio Toolkit',
    version: '3.0.1',
    format: 'JSON',
    size: '3.2 KB',
    filename: 'Nova-Studio-Toolkit-v3.0.1-Preset.json',
    notes: 'Audio mastering & color grading workspace presets configuration bundle.',
  },
  'coresdk-essentials': {
    title: 'CoreSDK Essentials',
    version: '4.2.0',
    format: 'JSON',
    size: '3.0 KB',
    filename: 'CoreSDK-Essentials-v4.2.0-Manifest.json',
    notes: 'Cross-platform CLI utilities and modular archive manifest specification.',
  },
  'cloudnote-desktop': {
    title: 'CloudNote Desktop',
    version: '2.4.0',
    format: 'TXT',
    size: '1.8 KB',
    filename: 'CloudNote-Desktop-v2.4.0-Guide.txt',
    notes: 'Lightweight offline markdown notebook desktop installer reference.',
  },
  'field-manual-algorithms': {
    title: 'Algorithm Field Manual',
    version: '1.0.3',
    format: 'TXT',
    size: '2.6 KB',
    filename: 'Algorithm-Field-Manual-v1.0.3-Summary.txt',
    notes: 'Compact reference notes covering search ranking, time-decay trending, and Jaccard recommendations.',
  },
};

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '24mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'playvault' });
  });

  // Upload cover image and return stable relative URL
  app.post('/api/upload-image', (req: Request, res: Response) => {
    const parsed = imageUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ইমেজ ডেটা সঠিক নয়।' });
      return;
    }

    const mime = parsed.data.mimeType.toLowerCase();
    const ext = ALLOWED_IMAGE_MIME_TO_EXT[mime];
    if (!ext) {
      res.status(400).json({ error: 'শুধুমাত্র JPG, PNG, WebP অথবা GIF ইমেজ আপলোড করা যাবে।' });
      return;
    }

    const buffer = Buffer.from(stripDataUrlPrefix(parsed.data.base64Data), 'base64');
    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      res.status(400).json({ error: 'ইমেজের সাইজ সর্বোচ্চ ৪ MB হতে পারবে।' });
      return;
    }

    const id = crypto.randomUUID();
    const filename = `${id}.${ext}`;
    const destPath = path.join(IMAGES_DIR, filename);

    fs.writeFileSync(destPath, buffer);
    res.status(201).json({
      id,
      url: `/api/assets/${filename}`,
      sizeBytes: buffer.length,
    });
  });

  // Serve uploaded cover images with strict filename allowlist
  app.get('/api/assets/:filename', (req: Request, res: Response) => {
    const filename = req.params.filename || '';
    if (!/^[a-f0-9-]+\.(jpg|png|webp|gif)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid asset filename' });
      return;
    }

    const filePath = path.join(IMAGES_DIR, filename);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(filePath);
  });

  // Direct file upload endpoint producing an automatic attachment download URL + SHA-256 checksum
  app.post('/api/upload-file', (req: Request, res: Response) => {
    const parsed = fileUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ফাইল ডেটা সঠিক নয়।' });
      return;
    }

    const safeName = sanitizeDownloadFilename(parsed.data.filename);
    const buffer = Buffer.from(stripDataUrlPrefix(parsed.data.base64Data), 'base64');
    if (buffer.length === 0 || buffer.length > MAX_FILE_BYTES) {
      res.status(400).json({ error: 'সরাসরি আপলোডের জন্য ফাইলের সাইজ সর্বোচ্চ ১৫ MB। বড় ফাইলের জন্য ডাউনলোড লিংক ব্যবহার করুন।' });
      return;
    }

    const id = crypto.randomUUID();
    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    const ext = path.extname(safeName).replace(/^\./, '').toUpperCase() || 'BIN';

    fs.writeFileSync(path.join(FILES_DIR, `${id}.bin`), buffer);
    fs.writeFileSync(
      path.join(FILES_DIR, `${id}.meta.json`),
      JSON.stringify({
        id,
        originalName: safeName,
        sizeBytes: buffer.length,
        sizeFormatted: formatBytesServer(buffer.length),
        fileFormat: ext.slice(0, 12),
        checksum,
        uploadedAt: new Date().toISOString(),
      }),
    );

    res.status(201).json({
      id,
      originalName: safeName,
      downloadUrl: `/api/download/${id}`,
      sizeFormatted: formatBytesServer(buffer.length),
      fileFormat: ext.slice(0, 12),
      checksum,
    });
  });

  // Force automatic download for uploaded files (Content-Disposition: attachment)
  app.get('/api/download/:id', (req: Request, res: Response) => {
    const id = req.params.id || '';
    if (!/^[a-f0-9-]+$/.test(id)) {
      res.status(400).json({ error: 'Invalid file id' });
      return;
    }

    const metaPath = path.join(FILES_DIR, `${id}.meta.json`);
    const binPath = path.join(FILES_DIR, `${id}.bin`);
    if (!fs.existsSync(metaPath) || !fs.existsSync(binPath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }

    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { originalName: string };
    const safeName = sanitizeDownloadFilename(meta.originalName || 'download.bin');

    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(binPath);
  });

  // Real automatic download endpoint for starter catalog packages
  app.get('/api/demo-download/:slug', (req: Request, res: Response) => {
    const slug = (req.params.slug || '').toLowerCase();
    if (!/^[a-z0-9-]+$/.test(slug)) {
      res.status(400).json({ error: 'Invalid slug' });
      return;
    }

    const pkg = DEMO_PACKAGES[slug] ?? {
      title: slug,
      version: '1.0.0',
      format: 'TXT',
      size: '1.2 KB',
      filename: `${slug}-package.txt`,
      notes: 'GameVault automatic download manifest package.',
    };

    const payload = pkg.format === 'JSON'
      ? JSON.stringify(
          {
            package: pkg.title,
            slug,
            version: pkg.version,
            publisher: 'GameVault Digital Hub',
            notes: pkg.notes,
            generatedAt: new Date().toISOString(),
            verification: {
              algorithm: 'SHA-256',
              status: 'verified-demo-manifest',
            },
          },
          null,
          2,
        )
      : [
          `GameVault Automatic Download Package`,
          `====================================`,
          `Title: ${pkg.title}`,
          `Version: ${pkg.version}`,
          `Slug: ${slug}`,
          `Generated: ${new Date().toISOString()}`,
          ``,
          `Description:`,
          pkg.notes,
          ``,
          `Note: Replace this starter link from the Admin Panel with your hosted game/file URL or upload a file directly.`,
        ].join('\n');

    const safeFilename = sanitizeDownloadFilename(pkg.filename);
    const contentType = pkg.format === 'JSON' ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8';
    const checksum = crypto.createHash('sha256').update(payload).digest('hex');

    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Package-Sha256', checksum);
    res.send(payload);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GameVault server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GameVault server:', err);
  process.exit(1);
});
