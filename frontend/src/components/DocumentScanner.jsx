import { useState, useEffect, useRef } from "react";

const STAGES = [
  { id: 1, label: "1. Auto Detect" },
  { id: 2, label: "2. Adjust Corners" },
  { id: 3, label: "3. Warp Transform" }
];

export default function DocumentScanner({ file, originalPreview }) {
  const [stage, setStage] = useState(1);
  const [corners, setCorners] = useState([]); // [{"x": x, "y": y}, ...]
  const [history, setHistory] = useState([]);  // History of corners for undo/redo
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [scannedUrl, setScannedUrl] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | done | error
  const [errorMsg, setErrorMsg] = useState("");

  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [displaySize, setDisplaySize] = useState({ w: 0, h: 0 });
  const [draggedIdx, setDraggedIdx] = useState(null);

  const imgRef = useRef(null);
  const containerRef = useRef(null);

  // Auto-detect corners when file or stage 1 is active
  useEffect(() => {
    if (!file || stage !== 1) return;
    autoDetect();
  }, [file, stage]);

  // Update display size on window resize
  useEffect(() => {
    function handleResize() {
      if (imgRef.current) {
        setDisplaySize({
          w: imgRef.current.clientWidth,
          h: imgRef.current.clientHeight
        });
      }
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const onImgLoad = (e) => {
    const nw = e.currentTarget.naturalWidth;
    const nh = e.currentTarget.naturalHeight;
    setNaturalSize({ w: nw, h: nh });
    setDisplaySize({
      w: e.currentTarget.clientWidth,
      h: e.currentTarget.clientHeight
    });
  };

  async function autoDetect() {
    if (!file) return;
    setStatus("loading");
    setErrorMsg("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/scan/detect`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Auto-detection failed");
      const json = await res.json();
      updateCorners(json.corners);
      setStatus("idle");
    } catch (e) {
      setErrorMsg(e.message);
      setStatus("error");
    }
  }

  function updateCorners(newCorners) {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(JSON.parse(JSON.stringify(newCorners)));
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setCorners(newCorners);
  }

  function undo() {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      setCorners(JSON.parse(JSON.stringify(history[prevIdx])));
    }
  }

  function redo() {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setCorners(JSON.parse(JSON.stringify(history[nextIdx])));
    }
  }

  function reset() {
    if (history.length > 0) {
      setHistoryIndex(0);
      setCorners(JSON.parse(JSON.stringify(history[0])));
    }
  }

  async function runWarp() {
    if (!file || corners.length !== 4) return;
    setStatus("loading");
    setErrorMsg("");
    setScannedUrl(null);
    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("corners", JSON.stringify(corners));
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/scan/transform`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Warp transform failed");
      const blob = await res.blob();
      setScannedUrl(URL.createObjectURL(blob));
      setStatus("done");
      setStage(3);
    } catch (e) {
      setErrorMsg(e.message);
      setStatus("error");
    }
  }

  // Bounding box handle calculations
  const scalePoint = (p) => {
    if (!naturalSize.w || !naturalSize.h || !displaySize.w || !displaySize.h) return { x: 0, y: 0 };
    return {
      x: (p.x / naturalSize.w) * displaySize.w,
      y: (p.y / naturalSize.h) * displaySize.h
    };
  };

  const handleMouseDown = (idx, e) => {
    e.stopPropagation();
    setDraggedIdx(idx);
  };

  const handleMouseMove = (e) => {
    if (draggedIdx === null || !containerRef.current || !naturalSize.w) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Convert screen coordinates to natural image coordinates
    const natX = Math.min(Math.max(0, Math.round((mouseX / displaySize.w) * naturalSize.w)), naturalSize.w);
    const natY = Math.min(Math.max(0, Math.round((mouseY / displaySize.h) * naturalSize.h)), naturalSize.h);

    const nextCorners = [...corners];
    nextCorners[draggedIdx] = { x: natX, y: natY };
    setCorners(nextCorners);
  };

  const handleMouseUp = () => {
    if (draggedIdx !== null) {
      updateCorners(corners);
      setDraggedIdx(null);
    }
  };

  function downloadScanned() {
    if (!scannedUrl) return;
    const a = document.createElement("a");
    a.href = scannedUrl;
    a.download = `scanned-document.png`;
    a.click();
  }

  // Corner naming order helper
  const getCornerLabel = (i) => {
    if (i === 0) return "Top-Left";
    if (i === 1) return "Top-Right";
    if (i === 2) return "Bottom-Right";
    return "Bottom-Left";
  };

  return (
    <div className="scanner-wrapper" onMouseUp={handleMouseUp} onMouseMove={handleMouseMove}>
      <div className="scanner-header">
        <span className="scanner-title">DOCUMENT SCANNER</span>
        <div className="scanner-stages">
          {STAGES.map((s) => (
            <button
              key={s.id}
              className={`scanner-stage-pill ${stage === s.id ? "scanner-stage-pill--active" : ""}`}
              onClick={() => {
                if (s.id === 1) setStage(1);
                if (s.id === 2 && corners.length === 4) setStage(2);
                if (s.id === 3 && scannedUrl) setStage(3);
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="scanner-layout">
        {/* Main Work Area */}
        <div className="scanner-workarea">
          {stage < 3 ? (
            <div className="scanner-preview-container" ref={containerRef}>
              <img
                ref={imgRef}
                src={originalPreview}
                alt="Document preview"
                onLoad={onImgLoad}
                draggable={false}
              />
              
              {/* Corner Selection Overlay */}
              {corners.length === 4 && (
                <svg
                  className="scanner-svg-overlay"
                  style={{ width: displaySize.w, height: displaySize.h }}
                >
                  {/* Drawing Polygon Connecting Corners */}
                  <polygon
                    points={corners.map(c => {
                      const sp = scalePoint(c);
                      return `${sp.x},${sp.y}`;
                    }).join(" ")}
                    className="scanner-polygon"
                  />

                  {/* Manual Bounding Handles */}
                  {corners.map((c, i) => {
                    const sp = scalePoint(c);
                    return (
                      <g key={i}>
                        <circle
                          cx={sp.x}
                          cy={sp.y}
                          r={draggedIdx === i ? 10 : 7}
                          className={`scanner-handle ${draggedIdx === i ? "scanner-handle--dragging" : ""}`}
                          onMouseDown={(e) => handleMouseDown(i, e)}
                        />
                        <text
                          x={sp.x}
                          y={sp.y - 12}
                          textAnchor="middle"
                          className="scanner-handle-text"
                        >
                          {getCornerLabel(i)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>
          ) : (
            <div className="scanner-result-container">
              {scannedUrl ? (
                <img src={scannedUrl} alt="Perspective warp output" className="scanner-warped-img" />
              ) : (
                <div className="empty-state">Scan output not generated.</div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar Controls */}
        <div className="scanner-sidebar">
          {status === "loading" && <div className="scanner-status">Processing...</div>}
          {status === "error" && <div className="error">{errorMsg}</div>}

          {stage === 1 && (
            <div className="scanner-sidebar-section">
              <h3>Auto-Detection</h3>
              <p>SeeIT automatically scans the document for edges and identifies the 4 boundary corners.</p>
              <button className="scanner-btn" onClick={autoDetect} disabled={status === "loading"}>
                Run Auto-Detect
              </button>
              {corners.length === 4 && (
                <button className="scanner-btn scanner-btn--primary" onClick={() => setStage(2)}>
                  Proceed to Adjustments
                </button>
              )}
            </div>
          )}

          {stage === 2 && (
            <div className="scanner-sidebar-section">
              <h3>Manual Adjustments</h3>
              <p>Drag the corner handles on the image to match the edges of the document precisely.</p>
              
              <div className="scanner-history-row">
                <button className="viewer-btn" onClick={undo} disabled={historyIndex <= 0} title="Undo">
                  Undo
                </button>
                <button className="viewer-btn" onClick={redo} disabled={historyIndex >= history.length - 1} title="Redo">
                  Redo
                </button>
                <button className="viewer-btn" onClick={reset} disabled={history.length === 0} title="Reset">
                  Reset
                </button>
              </div>

              <button className="scanner-btn scanner-btn--primary" onClick={runWarp} disabled={status === "loading"}>
                Apply Perspective Transform
              </button>
            </div>
          )}

          {stage === 3 && (
            <div className="scanner-sidebar-section">
              <h3>Perspective Corrected Output</h3>
              <p>The document is cropped, normalized, and straightened.</p>
              <button className="scanner-btn scanner-btn--primary" onClick={downloadScanned}>
                Download Scanned PDF/PNG
              </button>
              <button className="scanner-btn" onClick={() => setStage(2)}>
                Back to Adjust
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
