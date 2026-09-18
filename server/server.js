import express from 'express';
import cors from 'cors';
import multer from 'multer';
import sharp from 'sharp';
import archiver from 'archiver';
import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { pipeline } from 'stream/promises';
import unzipper from 'unzipper';

const exec = promisify(execFile);
const app = express();
const PORT = Number(process.env.PORT || 5000);
const MAX_FILE_MB = Number(process.env.MAX_FILE_MB || 100);
const MAX_BYTES = MAX_FILE_MB * 1024 * 1024;
const TMP_ROOT = path.join(os.tmpdir(), 'fileshift');
await fsp.mkdir(TMP_ROOT, { recursive: true });

const allowedOrigins = (process.env.CLIENT_URL || '*').split(',').map((x) => x.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('CORS origin not allowed'));
  }
}));
app.use(express.json());

const upload = multer({
  dest: TMP_ROOT,
  limits: { fileSize: MAX_BYTES }
});

const FORMAT_GROUPS = {
  Documents: new Set(['DOC', 'DOCX', 'ODT', 'RTF', 'TXT', 'HTML', 'MD']),
  Spreadsheets: new Set(['XLS', 'XLSX', 'ODS', 'CSV', 'TSV']),
  Presentations: new Set(['PPT', 'PPTX', 'ODP']),
  PDF: new Set(['PDF']),
  Images: new Set(['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF', 'BMP', 'TIFF', 'ICO', 'SVG']),
  Audio: new Set(['MP3', 'WAV', 'AAC', 'FLAC', 'OGG', 'M4A']),
  Video: new Set(['MP4', 'WEBM', 'AVI', 'MOV', 'MKV', 'FLV', 'GIF']),
  Archives: new Set(['ZIP', '7Z', 'TAR', 'GZ', 'TGZ'])
};

const OFFICE_FAMILIES = new Set(['Documents', 'Spreadsheets', 'Presentations']);
const OFFICE_EXTS = new Set([...FORMAT_GROUPS.Documents, ...FORMAT_GROUPS.Spreadsheets, ...FORMAT_GROUPS.Presentations]);
const IMAGE_EXTS = new Set([...FORMAT_GROUPS.Images]);
const AUDIO_EXTS = new Set([...FORMAT_GROUPS.Audio]);
const VIDEO_EXTS = new Set([...FORMAT_GROUPS.Video]);
const ARCHIVE_EXTS = new Set([...FORMAT_GROUPS.Archives]);
const IMAGE_OUTPUTS = new Set(['JPG', 'PNG', 'WEBP', 'GIF', 'BMP', 'TIFF', 'ICO']);

const normalizeExt = (name = '') => {
  const ext = path.extname(name).slice(1).toUpperCase();
  return ext === 'JPEG' ? 'JPG' : ext;
};

const familyOf = (ext) => Object.entries(FORMAT_GROUPS).find(([, values]) => values.has(ext))?.[0] || null;

const safeBase = (name) => path.basename(name, path.extname(name)).replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 100) || 'fileshift-file';

async function commandExists(command) {
  try {
    await exec(process.platform === 'win32' ? 'where' : 'which', [command]);
    return true;
  } catch {
    return false;
  }
}

async function run(command, args, options = {}) {
  try {
    return await exec(command, args, { timeout: 180000, maxBuffer: 10 * 1024 * 1024, ...options });
  } catch (error) {
    const detail = error.stderr?.toString()?.trim() || error.stdout?.toString()?.trim() || error.message;
    throw new Error(detail);
  }
}

async function copyWithExtension(uploadedPath, originalName, dir) {
  const ext = path.extname(originalName).toLowerCase();
  const inputPath = path.join(dir, `input${ext}`);
  await fsp.copyFile(uploadedPath, inputPath);
  return inputPath;
}

async function libreOfficeConvert(inputPath, target, outputDir) {
  if (!(await commandExists('soffice'))) {
    throw new Error('LibreOffice is required for document, spreadsheet and presentation conversions. Install LibreOffice or use the FileShift Docker image.');
  }

  const filter = target === 'PDF'
    ? 'pdf'
    : target.toLowerCase();

  await run('soffice', [
    '--headless',
    '--convert-to', filter,
    '--outdir', outputDir,
    inputPath
  ]);

  const expected = path.join(outputDir, `${path.basename(inputPath, path.extname(inputPath))}.${target.toLowerCase()}`);
  if (!fs.existsSync(expected)) {
    const files = await fsp.readdir(outputDir);
    const candidate = files.find((file) => path.extname(file).slice(1).toUpperCase() === target);
    if (candidate) return path.join(outputDir, candidate);
    throw new Error(`LibreOffice could not create a ${target} file from this source.`);
  }
  return expected;
}

