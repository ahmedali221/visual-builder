// ─── Basic display widgets ──────────────────────────────────────────────────
import type { LeafWidgetProps, SingleChildWidgetProps } from './base';
import type { ColorValue, TextStyle, TextAlign, TextOverflow, BoxFit, EdgeInsets } from './common';

/** https://api.flutter.dev/flutter/widgets/Text-class.html — leaf. */
export interface TextProps extends LeafWidgetProps {
  data: string;
  style?: TextStyle;
  textAlign?: TextAlign;
  overflow?: TextOverflow;
  maxLines?: number;
  softWrap?: boolean;
}

/** https://api.flutter.dev/flutter/widgets/Icon-class.html — leaf. */
export interface IconProps extends LeafWidgetProps {
  /** Identifier into the icon set the generator targets (e.g. a Material Icons name). */
  icon: string;
  size?: number;
  color?: ColorValue;
}

/** https://api.flutter.dev/flutter/widgets/Image-class.html — leaf (Image.network/Image.asset are both just a `src`). */
export interface ImageProps extends LeafWidgetProps {
  src: string;
  width?: number;
  height?: number;
  fit?: BoxFit;
  /** Blend color, mirrors Image(color:, colorBlendMode:) for simple tinting. */
  color?: ColorValue;
}

/** https://api.flutter.dev/flutter/widgets/Divider-class.html — leaf. */
export interface DividerProps extends LeafWidgetProps {
  /** Total space the divider occupies, including its padding — not just the visible line. */
  height?: number;
  thickness?: number;
  indent?: number;
  endIndent?: number;
  color?: ColorValue;
}

/** https://api.flutter.dev/flutter/material/Card-class.html — single-child. */
export interface CardProps extends SingleChildWidgetProps {
  color?: ColorValue;
  elevation?: number;
  margin?: EdgeInsets;
}
