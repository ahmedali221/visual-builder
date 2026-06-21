# Phase 1 Handover — Visual Builder
## Complete Developer Handover Document

> **For:** Any developer joining this project after Phase 1  
> **Project:** NileTech Visual Builder — A FlutterFlow-style drag-and-drop editor that generates Flutter code  
> **Phase 1 Delivered:** Working canvas, 18 widgets, drag-drop, module system, schema-driven props panel, undo/redo, preview mode, LocalStorage persistence  
> **Date:** June 2026

---

## What This Product Is

A **web-based visual editor** where users drag Flutter widgets onto a canvas, configure their properties, and will eventually export production Flutter code. Think Figma meets FlutterFlow — but open, extensible, and code-first.

The three products it becomes (over all phases):
1. **Visual Builder** — the drag-drop canvas (what Phase 1 built)
2. **Code Generator** — exports clean Flutter/Dart code (Phase 4)
3. **Template Marketplace** — buy/sell pre-built screens and modules (Phase 6)

Phase 1 is deliberately backend-free. Everything runs in the browser. No auth, no server, no database. All state lives in LocalStorage.

---

## Tech Stack

### Runtime Dependencies

| Package | Version | Why We Chose It |
|---|---|---|
| `react` | 19.2.4 | UI framework — concurrent mode, stable |
| `react-dom` | 19.2.4 | React DOM renderer |
| `zustand` | 5.0.14 | State management — lightweight, no boilerplate, works outside React components |
| `immer` | 11.1.8 | Immutable state updates — write mutations, get immutable results |
| `@dnd-kit/core` | 6.3.1 | Drag-and-drop engine — accessible, touch-friendly, composable |
| `@dnd-kit/sortable` | 10.0.0 | Sortable list extension for dnd-kit (widget reordering) |
| `@dnd-kit/utilities` | 3.2.2 | Transform helpers for drag previews |
| `lucide-react` | 1.18.0 | Icon set — SVG-based, tree-shakable, consistent |

### Dev Dependencies

| Package | Version | Why We Chose It |
|---|---|---|
| `vite` | 8.0.16 | Build tool — instant HMR, fast cold start, ESM-native |
| `typescript` | 5 | Type safety across the entire codebase |
| `@vitejs/plugin-react` | 6.0.2 | Vite React JSX transform |
| `tailwindcss` | 4 | Utility CSS — no stylesheet files, rapid UI iteration |
| `@tailwindcss/vite` | 4.3.1 | Tailwind v4 Vite integration |
| `eslint` | 9 | Code linting |
| `@playwright/test` | 1.61.0 | End-to-end tests |

### Why These Specific Choices

**Zustand over Redux/Context:**  
Redux is too verbose for a project that needs to move fast. React Context re-renders the entire tree on any change — unusable for a canvas that updates on every drag. Zustand gives you a flat store with surgical subscriptions: `useEditorStore(s => s.selectedWidgetId)` only re-renders when `selectedWidgetId` changes, nothing else.

**Immer with Zustand:**  
Without Immer, every state update in Zustand requires spreading nested objects manually:  
```typescript
// Without Immer — painful
set(state => ({ modules: state.modules.map(m => m.id === id ? { ...m, name } : m) }))

// With Immer — readable
set(state => { state.modules.find(m => m.id === id).name = name; })
```
For a store with nested modules → pages → widgets, Immer is not optional.

**dnd-kit over react-beautiful-dnd or HTML5 drag:**  
- `react-beautiful-dnd` is abandoned (last release 2022)
- HTML5 drag API has no touch support and poor performance
- dnd-kit is actively maintained, works on mobile, and separates drag logic from drop logic cleanly — which matters because we need palette→canvas drops (two different contexts) and canvas reordering (same context)

**Vite over Next.js (guide originally specified Next.js):**  
Phase 1 is a pure SPA — no SSR, no API routes, no server components. Next.js adds complexity for no gain at this stage. Vite gives instant HMR and a simpler mental model. We switch to Next.js in Phase 5 when the backend and marketplace need SSR.

**Tailwind v4:**  
Zero config, no `tailwind.config.js` needed with the Vite plugin. CSS utility classes co-located with components means no context-switching between JSX and stylesheet files.

---

## Project Structure

