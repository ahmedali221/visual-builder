// ─── Scrollable widgets ─────────────────────────────────────────────────────
import type { MultiChildWidgetProps, SingleChildWidgetProps } from './base';
import type { Axis, EdgeInsets } from './common';

/** https://api.flutter.dev/flutter/widgets/ListView-class.html — multi-child, scrolls along one axis. */
export interface ListViewProps extends MultiChildWidgetProps {
  scrollDirection?: Axis;
  reverse?: boolean;
  padding?: EdgeInsets;
  /** Mirrors ListView(shrinkWrap: true) — size to content instead of expanding to fill the viewport. */
  shrinkWrap?: boolean;
  /** Forces every item to the same extent along the scroll axis — enables ListView's fast-scrolling path. */
  itemExtent?: number;
}

/** https://api.flutter.dev/flutter/widgets/GridView-class.html — multi-child, fixed cross-axis-count grid (GridView.count). */
export interface GridViewProps extends MultiChildWidgetProps {
  crossAxisCount: number;
  mainAxisSpacing?: number;
  crossAxisSpacing?: number;
  childAspectRatio?: number;
  padding?: EdgeInsets;
  scrollDirection?: Axis;
}

/** https://api.flutter.dev/flutter/widgets/SingleChildScrollView-class.html — single-child. */
export interface SingleChildScrollViewProps extends SingleChildWidgetProps {
  scrollDirection?: Axis;
  reverse?: boolean;
  padding?: EdgeInsets;
}
