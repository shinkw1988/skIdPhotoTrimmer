// =========================================================================
// アプリケーション状態
// =========================================================================
const state = {
  image: null,          // HTMLImageElement
  originalName: '',     // 元ファイル名（拡張子なし）
  originalBytes: 0,     // 元ファイルサイズ（bytes）
  presetKey: 'resume',
  showGuide: true,
  offsetX: 0,
  offsetY: 0,
  baseScale: 1,
  zoom: 1,
  rotation: 0,
  flipH: false,
  brightness: 100,
  contrast: 100,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0,
  startOffsetX: 0,
  startOffsetY: 0
};

// DOM要素
const fileInput = document.getElementById('fileInput');
const uploadBtnText = document.getElementById('uploadBtnText');
const dropZone = document.getElementById('dropZone');
const canvasWrapper = document.getElementById('canvasWrapper');
const editorCanvas = document.getElementById('editorCanvas');
const ctx = editorCanvas.getContext('2d');
const guideOverlay = document.getElementById('guideOverlay');
const emptyPrompt = document.getElementById('emptyPrompt');
const toggleGuideBtn = document.getElementById('toggleGuideBtn');
const clearImageBtn = document.getElementById('clearImageBtn');
const currentSizeBadge = document.getElementById('currentSizeBadge');
const presetBtns = document.querySelectorAll('.preset-btn');

const zoomSlider = document.getElementById('zoomSlider');
const zoomValue = document.getElementById('zoomValue');
const rotateSlider = document.getElementById('rotateSlider');
const rotateValue = document.getElementById('rotateValue');
const flipHBtn = document.getElementById('flipHBtn');
const fitBtn = document.getElementById('fitBtn');
const resetTransformBtn = document.getElementById('resetTransformBtn');

const brightnessSlider = document.getElementById('brightnessSlider');
const brightnessValue = document.getElementById('brightnessValue');
const contrastSlider = document.getElementById('contrastSlider');
const contrastValue = document.getElementById('contrastValue');
const resetFilterBtn = document.getElementById('resetFilterBtn');

const formatSelect = document.getElementById('formatSelect');
const resolutionSelect = document.getElementById('resolutionSelect');
const downloadBtn = document.getElementById('downloadBtn');
const saveFilenamePreview = document.getElementById('saveFilenamePreview');

// サイズ比較パネルDOM
const origFileSizeEl = document.getElementById('origFileSize');
const origResolutionEl = document.getElementById('origResolution');
const outFileSizeEl = document.getElementById('outFileSize');
const outResolutionEl = document.getElementById('outResolution');
const sizeDiffBadgeEl = document.getElementById('sizeDiffBadge');

const toast = document.getElementById('toast');
const toastInner = document.getElementById('toastInner');
let toastTimer = null;
let sizeCalcTimer = null;

// =========================================================================
// ユーティリティ関数
// =========================================================================
function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function getOutputDimensions(preset) {
  const isHigh = resolutionSelect.value === 'high';
  return {
    outW: isHigh ? preset.highWidth : preset.webWidth,
    outH: isHigh ? preset.highHeight : preset.webHeight,
    isHigh
  };
}

function getOutputFilename() {
  const preset = PRESETS[state.presetKey];
  const { outW, outH } = getOutputDimensions(preset);
  const ext = formatSelect.value === 'image/png' ? 'png' : 'jpg';
  const baseName = state.originalName || preset.filename;
  return `${baseName}_${outW}x${outH}.${ext}`;
}

function updateFilenamePreview() {
  if (!state.image) {
    saveFilenamePreview.textContent = '※ ガイド線は保存画像には含まれません';
  } else {
    saveFilenamePreview.textContent = `保存名: ${getOutputFilename()}（ガイド線なし）`;
  }
}

function showToast(message) {
  toastInner.textContent = message;
  toast.classList.remove('opacity-0', 'translate-y-2');
  toast.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', 'translate-y-2');
  }, 2600);
}