async function pandocConvert(inputPath, target, outputPath) {
  if (!(await commandExists('pandoc'))) {
    throw new Error('Pandoc is required for this text/Markdown conversion on this server.');
  }
  await run('pandoc', [inputPath, '-o', outputPath]);
  if (!fs.existsSync(outputPath)) throw new Error(`Pandoc could not create ${target}.`);
  return outputPath;
}

async function officeToImage(inputPath, target, workDir) {
  const pdfPath = await libreOfficeConvert(inputPath, 'PDF', workDir);
  return pdfToImage(pdfPath, target, workDir);
}

async function pdfToImage(pdfPath, target, workDir) {
  if (!(await commandExists('pdftoppm'))) {
    throw new Error('Poppler (pdftoppm) is required for PDF/image conversion.');
  }

  const base = path.join(workDir, `page-1`);
  const args = ['-f', '1', '-singlefile'];
  if (target === 'JPG') args.push('-jpeg', '-jpegopt', 'quality=92');
  else if (target === 'PNG') args.push('-png');
  else if (target === 'TIFF') args.push('-tiff');
  else throw new Error(`PDF to ${target} is not supported.`);
  args.push(pdfPath, base);

  await run('pdftoppm', args);
  const ext = target === 'JPG' ? 'jpg' : target.toLowerCase();
  const out = `${base}.${ext}`;
  if (!fs.existsSync(out)) throw new Error('PDF rendering failed.');
  return out;
}

async function imageConvert(inputPath, source, target, outputPath) {
  if (target === 'PDF') {
    if (await commandExists('magick')) {
      await run('magick', [inputPath, '-density', '150', outputPath]);
      return outputPath;
    }
    throw new Error('ImageMagick is required for image to PDF conversion.');
  }

  if (target === 'SVG') {
    if (source === 'SVG') throw new Error('Choose a different output format.');
    if (!(await commandExists('magick'))) throw new Error('ImageMagick is required for SVG conversion.');
    await run('magick', [inputPath, outputPath]);
    return outputPath;
  }

  const processor = sharp(inputPath);
  const lower = target.toLowerCase();
  if (target === 'JPG' || target === 'JPEG') await processor.jpeg({ quality: 92 }).toFile(outputPath);
  else if (target === 'PNG') await processor.png().toFile(outputPath);
  else if (target === 'WEBP') await processor.webp({ quality: 92 }).toFile(outputPath);
  else if (target === 'GIF') await processor.gif().toFile(outputPath);
  else if (target === 'TIFF') await processor.tiff({ compression: 'lzw' }).toFile(outputPath);
  else if (target === 'BMP' || target === 'ICO') {
    if (!(await commandExists('magick'))) throw new Error('ImageMagick is required for BMP/ICO conversion.');
    await run('magick', [inputPath, outputPath]);
  } else {
    throw new Error(`Image output ${target} is not supported.`);
  }
  return outputPath;
}

async function pdfToText(inputPath, outputPath) {
  if (!(await commandExists('pdftotext'))) throw new Error('Poppler (pdftotext) is required for PDF to TXT conversion.');
  await run('pdftotext', [inputPath, outputPath]);
  return outputPath;
}

async function mediaConvert(inputPath, target, outputPath) {
  if (!(await commandExists('ffmpeg'))) throw new Error('FFmpeg is required for audio/video conversions.');
  await run('ffmpeg', ['-y', '-i', inputPath, '-map_metadata', '0', outputPath]);
  return outputPath;
}

async function extractZip(inputPath, destination) {
  await pipeline(fs.createReadStream(inputPath), unzipper.Extract({ path: destination }));
}