```
visual-builder/
├── src/
│   ├── app/
│   │   └── editor/
│   │       └── page.tsx              ← Main editor layout + DnD orchestration
│   ├── components/
│   │   └── editor/
│   │       ├── TopBar.tsx            ← Top toolbar (tabs, undo/redo, export)
│   │       ├── LeftPanel.tsx         ← 3-tab sidebar (Widgets, Modules, Layers)
│   │       ├── Canvas.tsx            ← Central canvas (widget rendering + drag)
│   │       ├── RightPanel.tsx        ← Properties inspector (schema-driven)
│   │       └── BottomBar.tsx         ← Status bar (variables, errors, modules)
│   ├── store/
│   │   └── editorStore.ts            ← Single Zustand store — ALL state lives here
│   └── types/
│       ├── editor.ts                 ← Core types: Widget, Page, Module
│       ├── widget-prop-schemas.ts    ← Schema registry — maps widget types to their props UI
│       └── flutter-widgets/          ← Flutter type system (foundation for code gen)
│           ├── index.ts
│           ├── base.ts
│           ├── basic.ts
│           ├── layout.ts
│           ├── input.ts
│           ├── scrollable.ts
│           ├── common.ts
│           └── registry.ts
├── e2e/
│   └── editor.spec.ts                ← Playwright E2E tests
├── public/                           ← Static assets
├── index.html                        ← HTML entry point
├── vite.config.ts
├── tsconfig.json
├── playwright.config.ts
└── package.json
```

---

## Core Types — The Data Model

Everything in the editor is built on three nested types. Understanding these is mandatory before touching any file.

### `src/types/editor.ts`

```typescript
// The 18 widget types the editor supports
export type WidgetType =
  | 'Text' | 'Image' | 'Button' | 'Icon' | 'Divider' | 'Container'
  | 'TextField' | 'Switch' | 'Checkbox' | 'Slider' | 'Dropdown' | 'Radio'
  | 'Column' | 'Row' | 'Stack' | 'Grid' | 'Scroll' | 'Spacer';

// A single widget on the canvas
export interface Widget {
  id: string;           // e.g. "widget-42" — generated from store.nextId counter
  type: WidgetType;     // determines how it renders and what props it accepts
  name: string;         // user-editable label shown in the Layers panel
  props: WidgetProps;   // all configuration: color, size, text, etc.
  children?: Widget[];  // only populated for container types (Row, Column, Stack, Grid, Scroll)
}

// A screen — a named collection of widgets
export interface Page {
  id: string;           // e.g. "page-5"
  name: string;         // "Login", "Home", "Cart"
  widgets: Widget[];    // top-level widgets on this screen (may have children)
}

// A feature group — a named collection of screens
export interface Module {
  id: string;           // e.g. "module-1"
  name: string;         // "Auth", "E-Commerce"
  desc: string;
  pages: Page[];        // the screens that make up this feature
}
```

**The hierarchy:**  
`Module → Page[] → Widget[] → children Widget[]`

A project is: some **Modules** (multi-screen features) + some **standalonePages** (screens not part of any module). Both live in `editorStore`.

**Container widgets** are the only ones with children:
```typescript
export const CONTAINER_WIDGET_TYPES: ReadonlyArray<WidgetType> = [
  'Row', 'Column', 'Stack', 'Grid', 'Scroll',
];
```
All other widget types are leaves — they render themselves and have no children.

---

## The Schema System — The Key Design Decision

This is the most important architectural pattern in Phase 1. **The RightPanel (props inspector) has zero hardcoded widget-specific logic.** Every prop for every widget is described by a schema, and the RightPanel reads that schema to decide what input to render.

### `src/types/widget-prop-schemas.ts`

