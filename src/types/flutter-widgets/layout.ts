// ─── Layout widgets ─────────────────────────────────────────────────────────
import type { LeafWidgetProps, SingleChildWidgetProps, MultiChildWidgetProps } from './base';
import type {
  MainAxisAlignment, CrossAxisAlignment, MainAxisSize, VerticalDirection, TextDirection,
  Axis, StackFit, Clip, AlignmentValue, EdgeInsets, BoxDecoration, ColorValue,
} from './common';

/** https://api.flutter.dev/flutter/widgets/Row-class.html — multi-child, lays out horizontally. */
export interface RowProps extends MultiChildWidgetProps {
  mainAxisAlignment?: MainAxisAlignment;
  crossAxisAlignment?: CrossAxisAlignment;
  mainAxisSize?: MainAxisSize;
  textDirection?: TextDirection;
  verticalDirection?: VerticalDirection;
}

/** https://api.flutter.dev/flutter/widgets/Column-class.html — multi-child, lays out vertically. */
export interface ColumnProps extends MultiChildWidgetProps {
  mainAxisAlignment?: MainAxisAlignment;
  crossAxisAlignment?: CrossAxisAlignment;
  mainAxisSize?: MainAxisSize;
  verticalDirection?: VerticalDirection;
}

/** https://api.flutter.dev/flutter/widgets/Stack-class.html — multi-child, overlapping/positioned children. */
export interface StackProps extends MultiChildWidgetProps {
  alignment?: AlignmentValue;
  fit?: StackFit;
  clipBehavior?: Clip;
}

/** https://api.flutter.dev/flutter/widgets/Positioned-class.html — single-child; only meaningful as a direct child of a Stack. */
export interface PositionedProps extends SingleChildWidgetProps {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  width?: number;
  height?: number;
}

/** https://api.flutter.dev/flutter/widgets/Wrap-class.html — multi-child, flows onto multiple runs. */
export interface WrapProps extends MultiChildWidgetProps {
  direction?: Axis;
  alignment?: MainAxisAlignment;
  spacing?: number;
  runSpacing?: number;
  crossAxisAlignment?: CrossAxisAlignment;
}

/** https://api.flutter.dev/flutter/widgets/Container-class.html — single-child; the all-purpose box. */
export interface ContainerProps extends SingleChildWidgetProps {
  width?: number;
  height?: number;
  padding?: EdgeInsets;
  margin?: EdgeInsets;
  color?: ColorValue;
  decoration?: BoxDecoration;
  alignment?: AlignmentValue;
}

/** https://api.flutter.dev/flutter/widgets/Padding-class.html — single-child. */
export interface PaddingProps extends SingleChildWidgetProps {
  padding: EdgeInsets;
}

/** https://api.flutter.dev/flutter/widgets/Center-class.html — single-child; Align with alignment fixed to center. */
export interface CenterProps extends SingleChildWidgetProps {
  widthFactor?: number;
  heightFactor?: number;
}

/** https://api.flutter.dev/flutter/widgets/Align-class.html — single-child. */
export interface AlignProps extends SingleChildWidgetProps {
  alignment: AlignmentValue;
  widthFactor?: number;
  heightFactor?: number;
}

/** https://api.flutter.dev/flutter/widgets/SizedBox-class.html — single-child; forces a fixed size. */
export interface SizedBoxProps extends SingleChildWidgetProps {
  width?: number;
  height?: number;
}

/** https://api.flutter.dev/flutter/widgets/Expanded-class.html — single-child; only valid as a direct child of Row/Column/Flex. */
export interface ExpandedProps extends SingleChildWidgetProps {
  flex?: number;
}

/** https://api.flutter.dev/flutter/widgets/Flexible-class.html — single-child; like Expanded but with a configurable fit. */
export interface FlexibleProps extends SingleChildWidgetProps {
  flex?: number;
  fit?: 'tight' | 'loose';
}

/** https://api.flutter.dev/flutter/widgets/AspectRatio-class.html — single-child. */
export interface AspectRatioProps extends SingleChildWidgetProps {
  aspectRatio: number;
}

/** https://api.flutter.dev/flutter/widgets/Spacer-class.html — leaf; only valid inside a Row/Column/Flex. */
export interface SpacerProps extends LeafWidgetProps {
  flex?: number;
}
