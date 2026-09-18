import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  Film,
  Loader2,
  Menu,
  Presentation,
  Search,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
  Zap,
} from "lucide-react";
import "./styles.css";

const API = import.meta.env.VITE_API_URL || "/api";

const FORMAT_GROUPS = {
  Documents: ["DOC", "DOCX", "ODT", "RTF", "TXT", "HTML", "MD"],
  Spreadsheets: ["XLS", "XLSX", "ODS", "CSV", "TSV"],
  Presentations: ["PPT", "PPTX", "ODP"],
  PDF: ["PDF"],
  Images: [
    "JPG",
    "JPEG",
    "PNG",
    "WEBP",
    "GIF",
    "BMP",
    "TIFF",
    "ICO",
    "SVG",
  ],
  Audio: ["MP3", "WAV", "AAC", "FLAC", "OGG", "M4A"],
  Video: ["MP4", "WEBM", "AVI", "MOV", "MKV", "FLV", "GIF"],
  Archives: ["ZIP", "7Z", "TAR", "GZ", "TGZ"],
};

const ICONS = {
  Documents: FileText,
  Spreadsheets: FileSpreadsheet,
  Presentations: Presentation,
  PDF: FileText,
  Images: FileImage,
  Audio: FileAudio,
  Video: Film,
  Archives: FileArchive,
};

const POPULAR = [
  ["PPTX", "PPT"],
  ["PPTX", "PDF"],
  ["PPTX", "ODP"],
  ["PPT", "PPTX"],
  ["DOCX", "PDF"],
  ["DOCX", "DOC"],
  ["XLSX", "CSV"],
  ["XLSX", "PDF"],
  ["PDF", "JPG"],
  ["PDF", "PNG"],
  ["PDF", "TXT"],
  ["JPG", "PNG"],
  ["PNG", "JPG"],
  ["WEBP", "JPG"],
  ["MP4", "MP3"],
  ["MOV", "MP4"],
];

const OFFICE_FAMILIES = new Set([
  "Documents",
  "Spreadsheets",
  "Presentations",
]);

const IMAGE_OUTPUTS = [
  "JPG",
  "PNG",
  "WEBP",
  "GIF",
  "BMP",
  "TIFF",
  "ICO",
];

const normalizeExt = (name = "") => {
  const ext = name.split(".").pop()?.toUpperCase() || "";
  return ext === "JPEG" ? "JPG" : ext;
};

const getFamily = (ext) =>
  Object.entries(FORMAT_GROUPS).find(([, formats]) =>
    formats.includes(ext)
  )?.[0] || null;

const unique = (items) => [...new Set(items)];