```typescript
// The 6 input types that exist in the props panel
export type PropInputType = 'text' | 'textarea' | 'number' | 'color' | 'boolean' | 'select';

// The 4 section groups in the props panel
export type PropSection = 'Content' | 'Style' | 'Layout' | 'Behavior';

// A single prop definition
export interface PropFieldSchema {
  key: string;            // maps directly to widget.props[key]
                          // AND to the Flutter constructor parameter name
  label: string;          // human-readable label in the UI
  section: PropSection;   // which section group this prop appears under
  inputType: PropInputType;
  min?: number;           // for 'number' type: slider minimum
  max?: number;           // for 'number' type: slider maximum
  step?: number;          // for 'number' type: step size (default 1)
  options?: SelectOption[]; // for 'select' type: dropdown choices
  defaultValue: unknown;  // value when widget.props[key] is undefined
  readTransform?: (stored: unknown) => unknown;   // stored→displayed conversion
  writeTransform?: (displayed: unknown) => unknown; // displayed→stored conversion
}

// The registry: every widget type mapped to its schema
export const WIDGET_PROP_SCHEMAS: Record<WidgetType, PropFieldSchema[]> = {
  Text: [
    { key: 'text',       label: 'Text',       section: 'Content', inputType: 'text',    defaultValue: 'Hello World' },
    { key: 'fontSize',   label: 'Font Size',  section: 'Style',   inputType: 'number',  min: 8, max: 96, defaultValue: 16 },
    { key: 'fontWeight', label: 'Font Weight',section: 'Style',   inputType: 'number',  min: 100, max: 900, step: 100, defaultValue: 400 },
    { key: 'color',      label: 'Color',      section: 'Style',   inputType: 'color',   defaultValue: '#111827' },
  ],
  Button: [ ... ],
  Image: [
    { key: 'opacity', label: 'Opacity (%)', section: 'Style', inputType: 'number', min: 0, max: 100, defaultValue: 100,
      readTransform:  (v) => Math.round(((v as number) ?? 1) * 100),  // stored: 0–1 → displayed: 0–100
      writeTransform: (v) => (v as number) / 100,                     // displayed: 0–100 → stored: 0–1
    },
  ],
  // ... all 18 widget types
};
```

### Why This Pattern Scales

**Adding a new widget type** in the future takes exactly 3 steps:
1. Add the type to the `WidgetType` union in `editor.ts`
2. Add its schema array to `WIDGET_PROP_SCHEMAS` in `widget-prop-schemas.ts`
3. Add its render case to `Canvas.tsx`

The RightPanel, Layers panel, and undo/redo system need **zero changes**. This is the pattern that lets the widget library grow from 18 to 100+ widgets without touching core editor logic.

**The `key` field is a contract**, not just a label. It maps to:
- `widget.props[key]` — where the value is stored
- The Flutter constructor parameter name — what the code generator will use in Phase 4
- The prop panel field — what the user edits

Keep `key` values matching Flutter parameter names exactly: `borderRadius`, `fontSize`, `mainAxisAlignment`. This avoids a translation layer when code gen arrives.

**Transforms** handle the gap between storage format and display format. Opacity is stored as `0.0–1.0` (Flutter standard) but displayed as `0–100%` (human-friendly). The transform pair handles the conversion — the rest of the system never knows about it.

---

## The State Store — `editorStore.ts`

All editor state lives in one Zustand store with Immer + persist middleware.

### State Shape

```typescript
interface EditorState {
  // UI state
  leftTab: 'widgets' | 'modules' | 'layers';
  isPreviewMode: boolean;

  // Content
  modules: Module[];           // feature groups (Auth, E-Commerce, etc.)
  standalonePages: Page[];     // screens not belonging to any module

  // Navigation
  currentPageId: string;       // which screen is active on the canvas
  selectedModuleId: string | null;

  // Selection
  selectedWidgetId: string | null;
  hoveredWidgetId: string | null;

  // ID generation
  nextId: number;              // counter for generating unique widget/page IDs
  justDroppedId: string | null; // briefly set after a drop, used for animations

  // Layers panel expansion
  expandedModulesInLayers: Record<string, boolean>;
  expandedPagesInLayers: Record<string, boolean>;

  // History
  undoStack: HistorySnapshot[];  // last 50 states
  redoStack: HistorySnapshot[];

  // Preview mode
  previewSnapshot: { modules: Module[]; standalonePages: Page[] } | null;
}
```

### What Gets Persisted

```typescript
// Saved to localStorage key: 'visual-builder-editor-store'
partialize: (state) => ({
  modules: state.modules,
  standalonePages: state.standalonePages,
  currentPageId: state.currentPageId,
  leftTab: state.leftTab,
  nextId: state.nextId,
  expandedModulesInLayers: state.expandedModulesInLayers,
  expandedPagesInLayers: state.expandedPagesInLayers,
}),
```

