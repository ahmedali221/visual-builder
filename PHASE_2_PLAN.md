# Phase 2 — Expression Language + Variable Binding
## Visual Builder · 2-Week Implementation Plan

> **Guide Milestone:** A developer binds a `List` variable to a `ListView` and sees live item counts in the React preview.

---

## Overview

Phase 1 delivered the canvas, 18 widgets, drag-drop, module system, and schema-driven props panel.

Phase 2 makes the canvas **data-aware**:
- Users declare typed variables (`String`, `int`, `bool`, `List`, `Object`…)
- Any text/color/boolean prop accepts a live expression: `{{items.length}}`, `{{user.name}}`, `{{count > 0 ? 'Items' : 'Empty'}}`
- The canvas resolves expressions against variable default values in real time

---

## Architecture Decisions

| Decision | Choice | Reason |
|---|---|---|
| Variable state | New `variableStore.ts` (separate from `editorStore`) | `editorStore` is 654 lines; separate store keeps concerns clean |
| Evaluation timing | At **render time** in Canvas, not at storage time | Props stay as raw `{{expr}}` strings; undo/redo stores expressions cleanly |
| Parser | Hand-rolled **recursive descent** in TypeScript | No new dependency; fully testable; no `eval()` security risk |
| RightPanel wiring | Replace `case 'text'` / `case 'textarea'` with `<ExpressionInput>` | Drop-in swap; ExpressionInput degrades to plain input when no `{{` present |
| Schema versioning | Infrastructure only — no breaking migrations ship in Phase 2 | Plumbing ready for Phase 4 (code generator) |

---

## Files

### New files to create

| File | Purpose |
|---|---|
| `src/store/variableStore.ts` | Zustand + persist store for typed variables |
| `src/lib/expression/evaluator.ts` | Recursive descent expression parser |
| `src/lib/expression/evaluator.test.ts` | Vitest unit tests |
| `src/lib/schema/widgetRegistry.ts` | Schema version map + migration runner |
| `src/components/editor/VariableManagerDrawer.tsx` | CRUD UI for variables (slide-in drawer) |
| `src/components/editor/ExpressionInput.tsx` | Expression-aware text input with `{{` trigger |
| `src/components/editor/VariableAutocomplete.tsx` | Variable autocomplete dropdown |

### Files to modify

| File | What changes |
|---|---|
| `src/types/editor.ts` | Add `Variable` interface + `VariableType`; add `schemaVersion?: string` to `Widget` |
| `src/components/editor/Canvas.tsx` | Add `resolveWidgetProps(w.props, state)` before rendering each widget |
| `src/components/editor/RightPanel.tsx` | Route `case 'text'` and `case 'textarea'` to `<ExpressionInput>` |
| `src/components/editor/BottomBar.tsx` | Accept `onOpenVariables` prop; show live variable count |
| `src/app/editor/page.tsx` | Add `variableDrawerOpen` state; render `<VariableManagerDrawer>` |
| `src/store/editorStore.ts` | Add `onRehydrateStorage` hook to run schema migration on load (Day 8) |

---

## Week 1 — Core Infrastructure

### Day 1 (Mon) · Variable Store + Types

#### `src/types/editor.ts` — add:

```typescript
export type VariableType = 'String' | 'int' | 'double' | 'bool' | 'List' | 'Map' | 'Object';

export interface Variable {
  id: string;
  name: string;           // identifier used in {{name}} expressions
  type: VariableType;
  scope: 'global' | string;  // 'global' or a pageId for page-local scope
  defaultValue: unknown;
  schema?: Record<string, string>; // Object type only: field → type
}
```

Also add `schemaVersion?: string` to the existing `Widget` interface.

#### `src/store/variableStore.ts` — create:

```typescript
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Variable } from '../types/editor';

interface VariableStore {
  variables: Record<string, Variable>;
  addVariable: (v: Omit<Variable, 'id'>) => void;
  updateVariable: (id: string, patch: Partial<Variable>) => void;
  removeVariable: (id: string) => void;
  getForScope: (pageId: string) => Variable[];
  // returns global vars + vars scoped to pageId
}

export const useVariableStore = create<VariableStore>()(
  persist(
    immer((set, get) => ({
      variables: {},
      addVariable: (v) => set(state => {
        const id = `var-${Date.now()}`;
        state.variables[id] = { ...v, id };
      }),
      updateVariable: (id, patch) => set(state => {
        Object.assign(state.variables[id], patch);
      }),
      removeVariable: (id) => set(state => {
        delete state.variables[id];
      }),
      getForScope: (pageId) => {
        const all = Object.values(get().variables);
        return all.filter(v => v.scope === 'global' || v.scope === pageId);
      },
    })),
    {
      name: 'visual-builder-variables',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
```

