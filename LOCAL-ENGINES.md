# FileShift local conversion engines

The website is not a fake format selector. PPT/PPTX/ODP, Office, PDF, image, media and archive conversions need real conversion engines.

For the easiest production setup, use `server/Dockerfile`: it installs LibreOffice, FFmpeg, Poppler, ImageMagick and 7-Zip automatically.

For Windows local development, install these applications and make sure their command-line programs are on PATH:

- LibreOffice → `soffice`
- FFmpeg → `ffmpeg`
- Poppler → `pdftoppm` and `pdftotext`
- ImageMagick → `magick`
- 7-Zip → `7z`

Then run:

```powershell
npm install
npm install --prefix client
npm install --prefix server
npm run dev
```

Check:

```text
http://localhost:5000/api/health
```

The response tells you which engines FileShift can see.