**Not persisted (resets on reload):**
- `selectedWidgetId`, `hoveredWidgetId` — selection is session-only
- `undoStack`, `redoStack` — history doesn't survive reload
- `isPreviewMode` — always starts in edit mode
- `previewSnapshot` — cleared on exit

**Why this split:** Persisting selection would mean the user always re-opens on a selected widget that might not exist if they deleted it in a previous session. Persisting undo history would make localStorage huge fast (each snapshot is a full deep copy of all widgets).

### Key Actions

```typescript
// ID generation — always use this, never hardcode
generateId: () => `widget-${get().nextId}`  // then increment nextId

// Widget mutation — finds widget anywhere in the tree recursively
updateWidgetProp: (widgetId, key, value) => void
// internally uses mutateWidgetInTree() — searches modules + standalonePages

// History — called automatically before every mutation
pushHistory: () => void
// Snapshots: modules, standalonePages, currentPageId, selectedWidgetId, selectedModuleId
// Capped at 50 entries (oldest dropped when full)

// Undo/redo
undo: () => void  // pops undoStack, pushes to redoStack, restores state
redo: () => void  // pops redoStack, pushes to undoStack, restores state

// Preview mode
enterPreview: () => void  // saves snapshot, sets isPreviewMode = true
exitPreview: () => void   // restores snapshot, sets isPreviewMode = false
// Preview mode lets users interact with widgets (click buttons, move sliders)
// without permanently changing the stored props

// Module installation
installModule: (template) => void
// Creates a new Module from a template, adds to modules array
// Available templates: Settings, Social, Onboarding (defined in store)
```

### The `mutateWidgetInTree` Helper

The most important internal utility. Widgets can be nested (Row → Column → Button). When `updateWidgetProp('widget-42', 'color', '#FF0000')` is called, it needs to find `widget-42` anywhere in any page of any module.

```typescript
// Searches recursively through widget.children
function mutateWidgetInTree(widgets: Widget[], targetId: string, mutate: (w: Widget) => void): boolean {
  for (const w of widgets) {
    if (w.id === targetId) { mutate(w); return true; }
    if (w.children && mutateWidgetInTree(w.children, targetId, mutate)) return true;
  }
  return false;
}
```

This is called inside Immer's `set()` so mutations are safe.

---

## The Five Panels

The editor is a single page divided into five zones.

### `src/app/editor/page.tsx` — The Orchestrator

Not a panel itself — it's the layout wrapper that owns drag-and-drop context and keyboard shortcuts.

**Responsibilities:**
- Wraps everything in `DndContext` from dnd-kit (the single drag source of truth)
- Handles `onDragStart` and `onDragEnd` events:
  - Drag from **palette** → drop on **canvas**: calls `addWidget`
  - Drag from **canvas** → drop on **canvas**: calls `reorderWidget`
- Keyboard shortcuts:
  - `Delete` / `Backspace` → delete selected widget
  - `Ctrl+Z` → undo
  - `Ctrl+Shift+Z` → redo
  - `Escape` → deselect or exit preview
- Renders a `DragOverlay` (the floating widget ghost during drag)

**One DndContext wrapping everything** is intentional. If each panel had its own context, cross-panel drops (palette → canvas) wouldn't work because dnd-kit requires drags and drops to share a context.

---

### `src/components/editor/TopBar.tsx` — Navigation + Actions

**Responsibilities:**
- Shows the project name ("ShopFlow App" — hardcoded in Phase 1, will be editable in Phase 5)
- **Screen tabs:** one tab per page across all modules + standalone pages. Tabs are horizontally scrollable when they overflow
- **Add Page / Add Module dropdown** from a `+` button
- **Undo / Redo buttons** (also have keyboard shortcuts from page.tsx)
- **Preview toggle** — switches between edit mode and preview mode
- **Export button** — stub in Phase 1, wired in Phase 4

**Tab rendering logic:**  
TopBar calls `useEditorStore(s => s.getAllPages())` which returns every page across every module and standalone page as a flat list: `[{ id, name, moduleId?, moduleName? }]`. Tabs that belong to a module show the module name as a colored label above the page name.

---

### `src/components/editor/LeftPanel.tsx` — The Sidebar (3 tabs)

**Tab 1: Widgets**

A categorized palette of all 18 widget types. Each widget is a `useDraggable` item from dnd-kit:
```typescript
data: { source: 'palette', widgetType: 'Button' }
```

