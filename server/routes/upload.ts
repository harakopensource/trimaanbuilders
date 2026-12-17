import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { AuthedRequest, requireAuth } from '../middleware/auth.ts';
import { uploadAsset, isCloudinaryConfigured } from '../services/cloudinary.ts';

const router = Router();
const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  },
});

const allowedMime = new Set([
  'image/png',
  'image/x-png',
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'application/pdf',
]);

const allowedExt = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.avif',
  '.mp4',
  '.webm',
  '.mov',
  '.pdf',
]);

const upload = multer({
  storage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB max per file
    files: 15,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = allowedMime.has(file.mimetype.toLowerCase());
    const extOk = allowedExt.has(ext);
    if (!mimeOk && !(file.mimetype === 'application/octet-stream' && extOk) && !extOk) {
      cb(
        new Error(
          `Unsupported file (${file.originalname}). Allowed: PNG, JPG, JPEG, WebP, GIF, AVIF, MP4, WebM, PDF.`
        )
      );
      return;
    }
    cb(null, true);
  },
});

router.post('/', requireAuth, (req: AuthedRequest, res: Response) => {
  upload.array('files', 15)(req, res, async (multerErr: any) => {
    if (multerErr) {
      const msg =
        multerErr.code === 'LIMIT_FILE_SIZE'
          ? 'File exceeds the 20MB maximum upload limit.'
          : multerErr.code === 'LIMIT_FILE_COUNT'
            ? 'You can upload up to 15 files at a time.'
            : multerErr.message || 'Invalid upload request.';
      res.status(400).json({ error: msg });
      return;
    }

    try {
      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Please select at least one file to upload.' });
        return;
      }

      const uploaded = [];
      for (const f of files) {
        const ext = path.extname(f.originalname).toLowerCase();
        const resourceType =
          f.mimetype.startsWith('video/') || ext === '.mp4' || ext === '.webm' || ext === '.mov'
            ? 'video'
            : f.mimetype === 'application/pdf' || ext === '.pdf'
              ? 'raw'
              : 'image';
        const result = await uploadAsset(f.path, f.originalname, resourceType);
        uploaded.push({
          url: result.url,
          originalName: f.originalname,
          mimeType: f.mimetype,
          size: f.size,
          provider: result.provider,
        });
      }

      res.status(201).json({
        files: uploaded,
        cloudinaryEnabled: isCloudinaryConfigured(),
      });
    } catch (err: any) {
      console.error('[Upload] Error:', err);
      res.status(500).json({ error: err?.message || 'File upload failed on server.' });
    }
  });
});

export default router;
