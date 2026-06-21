// ─── Shared Flutter primitive types ────────────────────────────────────────
// Mirrors the small value types that real Flutter widget constructors take
// (enums, EdgeInsets, BoxDecoration, TextStyle, ...) so the widget interfaces
// in this folder read the same way Flutter's own API docs do.

/** https://api.flutter.dev/flutter/widgets/MainAxisAlignment.html */
export type MainAxisAlignment =
  | 'start' | 'end' | 'center' | 'spaceBetween' | 'spaceAround' | 'spaceEvenly';

/** https://api.flutter.dev/flutter/widgets/CrossAxisAlignment.html */
export type CrossAxisAlignment = 'start' | 'end' | 'center' | 'stretch' | 'baseline';

/** https://api.flutter.dev/flutter/widgets/MainAxisSize.html */
export type MainAxisSize = 'min' | 'max';

/** https://api.flutter.dev/flutter/painting/Axis.html */
export type Axis = 'horizontal' | 'vertical';

/** https://api.flutter.dev/flutter/dart-ui/TextDirection.html */
export type TextDirection = 'ltr' | 'rtl';

/** https://api.flutter.dev/flutter/widgets/VerticalDirection.html */
export type VerticalDirection = 'up' | 'down';

/** https://api.flutter.dev/flutter/widgets/StackFit.html */
export type StackFit = 'loose' | 'expand' | 'passthrough';

/** https://api.flutter.dev/flutter/dart-ui/Clip.html */
export type Clip = 'none' | 'hardEdge' | 'antiAlias' | 'antiAliasWithSaveLayer';

/** https://api.flutter.dev/flutter/painting/BoxFit.html */
export type BoxFit = 'fill' | 'contain' | 'cover' | 'fitWidth' | 'fitHeight' | 'none' | 'scaleDown';

/** https://api.flutter.dev/flutter/dart-ui/FontWeight-class.html */
export type FontWeight = 'normal' | 'bold' | 'w100' | 'w200' | 'w300' | 'w400' | 'w500' | 'w600' | 'w700' | 'w800' | 'w900';

/** https://api.flutter.dev/flutter/dart-ui/FontStyle.html */
export type FontStyle = 'normal' | 'italic';

/** https://api.flutter.dev/flutter/dart-ui/TextAlign.html */
export type TextAlign = 'left' | 'right' | 'center' | 'justify' | 'start' | 'end';

/** https://api.flutter.dev/flutter/dart-ui/TextOverflow.html (TextOverflow.visible included for parity) */
export type TextOverflow = 'clip' | 'fade' | 'ellipsis' | 'visible';

/** https://api.flutter.dev/flutter/painting/Alignment-class.html — named, editor-friendly subset of Alignment's geometric API. */
export type AlignmentValue =
  | 'topLeft' | 'topCenter' | 'topRight'
  | 'centerLeft' | 'center' | 'centerRight'
  | 'bottomLeft' | 'bottomCenter' | 'bottomRight';

/** Hex color string (e.g. "#3B82F6") — how the editor serializes a Flutter Color. */
export type ColorValue = string;

/** https://api.flutter.dev/flutter/painting/EdgeInsets-class.html */
export interface EdgeInsets {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

/** Mirrors EdgeInsets.all(value). */
export const edgeInsetsAll = (value: number): EdgeInsets => ({ top: value, right: value, bottom: value, left: value });

/** Mirrors EdgeInsets.symmetric(horizontal, vertical). */
export const edgeInsetsSymmetric = (horizontal = 0, vertical = 0): EdgeInsets => ({
  left: horizontal, right: horizontal, top: vertical, bottom: vertical,
});

/** https://api.flutter.dev/flutter/painting/BorderRadius-class.html (corner-only subset) */
export interface BorderRadius {
  topLeft?: number;
  topRight?: number;
  bottomLeft?: number;
  bottomRight?: number;
}

/** Mirrors BorderRadius.circular(radius). */
export const borderRadiusCircular = (radius: number): BorderRadius => ({
  topLeft: radius, topRight: radius, bottomLeft: radius, bottomRight: radius,
});

/** https://api.flutter.dev/flutter/painting/Border-class.html (uniform-border subset) */
export interface BoxBorder {
  color?: ColorValue;
  width?: number;
}

/** https://api.flutter.dev/flutter/painting/BoxShadow-class.html */
export interface BoxShadow {
  color?: ColorValue;
  blurRadius?: number;
  spreadRadius?: number;
  offsetX?: number;
  offsetY?: number;
}

/** https://api.flutter.dev/flutter/painting/BoxDecoration-class.html */
export interface BoxDecoration {
  color?: ColorValue;
  borderRadius?: BorderRadius;
  border?: BoxBorder;
  boxShadow?: BoxShadow[];
}

/** https://api.flutter.dev/flutter/painting/TextStyle-class.html (most commonly edited subset) */
export interface TextStyle {
  color?: ColorValue;
  fontSize?: number;
  fontWeight?: FontWeight;
  fontStyle?: FontStyle;
  letterSpacing?: number;
  /** Line height multiplier, e.g. 1.5 — mirrors TextStyle.height. */
  height?: number;
  decoration?: 'none' | 'underline' | 'overline' | 'lineThrough';
}