The `source: 'palette'` flag is how `page.tsx`'s `onDragEnd` knows to call `addWidget` instead of `reorderWidget`.

Categories:
- **Layout:** Column, Row, Stack, Grid, Scroll
- **Basic:** Text, Image, Button, Icon, Divider, Spacer
- **Input:** TextField, Switch, Checkbox, Slider, Dropdown, Radio

**Tab 2: Modules**

Two sections:
- **Installed modules** — modules currently in the project, expandable to show their pages
- **Available modules** — pre-built templates (Auth, Settings, Social, Onboarding, E-Commerce) with an "Install" button

Clicking a module page in the installed list switches `currentPageId` to that page.

**Tab 3: Layers**

A recursive tree of all widgets on the current page. Structure:
```
Module: Auth
  └─ Page: Login
       ├─ Text "Email Label"
       ├─ TextField "Email Input"
       ├─ Button "Login Button"
       └─ Row "Footer"
            ├─ Text "No account?"
            └─ Button "Register"
```

Clicking any layer row sets `selectedWidgetId` and highlights it on the canvas. Has a search input to filter by widget name.

---

### `src/components/editor/Canvas.tsx` — The Core

The most complex file. Renders all widgets on the current page, handles selection, hover, and drag reordering.

**How widget rendering works:**

```typescript
function RenderWidget(w: Widget, isPreviewMode: boolean, depth: number): JSX.Element {
  const p = w.props; // direct prop access (Phase 2 adds expression resolution here)

  switch (w.type) {
    case 'Text':
      return <span style={{ fontSize: p.fontSize, color: p.color, fontWeight: p.fontWeight }}>
        {p.text as string}
      </span>;

    case 'Button':
      return <ButtonWidget w={w} isPreviewMode={isPreviewMode} />;
      // Extracted into sub-component because it needs useState for pressed state

    case 'Column':
      return <div style={{ display: 'flex', flexDirection: 'column', gap: p.gap }}>
        {w.children?.map(child => wrapChild(child, isPreviewMode, depth + 1))}
      </div>;

    // ... 15 more cases
  }
}
```

**Preview mode vs edit mode:**

```typescript
// Edit mode: click = select widget
onClick={!isPreviewMode ? () => selectWidget(w.id) : undefined}

// Preview mode: click = interact (e.g. button press animation)
onMouseDown={isPreviewMode ? () => setPressed(true) : undefined}
```

In preview mode, `editorStore.updateWidgetProp` is bypassed — changes go to a temporary local state that gets thrown away when preview exits. This is why `previewSnapshot` exists in the store.

**Drag reordering:**

Each rendered widget row is wrapped in a `SortableWidgetRow` from `@dnd-kit/sortable`. When a widget is dragged over another within the canvas:
- dnd-kit detects the position
- `onDragEnd` in `page.tsx` calls `reorderWidget(draggedId, targetId)`
- Store moves the widget to its new position

---

### `src/components/editor/RightPanel.tsx` — The Properties Inspector

Hidden in preview mode. Shows props for the selected widget.

**How it works:**

```typescript
const schema = WIDGET_PROP_SCHEMAS[widget.type]; // get prop definitions
const sections = groupBy(schema, f => f.section); // group: Content, Style, Layout, Behavior

// For each prop field
function renderSchemaField(field: PropFieldSchema): JSX.Element {
  const rawValue = widget.props[field.key] ?? field.defaultValue;
  const displayValue = field.readTransform ? field.readTransform(rawValue) : rawValue;

  const handleChange = (v: unknown) => {
    const stored = field.writeTransform ? field.writeTransform(v) : v;
    pushHistory(); // save to undo stack BEFORE the change
    updateWidgetProp(widget.id, field.key, stored);
  };

  switch (field.inputType) {
    case 'text':     return <input value={displayValue} onChange={...} />;
    case 'number':   return <Slider + NumberInput value={displayValue} min={field.min} max={field.max} />;
    case 'color':    return <input type="color" ... />; // with "No fill" empty state
    case 'boolean':  return <Toggle checked={displayValue} />;
    case 'select':   return <select>{field.options.map(...)}</select>;
    case 'textarea': return <textarea value={displayValue} />;
  }
}
```

**Notice:** `pushHistory()` is called before `updateWidgetProp`. This is the undo pattern — capture the state before the change, not after.