// =========================================================================
// SVGガイドオーバーレイ更新（縦横比に応じて楕円の歪みを防ぐ）
// =========================================================================
function updateGuideOverlay() {
  const preset = PRESETS[state.presetKey];
  const vh = 100;
  const vw = Number(((preset.ratioW / preset.ratioH) * vh).toFixed(2));
  const cx = vw / 2;
  const headY = 12;
  const eyeY = 40;
  const chinY = 71;
  const rx = Math.min(22, vw * 0.29);
  const ry = 28;
  const ellipseCy = 43;

  const lineStart = Math.max(4, vw * 0.14);
  const lineEnd = Math.min(vw - 12, vw * 0.84);
  const labelX = lineEnd + 1.4;

  guideOverlay.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
  guideOverlay.innerHTML = `
    <line x1="${cx}" y1="0" x2="${cx}" y2="${vh}" stroke="rgba(37, 99, 235, 0.55)" stroke-width="0.4" stroke-dasharray="2,2" />
    <line x1="${lineStart}" y1="${headY}" x2="${lineEnd}" y2="${headY}" stroke="rgba(239, 68, 68, 0.72)" stroke-width="0.45" stroke-dasharray="2,1.5" />
    <line x1="${lineStart + 2}" y1="${eyeY}" x2="${lineEnd}" y2="${eyeY}" stroke="rgba(37, 99, 235, 0.62)" stroke-width="0.45" stroke-dasharray="2,1.5" />
    <line x1="${lineStart + 2}" y1="${chinY}" x2="${lineEnd}" y2="${chinY}" stroke="rgba(239, 68, 68, 0.72)" stroke-width="0.45" stroke-dasharray="2,1.5" />
    <ellipse cx="${cx}" cy="${ellipseCy}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(255, 255, 255, 0.9)" stroke-width="0.85" />
    <ellipse cx="${cx}" cy="${ellipseCy}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(37, 99, 235, 0.85)" stroke-width="0.45" stroke-dasharray="2.5,2" />
    <text x="${labelX}" y="${headY + 1.1}" fill="#dc2626" class="guide-label" text-anchor="start">頭上</text>
    <text x="${labelX}" y="${eyeY + 1.1}" fill="#2563eb" class="guide-label" text-anchor="start">目線</text>
    <text x="${labelX}" y="${chinY + 1.1}" fill="#dc2626" class="guide-label" text-anchor="start">あご</text>
  `;
}

// =========================================================================
// キャンバスサイズ & 描画処理
// =========================================================================
function updateCanvasSize() {
  const preset = PRESETS[state.presetKey];
  const aspect = preset.ratioW / preset.ratioH;
  canvasWrapper.style.aspectRatio = `${preset.ratioW} / ${preset.ratioH}`;

  const rect = canvasWrapper.getBoundingClientRect();
  const width = Math.max(240, Math.round(rect.width));
  const height = Math.round(width / aspect);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  editorCanvas.width = width * dpr;
  editorCanvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  editorCanvas.dataset.logicalWidth = width;
  editorCanvas.dataset.logicalHeight = height;

  updateGuideOverlay();

  if (state.image) {
    recalcBaseScale();
  }
  render();
  updateFilenamePreview();
  scheduleSizeComparisonUpdate();
}

function recalcBaseScale() {
  if (!state.image) return;
  const cw = Number(editorCanvas.dataset.logicalWidth);
  const ch = Number(editorCanvas.dataset.logicalHeight);
  const iw = state.image.naturalWidth;
  const ih = state.image.naturalHeight;
  state.baseScale = Math.max(cw / iw, ch / ih);
}

function drawTransformedImage(targetCtx, width, height, offsetScale = 1) {
  targetCtx.save();
  targetCtx.fillStyle = '#ffffff';
  targetCtx.fillRect(0, 0, width, height);

  if (!state.image) {
    targetCtx.restore();
    return;
  }

  targetCtx.filter = `brightness(${state.brightness}%) contrast(${state.contrast}%)`;
  targetCtx.translate(width / 2 + state.offsetX * offsetScale, height / 2 + state.offsetY * offsetScale);
  targetCtx.rotate((state.rotation * Math.PI) / 180);

  const finalScale = state.baseScale * state.zoom * offsetScale;
  targetCtx.scale(state.flipH ? -finalScale : finalScale, finalScale);

  const iw = state.image.naturalWidth;
  const ih = state.image.naturalHeight;
  targetCtx.drawImage(state.image, -iw / 2, -ih / 2, iw, ih);

  targetCtx.restore();
}

