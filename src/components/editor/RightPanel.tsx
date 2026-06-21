import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import type { Widget, WidgetType } from '@/types/editor';
import { CONTAINER_WIDGET_TYPES } from '@/types/editor';
import { WIDGET_PROP_SCHEMAS } from '@/types/widget-prop-schemas';
import type { PropFieldSchema, PropSection } from '@/types/widget-prop-schemas';

function findWidgetRecursive(widgets: Widget[], id: string): Widget | null {
  for (const w of widgets) {
    if (w.id === id) return w;
    if (w.children) {
      const found = findWidgetRecursive(w.children, id);
      if (found) return found;
    }
  }
  return null;
}

// ─── Prop Field primitives ────────────────────────────────────────────────────

function PropRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 mb-3">
      <label className="text-[11px] text-slate-500">{label}</label>
      {children}
    </div>
  );
}

const fieldClasses = 'bg-[#172032] border border-slate-700 text-slate-200 outline-none';

function TextInput({ value, onChange, onFocus, onBlur }: {
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  return (
    <input
      className={`w-full h-7 text-[12px] px-2 rounded transition-colors ${fieldClasses}`}
      value={value}
      onChange={e => onChange(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  );
}

function TextareaInput({ value, onChange, onFocus, onBlur }: {
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  return (
    <textarea
      className={`w-full text-[12px] px-2 py-1.5 rounded resize-none min-h-[56px] ${fieldClasses}`}
      value={value}
      onChange={e => onChange(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
    />
  );
}

function NumberInput({ value, min, max, onChange, onPointerDown, onPointerUp, onFocus, onBlur }: {
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
  onPointerDown?: () => void;
  onPointerUp?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <input
        type="range"
        className="flex-1 h-1 rounded appearance-none cursor-pointer accent-blue-500"
        min={min ?? 0}
        max={max ?? 100}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      />
      <input
        type="number"
        className={`w-12 h-7 text-[11px] px-1 rounded text-center ${fieldClasses}`}
        min={min}
        max={max}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        onFocus={onFocus}
        onBlur={onBlur}
      />
    </div>
  );
}

/**
 * Color input that handles two states:
 *  - Empty string ('') → shows "No fill" placeholder with a + button
 *  - '#rrggbb' → shows the colour swatch + hex label + × clear button
 *
 * This lets layout widgets (Row, Column, …) start with no background colour
 * while still allowing the user to add one.
 */
function ColorInput({ value, onChange, onFocus, onBlur }: {
  value: string;
  onChange: (v: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const hasColor = Boolean(value) && value !== 'transparent';

  if (!hasColor) {
    return (
      <button
        onClick={() => onChange('#F1F5F9')}
        className={`w-full flex items-center gap-2 h-7 px-2 rounded text-left transition-colors hover:border-slate-500 ${fieldClasses}`}
      >
        <div className="w-5 h-5 rounded border border-dashed border-slate-600 flex items-center justify-center flex-shrink-0">
          <span className="text-[10px] leading-none text-slate-500">+</span>
        </div>
        <span className="text-[11px] text-slate-500">No fill</span>
      </button>
    );
  }

  return (
    <div className={`flex items-center gap-2 h-7 px-2 rounded ${fieldClasses}`}>
      <input
        type="color"
        className="w-5 h-5 rounded cursor-pointer border-none p-0 bg-transparent flex-shrink-0"
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
      />
      <span className="text-[11px] font-mono flex-1 text-slate-200">{value}</span>
      <button
        onClick={() => onChange('')}
        className="text-slate-600 hover:text-red-400 bg-transparent border-0 cursor-pointer text-[13px] leading-none transition-colors"
        title="Remove fill"
      >
        ×
      </button>
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className="flex items-center gap-2 cursor-pointer bg-transparent border-0"
    >
      <div className={`w-8 h-[18px] rounded-full relative transition-colors duration-150 ${value ? 'bg-blue-600' : 'bg-slate-700'}`}>
        <div className={`absolute top-0.5 w-[14px] h-[14px] rounded-full bg-white transition-[left] duration-150 ${value ? 'left-4' : 'left-0.5'}`} />
      </div>
      <span className="text-[12px] text-slate-400">{value ? 'On' : 'Off'}</span>
    </button>
  );
}

function SelectInput({ value, options, onChange }: {
  value: string | number;
  options: { value: string | number; label: string }[];
  onChange: (v: string | number) => void;
}) {
  return (
    <select
      className={`w-full h-7 text-[12px] px-2 rounded ${fieldClasses}`}
      value={String(value)}
      onChange={e => {
        // Coerce to the same type as the first option (number vs string)
        const coerced = typeof options[0]?.value === 'number' ? Number(e.target.value) : e.target.value;
        onChange(coerced);
      }}
    >
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

// ─── Schema field renderer ────────────────────────────────────────────────────

function renderSchemaField(
  field: PropFieldSchema,
  rawValue: unknown,
  onChange: (v: unknown) => void,
  history: {
    beginGesture: () => void;
    endGesture: () => void;
    pushHistory: () => void;
  },
): React.ReactNode {
  // Apply read transform (e.g. opacity 0–1 → 0–100)
  const displayValue = field.readTransform ? field.readTransform(rawValue) : rawValue;
  // Wrap onChange to apply write transform before storing
  const handleChange = (v: unknown) =>
    onChange(field.writeTransform ? field.writeTransform(v) : v);

  switch (field.inputType) {
    case 'text':
      return (
        <TextInput
          value={(displayValue as string) ?? String(field.defaultValue ?? '')}
          onChange={v => handleChange(v)}
          onFocus={history.beginGesture}
          onBlur={history.endGesture}
        />
      );
    case 'textarea':
      return (
        <TextareaInput
          value={(displayValue as string) ?? String(field.defaultValue ?? '')}
          onChange={v => handleChange(v)}
          onFocus={history.beginGesture}
          onBlur={history.endGesture}
        />
      );
    case 'number':
      return (
        <NumberInput
          value={(displayValue as number) ?? (field.defaultValue as number)}
          min={field.min}
          max={field.max}
          onChange={v => handleChange(v)}
          onPointerDown={history.beginGesture}
          onPointerUp={history.endGesture}
          onFocus={history.beginGesture}
          onBlur={history.endGesture}
        />
      );
    case 'color':
      return (
        <ColorInput
          value={(displayValue as string) ?? (field.defaultValue as string)}
          onChange={v => { history.beginGesture(); handleChange(v); }}
          onFocus={history.beginGesture}
          onBlur={history.endGesture}
        />
      );
    case 'boolean':
      return (
        <Toggle
          value={(displayValue as boolean) ?? (field.defaultValue as boolean)}
          onChange={v => { history.pushHistory(); handleChange(v); }}
        />
      );
    case 'select':
      return (
        <SelectInput
          value={(displayValue as string | number) ?? (field.defaultValue as string | number)}
          options={field.options!}
          onChange={v => { history.pushHistory(); handleChange(v); }}
        />
      );
    default:
      return null;
  }
}

// ─── Section heading ──────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="text-[10px] font-semibold uppercase tracking-[0.06em] mb-2 pb-1 border-b border-[#2A3547] text-slate-500">
      {title}
    </div>
  );
}

// ─── Children Panel ───────────────────────────────────────────────────────────

const ADDABLE_CHILD_TYPES: { type: WidgetType; label: string }[] = [
  { type: 'Text',      label: 'Text' },
  { type: 'Image',     label: 'Image' },
  { type: 'Button',    label: 'Button' },
  { type: 'Icon',      label: 'Icon' },
  { type: 'Divider',   label: 'Divider' },
  { type: 'Container', label: 'Container' },
  { type: 'TextField', label: 'TextField' },
  { type: 'Switch',    label: 'Switch' },
  { type: 'Checkbox',  label: 'Checkbox' },
  { type: 'Radio',     label: 'Radio' },
  { type: 'Slider',    label: 'Slider' },
  { type: 'Dropdown',  label: 'Dropdown' },
  { type: 'Spacer',    label: 'Spacer' },
  { type: 'Row',       label: 'Row' },
  { type: 'Column',    label: 'Column' },
  { type: 'Stack',     label: 'Stack' },
  { type: 'Grid',      label: 'Grid' },
  { type: 'Scroll',    label: 'Scroll' },
];

function ChildrenPanel({ widget }: { widget: Widget }) {
  const [childType, setChildType] = useState<WidgetType>('Text');
  const { addChildWidget, setSelectedWidget, deleteWidget } = useEditorStore();
  const children = widget.children ?? [];

  return (
    <div>
      {children.length > 0 ? (
        <div className="flex flex-col gap-1 mb-3">
          {children.map(child => (
            <div key={child.id} className="flex items-center gap-1.5 h-7 px-2 rounded-md bg-[#172032] border border-slate-700">
              <span className="text-[10px] px-1.5 py-0.5 rounded font-mono text-slate-500 bg-slate-900/60">{child.type}</span>
              <button
                onClick={() => setSelectedWidget(child.id)}
                className="flex-1 text-left text-[12px] text-slate-300 truncate cursor-pointer bg-transparent border-0"
              >
                {child.name}
              </button>
              {child.children?.length ? (
                <span className="text-[10px] text-slate-600">{child.children.length}</span>
              ) : null}
              <button
                onClick={() => deleteWidget(child.id)}
                className="flex items-center justify-center w-5 h-5 rounded text-slate-600 hover:text-red-400 bg-transparent border-0 cursor-pointer transition-colors"
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-slate-600 mb-3 italic">No children yet.</p>
      )}
      <div className="flex gap-1.5">
        <select
          className={`flex-1 h-7 text-[12px] px-2 rounded ${fieldClasses}`}
          value={childType}
          onChange={e => setChildType(e.target.value as WidgetType)}
        >
          {ADDABLE_CHILD_TYPES.map(t => (
            <option key={t.type} value={t.type}>{t.label}</option>
          ))}
        </select>
        <button
          onClick={() => addChildWidget(widget.id, childType)}
          className="h-7 px-3 rounded bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium border-0 cursor-pointer transition-colors"
        >
          + Add
        </button>
      </div>
    </div>
  );
}

// ─── Widget Props Panel — schema-driven ───────────────────────────────────────
// Replaces the old 450-line switch/case. For each widget type, WIDGET_PROP_SCHEMAS
// declares its editable fields; this component loops that list, groups by section,
// and renders the correct input primitive per inputType.

const SECTION_ORDER: PropSection[] = ['Content', 'Style', 'Layout', 'Behavior'];

function WidgetPropsPanel({ widget }: { widget: Widget }) {
  const { updateWidgetProp, updateWidgetName, pushHistory } = useEditorStore();
  const gestureActive = useRef(false);
  const p = widget.props;
  const set = (key: string, value: unknown) => updateWidgetProp(widget.id, key, value);

  const schema = WIDGET_PROP_SCHEMAS[widget.type] ?? [];

  // Group fields by their declared section
  const bySection: Partial<Record<PropSection, PropFieldSchema[]>> = {};
  for (const field of schema) {
    (bySection[field.section] ??= []).push(field);
  }

  const beginGesture = () => {
    if (gestureActive.current) return;
    gestureActive.current = true;
    pushHistory();
  };

  const endGesture = () => {
    gestureActive.current = false;
  };

  return (
    <div>
      {/* ── General (always first: widget name) ── */}
      <div className="mb-4">
        <SectionHeader title="General" />
        <PropRow label="Name">
          <TextInput
            value={widget.name}
            onFocus={beginGesture}
            onBlur={endGesture}
            onChange={v => updateWidgetName(widget.id, v)}
          />
        </PropRow>
      </div>

      {/* ── Schema-driven sections in canonical order ── */}
      {/* eslint-disable-next-line react-hooks/refs -- gestureActive is read only by event handlers passed through the schema renderer. */}
      {SECTION_ORDER.map(sectionName => {
        const fields = bySection[sectionName];
        if (!fields?.length) return null;
        return (
          <div key={sectionName} className="mb-4">
            <SectionHeader title={sectionName} />
            {fields.map(field => (
              <PropRow key={field.key} label={field.label}>
                {renderSchemaField(
                  field,
                  p[field.key] !== undefined ? p[field.key] : field.defaultValue,
                  v => set(field.key, v),
                  { beginGesture, endGesture, pushHistory },
                )}
              </PropRow>
            ))}
          </div>
        );
      })}

      {/* ── Children panel for layout container types ── */}
      {CONTAINER_WIDGET_TYPES.includes(widget.type) && (
        <div className="mb-4">
          <SectionHeader title="Children" />
          <ChildrenPanel widget={widget} />
        </div>
      )}
    </div>
  );
}

// ─── Page Properties Panel ────────────────────────────────────────────────────
function PagePropsPanel() {
  const { findPageAndModule, currentPageId, updatePageName } = useEditorStore();
  const { module, page } = findPageAndModule(currentPageId);

  if (!page) {
    return (
      <div className="text-center py-8 text-slate-500">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-3">
          <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="4 2" />
        </svg>
        <p className="text-[12px] font-medium text-slate-400">No Screen</p>
      </div>
    );
  }

  return (
    <div>
      <PropRow label="Page Name">
        <TextInput
          value={page.name}
          onChange={v => updatePageName(page.id, v)}
          onBlur={() => { if (!page.name.trim()) updatePageName(page.id, 'Untitled Page'); }}
        />
      </PropRow>
      {module && (
        <p className="text-[11px] text-purple-600 mb-4">{module.name} Module</p>
      )}
      <div className="text-center py-6 text-slate-600">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-2">
          <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="4 2" />
        </svg>
        <p className="text-[10px]">Click a widget to edit its properties</p>
      </div>
    </div>
  );
}

// ─── Module Props Panel ───────────────────────────────────────────────────────
function ModulePropsPanel() {
  const { modules, selectedModuleId, currentPageId, selectModulePage, updateModuleName, updatePageName } = useEditorStore();
  const mod = modules.find(m => m.id === selectedModuleId);
  if (!mod) return null;
  const currentPage = mod.pages.find(p => p.id === currentPageId);

  return (
    <div>
      <div className="p-3 rounded-lg mb-3 bg-purple-600/[0.08] border border-purple-600/20">
        <PropRow label="Module Name">
          <TextInput
            value={mod.name}
            onChange={v => updateModuleName(mod.id, v)}
            onBlur={() => { if (!mod.name.trim()) updateModuleName(mod.id, 'Untitled'); }}
          />
        </PropRow>
        <div className="text-[11px] text-purple-600">{mod.pages.length} pages · {mod.desc}</div>
      </div>
      {currentPage && (
        <PropRow label="Page Name">
          <TextInput
            value={currentPage.name}
            onChange={v => updatePageName(currentPage.id, v)}
            onBlur={() => { if (!currentPage.name.trim()) updatePageName(currentPage.id, 'Untitled Page'); }}
          />
        </PropRow>
      )}
      <div className="text-[10px] font-semibold uppercase tracking-[0.06em] mb-2 text-slate-500">Pages</div>
      {mod.pages.map(pg => {
        const isCurrent = pg.id === currentPageId;
        return (
          <button
            key={pg.id}
            onClick={() => selectModulePage(mod.id, pg.id)}
            className={`w-full flex items-center gap-2 py-1.5 px-2 rounded-md mb-1 text-[12px] text-left cursor-pointer transition-colors border ${
              isCurrent
                ? 'bg-blue-500/10 border-blue-500/40 text-blue-300'
                : 'bg-[#172032] border-transparent text-slate-300 hover:border-slate-700 hover:bg-slate-800'
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={isCurrent ? 'text-blue-400' : 'text-slate-400'}>
              <rect x="5" y="2" width="14" height="20" rx="2" />
            </svg>
            {pg.name}
            <span className="ml-auto text-[10px] text-slate-600">{pg.widgets.length} widgets</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Main Right Panel ─────────────────────────────────────────────────────────
export default function RightPanel() {
  const { selectedWidgetId, selectedModuleId, getCurrentWidgets, deleteWidget } = useEditorStore();
  const widgets = getCurrentWidgets();
  const selected = selectedWidgetId ? findWidgetRecursive(widgets, selectedWidgetId) : null;

  const isModulePanel = !selected && !!selectedModuleId;
  const title = selected ? selected.type : isModulePanel ? 'Module' : 'Page';

  return (
    <div data-testid="right-panel" className="flex flex-col w-[280px] min-w-[280px] bg-slate-800 border-l border-slate-700">
      {/* Header */}
      <div className="flex items-center justify-between h-9 min-h-[36px] px-3 border-b border-slate-700">
        <div className="flex items-center gap-1.5">
          {isModulePanel && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-400">
              <path d="m7.5 4.27 9 5.15" /><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />
            </svg>
          )}
          <span className="text-[11px] font-semibold text-slate-200">{title}</span>
        </div>
        {selected && (
          <div className="flex items-center gap-1">
            <span className="text-[10px] px-1.5 py-0.5 rounded font-mono text-slate-500 bg-[#172032]">{selected.id}</span>
            <button
              onClick={() => deleteWidget(selected.id)}
              className="flex items-center justify-center w-6 h-6 rounded transition-colors text-slate-500 bg-transparent border-0 cursor-pointer hover:bg-[#3B1C1C] hover:text-red-400"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {selected ? (
          <WidgetPropsPanel widget={selected} />
        ) : isModulePanel ? (
          <ModulePropsPanel />
        ) : (
          <PagePropsPanel />
        )}
      </div>
    </div>
  );
}
