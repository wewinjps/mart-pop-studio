/* ============================================================
 * 마트팝 프로 — 팩스 전송용 변환 & 공유 (2026-12-17 · #46469·#46483)
 *
 * 무엇을 하나
 *   현재 POP을 팩스에서 번지지 않게 **고대비 흑백 A4(300dpi) PNG/PDF**로 바꾸고,
 *   폰에서는 navigator.share 로 모바일팩스 앱에 1탭 전달(미지원이면 즉시 다운로드 + 안내).
 *
 * 정직하게 지키는 선
 *   · 서버에서 PSTN 팩스를 쏘는 척하지 않는다. 이 앱은 '보내기 좋은 파일'을 만들 뿐이고,
 *     실제 발송은 폰에 설치된 외부 팩스 서비스가 한다.
 *   · 마트팝 프로의 변환·공유는 무료. 외부 서비스 요금은 그 서비스 정책을 따른다(본인 판단·명의).
 *   · 팩스 수신 출력은 흑백이 표준 — 컬러 그대로는 이미지·PDF 공유로 보낸다.
 * ============================================================ */
const A4 = { w: 2480, h: 3508, margin: 120 };   // 300dpi A4

function qs(s) { return document.querySelector(s); }

function toast(m) { const b = window.__mpstudio; if (b && b.toast) b.toast(m); }

/* ── 변환: 회색조 → 베이어 디더(고대비 1비트) ─────────────── */
const BAYER8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];