function render() {
  const cw = Number(editorCanvas.dataset.logicalWidth) || 320;
  const ch = Number(editorCanvas.dataset.logicalHeight) || 426;
  ctx.clearRect(0, 0, cw, ch);

  if (state.image) {
    drawTransformedImage(ctx, cw, ch, 1);
  }
}

// =========================================================================
// ファイルサイズ比較（toBlob() によるリアルタイム計算）
// =========================================================================
function createExportCanvas() {
  const preset = PRESETS[state.presetKey];
  const { outW, outH, isHigh } = getOutputDimensions(preset);

  const previewW = Number(editorCanvas.dataset.logicalWidth) || 320;
  const offsetScale = outW / previewW;

  const offCanvas = document.createElement('canvas');
  offCanvas.width = outW;
  offCanvas.height = outH;
  const offCtx = offCanvas.getContext('2d');
  drawTransformedImage(offCtx, outW, outH, offsetScale);

  return { offCanvas, outW, outH, isHigh };
}

function scheduleSizeComparisonUpdate(delay = 180) {
  if (!state.image) {
    origFileSizeEl.textContent = '--';
    origResolutionEl.textContent = '-- × -- px';
    outFileSizeEl.textContent = '--';
    outResolutionEl.textContent = '-- × -- px';
    sizeDiffBadgeEl.textContent = '画像未選択';
    sizeDiffBadgeEl.className = 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-500';
    return;
  }

  origFileSizeEl.textContent = formatBytes(state.originalBytes);
  origResolutionEl.textContent = `${state.image.naturalWidth} × ${state.image.naturalHeight} px`;

  const preset = PRESETS[state.presetKey];
  const { outW, outH, isHigh } = getOutputDimensions(preset);
  outResolutionEl.textContent = `${outW} × ${outH} px`;

  clearTimeout(sizeCalcTimer);
  outFileSizeEl.textContent = '計算中...';

  sizeCalcTimer = setTimeout(() => {
    const { offCanvas } = createExportCanvas();
    const mimeType = formatSelect.value;
    const quality = mimeType === 'image/jpeg' ? (isHigh ? 0.95 : 0.85) : undefined;

    offCanvas.toBlob((blob) => {
      if (!blob) {
        outFileSizeEl.textContent = '--';
        return;
      }
      const outBytes = blob.size;
      outFileSizeEl.textContent = formatBytes(outBytes);

      if (state.originalBytes > 0) {
        const diffPercent = Math.round(((outBytes - state.originalBytes) / state.originalBytes) * 100);
        if (diffPercent < 0) {
          sizeDiffBadgeEl.textContent = `${diffPercent}% 縮小`;
          sizeDiffBadgeEl.className = 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700';
        } else if (diffPercent > 0) {
          sizeDiffBadgeEl.textContent = `+${diffPercent}% 増加`;
          sizeDiffBadgeEl.className = 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700';
        } else {
          sizeDiffBadgeEl.textContent = 'ほぼ同じ容量';
          sizeDiffBadgeEl.className = 'text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700';
        }
      }
    }, mimeType, quality);
  }, delay);
}

