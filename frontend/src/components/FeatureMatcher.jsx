import { useRef, useState } from "react";

const DETECTORS = ["SIFT", "ORB"];
const MATCHERS  = ["FLANN", "BFMatcher"];

/**
 * FeatureMatcher
 * Props:
 *   defaultFileA – File | null  (currently uploaded image in Standard mode)
 */
export default function FeatureMatcher({ defaultFileA }) {
  const [fileA, setFileA] = useState(defaultFileA || null);
  const [fileB, setFileB] = useState(null);
  const [previewA, setPreviewA] = useState(defaultFileA ? URL.createObjectURL(defaultFileA) : null);
  const [previewB, setPreviewB] = useState(null);

  const [detector, setDetector] = useState("SIFT");
  const [matcher,  setMatcher]  = useState("FLANN");
  const [ratio,    setRatio]    = useState(0.75);

  const [resultSrc,  setResultSrc]  = useState(null);
  const [stats,      setStats]      = useState(null);
  const [status,     setStatus]     = useState("idle"); // idle | loading | done | error
  const [errorMsg,   setErrorMsg]   = useState("");

  const inputA = useRef(null);
  const inputB = useRef(null);

  function pickFile(which) {
    (which === "A" ? inputA : inputB).current?.click();
  }

  function handleFile(which, file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (which === "A") { setFileA(file); setPreviewA(url); }
    else               { setFileB(file); setPreviewB(url); }
    setResultSrc(null);
    setStats(null);
    setStatus("idle");
  }

  async function runMatch() {
    if (!fileA || !fileB) return;
    setStatus("loading");
    setErrorMsg("");
    setResultSrc(null);
    setStats(null);

    try {
      const fd = new FormData();
      fd.append("image_a",  fileA);
      fd.append("image_b",  fileB);
      fd.append("detector", detector);
      fd.append("matcher",  matcher);
      fd.append("ratio",    ratio);

      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/match`, { method: "POST", body: fd });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Matching failed");
      }

      const blob = await res.blob();
      setResultSrc(URL.createObjectURL(blob));
      setStats({
        matches:  res.headers.get("X-Match-Count"),
        kpA:      res.headers.get("X-KP-A"),
        kpB:      res.headers.get("X-KP-B"),
        meanDist: res.headers.get("X-Mean-Dist"),
      });
      setStatus("done");
    } catch (e) {
      setErrorMsg(e.message);
      setStatus("error");
    }
  }

  return (
    <div className="matcher-wrapper">
      <div className="matcher-header">
        <span className="matcher-title">FEATURE MATCHING</span>
        <span className="matcher-subtitle">
          Upload two images and find corresponding feature points between them.
        </span>
      </div>

      {/* Upload zones */}
      <div className="matcher-uploads">
        {[{ which: "A", file: fileA, preview: previewA, ref: inputA },
          { which: "B", file: fileB, preview: previewB, ref: inputB }].map(({ which, file, preview, ref }) => (
          <div key={which} className="matcher-upload-zone" onClick={() => pickFile(which)}>
            <input
              ref={ref}
              type="file"
              accept="image/*"
              className="file-input-hidden"
              onChange={(e) => handleFile(which, e.target.files?.[0])}
            />
            {preview ? (
              <>
                <img src={preview} alt={`Image ${which}`} className="matcher-preview-img" />
                <span className="matcher-zone-label">Image {which} — click to change</span>
              </>
            ) : (
              <div className="matcher-upload-placeholder">
                <div className="matcher-upload-icon">↑</div>
                <div className="matcher-upload-text">Image {which}</div>
                <div className="matcher-upload-hint">Click to upload</div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="matcher-controls">
        <div className="matcher-control-group">
          <label className="matcher-label">Detector</label>
          <div className="matcher-select-row">
            {DETECTORS.map(d => (
              <button
                key={d}
                className={`matcher-chip ${detector === d ? "matcher-chip--active" : ""}`}
                onClick={() => setDetector(d)}
              >{d}</button>
            ))}
          </div>
        </div>

        <div className="matcher-control-group">
          <label className="matcher-label">Matcher</label>
          <div className="matcher-select-row">
            {MATCHERS.map(m => (
              <button
                key={m}
                className={`matcher-chip ${matcher === m ? "matcher-chip--active" : ""}`}
                onClick={() => setMatcher(m)}
              >{m}</button>
            ))}
          </div>
        </div>

        <div className="matcher-control-group">
          <label className="matcher-label">
            Lowe Ratio
            <span className="matcher-ratio-val">{ratio.toFixed(2)}</span>
          </label>
          <div className="parameter-slider-row">
            <button className="parameter-step-btn" onClick={() => setRatio(r => Math.max(0.3, +(r - 0.05).toFixed(2)))}>−</button>
            <input
              type="range" min={0.3} max={0.99} step={0.01}
              value={ratio}
              onChange={e => setRatio(+e.target.value)}
            />
            <button className="parameter-step-btn" onClick={() => setRatio(r => Math.min(0.99, +(r + 0.05).toFixed(2)))}>+</button>
          </div>
        </div>

        <button
          className="matcher-run-btn"
          disabled={!fileA || !fileB || status === "loading"}
          onClick={runMatch}
        >
          {status === "loading" ? "Matching…" : "Match"}
        </button>
      </div>

      {/* Error */}
      {status === "error" && (
        <div className="error" style={{ margin: "0 0 16px" }}>
          <strong>Error:</strong> {errorMsg}
        </div>
      )}

      {/* Result */}
      {resultSrc && (
        <div className="matcher-result">
          <img src={resultSrc} alt="Match result" className="matcher-result-img" />

          {stats && (
            <div className="matcher-stats">
              <div className="matcher-stat">
                <span className="matcher-stat-val">{stats.matches}</span>
                <span className="matcher-stat-label">Good Matches</span>
              </div>
              <div className="matcher-stat">
                <span className="matcher-stat-val">{stats.kpA}</span>
                <span className="matcher-stat-label">Keypoints A</span>
              </div>
              <div className="matcher-stat">
                <span className="matcher-stat-val">{stats.kpB}</span>
                <span className="matcher-stat-label">Keypoints B</span>
              </div>
              <div className="matcher-stat">
                <span className="matcher-stat-val">{stats.meanDist}</span>
                <span className="matcher-stat-label">Mean Distance</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
