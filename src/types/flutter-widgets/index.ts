// ─── Flutter widget type library ───────────────────────────────────────────
// A standalone, Flutter-accurate type model of common widget props — separate
// from `src/types/editor.ts`'s `Widget`/`WidgetProps`, which is the *editor's*
// own simplified node shape used by the running app today.
//
// Status: NOT wired into the editor (store, Canvas renderer, palette) yet.
// This is foundational modeling work — e.g. for a future code generator, a
// richer per-widget properties panel, or real parent/child nesting — and is
// intentionally additive. Nothing here changes current editor behavior.
//
// The core idea: every Flutter widget falls into one of three child-shapes
// (see base.ts) —
//   - leaf:         no child slot at all          (Text, Icon, Switch, ...)
//   - single-child:  exactly one `child:`           (Container, Padding, ...)
//   - multi-child:   a `children:` list              (Row, Column, ListView, ...)
// Each concrete widget interface below extends the base matching its real
// Flutter constructor, instead of every widget inventing its own ad hoc shape.

export * from './common';
export * from './base';
export * from './layout';
export * from './scrollable';
export * from './basic';
export * from './input';
export * from './registry';