async function extractArchive(inputPath, source, destination) {
  if (source === 'ZIP') {
    await extractZip(inputPath, destination);
    return;
  }
  if (source === '7Z') {
    if (!(await commandExists('7z'))) throw new Error('7-Zip is required for 7Z conversions.');
    await run('7z', ['x', '-y', `-o${destination}`, inputPath]);
    return;
  }
  if (source === 'TAR' || source === 'TGZ' || source === 'GZ') {
    if (!(await commandExists('tar'))) throw new Error('tar is required for TAR/GZ conversions.');
    if (source === 'GZ') {
      const rawName = path.basename(inputPath, '.gz');
      const outFile = path.join(destination, rawName);
      const { stdout } = await run('gzip', ['-dc', inputPath], { encoding: 'buffer' });
      await fsp.writeFile(outFile, stdout);
    } else {
      await run('tar', source === 'TGZ' ? ['-xzf', inputPath, '-C', destination] : ['-xf', inputPath, '-C', destination]);
    }
    return;
  }
  throw new Error(`Cannot extract ${source}.`);
}

async function zipDirectory(sourceDir, outputPath) {
  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath);
    const archive = archiver('zip', { zlib: { level: 9 } });
    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

async function tarDirectory(sourceDir, outputPath, gzipIt = false) {
  const args = gzipIt ? ['-czf', outputPath, '-C', sourceDir, '.'] : ['-cf', outputPath, '-C', sourceDir, '.'];
  await run('tar', args);
}

async function sevenZipDirectory(sourceDir, outputPath) {
  if (!(await commandExists('7z'))) throw new Error('7-Zip is required for 7Z output.');
  await run('7z', ['a', '-y', outputPath, path.join(sourceDir, '*')]);
}

async function archiveConvert(inputPath, source, target, workDir, outputPath) {
  const extracted = path.join(workDir, 'extracted');
  await fsp.mkdir(extracted, { recursive: true });
  await extractArchive(inputPath, source, extracted);

  if (target === 'ZIP') return zipDirectory(extracted, outputPath);
  if (target === 'TAR') return tarDirectory(extracted, outputPath, false);
  if (target === 'TGZ' || target === 'GZ') return tarDirectory(extracted, outputPath, true);
  if (target === '7Z') return sevenZipDirectory(extracted, outputPath);
  throw new Error(`Archive output ${target} is not supported.`);
}

function outputExtension(target) {
  return target === 'JPG' ? 'jpg' : target.toLowerCase();
}

function setDownload(res, outputPath, base, target) {
  const filename = `${base}.${outputExtension(target)}`;
  const mime = {
    PDF: 'application/pdf', JPG: 'image/jpeg', PNG: 'image/png', WEBP: 'image/webp',
    GIF: 'image/gif', BMP: 'image/bmp', TIFF: 'image/tiff', SVG: 'image/svg+xml', ICO: 'image/x-icon',
    TXT: 'text/plain', HTML: 'text/html', CSV: 'text/csv', TSV: 'text/tab-separated-values',
    MP3: 'audio/mpeg', WAV: 'audio/wav', AAC: 'audio/aac', FLAC: 'audio/flac', OGG: 'audio/ogg', M4A: 'audio/mp4',
    MP4: 'video/mp4', WEBM: 'video/webm', AVI: 'video/x-msvideo', MOV: 'video/quicktime', MKV: 'video/x-matroska',
    FLV: 'video/x-flv', ZIP: 'application/zip', '7Z': 'application/x-7z-compressed', TAR: 'application/x-tar', GZ: 'application/gzip', TGZ: 'application/gzip'
  }[target] || 'application/octet-stream';
  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return fs.createReadStream(outputPath).pipe(res);
}

app.get('/api/health', async (_req, res) => {
  const engines = {};
  for (const command of ['soffice', 'ffmpeg', 'pdftoppm', 'pdftotext', 'magick', '7z']) engines[command] = await commandExists(command);
  res.json({ ok: true, name: 'FileShift', version: '2.0.0', maxFileMB: MAX_FILE_MB, engines });
});

app.get('/api/formats', (_req, res) => {
  res.json({
    groups: Object.fromEntries(Object.entries(FORMAT_GROUPS).map(([key, values]) => [key, [...values]])),
    rules: {
      officeToOffice: true,
      officeToPdf: true,
      officeToImages: true,
      pdfToImages: true,
      pdfToText: true,
      imageToImage: true,
      imageToPdf: true,
      audioToAudio: true,
      videoToVideo: true,
      videoToAudio: true,
      archives: true
    }
  });
});