**Done when:** `useVariableStore` importable, variables persist/rehydrate from localStorage.

---

### Day 2 (Tue) · Variable Manager UI

#### `src/components/editor/VariableManagerDrawer.tsx`

Slide-in drawer (right side, 360px wide) with:

- **Header:** "Variables" title + close (×) button + "Add Variable" button
- **Table:** rows showing `name | type | scope | defaultValue | edit | delete`
- **Add/Edit form (inline or modal):**
  - Name input (validates `/^[a-zA-Z_][a-zA-Z0-9_]*$/`, unique within scope)
  - Type select: `String | int | double | bool | List | Map | Object`
  - Scope select: `Global | Current Page`
  - Default value input (changes by type: text for String, number for int/double, toggle for bool, JSON textarea for List/Map/Object)
- **Empty state:** "No variables yet. Add one to start binding data."

#### `src/components/editor/BottomBar.tsx` changes:
```typescript
// Accept props instead of hardcoded values
interface BottomBarProps {
  onOpenVariables: () => void;
  variableCount: number;
}
```

#### `src/app/editor/page.tsx` changes:
```typescript
const [variableDrawerOpen, setVariableDrawerOpen] = useState(false);
const variableCount = useVariableStore(s => Object.keys(s.variables).length);

// In JSX:
<BottomBar
  onOpenVariables={() => setVariableDrawerOpen(true)}
  variableCount={variableCount}
/>
<VariableManagerDrawer
  open={variableDrawerOpen}
  onClose={() => setVariableDrawerOpen(false)}
/>
```

**Done when:** clicking "Variables" in BottomBar opens drawer, CRUD works, live count badge updates.

---

### Days 3–4 (Wed–Thu) · Expression Evaluator

#### `src/lib/expression/evaluator.ts`

**Public API:**
```typescript
// Main entry point — safe to call with any prop value
export function evaluate(input: unknown, state: Record<string, unknown>): unknown

// Resolve all props in a widget's props object
export function resolveWidgetProps(
  props: Record<string, unknown>,
  state: Record<string, unknown>
): Record<string, unknown>
```

**Evaluation rules:**
- `input` is not a string → return as-is (numbers, booleans pass through untouched)
- `input` has no `{{` → return as-is (plain strings pass through)
- `input` matches `/^\{\{(.+)\}\}$/` → pure expression, returns raw type (number, bool, array, etc.)
- Otherwise → interpolated string: replace all `{{...}}` segments, return a string

**Grammar (recursive descent — no `eval()`):**
```
expression     → ternary
ternary        → logical ('?' expression ':' expression)?
logical        → comparison (('&&' | '||') comparison)*
comparison     → addition (('==' | '!=' | '<' | '>' | '<=' | '>=') addition)?
addition       → multiply (('+' | '-') multiply)*
multiply       → unary (('*' | '/' | '%') unary)*
unary          → ('!' | '-') unary | primary
primary        → literal | path | function_call | '(' expression ')'

path           → IDENT ('.' IDENT | '[' expression ']')*
function_call  → IDENT '(' (expression (',' expression)*)? ')'
literal        → STRING | NUMBER | 'true' | 'false' | 'null'
```

**Implementation priority (Day 3 = Days 3a, Day 4 = Days 4a):**

| Priority | Feature | Day |
|---|---|---|
| 1 | Path resolver: `user.name`, `items[0].title`, flat `count` | Day 3 AM |
| 2 | String interpolation: `Hello {{name}}!` | Day 3 PM |
| 3 | Ternary: `count > 0 ? count + ' items' : 'empty'` | Day 4 AM |
| 4 | Arithmetic, comparison, boolean logic | Day 4 PM |
| 5 | Built-ins: `formatDate`, `length`, `uppercase`, `lowercase` | Day 4 PM |

#### `src/lib/expression/evaluator.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { evaluate } from './evaluator';

