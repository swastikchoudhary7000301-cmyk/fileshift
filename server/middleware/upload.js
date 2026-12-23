import multer from 'multer';
import path from 'path';
import fs from 'fs';
const folder = path.resolve('uploads');
fs.mkdirSync(folder, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, folder),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`)
});
const allowed = ['image/jpeg','image/png','image/webp','application/pdf'];
export const upload = multer({
  storage, limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error('Only JPG, PNG, WEBP and PDF files are allowed'))
});
