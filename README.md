# FileShift 2.0

A full-stack universal file converter with a React/Vite frontend and an Express conversion API.

## What changed

- The output dropdown now shows **all compatible target formats** for the selected file instead of only one or two options.
- PPT, PPTX and ODP conversions use LibreOffice and support Office-format ↔ Office-format plus PDF.
- Office files can also be rendered to JPG/PNG/TIFF.
- PDF can be converted to JPG/PNG/TIFF (first page) or TXT.
- Images can be converted between common image formats and PDF.
- Audio formats can be converted with FFmpeg.
- Video formats can be converted to other video formats and audio formats with FFmpeg.
- ZIP, 7Z, TAR, GZ and TGZ can be repacked when the required archive tool is installed.
- Temporary files are deleted after each conversion.
- `/api/health` reports whether LibreOffice, FFmpeg, Poppler, ImageMagick and 7-Zip are available.
- Dockerfile includes the system conversion engines needed for production.

## Important

"All formats" cannot literally mean every file type on the internet: some formats are proprietary, lossy, executable, encrypted or have no meaningful conversion relationship. FileShift therefore exposes every **supported, meaningful target** for the selected source family and returns a clear error when an engine cannot perform a conversion.

LibreOffice supports command-line conversion filters for Microsoft Office and OpenDocument formats. FFmpeg is used for media transcoding. Poppler handles PDF rendering/text extraction. ImageMagick handles image/PDF operations. citeturn0search1turn0search0

## Local setup

### 1. Install dependencies

From the project root:

```bash
npm install
npm install --prefix client
npm install --prefix server
```

You also need these system tools available on your PATH:

- LibreOffice (`soffice`)
- FFmpeg (`ffmpeg`)
- Poppler (`pdftoppm`, `pdftotext`)
- ImageMagick (`magick`)
- 7-Zip (`7z`) for 7Z support

### 2. Start

```bash
npm run dev
```

Frontend: `http://localhost:5173`
Backend: `http://localhost:5000`

### 3. Check engines

Open:

`http://localhost:5000/api/health`

You should see an `engines` object showing which conversion engines were detected.

## Production / Render

The backend contains `server/Dockerfile` and `render.yaml`. Deploy the backend as a Docker web service with the server directory as the root directory. The Docker image installs LibreOffice, FFmpeg, Poppler, ImageMagick and 7-Zip.

Set:

```env
CLIENT_URL=https://YOUR-FRONTEND-DOMAIN
MAX_FILE_MB=100
```

For Vercel, set:

```env
VITE_API_URL=https://YOUR-BACKEND-DOMAIN/api
```

## Supported conversion matrix

### Documents
DOC, DOCX, ODT, RTF, TXT, HTML, MD → other document formats in the family, PDF, and rendered images.

### Spreadsheets
XLS, XLSX, ODS, CSV, TSV → other spreadsheet formats in the family, PDF, and rendered images.

### Presentations
PPT, PPTX, ODP → other presentation formats, PDF, and rendered images.

### PDF
PDF → JPG, PNG, TIFF, TXT.

### Images
JPG, JPEG, PNG, WEBP, GIF, BMP, TIFF, ICO, SVG → common image formats and PDF.

### Audio
MP3, WAV, AAC, FLAC, OGG, M4A → other audio formats.

### Video
MP4, WEBM, AVI, MOV, MKV, FLV, GIF → other video formats and audio formats.

### Archives
ZIP, 7Z, TAR, GZ, TGZ → other archive formats when the required system utility is installed.

## Notes

- PDF → image renders the first page to keep the download a single image file. A future version can add "all pages as ZIP" as a separate option.
- Complex Office documents may not look identical after conversion because different applications implement formatting features differently. LibreOffice documents this limitation. citeturn0search8
- File conversion is CPU-heavy. For a public production service, use a queue/worker system and rate limits rather than allowing unlimited simultaneous conversions.