app.post('/api/convert', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });

  const workDir = path.join(TMP_ROOT, crypto.randomUUID());
  await fsp.mkdir(workDir, { recursive: true });
  const uploadedPath = req.file.path;
  let inputPath;
  let outputPath;

  try {
    const source = normalizeExt(req.file.originalname);
    const target = String(req.body.target || '').toUpperCase();
    const family = familyOf(source);

    if (!family) throw new Error(`The ${source || 'unknown'} format is not supported yet.`);
    if (!target) throw new Error('Choose an output format.');
    if (source === target) throw new Error('Choose a different output format.');

    inputPath = await copyWithExtension(uploadedPath, req.file.originalname, workDir);
    const base = safeBase(req.file.originalname);
    outputPath = path.join(workDir, `output.${outputExtension(target)}`);

    if (OFFICE_EXTS.has(source)) {
      if (target === 'MD' || source === 'MD') {
        if (target === 'MD') {
          if (source === 'MD') throw new Error('Choose a different output format.');
          outputPath = await pandocConvert(inputPath, target, outputPath);
        } else if (target === 'PDF') {
          const htmlPath = path.join(workDir, 'markdown.html');
          await pandocConvert(inputPath, 'HTML', htmlPath);
          outputPath = await libreOfficeConvert(htmlPath, 'PDF', workDir);
        } else {
          outputPath = await pandocConvert(inputPath, target, outputPath);
        }
      } else if (OFFICE_EXTS.has(target) || target === 'PDF') {
        outputPath = await libreOfficeConvert(inputPath, target, workDir);
      } else if (IMAGE_OUTPUTS.has(target)) {
        outputPath = await officeToImage(inputPath, target, workDir);
      } else {
        throw new Error(`${source} → ${target} is not a supported document conversion. Try PDF or another format in the same Office family.`);
      }
    } else if (source === 'PDF') {
      if (IMAGE_OUTPUTS.has(target)) {
        outputPath = await pdfToImage(inputPath, target, workDir);
      } else if (target === 'TXT') {
        outputPath = await pdfToText(inputPath, outputPath);
      } else {
        throw new Error(`PDF → ${target} is not supported by the current engines. PDF can be converted to JPG, PNG, TIFF or TXT.`);
      }
    } else if (IMAGE_EXTS.has(source)) {
      if (IMAGE_EXTS.has(target) || target === 'PDF') {
        outputPath = await imageConvert(inputPath, source, target, outputPath);
      } else {
        throw new Error(`${source} → ${target} is not a supported image conversion.`);
      }
    } else if (AUDIO_EXTS.has(source)) {
      if (!AUDIO_EXTS.has(target)) throw new Error(`${source} can be converted to audio formats: ${[...AUDIO_EXTS].join(', ')}.`);
      outputPath = await mediaConvert(inputPath, target, outputPath);
    } else if (VIDEO_EXTS.has(source)) {
      if (!VIDEO_EXTS.has(target) && !AUDIO_EXTS.has(target)) {
        throw new Error(`${source} can be converted to video or audio formats.`);
      }
      outputPath = await mediaConvert(inputPath, target, outputPath);
    } else if (ARCHIVE_EXTS.has(source)) {
      if (!ARCHIVE_EXTS.has(target)) throw new Error(`${source} can only be repacked as ZIP, 7Z, TAR, GZ or TGZ.`);
      outputPath = await archiveConvert(inputPath, source, target, workDir, outputPath);
    } else {
      throw new Error(`${source} → ${target} is not supported.`);
    }

    if (!outputPath || !fs.existsSync(outputPath)) throw new Error('No output file was produced.');
    setDownload(res, outputPath, base, target);
  } catch (error) {
    if (!res.headersSent) res.status(400).json({ message: error.message || 'Conversion failed.' });
  } finally {
    await fsp.rm(uploadedPath, { force: true }).catch(() => {});
    await fsp.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
});

app.use((err, _req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: `File is too large. Maximum size is ${MAX_FILE_MB} MB.` });
  if (!res.headersSent) return res.status(500).json({ message: err?.message || 'Server error.' });
});

app.listen(PORT, () => console.log(`FileShift server running on http://localhost:${PORT}`));