**Container widgets** get an additional "Children" section that lists their direct children with add/remove buttons.

---

### `src/components/editor/BottomBar.tsx` — Status Bar

The simplest component. 43 lines. Shows:
- "Variables" button (badge shows count — hardcoded "3" in Phase 1, wired to real store in Phase 2)
- "Expressions" button (stub)
- "History" button (stub)
- Error count (hardcoded "0 errors" in Phase 1)
- Active module indicators (colored squares for each installed module)

---

## The Flutter Widget Type System

### `src/types/flutter-widgets/`

This directory exists in Phase 1 but is **not connected to the editor yet**. It's a foundation laid early so Phase 4 (code generator) doesn't require a type system rewrite.

**The idea:** Every visual widget in the editor maps to a real Flutter widget class. When we generate code, we need to know the exact Flutter API — what parameters each widget takes, their types, whether they accept `child` or `children`, etc.

```typescript
// src/types/flutter-widgets/base.ts
// Three categories matching Flutter's widget types
interface LeafWidget { type: 'leaf'; props: Record<string, FlutterPropType>; }
interface SingleChildWidget { type: 'single-child'; props: ...; child: FlutterWidget; }
interface MultiChildWidget { type: 'multi-child'; props: ...; children: FlutterWidget[]; }

// src/types/flutter-widgets/registry.ts
// Maps our editor's WidgetType to its Flutter category
export const LEAF_WIDGET_TYPES: FlutterWidgetType[] =
  ['Spacer', 'Text', 'Icon', 'Image', 'Divider', 'TextField', ...];

export const SINGLE_CHILD_WIDGET_TYPES: FlutterWidgetType[] =
  ['Container', 'Padding', 'Center', 'SizedBox', 'Card', 'Button', ...];

export const MULTI_CHILD_WIDGET_TYPES: FlutterWidgetType[] =
  ['Row', 'Column', 'Stack', 'Wrap', 'ListView', 'GridView'];
```

**In Phase 4**, the code generator will:
1. Walk the widget tree from editorStore
2. Look up each widget's `FlutterWidgetType` in this registry
3. Know whether to generate `child:` or `children:` or neither
4. Map `widget.props[key]` to the correct Dart parameter

The `key` field in `PropFieldSchema` was deliberately named to match Flutter constructor parameters for exactly this reason.

---

## The Undo/Redo System

### How It Works

```typescript
interface HistorySnapshot {
  modules: Module[];
  standalonePages: Page[];
  currentPageId: string;
  selectedWidgetId: string | null;
  selectedModuleId: string | null;
}

// Before every mutation:
pushHistory: () => set(state => {
  const snapshot = {
    modules: JSON.parse(JSON.stringify(state.modules)),    // deep clone
    standalonePages: JSON.parse(JSON.stringify(state.standalonePages)),
    currentPageId: state.currentPageId,
    selectedWidgetId: state.selectedWidgetId,
    selectedModuleId: state.selectedModuleId,
  };
  state.undoStack.push(snapshot);
  if (state.undoStack.length > 50) state.undoStack.shift(); // cap at 50
  state.redoStack = []; // clear redo on new action
}),

// Undo:
undo: () => set(state => {
  const snapshot = state.undoStack.pop();
  if (!snapshot) return;
  state.redoStack.push(currentSnapshot(state));
  Object.assign(state, snapshot);
}),
```

**The 50-snapshot cap** is a memory protection. Each snapshot is a deep clone of the entire widget tree. A project with 50 screens and 20 widgets each = 1000 widget objects per snapshot × 50 snapshots = significant memory. 50 is the balance point between usefulness and memory.

**What is NOT in the snapshot:**
- `undoStack` itself (obviously)
- UI state (leftTab, isPreviewMode, hover, drag)
- Variable state (added in Phase 2 — will need its own undo integration)

---

## The Module System

Modules are the first-class composition unit above pages. They represent a **complete feature** — Auth has Login, Register, Forgot Password. E-Commerce has Product Detail, Cart.

### Pre-built Templates (in editorStore)

```typescript
const AVAILABLE_MODULE_TEMPLATES = [
  {
    name: 'Settings',
    desc: 'App settings with profile and preferences',
    pages: [
      { name: 'Settings Home', widgets: [...] },
      { name: 'Edit Profile', widgets: [...] },
    ]
  },
  { name: 'Social', ... },
  { name: 'Onboarding', ... },
];
```

