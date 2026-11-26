'use client';

import { useRef, useState } from 'react';
import {
  Type,
  Square,
  Circle,
  ImagePlus,
  Link2,
  RotateCw,
  Trash2,
  Lock,
  FileUp,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Layers,
  CheckCircle2,
  X,
} from 'lucide-react';

const FONTS = [
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", sans-serif' },
  { label: 'Plus Jakarta System', value: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { label: 'Plus Jakarta Classic', value: '"Plus Jakarta Sans", Helvetica, Arial, sans-serif' },
];

const SWATCHES = ['#141619', '#FAF9F6', '#FFFFFF', '#2D6A4F', '#1B4332', '#C07A3E', '#1E3A5F', '#B91C1C'];

/**
 * Replaces {{column}} tags when previewing a CSV row in the designer.
 */
function interpolatePreview(text, rowData) {
  if (!rowData || typeof text !== 'string') return String(text ?? '');
  return text.replace(/\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}/g, (_m, key) => {
    const match = Object.keys(rowData).find((k) => k.toLowerCase() === key.toLowerCase());
    return match !== undefined ? String(rowData[match]) : '';
  });
}

/**
 * Constrained In-Browser Web-to-Print Designer (PRD §06).
 * Every element is strictly clamped inside the safe printable zone and supports
 * dragging, corner resizing, rotation, alignment, templates, logos, and finished artwork upload.
 */
