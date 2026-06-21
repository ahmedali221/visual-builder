// ─── Widget child-shape taxonomy ───────────────────────────────────────────
// Every Flutter widget falls into one of three shapes based on how many
// children its constructor takes. Modeling that distinction explicitly (rather
// than letting every widget interface invent its own "children" field) is the
// whole point of this base file — concrete widgets in the sibling files extend
// exactly one of these three.

/** A node in a widget tree. Kept generic over its prop shape so SingleChild/MultiChild
 * widgets below can reference "the next node(s) down" without a circular import. */
export interface WidgetNode<P = Record<string, unknown>> {
  id: string;
  type: string;
  props: P;
}

/** Shape 1: widgets with no child slot at all — e.g. Text, Icon, Image, Divider, Spacer.
 * These are always the leaves of the widget tree. */
export interface LeafWidgetProps {
  /** Optional Flutter `Key` — useful once list-reordering/identity matters (e.g. inside a ListView.builder). */
  key?: string;
}

/** Shape 2: widgets that wrap exactly one child — e.g. Container, Padding, Center,
 * Align, SizedBox, Expanded, Flexible, AspectRatio, SingleChildScrollView. Their
 * Flutter constructors take a single `child:` argument. */
export interface SingleChildWidgetProps<TChild = WidgetNode> extends LeafWidgetProps {
  child?: TChild;
}

/** Shape 3: widgets that wrap an ordered list of children — e.g. Row, Column, Stack,
 * Wrap, ListView, GridView. Their Flutter constructors take a `children:` list. */
export interface MultiChildWidgetProps<TChild = WidgetNode> extends LeafWidgetProps {
  children: TChild[];
}