### Install Flow

```typescript
installModule: (template) => set(state => {
  const moduleId = `module-${state.nextId++}`;
  const module: Module = {
    id: moduleId,
    name: template.name,
    desc: template.desc,
    pages: template.pages.map(p => ({
      id: `page-${state.nextId++}`,
      name: p.name,
      widgets: p.widgets.map(w => deepCloneWithNewIds(w, state)), // new IDs to avoid collision
    })),
  };
  state.modules.push(module);
  // Switch to the first page of the new module
  state.currentPageId = module.pages[0].id;
});
```

`deepCloneWithNewIds` recursively walks the widget tree, assigning fresh IDs from `nextId`. This prevents ID collisions when the same template is installed twice.

### Initial Data (hardcoded in Phase 1)

The store initializes with:
- **Module: "Auth"** — Login, Register, Forgot Password pages
- **Module: "E-Commerce"** — Product Detail, Cart pages
- **Standalone: "Splash"** — a welcome screen
- **Standalone: "Home"** — the main app screen

This gives new users a meaningful starting point rather than a blank canvas.

---

## Drag and Drop — How It Actually Works

### The Two Drag Sources

```typescript
// 1. Palette drag (left panel → canvas)
// data.current.source === 'palette'
// data.current.widgetType === 'Button'

// 2. Canvas reorder drag (canvas widget → canvas)
// data.current.source === 'canvas'
// data.current.widgetId === 'widget-42'
```

### `page.tsx` onDragEnd Dispatch

```typescript
const handleDragEnd = (event: DragEndEvent) => {
  const { active, over } = event;
  if (!over) return; // dropped outside any valid target — ignore

  const source = active.data.current?.source;

  if (source === 'palette') {
    // New widget from palette
    const widgetType = active.data.current.widgetType as WidgetType;
    const defaults = WIDGET_DEFAULTS[widgetType]; // default props for this type
    addWidget({
      id: generateId(),
      type: widgetType,
      name: widgetType,
      props: defaults,
    });

  } else if (source === 'canvas') {
    // Reorder existing widget
    const draggedId = active.id as string;
    const targetId = over.id as string;
    if (draggedId !== targetId) {
      reorderWidget(draggedId, targetId);
    }
  }
};
```

### Widget Defaults

Every widget type has default props so it appears with sensible visuals immediately on drop:

```typescript
const WIDGET_DEFAULTS: Record<WidgetType, WidgetProps> = {
  Text: { text: 'Hello World', fontSize: 16, fontWeight: 400, color: '#111827' },
  Button: { label: 'Click me', bgColor: '#3B82F6', textColor: '#FFFFFF', borderRadius: 8, fontSize: 14 },
  Container: { bgColor: '#F3F4F6', borderRadius: 8, padding: 16, minHeight: 80 },
  // ...
};
```

---

## Preview Mode

Preview mode lets users interact with widgets without modifying the stored data.

### How It Works

```typescript
// Enter preview: freeze the current state
enterPreview: () => set(state => {
  state.previewSnapshot = {
    modules: JSON.parse(JSON.stringify(state.modules)),
    standalonePages: JSON.parse(JSON.stringify(state.standalonePages)),
  };
  state.isPreviewMode = true;
  state.selectedWidgetId = null;
  state.hoveredWidgetId = null;
}),

// Exit preview: restore to the frozen state
exitPreview: () => set(state => {
  if (!state.previewSnapshot) return;
  state.modules = state.previewSnapshot.modules;
  state.standalonePages = state.previewSnapshot.standalonePages;
  state.isPreviewMode = false;
  state.previewSnapshot = null;
}),
```

In preview mode, interactive widgets (Slider, Switch, Checkbox) call `updatePreviewWidgetProp` instead of `updateWidgetProp`. This writes to the live state — so the slider thumb moves — but on exit, `exitPreview` restores everything from the snapshot, discarding all preview interactions.

In Canvas.tsx, `isPreviewMode` is passed down to each widget renderer. Renderers check this flag to decide whether to fire selection logic or interaction logic.

---

## What Phase 1 Deliberately Skipped

These were scoped out to keep Phase 1 deliverable in 4 weeks. Do not add them without checking the phase plan:

