export type WidgetType =
  | 'Text' | 'Image' | 'Button' | 'Icon' | 'Divider' | 'Container'
  | 'TextField' | 'Switch' | 'Checkbox' | 'Slider' | 'Dropdown' | 'Radio'
  | 'Column' | 'Row' | 'Stack' | 'Grid' | 'Scroll' | 'Spacer';

export interface WidgetProps {
  // Text
  text?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  // Image
  height?: number;
  borderRadius?: number;
  opacity?: number;
  // Button
  label?: string;
  bgColor?: string;
  textColor?: string;
  // Container
  borderColor?: string;
  padding?: number;
  minHeight?: number;
  // TextField
  placeholder?: string;
  // Switch / Checkbox / Radio
  isOn?: boolean;
  isChecked?: boolean;
  isSelected?: boolean;
  // Slider
  min?: number;
  max?: number;
  value?: number;
  // Icon
  size?: number;
  // Layout
  gap?: number;
  columns?: number;
  [key: string]: unknown;
}

export interface Widget {
  id: string;
  type: WidgetType;
  name: string;
  props: WidgetProps;
  children?: Widget[];
}

export const CONTAINER_WIDGET_TYPES: ReadonlyArray<WidgetType> = [
  'Row', 'Column', 'Stack', 'Grid', 'Scroll',
];

export interface Page {
  id: string;
  name: string;
  widgets: Widget[];
}

export interface Module {
  id: string;
  name: string;
  desc: string;
  pages: Page[];
}