const state = {
  userName: 'Ahmed',
  count: 3,
  isLoggedIn: true,
  user: { profile: { name: 'Ahmed Ali' } },
  items: [{ title: 'Shoes' }, { title: 'Bag' }],
};

describe('evaluate', () => {
  it('passthrough: non-string', () => expect(evaluate(42, {})).toBe(42));
  it('passthrough: no template', () => expect(evaluate('hello', {})).toBe('hello'));
  it('flat lookup', () => expect(evaluate('{{userName}}', state)).toBe('Ahmed'));
  it('nested path', () => expect(evaluate('{{user.profile.name}}', state)).toBe('Ahmed Ali'));
  it('array index', () => expect(evaluate('{{items[0].title}}', state)).toBe('Shoes'));
  it('array length', () => expect(evaluate('{{items.length}}', state)).toBe(2));
  it('interpolated string', () => expect(evaluate('Hello, {{userName}}!', state)).toBe('Hello, Ahmed!'));
  it('ternary true', () => expect(evaluate('{{count > 0 ? "has items" : "empty"}}', state)).toBe('has items'));
  it('ternary false', () => expect(evaluate('{{count > 5 ? "many" : "few"}}', state)).toBe('few'));
  it('arithmetic', () => expect(evaluate('{{count + 1}}', state)).toBe(4));
  it('comparison', () => expect(evaluate('{{count == 3}}', state)).toBe(true));
  it('boolean and', () => expect(evaluate('{{isLoggedIn && count > 0}}', state)).toBe(true));
  it('undefined variable', () => expect(evaluate('{{missing}}', state)).toBe(null));
  it('invalid expression: returns null silently', () => expect(evaluate('{{.broken}}', state)).toBe(null));
});
```

**Done when:** `npm run test` passes all cases. Evaluator never throws — invalid expressions return `null`.

---

### Day 5 (Fri) · Wire Evaluator into Canvas

#### `src/components/editor/Canvas.tsx` — inside `RenderWidget`

Add at the top of the function body, before `const p = w.props`:

```typescript
const variables = useVariableStore(s => s.variables);

const variableState = useMemo(
  () => Object.fromEntries(Object.values(variables).map(v => [v.name, v.defaultValue])),
  [variables]
);

const resolvedProps = useMemo(
  () => resolveWidgetProps(w.props, variableState),
  [w.props, variableState]
);