| Skipped | Why | When |
|---|---|---|
| Backend / auth | No value until core editor is proven | Phase 5 |
| Variable binding (`{{expr}}`) | Requires expression evaluator | Phase 2 |
| Action system (navigate, callApi) | Requires variable system first | Phase 3 |
| Flutter code export | Requires stable widget schema | Phase 4 |
| Yjs collaboration | Expensive to add later — but Phase 1 Zustand store is designed to be wrapped by Yjs | Phase 7 |
| Marketplace | No content to sell yet | Phase 6 |
| ThemeSchema (design tokens) | Low priority vs. expression language | Phase 4 |
| Child widget nesting via UI | Types support it, Canvas renders it, but there's no UI to add children to containers yet | Phase 2 |

---

## Scaling Notes — Decisions Made for Future Phases

These are not obvious from reading the code — they're intentional forward-looking choices.

**1. `PropFieldSchema.key` matches Flutter parameter names**  
When Phase 4 adds code generation, `widget.props['borderRadius']` becomes `BorderRadius.circular(widget.props['borderRadius'])` with no translation needed.

**2. `WidgetType` union is the single source of truth**  
Adding a widget requires: one entry in `WidgetType`, one schema in `WIDGET_PROP_SCHEMAS`, one render case in `Canvas.tsx`. Three files, always the same three.

**3. Zustand store designed for Yjs wrapping**  
The store is flat (all state in one object, all mutations as explicit actions). This matches the shape that Yjs CRDTs need. When Phase 7 adds collaboration, `ydoc.getMap('nodes')` wraps the same data structure without a rewrite.

**4. `nextId` counter instead of `uuid()`**  
UUIDs are hard to debug. `widget-42` is human-readable in localStorage and dev tools. Phase 5 will migrate IDs to UUIDs when backend persistence requires globally unique IDs.

**5. `children?: Widget[]` is optional not always-array**  
Leaf widgets have `undefined` children, not `[]`. This means `if (w.children)` is the correct container check, which propagates correctly to the code generator (`isContainer = !!w.children`).

**6. `src/types/flutter-widgets/` exists but is unused**  
The Flutter type registry was built in Phase 1 so the code generator team doesn't start from scratch. The registry already knows that `Column` takes `children:`, `Container` takes `child:`, and `Text` takes neither.

---

## How to Run the Project

```bash
# Install dependencies
npm install

# Start dev server (http://localhost:5173)
npm run dev

# Type check
npm run build

# Run E2E tests (requires dev server running)
npm run test:e2e

# Lint
npm run lint
```

---

## Where to Start as a New Developer

**Day 1:** Read these files in this order:
1. `src/types/editor.ts` — understand Widget, Page, Module
2. `src/types/widget-prop-schemas.ts` — understand the schema system
3. `src/store/editorStore.ts` — understand the state and actions
4. `src/app/editor/page.tsx` — understand the layout and DnD wiring
5. `src/components/editor/Canvas.tsx` — understand how widgets render

**Then:** Add a new widget type from scratch as your first task. It forces you to touch all three required files (types, schema, canvas) and proves you understand the architecture.

**The question to always ask before writing code:**  
*"Does this logic belong in the store, in a component, or in a type?"*  
- Store: state that multiple components share
- Component: state that belongs to one UI element (open/closed, hover, animation)
- Type: the shape of data (no logic, no side effects)

---

## Known Issues / Tech Debt in Phase 1

| Issue | Impact | Resolution |
|---|---|---|
| `editorStore.ts` is 654 lines | Hard to navigate | Phase 2 extracts `variableStore`; Phase 3 extracts `actionStore` |
| Hardcoded "3" in BottomBar variable count | Misleading UI | Fixed in Phase 2 Day 2 |
| No child-widget-adding UI | Users can't build nested layouts in Phase 1 | Phase 2 or Phase 3 |
| No ThemeSchema | Colors are per-widget, no global tokens | Phase 4 |
| `nextId` not collision-safe across sessions | If localStorage is cleared mid-session, IDs could repeat | Acceptable for Phase 1; UUID migration in Phase 5 |
| `WIDGET_DEFAULTS` defined in store file | Should be co-located with the schema | Low priority refactor |

---

*Phase 1 complete. Next: [PHASE_2_PLAN.md](./PHASE_2_PLAN.md)*