function toFaxPage(srcCanvas, contrast = 1.35) {
  const cv = document.createElement('canvas');
  cv.width = A4.w; cv.height = A4.h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, A4.w, A4.h);

  // POP 비율 유지해 여백 안에 꽉 차게
  const sw = srcCanvas.width, sh = srcCanvas.height;
  const maxW = A4.w - A4.margin * 2, maxH = A4.h - A4.margin * 2;
  const k = Math.min(maxW / sw, maxH / sh);
  const dw = Math.round(sw * k), dh = Math.round(sh * k);
  const dx = Math.round((A4.w - dw) / 2), dy = Math.round((A4.h - dh) / 2);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(srcCanvas, dx, dy, dw, dh);

  // 회색조 + 대비 + 디더 → 순흑/순백
  let img;
  try { img = ctx.getImageData(0, 0, A4.w, A4.h); } catch (e) { return cv; }   // CORS 사진이면 원본 유지
  const d = img.data;
  const W = A4.w;
  for (let y = 0; y < A4.h; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      let g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      g = (g - 128) * contrast + 128;                    // 대비
      const t = (BAYER8[(y & 7) * 8 + (x & 7)] + 0.5) / 64 * 255;
      const v = g > t ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

function pageToBlob(cv, type = 'image/png', q = 0.92) {
  return new Promise((res) => cv.toBlob((b) => res(b), type, q));
}

/* ── 최소 PDF(1페이지, 회색조 JPEG) ───────────────────────── */
function buildPdf(jpegBytes, wPt = 595.28, hPt = 841.89) {
  const enc = new TextEncoder();
  const parts = [];
  let len = 0;
  const push = (v) => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); len += b.length; };
  const xref = [];
  const obj = (body) => { xref.push(len); push(body); };

  push('%PDF-1.4\n');
  obj('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  obj('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  obj(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt.toFixed(2)} ${hPt.toFixed(2)}] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>\nendobj\n`);
  const content = `q\n${wPt.toFixed(2)} 0 0 ${hPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  obj(`4 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);
  xref.push(len);
  push(`5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${A4.w} /Height ${A4.h} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
  push(jpegBytes);
  push('\nendstream\nendobj\n');
  const xrefPos = len;
  let table = `xref\n0 ${xref.length + 1}\n0000000000 65535 f \n`;
  xref.forEach((p) => { table += String(p).padStart(10, '0') + ' 00000 n \n'; });
  push(table);
  push(`trailer\n<< /Size ${xref.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);
  const out = new Uint8Array(len);
  let o = 0;
  parts.forEach((b) => { out.set(b, o); o += b.length; });
  return out;
}

function download(blob, name) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

/* ── 모달 ──────────────────────────────────────────────── */
function modal(boxBuilder) {
  const mask = document.createElement('div');
  mask.className = 'mpMask';
  const box = document.createElement('div');
  box.className = 'mpBox fax-box';
  const x = document.createElement('button'); x.className = 'mpX'; x.type = 'button'; x.textContent = '✕';
  const close = () => { mask.remove(); document.body.style.overflow = ''; };
  x.onclick = close;
  mask.onclick = (e) => { if (e.target === mask) close(); };
  box.appendChild(x);
  boxBuilder(box, close);
  mask.appendChild(box);
  document.body.appendChild(mask);
  document.body.style.overflow = 'hidden';
  return { mask, box, close };
}

async function openFax() {
  if (!gateCheck('팩스용 PDF·이미지 변환')) return;
  const b = window.__mpstudio;
  const src = b && b.canvas ? b.canvas() : qs('#popCanvas');
  if (!src) { toast('POP 화면을 먼저 만들어 주세요.'); return; }
  const page = toFaxPage(src);
  const png = await pageToBlob(page, 'image/png');
  const jpg = await pageToBlob(page, 'image/jpeg', 0.92);
  if (!png || !jpg) { toast('팩스용 파일을 만들지 못했습니다.'); return; }
  const pdfBytes = buildPdf(new Uint8Array(await jpg.arrayBuffer()));
  const pdf = new Blob([pdfBytes], { type: 'application/pdf' });
  const mart = ((b && b.snapshot ? b.snapshot().mart : '') || '마트').replace(/[\\/:*?"<>|\s]+/g, '');
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const base = `${mart}_팩스용_A4_${stamp}`;

  modal((box, close) => {
    const h = document.createElement('h2'); h.textContent = '📠 팩스 전송용 변환 & 공유';
    box.appendChild(h);
    const sub = document.createElement('p'); sub.className = 'sub';
    sub.textContent = '현재 POP을 팩스에서 번지지 않도록 고대비 흑백 A4(300dpi) PNG·PDF로 바꿨습니다.';
    box.appendChild(sub);

    const prev = document.createElement('img');
    prev.className = 'fax-prev';
    prev.alt = '팩스용 미리보기';
    prev.src = page.toDataURL('image/png');
    box.appendChild(prev);

    const rows = document.createElement('div');
    rows.className = 'fax-rows';
    const line = (k, v) => {
      const p = document.createElement('p');
      const b1 = document.createElement('b'); b1.textContent = k + ' ';
      p.appendChild(b1); p.appendChild(document.createTextNode(v));
      rows.appendChild(p);
    };
    line('무료:', '이 변환과 기기 공유는 마트팝 프로 기능으로 무료입니다.');
    line('유료 안내:', '실제 팩스 발송은 폰에 설치된 모바일팩스 앱·웹 팩스 같은 외부 서비스에서 이뤄지며, 그 서비스 정책에 따라 건당·충전 요금이 붙을 수 있습니다. 발송과 결제는 사장님 본인 판단·명의로 직접 진행됩니다. 마트팝 프로는 팩스 요금을 대신 청구하지 않고 발신을 중계하지 않습니다.');
    line('컬러 안내:', '일반 팩스 수신 출력은 흑백이 표준입니다. 컬러 원본 그대로 보내려면 아래 「이미지·PDF 공유(카톡·문자)」를 쓰세요.');
    box.appendChild(rows);

    const act = document.createElement('div');
    act.className = 'act';
    act.style.flexWrap = 'wrap';

    const shareBtn = document.createElement('button');
    shareBtn.className = 'primary';
    shareBtn.type = 'button';
    shareBtn.textContent = '📲 공유하기 (모바일팩스·카톡)';
    shareBtn.addEventListener('click', async () => {
      const file = new File([pdfBytes], base + '.pdf', { type: 'application/pdf' });
      const filePng = new File([png], base + '.png', { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: base, text: '팩스로 보낼 A4 흑백 PDF입니다.' });
          return;
        }
        if (navigator.canShare && navigator.canShare({ files: [filePng] })) {
          await navigator.share({ files: [filePng], title: base, text: '팩스로 보낼 A4 흑백 PNG입니다.' });
          return;
        }
        download(pdf, base + '.pdf');
        download(png, base + '.png');
        toast('공유를 지원하지 않는 브라우저라 파일을 내려받았습니다. 모바일팩스 앱에서 이미지/PDF 선택으로 보내세요.');
      } catch (e) {
        if (String(e && e.name) !== 'AbortError') {
          download(pdf, base + '.pdf');
          toast('모바일팩스 앱에서 방금 내려받은 PDF를 선택해 보내세요.');
        }
      }
    });

    const pngBtn = document.createElement('button');
    pngBtn.type = 'button'; pngBtn.textContent = '🖼 PNG 저장';
    pngBtn.addEventListener('click', () => { download(png, base + '.png'); toast('A4 흑백 PNG를 저장했습니다.'); });

    const pdfBtn = document.createElement('button');
    pdfBtn.type = 'button'; pdfBtn.textContent = '📄 PDF 저장';
    pdfBtn.addEventListener('click', () => { download(pdf, base + '.pdf'); toast('A4 흑백 PDF를 저장했습니다.'); });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button'; closeBtn.textContent = '닫기'; closeBtn.onclick = close;

    act.appendChild(shareBtn); act.appendChild(pdfBtn); act.appendChild(pngBtn); act.appendChild(closeBtn);
    box.appendChild(act);

    const tip = document.createElement('p'); tip.className = 'save-note'; tip.style.marginTop = '10px';
    tip.textContent = '공유 창이 안 뜨면 파일이 자동으로 내려받힙니다. 모바일팩스 앱 → 보내기 → 파일 선택에서 방금 받은 PDF/PNG를 고르면 됩니다.';
    box.appendChild(tip);
  });
}

function boot() {
  const btn = qs('#btnFax');
  if (btn) btn.addEventListener('click', openFax);
}

/* 상용화 게이트 — app.js 의 commercialGate(평생무료 회원·관리자 통과, 미리보기 → 가입 안내, 만료 → 유료 전환 안내)를 우선 사용 */
function gateCheck(action) {
  const b = window.__mpstudio;
  if (b && typeof b.gate === 'function') return b.gate(action);
  if (window.__mpsGate && typeof window.__mpsGate.check === 'function') return window.__mpsGate.check(action);
  return true;
}

document.addEventListener('DOMContentLoaded', boot);

export { openFax, toFaxPage, buildPdf };
