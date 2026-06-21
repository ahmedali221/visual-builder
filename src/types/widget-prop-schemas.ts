// ─── Widget Prop Schema Registry ─────────────────────────────────────────────
// Single source of truth for what props each widget type exposes in the
// RightPanel, what input renders them, and what their defaults are.
//
// The RightPanel reads this to render a data-driven prop editor — no more
// 450-line switch/case. Adding a new editable prop = one line here.
//
// Also serves as the future bridge to code generation: field.key maps directly
// to the Flutter constructor parameter name for that widget.

import type { WidgetType } from './editor';

export type PropInputType = 'text' | 'textarea' | 'number' | 'color' | 'boolean' | 'select';
export type PropSection = 'Content' | 'Style' | 'Layout' | 'Behavior';

export interface SelectOption {
  value: string | number;
  label: string;
}

export interface PropFieldSchema {
  /** Key in widget.props — also the Flutter constructor param name */
  key: string;
  /** Human-readable label shown in the RightPanel */
  label: string;
  /** Groups this field under a collapsible section header */
  section: PropSection;
  /** Which input component renders this field */
  inputType: PropInputType;
  /** For 'number': slider/spinner min */
  min?: number;
  /** For 'number': slider/spinner max */
  max?: number;
  /** For 'number': spinner step size (default 1) */
  step?: number;
  /** For 'select': the available choices */
  options?: SelectOption[];
  /** Value used when widget.props[key] is undefined */
  defaultValue: unknown;
  /**
   * Optional transforms for when the stored value differs from the displayed value.
   * Example: opacity stored as 0–1 but displayed as 0–100 (%).
   *   readTransform:  stored → displayed   (applied before rendering the input)
   *   writeTransform: displayed → stored   (applied before calling updateWidgetProp)
   */
  readTransform?: (stored: unknown) => unknown;
  writeTransform?: (displayed: unknown) => unknown;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const FONT_WEIGHT_OPTIONS: SelectOption[] = [
  { value: 300, label: 'Light' },
  { value: 400, label: 'Regular' },
  { value: 500, label: 'Medium' },
  { value: 600, label: 'SemiBold' },
  { value: 700, label: 'Bold' },
  { value: 800, label: 'ExtraBold' },
];

// Layout widget shared fields — all container types (Row/Column/Stack/Grid/Scroll)
// have gap, padding, bgColor, borderRadius.
const LAYOUT_SHARED: PropFieldSchema[] = [
  { key: 'gap',          label: 'Gap',           section: 'Layout', inputType: 'number', min: 0,  max: 64, defaultValue: 8 },
  { key: 'padding',      label: 'Padding',       section: 'Layout', inputType: 'number', min: 0,  max: 64, defaultValue: 12 },
  // '' means "no fill" — ColorInput renders a "No fill" placeholder when empty
  { key: 'bgColor',      label: 'Background',    section: 'Style',  inputType: 'color',  defaultValue: '' },
  { key: 'borderRadius', label: 'Border Radius', section: 'Style',  inputType: 'number', min: 0,  max: 40, defaultValue: 0 },
];

// ─── Schema registry ──────────────────────────────────────────────────────────

export const WIDGET_PROP_SCHEMAS: Record<WidgetType, PropFieldSchema[]> = {

  // ── Text ──────────────────────────────────────────────────────────────────
  Text: [
    { key: 'text',       label: 'Content',     section: 'Content',  inputType: 'textarea', defaultValue: 'Hello World' },
    { key: 'fontSize',   label: 'Font Size',   section: 'Style',    inputType: 'number',   min: 8,   max: 96,  defaultValue: 14 },
    { key: 'fontWeight', label: 'Font Weight', section: 'Style',    inputType: 'select',   options: FONT_WEIGHT_OPTIONS, defaultValue: 400 },
    { key: 'color',      label: 'Color',       section: 'Style',    inputType: 'color',    defaultValue: '#0F172A' },
  ],

  // ── Image ─────────────────────────────────────────────────────────────────
  Image: [
    { key: 'height',       label: 'Height',        section: 'Layout', inputType: 'number', min: 20,  max: 600, defaultValue: 160 },
    { key: 'borderRadius', label: 'Border Radius',  section: 'Style',  inputType: 'number', min: 0,   max: 300, defaultValue: 0 },
    // opacity is stored as 0–1 in the widget props but displayed as 0–100 (%)
    { key: 'opacity', label: 'Opacity (%)', section: 'Style', inputType: 'number', min: 0, max: 100, defaultValue: 100,
      readTransform:  (v) => Math.round(((v as number) ?? 1) * 100),
      writeTransform: (v) => (v as number) / 100,
    },
  ],

  // ── Button ────────────────────────────────────────────────────────────────
  Button: [
    { key: 'label',        label: 'Label',          section: 'Content',  inputType: 'text',   defaultValue: 'Button' },
    { key: 'bgColor',      label: 'Background',      section: 'Style',    inputType: 'color',  defaultValue: '#2563EB' },
    { key: 'textColor',    label: 'Text Color',      section: 'Style',    inputType: 'color',  defaultValue: '#FFFFFF' },
    { key: 'borderRadius', label: 'Border Radius',   section: 'Style',    inputType: 'number', min: 0,  max: 100, defaultValue: 8 },
    { key: 'height',       label: 'Height',          section: 'Layout',   inputType: 'number', min: 24, max: 120, defaultValue: 40 },
  ],

  // ── Icon ──────────────────────────────────────────────────────────────────
  Icon: [
    { key: 'size',  label: 'Size',  section: 'Style', inputType: 'number', min: 8, max: 96, defaultValue: 24 },
    { key: 'color', label: 'Color', section: 'Style', inputType: 'color',  defaultValue: '#64748B' },
  ],

  // ── Divider ───────────────────────────────────────────────────────────────
  Divider: [
    { key: 'color', label: 'Color', section: 'Style', inputType: 'color', defaultValue: '#E2E8F0' },
  ],

  // ── Container ─────────────────────────────────────────────────────────────
  Container: [
    { key: 'bgColor',      label: 'Background',    section: 'Style',  inputType: 'color',  defaultValue: '#F8FAFC' },
    { key: 'borderColor',  label: 'Border Color',  section: 'Style',  inputType: 'color',  defaultValue: '#E2E8F0' },
    { key: 'borderRadius', label: 'Border Radius', section: 'Style',  inputType: 'number', min: 0,  max: 100, defaultValue: 8 },
    { key: 'padding',      label: 'Padding',       section: 'Layout', inputType: 'number', min: 0,  max: 64,  defaultValue: 16 },
    { key: 'minHeight',    label: 'Min Height',    section: 'Layout', inputType: 'number', min: 0,  max: 600, defaultValue: 60 },
  ],

  // ── TextField ─────────────────────────────────────────────────────────────
  TextField: [
    { key: 'label',       label: 'Label',       section: 'Content', inputType: 'text',   defaultValue: 'Label' },
    { key: 'placeholder', label: 'Placeholder', section: 'Content', inputType: 'text',   defaultValue: 'Enter text...' },
    { key: 'height',      label: 'Height',      section: 'Layout',  inputType: 'number', min: 24, max: 120, defaultValue: 32 },
  ],

  // ── Switch ────────────────────────────────────────────────────────────────
  Switch: [
    { key: 'label', label: 'Label', section: 'Content',  inputType: 'text',    defaultValue: 'Toggle' },
    { key: 'isOn',  label: 'State', section: 'Behavior', inputType: 'boolean', defaultValue: false },
  ],

  // ── Checkbox ──────────────────────────────────────────────────────────────
  Checkbox: [
    { key: 'label',     label: 'Label', section: 'Content',  inputType: 'text',    defaultValue: 'Check me' },
    { key: 'isChecked', label: 'State', section: 'Behavior', inputType: 'boolean', defaultValue: false },
  ],

  // ── Radio ─────────────────────────────────────────────────────────────────
  Radio: [
    { key: 'label',      label: 'Label', section: 'Content',  inputType: 'text',    defaultValue: 'Option' },
    { key: 'isSelected', label: 'State', section: 'Behavior', inputType: 'boolean', defaultValue: false },
  ],

  // ── Slider ────────────────────────────────────────────────────────────────
  Slider: [
    { key: 'value', label: 'Value', section: 'Content', inputType: 'number', min: 0,   max: 100, defaultValue: 50 },
    { key: 'min',   label: 'Min',   section: 'Content', inputType: 'number', min: 0,   max: 999, defaultValue: 0 },
    { key: 'max',   label: 'Max',   section: 'Content', inputType: 'number', min: 1,   max: 1000, defaultValue: 100 },
  ],

  // ── Dropdown ──────────────────────────────────────────────────────────────
  Dropdown: [
    { key: 'label',       label: 'Label',       section: 'Content', inputType: 'text',   defaultValue: 'Select' },
    { key: 'placeholder', label: 'Placeholder', section: 'Content', inputType: 'text',   defaultValue: 'Choose...' },
    { key: 'height',      label: 'Height',      section: 'Layout',  inputType: 'number', min: 24, max: 80, defaultValue: 32 },
  ],

  // ── Spacer ────────────────────────────────────────────────────────────────
  Spacer: [
    { key: 'height', label: 'Height', section: 'Layout', inputType: 'number', min: 4, max: 400, defaultValue: 24 },
  ],

  // ── Layout containers ─────────────────────────────────────────────────────
  Row: LAYOUT_SHARED,

  Column: LAYOUT_SHARED,

  Stack: [
    { key: 'gap',          label: 'Gap',           section: 'Layout', inputType: 'number', min: 0, max: 64, defaultValue: 0 },
    { key: 'padding',      label: 'Padding',       section: 'Layout', inputType: 'number', min: 0, max: 64, defaultValue: 0 },
    { key: 'bgColor',      label: 'Background',    section: 'Style',  inputType: 'color',  defaultValue: '' },
    { key: 'borderRadius', label: 'Border Radius', section: 'Style',  inputType: 'number', min: 0, max: 40, defaultValue: 0 },
  ],

  Grid: [
    { key: 'columns',      label: 'Columns',       section: 'Layout', inputType: 'number', min: 1, max: 6,  defaultValue: 2 },
    { key: 'gap',          label: 'Gap',           section: 'Layout', inputType: 'number', min: 0, max: 64, defaultValue: 8 },
    { key: 'padding',      label: 'Padding',       section: 'Layout', inputType: 'number', min: 0, max: 64, defaultValue: 12 },
    { key: 'bgColor',      label: 'Background',    section: 'Style',  inputType: 'color',  defaultValue: '' },
    { key: 'borderRadius', label: 'Border Radius', section: 'Style',  inputType: 'number', min: 0, max: 40, defaultValue: 0 },
  ],

  Scroll: LAYOUT_SHARED,
};
