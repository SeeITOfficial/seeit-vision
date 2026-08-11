import { useRef, useState, useCallback, useEffect } from "react";

/**
 * ImageViewer
 * -----------
 * Props:
 *   src         – image URL
 *   alt         – alt text
 *   onLoad      – called with the img element when loaded
 *   processing  – bool, dims image while processing
 *   emptyLabel  – placeholder text when no src
 */
export default function ImageViewer({ src, alt, onLoad, processing, emptyLabel }) {
  const [scale, setScale]         = useState(1);
  const [offset, setOffset]       = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isFullscreen, setIsFullscreen]   = useState(false);
  const panOrigin  = useRef(null);
  const offsetSnap = useRef({ x: 0, y: 0 });
  const containerRef = useRef(null);
  const imgRef       = useRef(null);

  // ── zoom helpers ─────────────────────────────────────────────────────
  const clampScale = (s) => Math.min(Math.max(s, 0.1), 10);

  const zoom = useCallback((delta) => {
    setScale(s => clampScale(s + delta));
  }, []);

  const fit = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const oneToOne = useCallback(() => {
    if (!containerRef.current || !imgRef.current) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    const iw = imgRef.current.naturalWidth;
    const ih = imgRef.current.naturalHeight;
    const newScale = clampScale(iw / (cw || 1));
    setScale(newScale);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Reset view when image changes
  useEffect(() => { fit(); }, [src, fit]);

  // ── mouse wheel zoom ─────────────────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setScale(s => clampScale(s + delta));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // ── pan ──────────────────────────────────────────────────────────────
  const onMouseDown = (e) => {
    if (scale <= 1) return;
    e.preventDefault();
    setIsPanning(true);
    panOrigin.current = { x: e.clientX, y: e.clientY };
    offsetSnap.current = { ...offset };
  };

  const onMouseMove = (e) => {
    if (!isPanning) return;
    const dx = e.clientX - panOrigin.current.x;
    const dy = e.clientY - panOrigin.current.y;
    setOffset({ x: offsetSnap.current.x + dx, y: offsetSnap.current.y + dy });
  };

  const onMouseUp = () => setIsPanning(false);

  // ── fullscreen ────────────────────────────────────────────────────────
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // ── render ────────────────────────────────────────────────────────────
  return (
    <div className="image-viewer">
      {/* Toolbar */}
      <div className="viewer-toolbar">
        <button className="viewer-btn" onClick={() => zoom(0.15)} title="Zoom In">+</button>
        <button className="viewer-btn" onClick={() => zoom(-0.15)} title="Zoom Out">−</button>
        <button className="viewer-btn" onClick={fit} title="Fit">Fit</button>
        <button className="viewer-btn" onClick={oneToOne} title="100%">100%</button>
        <span className="viewer-scale-label">{Math.round(scale * 100)}%</span>
        <button
          className={`viewer-btn viewer-btn--fullscreen ${isFullscreen ? "viewer-btn--active" : ""}`}
          onClick={toggleFullscreen}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? "⊠" : "⛶"}
        </button>
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        className={`image-area viewer-canvas ${isPanning ? "viewer-canvas--panning" : ""} ${scale > 1 ? "viewer-canvas--zoomable" : ""}`}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        {src ? (
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            draggable={false}
            onLoad={(e) => { onLoad?.(e); }}
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              transformOrigin: "center center",
              opacity: processing ? 0.35 : 1,
              transition: isPanning ? "none" : "opacity 0.2s",
              userSelect: "none",
            }}
          />
        ) : (
          <span className="empty-state">{emptyLabel}</span>
        )}
      </div>
    </div>
  );
}