// =========================================================================
// 画像読み込み処理
// =========================================================================
function loadImageFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('画像ファイル（JPG・PNG・WebPなど）を選択してください。');
    return;
  }

  state.originalName = file.name.replace(/\.[^/.]+$/, '');
  state.originalBytes = file.size;

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      state.image = img;
      emptyPrompt.classList.add('hidden');
      canvasWrapper.classList.add('canvas-grab');
      uploadBtnText.textContent = '別の画像に変更';
      downloadBtn.disabled = false;
      clearImageBtn.disabled = false;

      resetTransform();
      resetFilters();
      updateFilenamePreview();
      scheduleSizeComparisonUpdate(0);
      showToast('画像を読み込みました。ドラッグして顔の位置を調整してください。');
    };
    img.onerror = () => {
      showToast('画像の読み込みに失敗しました。別のファイルをお試しください。');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// =========================================================================
// リセット系
// =========================================================================
function clearImage() {
  if (!state.image) return;

  clearTimeout(sizeCalcTimer);
  state.image = null;
  state.originalName = '';
  state.originalBytes = 0;
  state.isDragging = false;
  fileInput.value = '';

  emptyPrompt.classList.remove('hidden');
  canvasWrapper.classList.remove('canvas-grab');
  uploadBtnText.textContent = '画像を選択';
  downloadBtn.disabled = true;
  clearImageBtn.disabled = true;

  resetTransform();
  resetFilters();
  updateFilenamePreview();
  scheduleSizeComparisonUpdate(0);
  showToast('画像をクリアしました。');
}

function resetTransform() {
  recalcBaseScale();
  state.offsetX = 0;
  state.offsetY = 0;
  state.zoom = 1;
  state.rotation = 0;
  state.flipH = false;
  syncTransformUI();
  render();
  scheduleSizeComparisonUpdate();
}

function resetFilters() {
  state.brightness = 100;
  state.contrast = 100;
  brightnessSlider.value = 100;
  contrastSlider.value = 100;
  brightnessValue.textContent = '100%';
  contrastValue.textContent = '100%';
  render();
  scheduleSizeComparisonUpdate();
}

function syncTransformUI() {
  zoomSlider.value = state.zoom.toFixed(2);
  zoomValue.textContent = `${Math.round(state.zoom * 100)}%`;
  rotateSlider.value = state.rotation;
  rotateValue.textContent = `${state.rotation}°`;

  if (state.flipH) {
    flipHBtn.classList.add('border-blue-500', 'bg-blue-50', 'text-blue-700');
    flipHBtn.classList.remove('border-slate-200', 'bg-slate-50', 'text-slate-700');
  } else {
    flipHBtn.classList.remove('border-blue-500', 'bg-blue-50', 'text-blue-700');
    flipHBtn.classList.add('border-slate-200', 'bg-slate-50', 'text-slate-700');
  }
}

// =========================================================================
// イベントリスナー
// =========================================================================
fileInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) {
    loadImageFile(e.target.files[0]);
  }
  e.target.value = '';
});

['dragenter', 'dragover'].forEach((evtName) => {
  dropZone.addEventListener(evtName, (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.add('border-blue-500', 'bg-blue-50/40');
  });
});

['dragleave', 'drop'].forEach((evtName) => {
  dropZone.addEventListener(evtName, (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.classList.remove('border-blue-500', 'bg-blue-50/40');
  });
});

dropZone.addEventListener('drop', (e) => {
  const files = e.dataTransfer?.files;
  if (files && files[0]) {
    loadImageFile(files[0]);
  }
});

presetBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.preset;
    state.presetKey = key;

    presetBtns.forEach((b) => {
      b.classList.remove('border-blue-600', 'bg-blue-50/60');
      b.classList.add('border-slate-200', 'bg-white');
    });
    btn.classList.remove('border-slate-200', 'bg-white');
    btn.classList.add('border-blue-600', 'bg-blue-50/60');

    currentSizeBadge.textContent = PRESETS[key].label;
    updateCanvasSize();
  });
});

toggleGuideBtn.addEventListener('click', () => {
  state.showGuide = !state.showGuide;
  guideOverlay.style.opacity = state.showGuide ? '1' : '0';
  toggleGuideBtn.querySelector('span').textContent = `ガイド表示: ${state.showGuide ? 'ON' : 'OFF'}`;
  if (state.showGuide) {
    toggleGuideBtn.className = 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 transition';
  } else {
    toggleGuideBtn.className = 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-sm font-medium hover:bg-slate-50 transition';
  }
});

zoomSlider.addEventListener('input', (e) => {
  state.zoom = parseFloat(e.target.value);
  zoomValue.textContent = `${Math.round(state.zoom * 100)}%`;
  render();
  scheduleSizeComparisonUpdate();
});

