// Ekstraksi teks PDF di browser menggunakan pdf.js (dimuat hanya saat dibutuhkan).

let pdfjsPromise = null;

export async function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

/**
 * Membaca seluruh teks dari file PDF.
 * @param {File} file
 * @param {{ maxPages?: number }} options
 * @returns {Promise<{ text: string, numPages: number }>}
 */
export async function extractPdfText(file, { maxPages = 80 } = {}) {
  const pdfjs = await loadPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  try {
    const pages = Math.min(doc.numPages, maxPages);
    const parts = [];
    for (let i = 1; i <= pages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      parts.push(content.items.map((item) => item.str).join(' '));
    }
    return { text: parts.join('\n'), numPages: doc.numPages };
  } finally {
    doc.destroy();
  }
}
