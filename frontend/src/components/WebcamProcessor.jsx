import { useRef, useState, useEffect, useCallback } from "react";

const PROCESS_INTERVAL_MS = 200;

/**
 * WebcamProcessor
 * Props:
 *   operation  – current operation string
 *   params     – current params object
 */
export default function WebcamProcessor({ operation, params }) {
  const videoRef    = useRef(null);
  const canvasRef   = useRef(null);
  const streamRef   = useRef(null);
  const timerRef    = useRef(null);
  const busyRef     = useRef(false);

  const [active,    setActive]    = useState(false);
  const [resultSrc, setResultSrc] = useState(null);
  const [fps,       setFps]       = useState(0);
  const [latency,   setLatency]   = useState(null);
  const [error,     setError]     = useState("");
  const fpsCountRef = useRef(0);
  const fpsTimerRef = useRef(null);

  // ── start / stop ────────────────────────────────────────────────────────────
  async function startCamera() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setActive(true);
    } catch (e) {
      setError("Camera access denied or unavailable: " + e.message);
    }
  }

  function stopCamera() {
    clearInterval(timerRef.current);
    clearInterval(fpsTimerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setActive(false);
    setResultSrc(null);
    setFps(0);
    setLatency(null);
  }

  // ── capture + send frame ────────────────────────────────────────────────────
  const captureAndSend = useCallback(async () => {
    if (busyRef.current) return;      // skip frame – backend still processing
    if (!videoRef.current || !canvasRef.current) return;

    const video  = videoRef.current;
    if (video.readyState < 2) return; // not yet playing

    const canvas = canvasRef.current;
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      busyRef.current = true;
      const t0 = performance.now();
      try {
        const fd = new FormData();
        fd.append("image", blob, "frame.jpg");
        fd.append("operation", operation);
        Object.entries(params).forEach(([k, v]) => fd.append(k, v));

        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/process`, { method: "POST", body: fd });
        if (res.ok) {
          const resultBlob = await res.blob();
          setResultSrc(url => {
            if (url) URL.revokeObjectURL(url);
            return URL.createObjectURL(resultBlob);
          });
          setLatency(Math.round(performance.now() - t0));
          fpsCountRef.current += 1;
        }
      } catch (_) { /* non-critical */ } finally {
        busyRef.current = false;
      }
    }, "image/jpeg", 0.8);
  }, [operation, params]);

  // ── interval loop ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!active) return;
    timerRef.current = setInterval(captureAndSend, PROCESS_INTERVAL_MS);
    fpsTimerRef.current = setInterval(() => {
      setFps(fpsCountRef.current);
      fpsCountRef.current = 0;
    }, 1000);
    return () => {
      clearInterval(timerRef.current);
      clearInterval(fpsTimerRef.current);
    };
  }, [active, captureAndSend]);

  // clean up on unmount
  useEffect(() => () => stopCamera(), []);

  return (
    <div className="webcam-wrapper">
      <div className="webcam-header">
        <span className="webcam-title">WEBCAM MODE</span>
        <div className="webcam-meta">
          {active && (
            <>
              <span className="webcam-badge webcam-badge--live">● LIVE</span>
              <span className="webcam-stat">{fps} fps processed</span>
              {latency && <span className="webcam-stat">{latency} ms/frame</span>}
            </>
          )}
        </div>
        <div style={{ marginLeft: "auto" }}>
          {!active
            ? <button className="scanner-btn scanner-btn--primary" onClick={startCamera}>Start Camera</button>
            : <button className="scanner-btn" onClick={stopCamera}>Stop Camera</button>
          }
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="webcam-panels">
        {/* Live feed */}
        <div className="webcam-panel">
          <div className="webcam-panel-label">Live Feed</div>
          <div className="webcam-video-area">
            <video
              ref={videoRef}
              className="webcam-video"
              autoPlay
              muted
              playsInline
              style={{ display: active ? "block" : "none" }}
            />
            {!active && <span className="empty-state">Camera not started</span>}
          </div>
        </div>

        {/* Processed output */}
        <div className="webcam-panel">
          <div className="webcam-panel-label">
            Processed — {operation}
          </div>
          <div className="webcam-video-area">
            {resultSrc
              ? <img src={resultSrc} alt="Processed frame" className="webcam-result-img" />
              : <span className="empty-state">{active ? "Processing..." : "Start camera to see output"}</span>
            }
          </div>
        </div>
      </div>

      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} style={{ display: "none" }} />
    </div>
  );
}