const p = resolvedProps; // replaces the existing: const p = w.props
```

No other Canvas changes needed — all widget renderers already read from `p`.

**Done when:**
1. Add String variable: `userName = "John"`
2. Drop a Text widget → set `text` prop to `{{userName}}`
3. Canvas renders **John**
4. Edit variable defaultValue to "Ali" → canvas updates to **Ali** immediately with no other action

---

## Week 2 — UX + Schema Versioning + Milestone

### Day 6 (Mon) · ExpressionInput + VariableAutocomplete

#### `src/components/editor/VariableAutocomplete.tsx`

```typescript
interface VariableAutocompleteProps {
  query: string;           // text after '{{' — used to filter variables
  pageId: string;          // to filter global + local variables
  onSelect: (name: string) => void;
  onClose: () => void;
}
```

- Floating `<ul>` positioned below the input
- Each row: **name** (bold) · `type` (gray pill) · defaultValue preview (truncated, italic)
- Filter: case-insensitive match against `query`
- Keyboard: `ArrowDown` / `ArrowUp` navigates, `Enter` selects, `Escape` closes
- Clicking a row calls `onSelect(variable.name)` → parent inserts `variableName}}`

#### `src/components/editor/ExpressionInput.tsx`

```typescript
interface ExpressionInputProps {
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
  pageId: string;          // for scope-aware autocomplete
}
```

Behavior:
- Renders `<input>` or `<textarea multiline>`
- On change: detects if value ends with `{{` → open autocomplete
- `onSelect` from autocomplete: appends `name}}` and closes dropdown
- Below input: live preview line when value contains `{{`
  - Evaluates against current variable defaults
  - **Blue text:** `Preview: Ahmed Ali`
  - **Red text:** `Invalid expression` (on parse error — never crashes)
- When no `{{` in value: identical to a plain text input (zero overhead)

**Done when:** typing `{{` in any text field shows the variable list; selecting one inserts it; preview updates live.

---

### Day 7 (Tue) · Wire ExpressionInput into RightPanel

#### `src/components/editor/RightPanel.tsx`

In `renderSchemaField`, change:

```typescript
// BEFORE
case 'text':
  return <TextInput value={displayValue as string} onChange={handleChange} />;
case 'textarea':
  return <TextareaInput value={displayValue as string} onChange={handleChange} />;

// AFTER
case 'text':
  return (
    <ExpressionInput
      value={displayValue as string}
      onChange={handleChange}
      pageId={currentPageId}
    />
  );
case 'textarea':
  return (
    <ExpressionInput
      value={displayValue as string}
      onChange={handleChange}
      multiline
      pageId={currentPageId}
    />
  );
```

The existing `readTransform` / `writeTransform` chain in `renderSchemaField` stays unchanged — transforms run before/after ExpressionInput in the same place.

`currentPageId` comes from `useEditorStore(s => s.currentPageId)` at the top of `RightPanel`.

**Done when:** all text/textarea props show expression autocomplete. Number, color, boolean, select props are completely unaffected.

---

### Day 8 (Wed) · Schema Versioning Infrastructure

#### `src/lib/schema/widgetRegistry.ts`

```typescript
import { WidgetType, WidgetProps } from '../../types/editor';

// Current version for every widget type — all start at '1.0.0' in Phase 2
export const WIDGET_SCHEMA_VERSIONS: Record<WidgetType, string> = {
  Text: '1.0.0', Image: '1.0.0', Button: '1.0.0', Icon: '1.0.0',
  Divider: '1.0.0', Container: '1.0.0', TextField: '1.0.0', Switch: '1.0.0',
  Checkbox: '1.0.0', Slider: '1.0.0', Dropdown: '1.0.0', Radio: '1.0.0',
  Spacer: '1.0.0', Row: '1.0.0', Column: '1.0.0', Stack: '1.0.0',
  Grid: '1.0.0', Scroll: '1.0.0',
};

interface SchemaMigration {
  fromVersion: string;
  toVersion: string;
  migrate: (props: WidgetProps) => WidgetProps;
}

// Empty for now — ready for Phase 4 breaking changes
export const WIDGET_MIGRATIONS: Partial<Record<WidgetType, SchemaMigration[]>> = {};

export function migrateWidgetProps(
  type: WidgetType,
  storedVersion: string | undefined,
  props: WidgetProps
): { props: WidgetProps; version: string } {
  const currentVersion = WIDGET_SCHEMA_VERSIONS[type] ?? '1.0.0';
  if (!storedVersion || storedVersion === currentVersion) {
    return { props, version: currentVersion };
  }
  const migrations = WIDGET_MIGRATIONS[type] ?? [];
  let current = props;
  let version = storedVersion;
  for (const m of migrations) {
    if (m.fromVersion === version) {
      current = m.migrate(current);
      version = m.toVersion;
    }
  }
  return { props: current, version };
}
```

#### `src/store/editorStore.ts` — add to the `persist` config:

```typescript
onRehydrateStorage: () => (state) => {
  if (!state) return;
  const migrateTree = (widgets: Widget[]): Widget[] =>
    widgets.map(w => {
      const { props, version } = migrateWidgetProps(w.type, w.schemaVersion, w.props);
      return {
        ...w,
        props,
        schemaVersion: version,
        children: w.children ? migrateTree(w.children) : undefined,
      };
    });

  state.modules = state.modules.map(m => ({
    ...m,
    pages: m.pages.map(pg => ({ ...pg, widgets: migrateTree(pg.widgets) })),
  }));
  state.standalonePages = state.standalonePages.map(pg => ({
    ...pg,
    widgets: migrateTree(pg.widgets),
  }));
},
```

**Done when:** reload the page with existing localStorage data → every widget now has `schemaVersion: '1.0.0'` stamped on it.

---

### Day 9 (Thu) · Milestone — ListView Binding + Full Expression Polish

**Confirm ListView has an expression-bindable prop.** Check `widget-prop-schemas.ts` for the `Scroll` or list-like widgets. If `itemCount` is missing, add it:

```typescript
// In WIDGET_PROP_SCHEMAS for the list-capable widget
{ key: 'itemCount', label: 'Item Count', section: 'Content', inputType: 'text', defaultValue: '3' }
```

**Milestone walkthrough (build and verify each step):**

1. Open Variables drawer → Add:
   - Name: `items`, Type: `List`, Scope: Global
   - Default Value: `[{"title":"Shoes"},{"title":"Bag"},{"title":"Hat"}]`

2. Drop a **Text** widget → RightPanel → text = `{{items.length}}` → canvas shows **3**

3. Drop another **Text** widget → text = `{{items[0].title}}` → canvas shows **Shoes**

4. Edit the `items` variable: add a 4th object → first Text immediately shows **4**

5. Drop a **ListView/Scroll** widget → `itemCount` = `{{items.length}}` → list renders with 3 items

**Additional binding verifications:**

```
Container bgColor = {{primaryColor}}  (where primaryColor = "#3B82F6")  → blue background ✓
Switch isOn = {{isLoggedIn}}          (where isLoggedIn = true)         → switch ON state  ✓
Text text = {{count > 0 ? count + " items" : "No items"}}              → "3 items"        ✓
```

**Done when:** all 5 milestone steps pass.

---

### Day 10 (Fri) · QA + E2E Test + Polish

#### `e2e/editor.spec.ts` — add test:

```typescript
test('expression binding: variable resolves in canvas', async ({ page }) => {
  await page.goto('/');

  // Open variables drawer
  await page.click('[data-testid="btn-variables"]');

  // Add a String variable
  await page.click('[data-testid="btn-add-variable"]');
  await page.fill('[data-testid="var-name"]', 'greeting');
  await page.selectOption('[data-testid="var-type"]', 'String');
  await page.fill('[data-testid="var-default"]', 'Hello World');
  await page.click('[data-testid="btn-save-variable"]');
  await page.keyboard.press('Escape');

  // Drop a Text widget onto the canvas
  // (drag from palette to canvas — coordinates depend on layout)

  // Set text prop to expression
  await page.fill('[data-testid="prop-field-text"]', '{{greeting}}');

  // Verify canvas resolved the expression
  await expect(
    page.locator('[data-canvas-widget-type="Text"]').first()
  ).toContainText('Hello World');
});
```

#### Polish checklist:

- [ ] BottomBar variable count shows live count (remove hardcoded `3`)
- [ ] ExpressionInput: clicking outside autocomplete closes it
- [ ] VariableManagerDrawer: pressing `Escape` closes it
- [ ] Invalid expression (e.g. `{{}}`) shows "Invalid expression" in red — does **not** crash canvas
- [ ] Empty/whitespace variable name rejected with inline error
- [ ] Autocomplete closes automatically on route/page change
- [ ] `useMemo` on `variableState` — no re-render of Canvas when unrelated editor state changes
- [ ] Variable names with dots (e.g. `user.name`) not accepted — must be a simple identifier

---

## Risk Register

| Risk | Probability | Mitigation |
|---|---|---|
| Evaluator takes 3 days not 2 | Medium | Ship path lookup + interpolation on Day 3 (enough for milestone); full grammar in Day 4 |
| Canvas performance degradation | Low | `useMemo` on resolved props with `[w.props, variableState]` deps |
| Autocomplete UX overrun | Medium | Ship as a plain `<ul>` dropdown on Day 6; defer keyboard nav polish to Day 10 |
| localStorage key conflict | Low | Use separate key `'visual-builder-variables'` (not `'visual-builder-editor-store'`) |
| `eval()` temptation | — | Hard rule: never use `eval()` or `new Function()`. Parser is recursive descent only. |

---

## Milestone Verification (End of Day 9)

```
✓ BottomBar "Variables" → drawer opens
✓ Add variable: items (List) = [{...}, {...}, {...}]
✓ Text widget → text = {{items.length}} → canvas shows "3"
✓ Text widget → text = {{items[0].title}} → canvas shows first item's title
✓ Edit variable: add 4th item → canvas immediately shows "4"
✓ ListView → itemCount = {{items.length}} → list renders correctly
```

All six points passing = **Phase 2 complete**.

---

## What Phase 2 Does NOT Include

These are explicitly deferred to later phases (per guide):

- **Dart expression evaluator** (petitparser) — Phase 4 (code generator)
- **Action system** (navigate, callApi, setVariable actions) — Phase 3
- **API builder** (binding API responses) — Phase 6
- **ThemeSchema tokens** (`{{theme.colors.primary}}`) — Part of ThemeSchema, Phase 4
- **Loop variable in ListView templates** (`{{item.title}}` per-item) — Phase 3
- **Real collaboration** (Yjs) — Phase 7
