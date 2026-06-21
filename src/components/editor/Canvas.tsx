import { useRef, useState, type PointerEvent } from 'react';
import { useDndContext, useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useEditorStore } from '@/store/editorStore';
import type { Widget } from '@/types/editor';

/** Droppable id for the scrollable widget list itself — lets a palette item be
 * dropped into an empty page (or past the last widget) where no sortable item
 * exists yet to register as a drop target. */
export const CANVAS_DROPPABLE_ID = 'canvas-droppable';

function darkenColor(hex: string): string {
  try {
    const normalized = hex.replace('#', '');
    if (normalized.length !== 6) return hex;
    const n = parseInt(normalized, 16);
    const r = Math.max(0, Math.floor(((n >> 16) & 0xff) * 0.8));
    const g = Math.max(0, Math.floor(((n >> 8) & 0xff) * 0.8));
    const b = Math.max(0, Math.floor((n & 0xff) * 0.8));
    return `rgb(${r},${g},${b})`;
  } catch {
    return hex;
  }
}

function ButtonWidget({ w, isPreviewMode }: { w: Widget; isPreviewMode: boolean }) {
  const [pressed, setPressed] = useState(false);
  const p = w.props;

  return (
    <div className="py-1.5 px-5">
      <div
        className="flex items-center justify-center text-sm font-semibold transition-all"
        style={{
          height: p.height as number,
          background: pressed && isPreviewMode ? darkenColor(p.bgColor as string) : p.bgColor as string,
          color: p.textColor as string,
          borderRadius: p.borderRadius as number,
          transform: pressed && isPreviewMode ? 'scale(0.97)' : undefined,
          cursor: isPreviewMode ? 'pointer' : undefined,
        }}
        onMouseDown={isPreviewMode ? () => setPressed(true) : undefined}
        onMouseUp={isPreviewMode ? () => setPressed(false) : undefined}
        onMouseLeave={isPreviewMode ? () => setPressed(false) : undefined}
      >
        {p.label as string}
      </div>
    </div>
  );
}