function App() {
  const inputRef = useRef(null);
  const targetMenuRef = useRef(null);

  const [file, setFile] = useState(null);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [drag, setDrag] = useState(false);
  const [showAllPopular, setShowAllPopular] = useState(false);
  const [formatQuery, setFormatQuery] = useState("");
  const [preset, setPreset] = useState(null);
  const [targetOpen, setTargetOpen] = useState(false);

  const source = file ? normalizeExt(file.name) : "";
  const family = getFamily(source);

  const targets = useMemo(() => {
    if (!source || !family) return [];

    let available = [];

    if (OFFICE_FAMILIES.has(family)) {
      available = [
        ...FORMAT_GROUPS[family],
        "PDF",
        ...IMAGE_OUTPUTS,
      ];
    } else if (family === "PDF") {
      available = ["JPG", "PNG", "TIFF", "TXT"];
    } else if (family === "Images") {
      available = [...FORMAT_GROUPS.Images, "PDF"];
    } else if (family === "Audio") {
      available = [...FORMAT_GROUPS.Audio];
    } else if (family === "Video") {
      available = [
        ...FORMAT_GROUPS.Video,
        ...FORMAT_GROUPS.Audio,
      ];
    } else if (family === "Archives") {
      available = [...FORMAT_GROUPS.Archives];
    } else {
      available = [...FORMAT_GROUPS[family]];
    }

    return unique(
      available.filter((format) => format !== source)
    );
  }, [source, family]);

  const filteredFamilies = useMemo(() => {
    const query = formatQuery.trim().toLowerCase();

    if (!query) {
      return Object.entries(FORMAT_GROUPS);
    }

    return Object.entries(FORMAT_GROUPS)
      .map(([name, formats]) => [
        name,
        formats.filter(
          (format) =>
            format.toLowerCase().includes(query) ||
            name.toLowerCase().includes(query)
        ),
      ])
      .filter(([, formats]) => formats.length);
  }, [formatQuery]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!targetMenuRef.current?.contains(event.target)) {
        setTargetOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  const chooseFile = (nextFile) => {
    if (!nextFile) return;

    const ext = normalizeExt(nextFile.name);

    setFile(nextFile);
    setError("");
    setResult(null);
    setPreset(null);
    setTargetOpen(false);

    const nextFamily = getFamily(ext);

    let nextTargets = [];

    if (nextFamily) {
      if (OFFICE_FAMILIES.has(nextFamily)) {
        nextTargets = [
          ...FORMAT_GROUPS[nextFamily],
          "PDF",
          ...IMAGE_OUTPUTS,
        ];
      } else if (nextFamily === "PDF") {
        nextTargets = ["JPG", "PNG", "TIFF", "TXT"];
      } else if (nextFamily === "Images") {
        nextTargets = [...FORMAT_GROUPS.Images, "PDF"];
      } else if (nextFamily === "Audio") {
        nextTargets = [...FORMAT_GROUPS.Audio];
      } else if (nextFamily === "Video") {
        nextTargets = [
          ...FORMAT_GROUPS.Video,
          ...FORMAT_GROUPS.Audio,
        ];
      } else if (nextFamily === "Archives") {
        nextTargets = [...FORMAT_GROUPS.Archives];
      } else {
        nextTargets = [...FORMAT_GROUPS[nextFamily]];
      }

      nextTargets = unique(
        nextTargets.filter((format) => format !== ext)
      );
    }

    setTarget(nextTargets[0] || "");
  };

  const reset = () => {
    setFile(null);
    setTarget("");
    setError("");
    setResult(null);
    setPreset(null);
    setTargetOpen(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const usePreset = (from, to) => {
    setPreset({ from, to });
    setError("");

    if (!file) {
      setTarget(to);
      inputRef.current?.click();
      return;
    }

    if (source !== from) {
      setError(
        `This preset expects a ${from} file. Your selected file is ${source}.`
      );
      return;
    }

    setTarget(to);
    setTargetOpen(false);
  };

  const convert = async () => {
    if (!file) {
      setError("Select a file first.");
      return;
    }

    if (!target) {
      setError("Choose an output format.");
      return;
    }

    if (source === target) {
      setError("Choose a different output format.");
      return;
    }

    setBusy(true);
    setError("");
    setResult(null);

    try {
      const data = new FormData();

      data.append("file", file);
      data.append("target", target);

      const response = await axios.post(
        `${API}/convert`,
        data,
        {
          responseType: "blob",
          timeout: 180000,
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const url = URL.createObjectURL(response.data);

      const disposition =
        response.headers["content-disposition"] || "";

      const match = disposition.match(
        /filename="?([^";]+)"?/i
      );

      const fallback = `${file.name.replace(
        /\.[^.]+$/,
        ""
      )}.${target.toLowerCase()}`;

      setResult({
        url,
        name: match?.[1] || fallback,
      });
    } catch (err) {
      let message =
        "Conversion failed. Please check the selected format and try again.";

      if (err.response?.data instanceof Blob) {
        try {
          const json = JSON.parse(
            await err.response.data.text()
          );

          if (json.message) {
            message = json.message;
          }
        } catch {
          // Not JSON
        }
      } else if (err.response?.data?.message) {
        message = err.response.data.message;
      } else if (err.code === "ECONNABORTED") {
        message =
          "The conversion took too long. Try a smaller file.";
      } else if (!err.response) {
        message =
          "Cannot connect to the FileShift server. Make sure the backend is running.";
      }

      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#home">
          <span className="brand-mark">↯</span>
          File<span>Shift</span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#conversions">Conversions</a>
          <a href="#formats">Formats</a>
          <a href="#about">About</a>
        </nav>

        <button
          className="menu"
          aria-label="Menu"
        >
          <Menu size={20} />
        </button>
      </header>

      <main id="home">
        <section className="hero">
          <div className="eyebrow">
            <Sparkles size={14} />
            Universal file conversion
          </div>

          <h1>
            Convert almost anything.
            <br />
            <em>One simple workflow.</em>
          </h1>

          <p className="hero-copy">
            Documents, spreadsheets, presentations, PDFs,
            images, audio, video and archives — choose the
            output format after you upload.
          </p>

          <div
            className={`converter ${
              drag ? "drag" : ""
            }`}
            onDragOver={(event) => {
              event.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDrag(false);
              chooseFile(
                event.dataTransfer.files?.[0]
              );
            }}
          >
            {!file ? (
              <div className="dropzone">
                <div className="upload-icon">
                  <UploadCloud size={30} />
                </div>

                <h2>Drop your file here</h2>

                <p>
                  or select a file from your device
                </p>

                <button
                  className="primary"
                  onClick={() =>
                    inputRef.current?.click()
                  }
                >
                  Select file
                  <ArrowRight size={17} />
                </button>

                <input
                  ref={inputRef}
                  hidden
                  type="file"
                  onChange={(event) =>
                    chooseFile(
                      event.target.files?.[0]
                    )
                  }
                />

                <small>
                  <ShieldCheck size={14} />
                  Files are processed temporarily.
                </small>
              </div>
            ) : (
              <div className="converter-inner">
                <div className="file-row">
                  <div className="file-icon">
                    <FileText size={23} />
                  </div>

                  <div className="file-meta">
                    <strong title={file.name}>
                      {file.name}
                    </strong>

                    <small>
                      {(file.size / 1048576).toFixed(2)} MB
                      {" · "}
                      {source}
                      {" · "}
                      {family || "Unknown format"}
                    </small>
                  </div>

                  <button
                    className="icon-button"
                    onClick={reset}
                    aria-label="Remove file"
                  >
                    <X />
                  </button>
                </div>

                <div className="conversion-line">
                  <div className="select-wrap">
                    <label>From</label>

                    <div className="static-select">
                      {source}
                    </div>
                  </div>

                  <ArrowRight className="conversion-arrow" />

                  <div className="select-wrap target-select-wrap">
                    <label>Convert to</label>

                    <div
                      className="target-dropdown"
                      ref={targetMenuRef}
                    >
                      <button
                        type="button"
                        className={`target-trigger ${
                          targetOpen ? "open" : ""
                        }`}
                        onClick={() =>
                          setTargetOpen(
                            (value) => !value
                          )
                        }
                        aria-haspopup="listbox"
                        aria-expanded={targetOpen}
                      >
                        <span>
                          {target ||
                            "Choose output format"}
                        </span>

                        <ChevronDown size={18} />
                      </button>

                      {targetOpen && (
                        <div
                          className="target-menu"
                          role="listbox"
                        >
                          <div className="target-menu-head">
                            <span>
                              Available output formats
                            </span>

                            <small>
                              {targets.length} formats
                            </small>
                          </div>

                          <div className="target-options">
                            {targets.map(
                              (format) => (
                                <button
                                  type="button"
                                  role="option"
                                  aria-selected={
                                    target === format
                                  }
                                  className={`target-option ${
                                    target === format
                                      ? "selected"
                                      : ""
                                  }`}
                                  key={format}
                                  onClick={() => {
                                    setTarget(format);
                                    setTargetOpen(false);
                                    setError("");
                                  }}
                                >
                                  <span className="target-option-badge">
                                    {format}
                                  </span>

                                  <span className="target-option-check">
                                    {target === format
                                      ? "✓"
                                      : ""}
                                  </span>
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    className="primary convert-button"
                    onClick={convert}
                    disabled={
                      busy || !target
                    }
                  >
                    {busy ? (
                      <>
                        <Loader2
                          className="spin"
                          size={18}
                        />
                        Converting…
                      </>
                    ) : (
                      <>
                        Convert
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </div>

                <div className="target-info">
                  <Zap size={15} />
                  {targets.length} compatible output
                  formats available for {source}.
                </div>
              </div>
            )}

            {error && (
              <div className="error">
                <X size={16} />
                {error}
              </div>
            )}

            {result && (
              <div className="success">
                <CheckCircle2 size={20} />

                <div>
                  <b>Conversion complete</b>
                  <small>{result.name}</small>
                </div>

                <a
                  href={result.url}
                  download={result.name}
                >
                  Download
                </a>
              </div>
            )}
          </div>
        </section>

        <section
          id="conversions"
          className="section"
        >
          <div className="section-head">
            <div>
              <span>POPULAR</span>
              <h2>Popular conversions</h2>
            </div>

            <button
              className="text-button"
              onClick={() =>
                setShowAllPopular(
                  (value) => !value
                )
              }
            >
              View{" "}
              {showAllPopular ? "less" : "all"}
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="pairs">
            {POPULAR.slice(
              0,
              showAllPopular
                ? POPULAR.length
                : 6
            ).map(([from, to]) => (
              <button
                className="pair-card"
                key={`${from}-${to}`}
                onClick={() =>
                  usePreset(from, to)
                }
              >
                <b>
                  {from}
                  <ArrowRight size={15} />
                  {to}
                </b>

                <small>
                  Supported conversion
                </small>
              </button>
            ))}
          </div>
        </section>

        <section
          id="formats"
          className="section"
        >
          <div className="section-head formats-head">
            <div>
              <span>SUPPORTED</span>
              <h2>Every format you can use</h2>
            </div>

            <div className="format-search">
              <Search size={17} />

              <input
                value={formatQuery}
                onChange={(event) =>
                  setFormatQuery(
                    event.target.value
                  )
                }
                placeholder="Search formats"
              />
            </div>
          </div>

          <div className="formats-grid">
            {filteredFamilies.map(
              ([name, formats]) => {
                const Icon = ICONS[name];

                return (
                  <article
                    className="format-card"
                    key={name}
                  >
                    <div className="format-title">
                      <div className="format-icon">
                        <Icon size={19} />
                      </div>

                      <h3>{name}</h3>
                    </div>

                    <div className="chips">
                      {formats.map(
                        (format) => (
                          <span key={format}>
                            {format}
                          </span>
                        )
                      )}
                    </div>
                  </article>
                );
              }
            )}
          </div>
        </section>

        <section
          id="about"
          className="features section"
        >
          <div>
            <ShieldCheck />
            <b>Private by design</b>
            <small>
              Temporary files are deleted after
              conversion.
            </small>
          </div>

          <div>
            <Zap />
            <b>Real conversion engines</b>
            <small>
              LibreOffice, FFmpeg, Poppler and
              ImageMagick.
            </small>
          </div>

          <div>
            <CheckCircle2 />
            <b>One workflow</b>
            <small>
              Upload → choose any compatible target
              → download.
            </small>
          </div>
        </section>
      </main>

      <footer>
        <a className="brand" href="#home">
          <span className="brand-mark">↯</span>
          File<span>Shift</span>
        </a>

        <p>
          Made with ♥ by Swastik Choudhary
        </p>
      </footer>
    </div>
  );
}

createRoot(
  document.getElementById("root")
).render(<App />);