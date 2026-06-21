// ─── Input / form widgets ───────────────────────────────────────────────────
import type { LeafWidgetProps, SingleChildWidgetProps } from './base';
import type { ColorValue } from './common';

/** https://api.flutter.dev/flutter/material/ElevatedButton-class.html (and the rest of the *Button family) — single-child.
 * `label` is a convenience for the common "child: Text(...)" case; `child` (inherited) can still hold a richer widget. */
export interface ButtonProps extends SingleChildWidgetProps {
  label?: string;
  /** Editor-level reference to a wired action (e.g. "navigate to X") — not a real callback, this isn't running Dart. */
  onPressedActionId?: string;
  backgroundColor?: ColorValue;
  foregroundColor?: ColorValue;
  disabled?: boolean;
}

/** https://api.flutter.dev/flutter/material/TextField-class.html — leaf (its `decoration` content isn't a widget child). */
export interface TextFieldProps extends LeafWidgetProps {
  initialValue?: string;
  /** Mirrors InputDecoration.hintText. */
  placeholder?: string;
  /** Mirrors InputDecoration.labelText. */
  labelText?: string;
  obscureText?: boolean;
  maxLines?: number;
  keyboardType?: 'text' | 'number' | 'email' | 'phone' | 'multiline';
  enabled?: boolean;
}

/** https://api.flutter.dev/flutter/material/Checkbox-class.html — leaf. */
export interface CheckboxProps extends LeafWidgetProps {
  value: boolean;
  activeColor?: ColorValue;
  tristate?: boolean;
}

/** https://api.flutter.dev/flutter/material/Switch-class.html — leaf. */
export interface SwitchProps extends LeafWidgetProps {
  value: boolean;
  activeColor?: ColorValue;
}

/** https://api.flutter.dev/flutter/material/Radio-class.html — leaf. */
export interface RadioProps<T = string> extends LeafWidgetProps {
  value: T;
  groupValue?: T;
  activeColor?: ColorValue;
}

/** https://api.flutter.dev/flutter/material/Slider-class.html — leaf. */
export interface SliderProps extends LeafWidgetProps {
  value: number;
  min?: number;
  max?: number;
  divisions?: number;
  label?: string;
  activeColor?: ColorValue;
}

/** https://api.flutter.dev/flutter/material/DropdownButton-class.html — leaf (its `items` are data, not widget children). */
export interface DropdownProps<T = string> extends LeafWidgetProps {
  items: T[];
  value?: T;
  hint?: string;
}
