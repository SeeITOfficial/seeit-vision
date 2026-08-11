import { useEffect, useRef, useState, useCallback } from "react";
import "./App.css";
import ImageUploader from "./components/ImageUploader";
import ImageViewer from "./components/ImageViewer";
import ImageInfo from "./components/ImageInfo";
import FeatureMatcher from "./components/FeatureMatcher";
import DocumentScanner from "./components/DocumentScanner";
import WebcamProcessor from "./components/WebcamProcessor";
import ReportModal from "./components/ReportModal";
import { operationCategories, getOperationConfig } from "./config/operations";

// ─── status pill helpers ──────────────────────────────────────────────────────

const STATUS_LABEL = {
  idle:        null,
  debouncing:  "Waiting…",
  processing:  "Processing…",
  done:        "Ready",
  error:       "Failed",
};

const STATUS_ICON = {
  idle:        null,
  debouncing:  "◌",
  processing:  "⟳",
  done:        "✓",
  error:       "✕",
};

// ─── App ─────────────────────────────────────────────────────────────────────

function App() {
  const [file, setFile] = useState(null);
  const [originalPreview, setOriginalPreview] = useState(null);
  const [processedImage, setProcessedImage] = useState(null);
  const processTimer = useRef(null);

  const [operation, setOperation] = useState("grayscale");
  const [params, setParams] = useState({});
  const [appMode, setAppMode] = useState("standard"); // "standard" | "matching"

  // ── processing feedback ──
  const [processingStatus, setProcessingStatus] = useState("idle");
  const [latencyMs, setLatencyMs] = useState(null);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // ── image metadata ──
  const [origWidth, setOrigWidth] = useState(null);
  const [origHeight, setOrigHeight] = useState(null);
  const [procWidth, setProcWidth] = useState(null);
  const [procHeight, setProcHeight] = useState(null);
  const [imageInfo, setImageInfo] = useState(null);

  // ── undo/redo history ──
  const historyRef = useRef([]);        // [{ operation, params, processedImage }]
  const historyIdx = useRef(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // ── report modal ──
  const [reportOpen, setReportOpen] = useState(false);

  // Initialize params when operation changes
  useEffect(() => {
    const config = getOperationConfig(operation);
    if (config && config.params) {
      const initialParams = {};
      config.params.forEach(p => {
        initialParams[p.id] = p.default;
      });
      setParams(initialParams);
    } else {
      setParams({});
    }
  }, [operation]);

  // ─── core processing function ────────────────────────────────────────────

  async function processImage() {
    if (!file) {
      setError("Please upload an image first.");
      return;
    }

    setProcessingStatus("processing");
    setError("");
    setInfo("");

    const t0 = performance.now();

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("operation", operation);
      
      // Append all dynamic parameters
      Object.entries(params).forEach(([key, value]) => {
        formData.append(key, value);
      });

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/process`, {
        method: "POST",
        body: formData,
      });

      const t1 = performance.now();
      const elapsed = Math.round(t1 - t0);

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Image processing failed.");
      }

      const blob = await response.blob();
      const resultUrl = URL.createObjectURL(blob);

      setProcessedImage(resultUrl);
      setLatencyMs(elapsed);
      setProcessingStatus("done");

      // push to undo history
      const entry = { operation, params: { ...params }, processedImage: resultUrl };
      const newStack = historyRef.current.slice(0, historyIdx.current + 1);
      newStack.push(entry);
      historyRef.current = newStack;
      historyIdx.current = newStack.length - 1;
      setCanUndo(historyIdx.current > 0);
      setCanRedo(false);

      const cvInfo = response.headers.get("X-CV-Info");
      if (cvInfo) {
        setInfo(cvInfo);
      }
    } catch (err) {
      setError(err.message);
      setProcessingStatus("error");
      setLatencyMs(null);
    }
  }

  // ─── debounced auto-trigger ───────────────────────────────────────────────

  useEffect(() => {
    if (!file) return;

    // Immediately signal that we are about to fire.
    setProcessingStatus("debouncing");
    clearTimeout(processTimer.current);

    processTimer.current = setTimeout(() => {
      processImage();
    }, 200);

    return () => {
      clearTimeout(processTimer.current);
    };
    // Deep compare params could be tricky, stringifying is an easy way to depend on it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, operation, JSON.stringify(params)]);

  // ─── download ───────────────────────────────────────────────

  function downloadResult(format = "png") {
    if (!processedImage) return;
    const link = document.createElement("a");
    if (format === "png") {
      link.href = processedImage;
      link.download = `seeit-vision-${operation}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Convert blob URL to canvas then export
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `seeit-vision-${operation}.${format}`;
          a.click();
          URL.revokeObjectURL(url);
        }, format === "jpg" ? "image/jpeg" : `image/${format}`, 0.92);
      };
      img.src = processedImage;
    }
  }

  // ─── undo / redo ──────────────────────────────────────────

  function applyHistoryEntry(entry) {
    setOperation(entry.operation);
    setParams(entry.params);
    setProcessedImage(entry.processedImage);
    setProcessingStatus("done");
  }

  function undo() {
    if (historyIdx.current <= 0) return;
    historyIdx.current -= 1;
    applyHistoryEntry(historyRef.current[historyIdx.current]);
    setCanUndo(historyIdx.current > 0);
    setCanRedo(true);
  }

  function redo() {
    if (historyIdx.current >= historyRef.current.length - 1) return;
    historyIdx.current += 1;
    applyHistoryEntry(historyRef.current[historyIdx.current]);
    setCanUndo(true);
    setCanRedo(historyIdx.current < historyRef.current.length - 1);
  }

  function resetHistory() {
    if (historyRef.current.length === 0) return;
    historyIdx.current = 0;
    applyHistoryEntry(historyRef.current[0]);
    setCanUndo(false);
    setCanRedo(historyRef.current.length > 1);
  }

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) { e.preventDefault(); redo(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ─── fetch image info ─────────────────────────────────────────

  async function fetchImageInfo(f) {
    try {
      const fd = new FormData();
      fd.append("image", f);
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/info`, { method: "POST", body: fd });
      if (res.ok) setImageInfo(await res.json());
    } catch (_) { /* non-critical */ }
  }

  // ─── derived display values ───────────────────────────────────────────────

  const fileSizeMB = file ? (file.size / 1024 / 1024).toFixed(2) : null;
  const hasDimensions = origWidth !== null && origHeight !== null;
  const opConfig = getOperationConfig(operation);
  const operationTitle = opConfig?.title ?? operation;

  // ─── render ──────────────────────────────────────────────────────────────

  return (
    <div className="app">

      <header className="header">
        <div className="brand">
          <h1>SeeIT Vision</h1>
          <p>See it. Process it. Understand it.</p>
        </div>
      </header>

      <main className="workspace">

        {/* ── Upload ─────────────────────────────────────────────────────── */}
        <section className="upload-section">
          <ImageUploader
            file={file}
            onFileChange={(selectedFile) => {
              setFile(selectedFile);
              setProcessedImage(null);
              setInfo("");
              setError("");
              setLatencyMs(null);
              setProcessingStatus("idle");
              setOrigWidth(null);
              setOrigHeight(null);
              setProcWidth(null);
              setProcHeight(null);
              setImageInfo(null);
              fetchImageInfo(selectedFile);

              const previewUrl = URL.createObjectURL(selectedFile);
              setOriginalPreview(previewUrl);
            }}
            onClear={() => {
              setFile(null);
              setOriginalPreview(null);
              setProcessedImage(null);
              setInfo("");
              setError("");
              setLatencyMs(null);
              setProcessingStatus("idle");
              setOrigWidth(null);
              setOrigHeight(null);
              setProcWidth(null);
              setProcHeight(null);
              setImageInfo(null);
            }}
          />
        </section>

        {/* ── Mode Switcher ────────────────────────────────────────────────── */}
        <div className="mode-switcher">
          <button
            className={`mode-btn ${appMode === "standard" ? "mode-btn--active" : ""}`}
            onClick={() => setAppMode("standard")}
          >
            Standard
          </button>
          <button
            className={`mode-btn ${appMode === "scanner" ? "mode-btn--active" : ""}`}
            onClick={() => setAppMode("scanner")}
          >
            📄 Document Scanner
          </button>
          <button
            className={`mode-btn ${appMode === "webcam" ? "mode-btn--active" : ""}`}
            onClick={() => setAppMode("webcam")}
          >
            📷 Webcam
          </button>
          <button
            className={`mode-btn ${appMode === "matching" ? "mode-btn--active" : ""}`}
            onClick={() => setAppMode("matching")}
          >
            ⬡ Feature Matching
          </button>
        </div>

        {appMode === "matching" ? (
          <FeatureMatcher defaultFileA={file} />
        ) : appMode === "scanner" ? (
          <DocumentScanner file={file} originalPreview={originalPreview} />
        ) : appMode === "webcam" ? (
          <WebcamProcessor operation={operation} params={params} />
        ) : (
          <>

        {/* ── Operation Toolbar ───────────────────────────────────────── */}
        <nav className="operation-toolbar">
          {operationCategories.map((cat) => (
            <div key={cat.id} className="toolbar-dropdown">
              <button className="toolbar-dropdown-btn">
                {cat.label} ▾
              </button>
              <div className="toolbar-dropdown-menu">
                {cat.operations.map((op) => (
                  <button
                    key={op.id}
                    className={`toolbar-menu-item ${
                      operation === op.id ? "toolbar-menu-item--active" : ""
                    }`}
                    onClick={() => {
                      setOperation(op.id);
                      setInfo("");
                    }}
                  >
                    {op.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* ── Controls ───────────────────────────────────────────────────── */}
        <section className="controls">

          {/* Left: parameter sliders */}
          <div className="panel parameters-panel">
            <h2 className="panel-title">
              {opConfig?.title ? `${opConfig.title.toUpperCase()} PARAMETERS` : "PARAMETERS"}
            </h2>

            <div className="parameters">
              {opConfig?.params && opConfig.params.length > 0 ? (
                opConfig.params.map(p => {
                  const val = params[p.id] ?? p.default;
                  if (p.type === "checkbox") {
                    return (
                      <div className="parameter" key={p.id}>
                        <div className="parameter-header">
                          <span>{p.label}</span>
                          <input
                            type="checkbox"
                            checked={val}
                            onChange={(e) => setParams({ ...params, [p.id]: e.target.checked })}
                          />
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="parameter" key={p.id}>
                      <div className="parameter-header">
                        <span>{p.label}</span>
                        <span className="parameter-value">{val}</span>
                      </div>
                      <div className="parameter-slider-row">
                        <button
                          className="parameter-step-btn"
                          onClick={() => setParams({ ...params, [p.id]: Math.max(p.min, val - p.step) })}
                        >
                          -
                        </button>
                        <input
                          type="range"
                          min={p.min} max={p.max} step={p.step}
                          value={val}
                          onChange={(e) => setParams({ ...params, [p.id]: Number(e.target.value) })}
                        />
                        <button
                          className="parameter-step-btn"
                          onClick={() => setParams({ ...params, [p.id]: Math.min(p.max, val + p.step) })}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty-state">No adjustable parameters.</div>
              )}
            </div>
          </div>

          {/* Right: operation description */}
          <div className="panel description-panel">
            <h2 className="panel-title">About this operation</h2>
            <p className="description-body">
              {opConfig?.details || opConfig?.description || "Select an operation to see details."}
            </p>
          </div>

        </section>

        {/* ── Action row: status pill + undo/redo + report ───────────────── */}
        <div className="action-row">
          {processingStatus !== "idle" && (
            <div className={`status-pill status-pill--${processingStatus}`}>
              <span className="status-pill__icon">
                {STATUS_ICON[processingStatus]}
              </span>
              <span className="status-pill__label">
                {STATUS_LABEL[processingStatus]}
                {processingStatus === "done" && latencyMs !== null && (
                  <span className="status-pill__latency">
                    &nbsp; {latencyMs} ms
                  </span>
                )}
              </span>
            </div>
          )}

          <div className="action-row-right">
            <button className="viewer-btn" onClick={undo}  disabled={!canUndo}  title="Undo (Ctrl+Z)">Undo</button>
            <button className="viewer-btn" onClick={redo}  disabled={!canRedo}  title="Redo (Ctrl+Y)">Redo</button>
            <button className="viewer-btn" onClick={resetHistory} disabled={!canUndo && !canRedo} title="Reset">Reset</button>
            {processedImage && (
              <button className="viewer-btn" onClick={() => setReportOpen(true)} title="Generate Report">
                📄 Report
              </button>
            )}
          </div>
        </div>

        {/* ── Results ─────────────────────────────────────────────────────── */}
        <section className="results">

          <div className="image-panel">
            <div className="image-panel-header">
              <span>Original Image</span>
              {file && (
                <span className="image-panel-meta">
                  {hasDimensions && `${origWidth} × ${origHeight} | `}
                  {fileSizeMB} MB
                </span>
              )}
            </div>
            <ImageViewer
              src={originalPreview}
              alt="Original"
              onLoad={(e) => {
                setOrigWidth(e.currentTarget.naturalWidth);
                setOrigHeight(e.currentTarget.naturalHeight);
              }}
              emptyLabel="No image uploaded"
            />
          </div>

          <div className="image-panel">
            <div className="image-panel-header">
              <div className="image-panel-header-title" style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <span>Processed Image</span>
                {processingStatus === "done" && (
                  <span className="image-panel-meta">
                    {procWidth && procHeight ? `${procWidth} × ${procHeight} | ` : ''}
                    {operationTitle}
                    {latencyMs !== null && ` | ${latencyMs} ms`}
                  </span>
                )}
                {processingStatus === "processing" && (
                  <span className="image-panel-meta image-panel-meta--processing">
                    Processing…
                  </span>
                )}
              </div>
              
              {processedImage && (
                <button className="header-download-btn" onClick={() => downloadResult("png")} title="Download Result">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                  </svg>
                  PNG
                </button>
              )}
              {processedImage && (
                <button className="header-download-btn" onClick={() => downloadResult("jpg")} title="Download as JPG">JPG</button>
              )}
              {processedImage && (
                <button className="header-download-btn" onClick={() => downloadResult("webp")} title="Download as WebP">WebP</button>
              )}
            </div>

            <ImageViewer
              src={processedImage}
              alt="Processed"
              onLoad={(e) => {
                setProcWidth(e.currentTarget.naturalWidth);
                setProcHeight(e.currentTarget.naturalHeight);
              }}
              processing={processingStatus === "processing"}
              emptyLabel={processingStatus === "processing" ? "Processing..." : "Process an image to see the result"}
            />

            {imageInfo && processedImage && (
              <ImageInfo info={imageInfo} fileSizeMB={fileSizeMB} />
            )}
          </div>

        </section>

        {info && (
          <div className="info">{info}</div>
        )}

        {error && (
          <div className="error">
            <strong>Error:</strong> {error}
          </div>
        )}

          </>
        )}

      </main>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        originalSrc={originalPreview}
        processedSrc={processedImage}
        operation={operation}
        params={params}
        imageInfo={imageInfo}
        fileSizeMB={fileSizeMB}
        latencyMs={latencyMs}
        procWidth={procWidth}
        procHeight={procHeight}
      />

    </div>
  );
}

export default App;