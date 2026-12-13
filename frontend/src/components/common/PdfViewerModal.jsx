import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadPdfjs } from '../../services/pdfTextExtractor';

/**
 * Penampil PDF di dalam laman (tanpa membuka tab baru), dirender dengan pdf.js
 * agar konsisten di desktop maupun mobile. Halaman dirender bertahap saat terlihat.
 */
export default function PdfViewerModal({
  isOpen,
  url,
  title = 'Dokumen PDF',
  subtitle = '',
  downloadName,
  onClose,
}) {
  const scrollRef = useRef(null);
  const [doc, setDoc] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [baseSize, setBaseSize] = useState({ width: 595, height: 842 });
  const [containerWidth, setContainerWidth] = useState(800);
  const [zoom, setZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  // Muat dokumen
  useEffect(() => {
    if (!isOpen || !url) return undefined;
    let cancelled = false;
    let loadingTask = null;
    let loadedDoc = null;

    setStatus('loading');
    setDoc(null);
    setZoom(1);
    setCurrentPage(1);

    loadPdfjs()
      .then((pdfjs) => {
        loadingTask = pdfjs.getDocument({ url });
        return loadingTask.promise;
      })
      .then(async (pdf) => {
        loadedDoc = pdf;
        const first = await pdf.getPage(1);
        const vp = first.getViewport({ scale: 1 });
        if (cancelled) return;
        setBaseSize({ width: vp.width, height: vp.height });
        setDoc(pdf);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      loadingTask?.destroy?.();
      loadedDoc?.destroy?.();
    };
  }, [isOpen, url]);

  // Kunci scroll body, Escape untuk menutup
  useEffect(() => {
    if (!isOpen) return undefined;
    // Fase capture di document + stopPropagation: Esc hanya menutup penampil,
    // tidak ikut menutup modal form di belakangnya.
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKey, true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prev;
    };
  }, [isOpen, onClose]);

  // Ukur lebar area baca
  useEffect(() => {
    if (!isOpen || !scrollRef.current) return undefined;
    const el = scrollRef.current;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, status]);

  const pageWidth = Math.max(
    240,
    Math.min(containerWidth - 32, 900) * zoom
  );

  const changeZoom = (delta) =>
    setZoom((z) => Math.min(2.5, Math.max(0.5, Math.round((z + delta) * 100) / 100)));

  const handleVisible = useCallback((pageNumber) => setCurrentPage(pageNumber), []);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-[#071A12]/90 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Penampil dokumen ${title}`}
    >
      {/* TOOLBAR */}
      <div className="pt-safe flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-2.5 bg-[#071A12] border-b border-[#1E4D37] text-white shadow-lg">
        <span className="hidden sm:flex w-9 h-9 rounded-xl bg-[#F5A623]/15 border border-[#F5A623]/30 text-[#F5A623] items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[20px]">picture_as_pdf</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold truncate text-white">{title}</p>
          <p className="text-[11px] text-[#D1FAE5]/80 truncate">
            {subtitle}
            {status === 'ready' && doc
              ? `${subtitle ? ' · ' : ''}Halaman ${currentPage} dari ${doc.numPages}`
              : ''}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <ToolbarButton
            icon="zoom_out"
            label="Perkecil"
            onClick={() => changeZoom(-0.25)}
            disabled={zoom <= 0.5 || status !== 'ready'}
          />
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="hidden sm:inline-block w-14 text-xs font-semibold text-[#D1FAE5] hover:text-[#F5A623]"
            title="Kembalikan ukuran"
          >
            {Math.round(zoom * 100)}%
          </button>
          <ToolbarButton
            icon="zoom_in"
            label="Perbesar"
            onClick={() => changeZoom(0.25)}
            disabled={zoom >= 2.5 || status !== 'ready'}
          />
          <a
            href={url}
            download={downloadName || true}
            className="ml-1 inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#F5A623] hover:bg-[#FFB400] text-[#061A11] text-xs font-bold transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span className="hidden sm:inline">Unduh</span>
          </a>
          <ToolbarButton icon="close" label="Tutup" onClick={onClose} />
        </div>
      </div>

      {/* AREA BACA */}
      <div ref={scrollRef} className="relative flex-1 overflow-auto overscroll-contain pb-safe">
        {status === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-emerald-50">
            <span className="w-8 h-8 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
            <p className="text-sm">Memuat dokumen…</p>
          </div>
        )}
        {status === 'error' && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div className="max-w-sm text-center bg-[#0E2B1E] border border-[#1E4D37] rounded-2xl p-6 shadow-xl">
              <span className="material-symbols-outlined text-[36px] text-rose-400">error</span>
              <p className="mt-2 font-semibold text-white">Dokumen tidak dapat ditampilkan.</p>
              <p className="mt-1 text-sm text-[#CBD5E1]">
                Silakan unduh dokumen untuk membukanya di perangkat Anda.
              </p>
            </div>
          </div>
        )}
        {status === 'ready' && doc && (
          <div className="flex flex-col items-center gap-4 py-4 px-4 min-w-fit">
            {Array.from({ length: doc.numPages }, (_, i) => (
              <PdfPage
                key={`${url}-${i + 1}`}
                doc={doc}
                pageNumber={i + 1}
                width={pageWidth}
                ratio={baseSize.height / baseSize.width}
                root={scrollRef.current}
                onVisible={handleVisible}
              />
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

function ToolbarButton({ icon, label, onClick, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="w-9 h-9 rounded-xl flex items-center justify-center text-emerald-50 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
    >
      <span className="material-symbols-outlined text-[20px]">{icon}</span>
    </button>
  );
}

function PdfPage({ doc, pageNumber, width, ratio, root, onVisible }) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const [near, setNear] = useState(pageNumber <= 2);
  const [pageRatio, setPageRatio] = useState(ratio);

  // Render saat mendekati area pandang; laporkan halaman yang sedang dibaca
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return undefined;
    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { root, rootMargin: '600px 0px' }
    );
    const visibleObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onVisible(pageNumber);
      },
      { root, threshold: 0.5 }
    );
    nearObserver.observe(el);
    visibleObserver.observe(el);
    return () => {
      nearObserver.disconnect();
      visibleObserver.disconnect();
    };
  }, [root, pageNumber, onVisible]);

  useEffect(() => {
    if (!near) return undefined;
    let cancelled = false;
    let renderTask = null;

    doc.getPage(pageNumber).then((page) => {
      if (cancelled || !canvasRef.current) return;
      const base = page.getViewport({ scale: 1 });
      setPageRatio(base.height / base.width);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (width / base.width) * dpr });
      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      renderTask = page.render({ canvasContext: canvas.getContext('2d'), viewport });
      renderTask.promise.catch(() => {});
    });

    return () => {
      cancelled = true;
      renderTask?.cancel?.();
    };
  }, [near, doc, pageNumber, width]);

  return (
    <div
      ref={wrapperRef}
      className="relative bg-white shadow-[0_8px_30px_-10px_rgba(0,0,0,0.5)]"
      style={{ width, height: width * pageRatio }}
    >
      {!near && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-300">
          Halaman {pageNumber}
        </div>
      )}
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