function SliderWidget({
  w,
  isPreviewMode,
  onPreviewPropChange,
}: {
  w: Widget;
  isPreviewMode: boolean;
  onPreviewPropChange?: (widgetId: string, key: string, value: unknown) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const p = w.props;
  const min = (p.min as number) ?? 0;
  const val = (p.value as number) ?? 50;
  const max = (p.max as number) ?? 100;
  const range = max - min;
  const pct = range > 0 ? ((val - min) / range) * 100 : 0;

  const handleTrackPointer = isPreviewMode
    ? (e: PointerEvent<HTMLDivElement>) => {
        const rect = trackRef.current?.getBoundingClientRect();
        if (!rect) return;
        const raw = ((e.clientX - rect.left) / rect.width) * range + min;
        const clamped = Math.max(min, Math.min(max, Math.round(raw)));
        onPreviewPropChange?.(w.id, 'value', clamped);
      }
    : undefined;

  return (
    <div className="py-1.5 px-5">
      <div
        ref={trackRef}
        className="h-1 bg-slate-200 rounded-sm relative"
        style={{ cursor: isPreviewMode ? 'pointer' : undefined }}
        onClick={handleTrackPointer}
        onPointerMove={isPreviewMode ? (e) => {
          if (e.buttons !== 1) return;
          handleTrackPointer?.(e);
        } : undefined}
      >
        <div className="absolute left-0 top-0 h-1 bg-blue-500 rounded-sm" style={{ width: `${pct}%` }} />
        <div className="absolute -top-[5px] w-[14px] h-[14px] rounded-full bg-white border-2 border-blue-500 shadow-[0_1px_3px_rgba(0,0,0,0.2)]" style={{ left: `calc(${pct}% - 7px)` }} />
      </div>
    </div>
  );
}

// ─── Widget Renderers ─────────────────────────────────────────────────────────
// Note: only genuinely dynamic, user-editable values (colors/sizes pulled from
// widget.props) are passed through `style`. Everything static is Tailwind.
function RenderWidget({ w, selectedWidgetId, onSelect, isPreviewMode = false, onPreviewPropChange }: {
  w: Widget;
  selectedWidgetId?: string | null;
  onSelect?: (id: string) => void;
  isPreviewMode?: boolean;
  onPreviewPropChange?: (widgetId: string, key: string, value: unknown) => void;
}) {
  const p = w.props;

  const wrapChild = (child: Widget) => (
    <div
      key={child.id}
      onClick={isPreviewMode ? undefined : e => { e.stopPropagation(); onSelect?.(child.id); }}
      className={`relative rounded-sm ${isPreviewMode ? 'cursor-default' : 'cursor-pointer'} ${
        !isPreviewMode && selectedWidgetId === child.id
          ? 'outline outline-2 -outline-offset-1 outline-blue-500'
          : !isPreviewMode ? 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-blue-300' : ''
      }`}
    >
      {!isPreviewMode && selectedWidgetId === child.id && (
        <div className="absolute top-0.5 left-1 z-10 pointer-events-none">
          <span className="text-[9px] bg-blue-500 text-white px-[5px] py-px rounded-[3px] font-medium tracking-[0.02em]">{child.type}</span>
        </div>
      )}
      <RenderWidget
        w={child}
        selectedWidgetId={selectedWidgetId}
        onSelect={onSelect}
        isPreviewMode={isPreviewMode}
        onPreviewPropChange={onPreviewPropChange}
      />
    </div>
  );

  switch (w.type) {
    case 'Text':
      return (
        <div
          className="py-1.5 px-5 leading-normal break-words"
          style={{ fontSize: p.fontSize as number, fontWeight: p.fontWeight as number, color: p.color as string }}
        >
          {p.text as string}
        </div>
      );
    case 'Image':
      return (
        <div
          className="flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#F0F4FF] to-[#E8EEFF]"
          style={{ height: p.height as number, borderRadius: p.borderRadius as number, opacity: p.opacity as number }}
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#B4C0D4]">
            <rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" />
          </svg>
          <span className="text-[10px] font-[\'JetBrains_Mono\',monospace] text-[#B4C0D4]">image_placeholder</span>
        </div>
      );
    case 'Button':
      return <ButtonWidget w={w} isPreviewMode={isPreviewMode} />;
    case 'Divider':
      return (
        <div className="py-2 px-5">
          <div className="border-b" style={{ borderBottomColor: p.color as string }} />
        </div>
      );
    case 'Container':
      return (
        <div
          className="my-1.5 mx-5 flex items-center justify-center"
          style={{
            padding: (p.padding as number) ?? 16,
            background: (p.bgColor as string) ?? '#F8FAFC',
            border: `2px dashed ${(p.borderColor as string) ?? '#E2E8F0'}`,
            borderRadius: (p.borderRadius as number) ?? 8,
            minHeight: (p.minHeight as number) ?? 60,
          }}
        >
          <span className="text-[11px] text-slate-400 italic">Drop widgets here</span>
        </div>
      );
    case 'TextField':
      return (
        <div className="py-1.5 px-5">
          {p.label && <div className="text-[11px] text-slate-500 mb-1">{p.label as string}</div>}
          <div className="flex items-center px-2.5 border border-slate-200 rounded-md bg-[#FAFBFC]" style={{ height: (p.height as number) ?? 32 }}>
            <span className="text-[13px] text-slate-400">{p.placeholder as string}</span>
          </div>
        </div>
      );
    case 'Switch':
      return (
        <div
          className="py-1.5 px-5 flex items-center justify-between"
          onClick={isPreviewMode ? () => onPreviewPropChange?.(w.id, 'isOn', !p.isOn) : undefined}
          style={isPreviewMode ? { cursor: 'pointer' } : undefined}
        >
          <span className="text-sm text-slate-900">{(p.label as string) || 'Toggle'}</span>
          <div className={`w-9 h-5 rounded-full relative ${p.isOn ? 'bg-blue-600' : 'bg-slate-300'}`}>
            <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-[left] duration-150 ${p.isOn ? 'left-[18px]' : 'left-0.5'}`} />
          </div>
        </div>
      );
    case 'Checkbox':
      return (
        <div
          className="py-1.5 px-5 flex items-center gap-2"
          onClick={isPreviewMode ? () => onPreviewPropChange?.(w.id, 'isChecked', !p.isChecked) : undefined}
          style={isPreviewMode ? { cursor: 'pointer' } : undefined}
        >
          <div className={`w-[18px] h-[18px] rounded flex items-center justify-center ${p.isChecked ? 'border-0 bg-blue-600' : 'border-2 border-slate-300 bg-white'}`}>
            {p.isChecked && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            )}
          </div>
          <span className="text-sm text-slate-900">{p.label as string}</span>
        </div>
      );
    case 'Spacer':
      return (
        <div
          className="mx-5 rounded-sm flex items-center justify-center bg-[repeating-linear-gradient(45deg,transparent,transparent_4px,rgba(148,163,184,0.1)_4px,rgba(148,163,184,0.1)_8px)]"
          style={{ height: (p.height as number) ?? 24 }}
        >
          <span className="text-[9px] text-slate-300 bg-white px-1">{(p.height as number) ?? 24}px</span>
        </div>
      );
    case 'Dropdown':
      return (
        <div className="py-1.5 px-5">
          {p.label && <div className="text-[11px] text-slate-500 mb-1">{p.label as string}</div>}
          <div className="flex items-center justify-between px-2.5 border border-slate-200 rounded-md bg-[#FAFBFC]" style={{ height: (p.height as number) ?? 32 }}>
            <span className="text-[13px] text-slate-400">{p.placeholder as string}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" strokeWidth="2" className="stroke-slate-400"><path d="m6 9 6 6 6-6" /></svg>
          </div>
        </div>
      );
    case 'Slider': {
      return <SliderWidget w={w} isPreviewMode={isPreviewMode} onPreviewPropChange={onPreviewPropChange} />;
    }
    case 'Icon':
      return (
        <div className="py-1.5 px-5 flex justify-center">
          <svg width={(p.size as number) ?? 24} height={(p.size as number) ?? 24} viewBox="0 0 24 24" fill="none" stroke={(p.color as string) ?? '#64748B'} strokeWidth="1.5">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
        </div>
      );
    case 'Radio':
      return (
        <div
          className="py-1.5 px-5 flex items-center gap-2"
          onClick={isPreviewMode ? () => onPreviewPropChange?.(w.id, 'isSelected', !p.isSelected) : undefined}
          style={isPreviewMode ? { cursor: 'pointer' } : undefined}
        >
          <div className={`w-[18px] h-[18px] rounded-full border-2 flex items-center justify-center ${p.isSelected ? 'border-blue-600' : 'border-slate-300'}`}>
            {p.isSelected && <div className="w-2 h-2 rounded-full bg-blue-600" />}
          </div>
          <span className="text-sm text-slate-900">{p.label as string}</span>
        </div>
      );
    case 'Row':
      return (
        <div
          className="my-1.5 mx-5 border border-dashed border-slate-300 rounded-md min-h-12 flex flex-row flex-wrap items-start"
          style={{
            padding: (p.padding as number) ?? 12,
            gap: (p.gap as number) ?? 8,
            background: (p.bgColor as string) || undefined,
            borderRadius: (p.borderRadius as number) || undefined,
          }}
        >
          {w.children?.length
            ? w.children.map(wrapChild)
            : <span className="text-[10px] text-slate-400 italic self-center mx-auto">Row — no children</span>
          }
        </div>
      );
    case 'Column':
    case 'Scroll':
      return (
        <div
          className="my-1.5 mx-5 border border-dashed border-slate-300 rounded-md min-h-12 flex flex-col"
          style={{
            padding: (p.padding as number) ?? 12,
            gap: (p.gap as number) ?? 8,
            background: (p.bgColor as string) || undefined,
            borderRadius: (p.borderRadius as number) || undefined,
          }}
        >
          {w.children?.length
            ? w.children.map(wrapChild)
            : <span className="text-[10px] text-slate-400 italic self-center mx-auto">{w.type} — no children</span>
          }
        </div>
      );
    case 'Stack':
      return (
        <div
          className="my-1.5 mx-5 border border-dashed border-slate-300 rounded-md min-h-12 relative flex flex-col"
          style={{
            padding: (p.padding as number) ?? 12,
            gap: (p.gap as number) ?? 8,
            background: (p.bgColor as string) || undefined,
            borderRadius: (p.borderRadius as number) || undefined,
          }}
        >
          {w.children?.length
            ? w.children.map(wrapChild)
            : <span className="text-[10px] text-slate-400 italic self-center mx-auto">Stack — no children</span>
          }
        </div>
      );
    case 'Grid': {
      const cols = (p.columns as number) ?? 2;
      return (
        <div
          className="my-1.5 mx-5 border border-dashed border-slate-300 rounded-md min-h-12 grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            padding: (p.padding as number) ?? 12,
            gap: (p.gap as number) ?? 8,
            background: (p.bgColor as string) || undefined,
            borderRadius: (p.borderRadius as number) || undefined,
          }}
        >
          {w.children?.length
            ? w.children.map(wrapChild)
            : <span className="text-[10px] text-slate-400 italic self-center col-span-full text-center">Grid — no children</span>
          }
        </div>
      );
    }
    default:
      return (
        <div className="py-3 px-5 my-1.5 mx-5 rounded-md border border-dashed border-slate-200 bg-slate-50">
          <span className="text-xs text-slate-400">{w.type}</span>
        </div>
      );
  }
}

// ─── Drop indicator ───────────────────────────────────────────────────────────
function DropIndicator() {
  return (
    <div className="h-[3px] mx-4 rounded-sm bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]" />
  );
}

// ─── Sortable widget row ──────────────────────────────────────────────────────
// Wraps each canvas widget so it's both a drop target (for "insert near here")
// and a drag source (for reordering). RenderWidget itself stays untouched.
function SortableWidgetRow({
  w, isSelected, isHovered, onSelect, onSelectById, onHoverStart, onHoverEnd, selectedWidgetId,
  isPreviewMode, onPreviewPropChange,
}: {
  w: Widget;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: () => void;
  onSelectById: (id: string) => void;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  selectedWidgetId: string | null;
  isPreviewMode: boolean;
  onPreviewPropChange: (widgetId: string, key: string, value: unknown) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: w.id,
    data: { source: 'canvas-widget' },
    disabled: isPreviewMode,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      {...(isPreviewMode ? {} : attributes)}
      {...(isPreviewMode ? {} : listeners)}
      onClick={isPreviewMode ? undefined : e => { e.stopPropagation(); onSelect(); }}
      onMouseEnter={isPreviewMode ? undefined : onHoverStart}
      onMouseLeave={isPreviewMode ? undefined : onHoverEnd}
      className={`relative ${isPreviewMode ? 'cursor-default' : 'cursor-pointer'} ${
        !isPreviewMode && isSelected ? 'outline outline-2 -outline-offset-2 outline-blue-500' : !isPreviewMode && isHovered ? 'outline outline-1 outline-dashed -outline-offset-1 outline-blue-300' : 'outline-none'
      }`}
    >
      {!isPreviewMode && isSelected && (
        <div className="absolute top-0.5 left-1 z-10 flex items-center gap-1 pointer-events-none">
          <span className="text-[9px] bg-blue-500 text-white px-[5px] py-px rounded-[3px] font-medium tracking-[0.02em]">{w.type}</span>
        </div>
      )}
      <RenderWidget
        w={w}
        selectedWidgetId={selectedWidgetId}
        onSelect={onSelectById}
        isPreviewMode={isPreviewMode}
        onPreviewPropChange={onPreviewPropChange}
      />
    </div>
  );
}

// ─── Main Canvas ──────────────────────────────────────────────────────────────
export default function Canvas() {
  const {
    getCurrentWidgets, selectedWidgetId, hoveredWidgetId,
    setSelectedWidget, setHoveredWidget,
    findPageAndModule, currentPageId,
    isPreviewMode, updatePreviewWidgetProp,
  } = useEditorStore();

  const widgets = getCurrentWidgets();
  const { module: currentModule } = findPageAndModule(currentPageId);
  const { page } = findPageAndModule(currentPageId);

  const { setNodeRef: setCanvasDroppableRef } = useDroppable({ id: CANVAS_DROPPABLE_ID, disabled: isPreviewMode });
  const { active, over } = useDndContext();
  const activeData = active?.data.current as { source?: 'palette' | 'canvas-widget' } | undefined;
  const isPaletteDragActive = activeData?.source === 'palette';

  return (
    <div
      className="flex-1 flex items-center justify-center relative overflow-hidden bg-slate-100"
      onClick={isPreviewMode ? undefined : () => setSelectedWidget(null)}
    >
      {/* Canvas toolbar */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-px rounded-lg p-[3px] shadow-lg z-10 bg-slate-800 border border-slate-700">
        {[
          { d: 'm3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z', active: true },
        ].map((t, i) => (
          <button
            key={i}
            className={`flex items-center justify-center w-[30px] h-7 rounded-md transition-colors border-0 cursor-pointer hover:bg-slate-700 ${
              t.active ? 'bg-slate-700 text-slate-100' : 'bg-transparent text-slate-400'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={t.d} />
            </svg>
          </button>
        ))}
        <div className="w-px h-[18px] mx-0.5 bg-slate-700" />
        <button className="flex items-center gap-1 px-2 h-7 rounded-md transition-colors text-slate-400 bg-transparent border-0 cursor-pointer hover:bg-slate-700">
          <span className="text-[11px] font-medium">75%</span>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      {/* Phone frame */}
      <div className="w-[375px] h-[720px] bg-white rounded-[40px] shadow-[0_8px_32px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.06)] relative overflow-hidden flex flex-col">
        {/* Status bar */}
        <div className="flex items-center justify-between pt-2 px-6 pb-1 min-h-[44px] bg-white">
          <span className="text-sm font-semibold text-slate-900">9:41</span>
          <div className="flex gap-[5px] items-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-900">
              <path d="M5 12.55a11 11 0 0 1 14.08 0" /><path d="M1.42 9a16 16 0 0 1 21.16 0" />
              <path d="M8.53 16.11a6 6 0 0 1 6.95 0" /><line x1="12" y1="20" x2="12.01" y2="20" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-900">
              <rect x="1" y="6" width="18" height="12" rx="2" /><line x1="23" x2="23" y1="13" y2="11" />
            </svg>
          </div>
        </div>

        {/* Scrollable content */}
        <div ref={setCanvasDroppableRef} data-testid="canvas" className="flex-1 overflow-y-auto relative">
          {widgets.length === 0 && !active && !isPreviewMode && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 pointer-events-none">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="stroke-slate-300">
                <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="4 2" /><path d="M5 12h14M12 5v14" />
              </svg>
              <p className="text-sm text-center text-slate-400">Drag widgets from the left panel</p>
            </div>
          )}

          <SortableContext items={widgets.map(w => w.id)} strategy={verticalListSortingStrategy}>
            {widgets.map(w => {
              const isSelected = w.id === selectedWidgetId;
              const isHovered = w.id === hoveredWidgetId && !isSelected;
              return (
                <div key={w.id}>
                  {/* A new widget from the palette (not yet part of the sortable list) shows an
                      explicit insertion line; reordering existing widgets gets dnd-kit's own
                      live shift-animation instead, so no indicator is needed for that case. */}
                  {!isPreviewMode && isPaletteDragActive && over?.id === w.id && <DropIndicator />}
                  <SortableWidgetRow
                    w={w}
                    isSelected={isSelected}
                    isHovered={isHovered}
                    onSelect={() => setSelectedWidget(w.id)}
                    onSelectById={setSelectedWidget}
                    onHoverStart={() => setHoveredWidget(w.id)}
                    onHoverEnd={() => setHoveredWidget(null)}
                    selectedWidgetId={selectedWidgetId}
                    isPreviewMode={isPreviewMode}
                    onPreviewPropChange={updatePreviewWidgetProp}
                  />
                </div>
              );
            })}
          </SortableContext>

          {!isPreviewMode && isPaletteDragActive && over?.id === CANVAS_DROPPABLE_ID && <DropIndicator />}

          {/* Empty drop hint when dragging a palette item over an empty page */}
          {!isPreviewMode && isPaletteDragActive && widgets.length === 0 && (
            <div className="m-5 flex items-center justify-center h-20 rounded-lg border-2 border-dashed border-blue-500 bg-blue-500/5">
              <span className="text-[12px] text-blue-500">Drop here</span>
            </div>
          )}
        </div>
      </div>

      {/* Module badge */}
      {currentModule && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[50px] flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#172032] border border-purple-400">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-400">
            <path d="m7.5 4.27 9 5.15" /><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />
          </svg>
          <span className="text-[10px] font-semibold text-purple-400">{currentModule.name} Module</span>
        </div>
      )}

      {/* Screen label */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-6 flex items-center gap-1.5 text-slate-400">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="14" height="20" x="5" y="2" rx="2" /><path d="M12 18h.01" />
        </svg>
        <span className="text-[11px] font-medium">{page?.name ?? ''}</span>
        <span className="text-[10px] text-slate-500">375 × 812</span>
      </div>
    </div>
  );
}