rotateSlider.addEventListener('input', (e) => {
  state.rotation = parseFloat(e.target.value);
  rotateValue.textContent = `${state.rotation}°`;
  render();
  scheduleSizeComparisonUpdate();
});

flipHBtn.addEventListener('click', () => {
  state.flipH = !state.flipH;
  syncTransformUI();
  render();
  scheduleSizeComparisonUpdate();
});

fitBtn.addEventListener('click', () => {
  if (!state.image) return;
  recalcBaseScale();
  state.offsetX = 0;
  state.offsetY = 0;
  state.zoom = 1;
  syncTransformUI();
  render();
  scheduleSizeComparisonUpdate();
});

resetTransformBtn.addEventListener('click', () => {
  resetTransform();
  if (state.image) showToast('位置・サイズ・傾きをリセットしました。');
});

brightnessSlider.addEventListener('input', (e) => {
  state.brightness = parseInt(e.target.value, 10);
  brightnessValue.textContent = `${state.brightness}%`;
  render();
  scheduleSizeComparisonUpdate();
});

contrastSlider.addEventListener('input', (e) => {
  state.contrast = parseInt(e.target.value, 10);
  contrastValue.textContent = `${state.contrast}%`;
  render();
  scheduleSizeComparisonUpdate();
});

resetFilterBtn.addEventListener('click', () => {
  resetFilters();
  if (state.image) showToast('色調補正をリセットしました。');
});

clearImageBtn.addEventListener('click', clearImage);

formatSelect.addEventListener('change', () => {
  updateFilenamePreview();
  scheduleSizeComparisonUpdate(0);
});

resolutionSelect.addEventListener('change', () => {
  updateFilenamePreview();
  scheduleSizeComparisonUpdate(0);
});

// ドラッグ移動（マウス・タッチ対応）
canvasWrapper.addEventListener('pointerdown', (e) => {
  if (!state.image) return;
  state.isDragging = true;
  state.dragStartX = e.clientX;
  state.dragStartY = e.clientY;
  state.startOffsetX = state.offsetX;
  state.startOffsetY = state.offsetY;
  canvasWrapper.setPointerCapture(e.pointerId);
  canvasWrapper.classList.add('canvas-grabbing');
  canvasWrapper.classList.remove('canvas-grab');
});

canvasWrapper.addEventListener('pointermove', (e) => {
  if (!state.isDragging || !state.image) return;
  const dx = e.clientX - state.dragStartX;
  const dy = e.clientY - state.dragStartY;
  state.offsetX = state.startOffsetX + dx;
  state.offsetY = state.startOffsetY + dy;
  render();
});

function endDrag() {
  if (!state.isDragging) return;
  state.isDragging = false;
  canvasWrapper.classList.remove('canvas-grabbing');
  if (state.image) canvasWrapper.classList.add('canvas-grab');
  scheduleSizeComparisonUpdate();
}

canvasWrapper.addEventListener('pointerup', endDrag);
canvasWrapper.addEventListener('pointercancel', endDrag);

// マウスホイールでの拡大縮小
canvasWrapper.addEventListener('wheel', (e) => {
  if (!state.image) return;
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.05 : -0.05;
  state.zoom = Math.min(4, Math.max(0.2, state.zoom + delta));
  syncTransformUI();
  render();
  scheduleSizeComparisonUpdate();
}, { passive: false });

// ダウンロード処理（ガイド線なし）
downloadBtn.addEventListener('click', () => {
  if (!state.image) return;

  try {
    const { offCanvas, isHigh } = createExportCanvas();
    const mimeType = formatSelect.value;
    const quality = mimeType === 'image/jpeg' ? (isHigh ? 0.95 : 0.85) : undefined;
    const filename = getOutputFilename();

    offCanvas.toBlob((blob) => {
      if (!blob) {
        showToast('画像の保存に失敗しました。');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = filename;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      showToast(`保存しました：${filename}（${formatBytes(blob.size)}）`);
    }, mimeType, quality);
  } catch (err) {
    console.error(err);
    showToast('画像の保存中にエラーが発生しました。');
  }
});

// リサイズ・初期化
window.addEventListener('resize', updateCanvasSize);
window.addEventListener('load', updateCanvasSize);
