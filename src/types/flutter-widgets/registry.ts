// ─── Widget type registry ───────────────────────────────────────────────────
// Ties every concrete widget interface to its type name, so other code can
// look up "what props does a Row take?" generically instead of importing each
// interface by hand. This is the piece that makes the folder a usable type
// system rather than just a pile of unconnected interfaces.
import type {
  RowProps, ColumnProps, StackProps, PositionedProps, WrapProps, ContainerProps,
  PaddingProps, CenterProps, AlignProps, SizedBoxProps, ExpandedProps, FlexibleProps,
  AspectRatioProps, SpacerProps,
} from './layout';
import type { ListViewProps, GridViewProps, SingleChildScrollViewProps } from './scrollable';
import type { TextProps, IconProps, ImageProps, DividerProps, CardProps } from './basic';
import type {
  ButtonProps, TextFieldProps, CheckboxProps, SwitchProps, RadioProps, SliderProps, DropdownProps,
} from './input';

/** Every widget modeled in this folder, grouped the same way as the sibling files. */
export type FlutterWidgetType =
  // layout
  | 'Row' | 'Column' | 'Stack' | 'Positioned' | 'Wrap' | 'Container' | 'Padding'
  | 'Center' | 'Align' | 'SizedBox' | 'Expanded' | 'Flexible' | 'AspectRatio' | 'Spacer'
  // scrollable
  | 'ListView' | 'GridView' | 'SingleChildScrollView'
  // basic
  | 'Text' | 'Icon' | 'Image' | 'Divider' | 'Card'
  // input
  | 'Button' | 'TextField' | 'Checkbox' | 'Switch' | 'Radio' | 'Slider' | 'Dropdown';

/** Maps each `FlutterWidgetType` to its props interface — e.g. `FlutterWidgetPropsMap['Row']` is `RowProps`. */
export interface FlutterWidgetPropsMap {
  Row: RowProps;
  Column: ColumnProps;
  Stack: StackProps;
  Positioned: PositionedProps;
  Wrap: WrapProps;
  Container: ContainerProps;
  Padding: PaddingProps;
  Center: CenterProps;
  Align: AlignProps;
  SizedBox: SizedBoxProps;
  Expanded: ExpandedProps;
  Flexible: FlexibleProps;
  AspectRatio: AspectRatioProps;
  Spacer: SpacerProps;

  ListView: ListViewProps;
  GridView: GridViewProps;
  SingleChildScrollView: SingleChildScrollViewProps;

  Text: TextProps;
  Icon: IconProps;
  Image: ImageProps;
  Divider: DividerProps;
  Card: CardProps;

  Button: ButtonProps;
  TextField: TextFieldProps;
  Checkbox: CheckboxProps;
  Switch: SwitchProps;
  Radio: RadioProps;
  Slider: SliderProps;
  Dropdown: DropdownProps;
}

/** Widget types whose Flutter constructor takes no child at all. */
export const LEAF_WIDGET_TYPES: FlutterWidgetType[] = [
  'Spacer', 'Text', 'Icon', 'Image', 'Divider', 'TextField', 'Checkbox', 'Switch', 'Radio', 'Slider', 'Dropdown',
];

/** Widget types whose Flutter constructor takes exactly one `child:`. */
export const SINGLE_CHILD_WIDGET_TYPES: FlutterWidgetType[] = [
  'Positioned', 'Container', 'Padding', 'Center', 'Align', 'SizedBox', 'Expanded',
  'Flexible', 'AspectRatio', 'SingleChildScrollView', 'Card', 'Button',
];

/** Widget types whose Flutter constructor takes a `children:` list. */
export const MULTI_CHILD_WIDGET_TYPES: FlutterWidgetType[] = [
  'Row', 'Column', 'Stack', 'Wrap', 'ListView', 'GridView',
];