export default function PrintDesigner({
  product,
  config,
  design,
  onChange,
  templates = [],
  onApplyTemplate,
  onUploadLogo,
  onUploadFinishedArtwork,
  uploadedArtwork,
  onClearUploadedArtwork,
  previewRow = null,
}) {
  const canvasRef = useRef(null);
  const [mode, setMode] = useState(uploadedArtwork ? 'upload' : 'canvas');
  const [selectedId, setSelectedId] = useState(design?.elements?.[0]?.id || null);
  const [interaction, setInteraction] = useState(null); // { type: 'move' | 'resize', ... }
  const [logoUrlInput, setLogoUrlInput] = useState('/log.svg');

  const trimW = Number(config.widthMm) || product.default_width_mm;
  const trimH = Number(config.heightMm) || product.default_height_mm;
  const safeMarginMm = Number(product.safe_margin_mm ?? 4);
  const bleedMm = Number(product.bleed_mm ?? 3);

  const safeMarginPctX = (safeMarginMm / trimW) * 100;
  const safeMarginPctY = (safeMarginMm / trimH) * 100;

  const elements = design?.elements || [];
  const selectedEl = elements.find((e) => e.id === selectedId) || null;

  // Strictly enforce safe printable bounds (unprintable coordinates cannot exist)
  function clampToSafeZone(el) {
    const minX = safeMarginPctX;
    const minY = safeMarginPctY;
    const maxX = 100 - safeMarginPctX;
    const maxY = 100 - safeMarginPctY;

    const widthPct = Math.min(maxX - minX, Math.max(6, Number(el.widthPct ?? 30)));
    const heightPct = Math.min(maxY - minY, Math.max(6, Number(el.heightPct ?? 14)));
    const xPct = Math.max(minX, Math.min(maxX - widthPct, Number(el.xPct ?? minX)));
    const yPct = Math.max(minY, Math.min(maxY - heightPct, Number(el.yPct ?? minY)));
    return { ...el, xPct, yPct, widthPct, heightPct };
  }

  function updateElement(id, patch) {
    const next = elements.map((el) =>
      el.id === id ? clampToSafeZone({ ...el, ...patch }) : el
    );
    onChange({ ...design, elements: next });
  }

  function addElement(type, extra = {}) {
    const id = `el-${Date.now().toString(36)}`;
    const newEl = clampToSafeZone({
      id,
      type,
      xPct: 16,
      yPct: 36,
      widthPct: type === 'shape' ? 24 : 58,
      heightPct: type === 'shape' ? 24 : 18,
      color: type === 'text' ? '#141619' : '#2D6A4F',
      fontSize: 22,
      fontWeight: '700',
      fontFamily: FONTS[0].value,
      align: 'center',
      rotation: 0,
      text: type === 'text' ? 'NEW PRINT TEXT' : undefined,
      ...extra,
    });
    onChange({ ...design, elements: [...elements, newEl] });
    setSelectedId(id);
  }

  function removeElement(id) {
    const next = elements.filter((e) => e.id !== id);
    onChange({ ...design, elements: next });
    if (selectedId === id) setSelectedId(next[0]?.id || null);
  }

  function startDrag(e, el) {
    e.stopPropagation();
    setSelectedId(el.id);
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setInteraction({
      type: 'move',
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.xPct,
      origY: el.yPct,
      rectW: rect.width,
      rectH: rect.height,
    });
  }

  function startResize(e, el) {
    e.stopPropagation();
    setSelectedId(el.id);
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setInteraction({
      type: 'resize',
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origW: el.widthPct,
      origH: el.heightPct,
      rectW: rect.width,
      rectH: rect.height,
    });
  }

  function handlePointerMove(e) {
    if (!interaction) return;
    const dxPct = ((e.clientX - interaction.startX) / interaction.rectW) * 100;
    const dyPct = ((e.clientY - interaction.startY) / interaction.rectH) * 100;

    if (interaction.type === 'move') {
      updateElement(interaction.id, {
        xPct: interaction.origX + dxPct,
        yPct: interaction.origY + dyPct,
      });
    } else if (interaction.type === 'resize') {
      updateElement(interaction.id, {
        widthPct: interaction.origW + dxPct,
        heightPct: interaction.origH + dyPct,
      });
    }
  }

  function handlePointerUp() {
    setInteraction(null);
  }

  const aspectRatio = trimW / trimH;

  return (
    <div className="space-y-4">
      {/* Mode Switcher + Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border border-stone-300 bg-stone-50">
        <div className="inline-flex rounded-full bg-stone-200/80 border border-stone-300 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('canvas')}
            className={`px-4 py-1.5 rounded-full transition-all ${
              mode === 'canvas' ? 'bg-obsidian text-white shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            In-Browser Designer
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-4 py-1.5 rounded-full transition-all ${
              mode === 'upload' ? 'bg-obsidian text-white shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Upload Finished Artwork
          </button>
        </div>

        {mode === 'canvas' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => addElement('text')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold hover:border-ink"
            >
              <Type className="w-3.5 h-3.5 text-forest" /> Add Text
            </button>
            <button
              type="button"
              onClick={() => addElement('shape', { shape: 'rect' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold hover:border-ink"
            >
              <Square className="w-3.5 h-3.5 text-copper" /> Box
            </button>
            <button
              type="button"
              onClick={() => addElement('shape', { shape: 'circle' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold hover:border-ink"
            >
              <Circle className="w-3.5 h-3.5 text-copper" /> Circle
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold hover:border-ink cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5 text-forest" /> Upload Logo
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.svg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && onUploadLogo) {
                    onUploadLogo(file, (src) => {
                      addElement('image', { src, widthPct: 26, heightPct: 26 });
                    });
                  }
                  e.target.value = '';
                }}
              />
            </label>

            <div className="inline-flex items-center rounded-xl border border-stone-300 bg-white overflow-hidden">
              <input
                type="text"
                value={logoUrlInput}
                onChange={(e) => setLogoUrlInput(e.target.value)}
                placeholder="/log.svg or https://..."
                className="w-32 sm:w-40 px-2.5 py-1.5 text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const url = logoUrlInput.trim();
                  if (url) {
                    addElement('image', { src: url, widthPct: 36, heightPct: 18 });
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 border-l border-stone-300 text-xs font-semibold"
              >
                <Link2 className="w-3 h-3 text-forest" /> Add URL
              </button>
            </div>

            {templates.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  const tpl = templates.find((t) => String(t.id) === e.target.value);
                  if (tpl && onApplyTemplate) onApplyTemplate(tpl);
                }}
                className="rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="" disabled>Starter Template...</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            )}

            <input
              type="color"
              title="Canvas Background Colour"
              value={design?.backgroundColor || '#FFFFFF'}
              onChange={(e) => onChange({ ...design, backgroundColor: e.target.value })}
              className="w-8 h-8 rounded-lg cursor-pointer border border-stone-300 bg-white p-0.5"
            />
          </div>
        )}
      </div>

      {/* MODE A: UPLOAD FINISHED ARTWORK */}
      {mode === 'upload' && (
        <div className="rounded-2xl border border-stone-300 bg-stone-50 p-6 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-copper-light text-copper mx-auto flex items-center justify-center">
            <FileUp className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-normal text-lg">Upload Press-Ready Artwork</h3>
            <p className="text-xs text-ink-muted max-w-md mx-auto mt-1">
              Accepted formats: <span className="font-mono font-semibold">PDF, SVG, AI, PNG, JPG</span> (max 15MB).
              Target size: <span className="font-mono">{trimW}×{trimH}mm + {bleedMm}mm bleed @ {product.dpi} DPI</span>.
            </p>
          </div>

          {uploadedArtwork ? (
            <div className="max-w-md mx-auto rounded-2xl border border-forest/40 bg-white p-4 space-y-3 text-left">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-forest-dark">
                  <CheckCircle2 className="w-4 h-4 text-forest" />
                  <span>{uploadedArtwork.fileName}</span>
                </div>
                {onClearUploadedArtwork && (
                  <button
                    type="button"
                    onClick={onClearUploadedArtwork}
                    className="p-1 rounded-lg hover:bg-stone-100 text-ink-muted"
                    title="Remove uploaded file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {uploadedArtwork.dataUri && (
                <img
                  src={uploadedArtwork.dataUri}
                  alt={uploadedArtwork.fileName}
                  className="max-h-52 mx-auto rounded-lg border border-stone-200 object-contain"
                />
              )}
              <div className="text-[11px] font-mono text-ink-muted">
                Attached to order • Proof v1 will render directly from this artwork.
              </div>
            </div>
          ) : (
            <label className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-obsidian hover:bg-forest text-white text-xs font-semibold cursor-pointer transition-colors">
              <FileUp className="w-4 h-4" />
              Choose Artwork File
              <input
                type="file"
                accept=".pdf,.svg,.ai,.png,.jpg,.jpeg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && onUploadFinishedArtwork) onUploadFinishedArtwork(file);
                  e.target.value = '';
                }}
              />
            </label>
          )}
        </div>
      )}

      {/* MODE B: INTERACTIVE SAFE-ZONE CANVAS */}
      {mode === 'canvas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 flex flex-col items-center justify-center rounded-2xl border border-stone-300 bg-stone-200/70 p-4 sm:p-6 industrial-grid">
            {/* Guide Legend */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-ink-muted mb-3">
              <span className="inline-flex items-center gap-1.5 text-forest-dark font-semibold">
                <Lock className="w-3.5 h-3.5" />
                SAFE ZONE LOCKED ({trimW}×{trimH}mm • {bleedMm}mm Bleed)
              </span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 border border-forest-dark inline-block" /> Trim
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 border border-dashed border-copper inline-block" /> Safe ({safeMarginMm}mm)
                </span>
              </div>
            </div>

            {/* Bleed Outer Wrapper -> Trim Box */}
            <div className="p-2.5 rounded-lg bg-stone-300/60 border border-stone-400/50 w-full max-w-xl flex items-center justify-center">
              <div
                ref={canvasRef}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onClick={() => setSelectedId(null)}
                style={{
                  backgroundColor: design?.backgroundColor || '#FFFFFF',
                  aspectRatio: `${aspectRatio}`,
                  maxHeight: '420px',
                }}
                className="relative w-full rounded-sm shadow-lg border-2 border-forest-dark/80 overflow-hidden select-none touch-none"
              >
                {/* Safe Printable Zone Guide */}
                <div
                  style={{
                    left: `${safeMarginPctX}%`,
                    top: `${safeMarginPctY}%`,
                    right: `${safeMarginPctX}%`,
                    bottom: `${safeMarginPctY}%`,
                  }}
                  className="absolute border border-dashed border-copper pointer-events-none z-20"
                />

                {/* Clamped Elements */}
                {elements.map((el) => {
                  const isSelected = el.id === selectedId;
                  const displayText = el.type === 'text' ? interpolatePreview(el.text, previewRow) : '';
                  const fittedFontPx = Math.max(
                    10,
                    Math.min(54, Number(el.fontSize || 20) * 0.72 * (displayText.length > 18 ? 0.8 : 1))
                  );

                  return (
                    <div
                      key={el.id}
                      onPointerDown={(e) => startDrag(e, el)}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        left: `${el.xPct}%`,
                        top: `${el.yPct}%`,
                        width: `${el.widthPct}%`,
                        height: `${el.heightPct}%`,
                        transform: `rotate(${el.rotation || 0}deg)`,
                      }}
                      className={`absolute cursor-move flex items-center justify-center transition-shadow ${
                        isSelected
                          ? 'ring-2 ring-forest ring-offset-1 z-10'
                          : 'hover:ring-1 hover:ring-ink/30'
                      }`}
                    >
                      {el.type === 'shape' && (
                        <div
                          style={{
                            backgroundColor: el.color || '#2D6A4F',
                            borderRadius: el.shape === 'circle' ? '9999px' : `${el.radius || 4}px`,
                            opacity: el.opacity ?? 1,
                          }}
                          className="w-full h-full"
                        />
                      )}

                      {el.type === 'image' && el.src && (
                        <img
                          src={el.src}
                          alt="Uploaded logo"
                          className="w-full h-full object-contain pointer-events-none"
                        />
                      )}

                      {el.type === 'text' && (
                        <div
                          style={{
                            color: el.color || '#141619',
                            fontSize: `${fittedFontPx}px`,
                            fontFamily: el.fontFamily || FONTS[0].value,
                            fontWeight: el.fontWeight || '700',
                            justifyContent:
                              el.align === 'left'
                                ? 'flex-start'
                                : el.align === 'right'
                                ? 'flex-end'
                                : 'center',
                            textAlign: el.align || 'center',
                          }}
                          className="w-full h-full flex items-center leading-tight px-1 overflow-hidden break-words"
                        >
                          {displayText}
                        </div>
                      )}

                      {/* Corner Resize Handle */}
                      {isSelected && (
                        <div
                          onPointerDown={(e) => startResize(e, el)}
                          title="Drag to resize inside safe zone"
                          className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-sm bg-forest border-2 border-white shadow cursor-nwse-resize z-30"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 w-full flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-ink-muted">
              <span>Drag to position • Drag corner handle to resize</span>
              {selectedEl && (
                <span className="text-ink font-semibold">
                  Box: {Math.round((selectedEl.widthPct / 100) * trimW)}×{Math.round((selectedEl.heightPct / 100) * trimH)}mm
                </span>
              )}
            </div>
          </div>

          {/* Right Inspector + Layers */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-stone-300 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                <span className="text-xs font-mono uppercase font-semibold text-ink-muted">
                  Element Inspector
                </span>
                {selectedEl && (
                  <button
                    type="button"
                    onClick={() => removeElement(selectedEl.id)}
                    className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>

              {selectedEl ? (
                <div className="space-y-3 text-xs">
                  {selectedEl.type === 'text' && (
                    <>
                      <div>
                        <label className="block font-mono text-ink-muted mb-1">Text / Variable Tag</label>
                        <input
                          type="text"
                          value={selectedEl.text || ''}
                          onChange={(e) => updateElement(selectedEl.id, { text: e.target.value })}
                          className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-sm"
                        />
                        {product.supports_csv_merge === 1 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {['{{code}}', '{{name}}', '{{title}}'].map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() =>
                                  updateElement(selectedEl.id, {
                                    text: `${selectedEl.text ? `${selectedEl.text} ` : ''}${tag}`.trim(),
                                  })
                                }
                                className="px-2 py-0.5 rounded bg-forest-light text-forest-dark font-mono text-[10px] hover:bg-forest hover:text-white transition-colors"
                              >
                                +{tag}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-mono text-ink-muted mb-1">Font Size</label>
                          <input
                            type="number"
                            min={8}
                            max={120}
                            value={selectedEl.fontSize || 20}
                            onChange={(e) => updateElement(selectedEl.id, { fontSize: Number(e.target.value) })}
                            className="w-full rounded-xl border border-stone-300 px-2 py-1.5 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-ink-muted mb-1">Font Family</label>
                          <select
                            value={selectedEl.fontFamily || FONTS[0].value}
                            onChange={(e) => updateElement(selectedEl.id, { fontFamily: e.target.value })}
                            className="w-full rounded-xl border border-stone-300 px-2 py-1.5"
                          >
                            {FONTS.map((f) => (
                              <option key={f.label} value={f.value}>{f.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex rounded-lg border border-stone-300 overflow-hidden">
                          {[
                            { val: 'left', Icon: AlignLeft },
                            { val: 'center', Icon: AlignCenter },
                            { val: 'right', Icon: AlignRight },
                          ].map(({ val, Icon }) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => updateElement(selectedEl.id, { align: val })}
                              className={`p-1.5 ${
                                (selectedEl.align || 'center') === val ? 'bg-obsidian text-white' : 'bg-white text-ink-muted'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedEl.id, {
                              fontWeight: selectedEl.fontWeight === '900' ? '600' : '900',
                            })
                          }
                          className={`px-3 py-1.5 rounded-lg border font-mono text-[11px] ${
                            selectedEl.fontWeight === '900'
                              ? 'bg-obsidian text-white border-obsidian'
                              : 'bg-white border-stone-300 text-ink'
                          }`}
                        >
                          {selectedEl.fontWeight === '900' ? 'BLACK' : 'BOLD'}
                        </button>
                      </div>
                    </>
                  )}

                  {selectedEl.type !== 'image' && (
                    <div>
                      <label className="block font-mono text-ink-muted mb-1">Colour Swatches</label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {SWATCHES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => updateElement(selectedEl.id, { color: hex })}
                            style={{ backgroundColor: hex }}
                            className={`w-6 h-6 rounded-md border ${
                              selectedEl.color === hex ? 'ring-2 ring-forest ring-offset-1' : 'border-stone-300'
                            }`}
                          />
                        ))}
                        <input
                          type="color"
                          value={selectedEl.color || '#141619'}
                          onChange={(e) => updateElement(selectedEl.id, { color: e.target.value })}
                          className="w-7 h-7 rounded border border-stone-300 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block font-mono text-ink-muted mb-1 flex items-center gap-1">
                      <RotateCw className="w-3 h-3" /> Rotate ({selectedEl.rotation || 0}°)
                    </label>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedEl.rotation || 0}
                      onChange={(e) => updateElement(selectedEl.id, { rotation: Number(e.target.value) })}
                      className="w-full accent-copper"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-muted py-4 text-center">
                  Click any element on the canvas (or in Layers below) to edit it.
                </p>
              )}
            </div>

            {/* Layers List */}
            <div className="rounded-2xl border border-stone-300 bg-stone-50 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-mono uppercase font-semibold text-ink-muted">
                <Layers className="w-3.5 h-3.5" /> Layers ({elements.length})
              </div>
              <div className="space-y-1 max-h-36 overflow-auto">
                {elements.map((el, idx) => (
                  <button
                    key={el.id}
                    type="button"
                    onClick={() => setSelectedId(el.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center justify-between ${
                      el.id === selectedId
                        ? 'bg-obsidian text-white'
                        : 'bg-white border border-stone-200 text-ink hover:border-ink'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {el.type.toUpperCase()} {el.text ? `· ${el.text}` : el.shape ? `· ${el.shape}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
