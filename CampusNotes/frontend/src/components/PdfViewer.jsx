import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Icon from './ui/Icon';
import { Skeleton } from './ui/Skeleton';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];

/** In-app PDF reader (PDF.js): page navigation, zoom, fullscreen. `blob` is a PDF Blob. */
export default function PdfViewer({ blob, toolbarExtra }) {
  const wrapRef = useRef(null);
  const areaRef = useRef(null);
  const canvasRef = useRef(null);
  const [doc, setDoc] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [err, setErr] = useState('');
  const [rendering, setRendering] = useState(false);
  const [full, setFull] = useState(false);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    let cancelled = false; let loaded = null;
    setDoc(null); setErr(''); setPage(1);
    blob.arrayBuffer().then((buf) => {
      loaded = pdfjs.getDocument({ data: new Uint8Array(buf) });
      return loaded.promise;
    }).then((d) => { if (!cancelled) { setDoc(d); setPages(d.numPages); } })
      .catch(() => !cancelled && setErr('This PDF could not be displayed. Try downloading it instead.'));
    return () => { cancelled = true; loaded?.destroy?.(); };
  }, [blob]);

  useEffect(() => {
    const el = areaRef.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el); setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!doc || !width) return undefined;
    let task; let cancelled = false;
    setRendering(true);
    doc.getPage(page).then((p) => {
      const base = p.getViewport({ scale: 1 });
      const fit = Math.max(200, width - 32) / base.width;
      const viewport = p.getViewport({ scale: fit * zoom });
      const dpr = window.devicePixelRatio || 1;
      const canvas = canvasRef.current; if (!canvas || cancelled) return undefined;
      canvas.width = Math.floor(viewport.width * dpr); canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`; canvas.style.height = `${Math.floor(viewport.height)}px`;
      task = p.render({ canvasContext: canvas.getContext('2d'), viewport, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null });
      return task.promise;
    }).catch((e) => { if (e?.name !== 'RenderingCancelledException') setErr('Could not render this page.'); })
      .finally(() => !cancelled && setRendering(false));
    return () => { cancelled = true; task?.cancel(); };
  }, [doc, page, zoom, width]);

  const go = useCallback((n) => setPage((p) => Math.min(Math.max(1, typeof n === 'function' ? n(p) : n), pages || 1)), [pages]);
  const zoomBy = (dir) => setZoom((z) => {
    const i = ZOOMS.findIndex((v) => v >= z - 0.001);
    return ZOOMS[Math.min(Math.max(i + dir, 0), ZOOMS.length - 1)];
  });

  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go((p) => p + 1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') go((p) => p - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : wrapRef.current?.requestFullscreen?.());

  const tbtn = 'inline-flex items-center justify-center w-9 h-9 rounded text-light-on-surface-variant hover:bg-light-surface-container disabled:opacity-40';
  return (
    <div ref={wrapRef} className="flex flex-col bg-light-surface-container-low border border-light-outline-variant rounded-md overflow-hidden" style={full ? { height: '100vh' } : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm px-gutter-md py-2 bg-light-surface border-b border-light-outline-variant">
        <div className="flex items-center gap-1">
          <button className={tbtn} onClick={() => go((p) => p - 1)} disabled={page <= 1} aria-label="Previous page"><Icon name="chevron_left" className="text-[22px]" /></button>
          <span className="font-body text-body-md text-light-on-surface tabular-nums flex items-center gap-1">
            <input aria-label="Page number" value={page} onChange={(e) => { const n = parseInt(e.target.value || '1', 10); if (!Number.isNaN(n)) go(n); }}
              className="w-12 text-center rounded border border-light-outline-variant bg-light-surface py-1 font-body text-body-md" /> / {pages || '–'}
          </span>
          <button className={tbtn} onClick={() => go((p) => p + 1)} disabled={page >= pages} aria-label="Next page"><Icon name="chevron_right" className="text-[22px]" /></button>
        </div>
        <div className="flex items-center gap-1">
          <button className={tbtn} onClick={() => zoomBy(-1)} disabled={zoom <= ZOOMS[0]} aria-label="Zoom out"><Icon name="zoom_out" className="text-[22px]" /></button>
          <button onClick={() => setZoom(1)} className="px-2 h-9 rounded font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container tabular-nums" aria-label="Reset zoom">{Math.round(zoom * 100)}%</button>
          <button className={tbtn} onClick={() => zoomBy(1)} disabled={zoom >= ZOOMS[ZOOMS.length - 1]} aria-label="Zoom in"><Icon name="zoom_in" className="text-[22px]" /></button>
          <button className={tbtn} onClick={toggleFull} aria-label={full ? 'Exit full screen' : 'Full screen'}><Icon name={full ? 'fullscreen_exit' : 'fullscreen'} className="text-[22px]" /></button>
          {toolbarExtra}
        </div>
      </div>
      <div ref={areaRef} className="overflow-auto flex-1 flex justify-center p-gutter-md" style={{ minHeight: full ? 0 : '70vh', maxHeight: full ? 'none' : '78vh' }}>
        {err ? <p role="alert" className="self-center font-body text-body-md text-light-error">{err}</p>
          : !doc ? <Skeleton className="h-[60vh] w-full max-w-2xl" />
            : <canvas ref={canvasRef} className={`bg-white shadow-md self-start ${rendering ? 'opacity-80' : ''}`} aria-label={`Page ${page} of ${pages}`} />}
      </div>
    </div>
  );
}
