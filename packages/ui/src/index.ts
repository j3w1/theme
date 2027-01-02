/// <reference path="./icons/asset.d.ts" />
import { computed, type App, type Plugin } from "vue";
import { DEFAULT_J3_CONFIG, J3_CONFIG_KEY, resolveConfig, selectionKey, vJ3Selectable, type J3Config } from "./config";
import J3Button from "./components/J3Button.vue";
import J3Cluster from "./components/J3Cluster.vue";
import J3Grid from "./components/J3Grid.vue";
import J3Icon from "./components/J3Icon.vue";
import J3Kbd from "./components/J3Kbd.vue";
import J3Match from "./components/J3Match.vue";
import J3Provider from "./components/J3Provider.vue";
import J3ScrollArea from "./components/J3ScrollArea.vue";
import J3Stack from "./components/J3Stack.vue";
import J3Status from "./components/J3Status.vue";
import J3VirtualList from "./components/J3VirtualList.vue";
import J3Thumbnail from "./components/J3Thumbnail.vue";
import J3Tooltip from "./components/J3Tooltip.vue";
import J3Popover from "./components/J3Popover.vue";
import { vJ3Scroll } from "./scroll";
import { vJ3Tooltip } from "./tooltip";
// C1 components: imports (C1 coordinator).
import J3Field, { type J3FieldControl, type J3FieldProps } from "./components/J3Field.vue";
import J3Fieldset, { type J3FieldsetProps } from "./components/J3Fieldset.vue";
import J3Checkbox, { type J3CheckboxProps } from "./components/J3Checkbox.vue";
import J3Switch, { type J3SwitchProps } from "./components/J3Switch.vue";
import J3TextField, { type J3TextFieldProps, type J3TextFieldType, type J3TextInputMode, type J3TextModelModifiers } from "./components/J3TextField.vue";
import J3Textarea, { type J3TextareaProps } from "./components/J3Textarea.vue";
import J3NumberField, { type J3NumberFieldProps } from "./components/J3NumberField.vue";
import J3SearchField, { type J3SearchFieldProps } from "./components/J3SearchField.vue";
import J3Wizard, { type J3WizardProps, type J3WizardStep } from "./components/J3Wizard.vue";
import J3RadioGroup, { type J3RadioGroupOrientation, type J3RadioGroupProps } from "./components/J3RadioGroup.vue";
import J3Segmented, { type J3SegmentedItem, type J3SegmentedOption, type J3SegmentedProps } from "./components/J3Segmented.vue";
import J3FileInput, { type J3FileInputFile, type J3FileInputProps } from "./components/J3FileInput.vue";
import J3CopyButton, { type J3CopyButtonProps, type J3CopyButtonState } from "./components/J3CopyButton.vue";
import J3ToggleButton, { type J3ToggleButtonProps } from "./components/J3ToggleButton.vue";
import J3ButtonGroup, { type J3ButtonGroupProps } from "./components/J3ButtonGroup.vue";
import Select from "./components/J3Select.vue";
import J3TimePicker, {
  type J3TimePickerEvents,
  type J3TimePickerMode,
  type J3TimePickerOption,
  type J3TimePickerOptionObject,
  type J3TimePickerProps,
} from "./components/J3TimePicker.vue";
import J3Range, { type J3RangeProps } from "./components/J3Range.vue";
import J3RangeSlider, { type J3RangeSliderProps } from "./components/J3RangeSlider.vue";
import Multiselect from "./components/J3Multiselect.vue";
import J3TagInput, { type J3TagInputEvents, type J3TagInputMethods, type J3TagInputProps } from "./components/J3TagInput.vue";
import J3InlineEdit, { type J3InlineEditEvents, type J3InlineEditMethods, type J3InlineEditProps } from "./components/J3InlineEdit.vue";
import DatePicker from "./components/J3DatePicker.vue";
import MonthPicker from "./components/J3MonthPicker.vue";
import J3FollowUpPicker, {
  type J3FollowUpChoice,
  type J3FollowUpChoiceContext,
  type J3FollowUpClock,
  type J3FollowUpDefaultTimes,
  type J3FollowUpDisabledDays,
  type J3FollowUpNow,
  type J3FollowUpPastChoices,
  type J3FollowUpPickerEvents,
  type J3FollowUpPickerMethods,
  type J3FollowUpPickerProps,
  type J3FollowUpValue,
  type J3FollowUpVariant,
} from "./components/J3FollowUpPicker.vue";
import J3ColorField, {
  type J3ColorFieldEvents,
  type J3ColorFieldMethods,
  type J3ColorFieldProps,
} from "./components/J3ColorField.vue";
import J3SplitButton, {
  type J3SplitButtonEvents,
  type J3SplitButtonOption,
  type J3SplitButtonOptionObject,
  type J3SplitButtonProps,
  type J3SplitButtonSlots,
  type J3SplitButtonVariant,
} from "./components/J3SplitButton.vue";
import J3IconButton, { type J3IconButtonProps } from "./components/J3IconButton.vue";
import J3Link, { type J3LinkProps, type J3LinkVariant } from "./components/J3Link.vue";
// C2 components: imports (C2 coordinator).
import J3Text from "./components/J3Text.vue";
import J3RelativeTime from "./components/J3RelativeTime.vue";
import J3SkipLink, { type J3SkipLinkProps } from "./components/J3SkipLink.vue";
import J3Breadcrumbs, { type J3BreadcrumbItem, type J3BreadcrumbsProps, type J3BreadcrumbsSlots } from "./components/J3Breadcrumbs.vue";
import J3SidebarNav, {
  type J3RouteLocation, type J3SidebarNavCaption, type J3SidebarNavEntry, type J3SidebarNavGroup, type J3SidebarNavItem,
  type J3SidebarNavLink, type J3SidebarNavProps, type J3SidebarNavValue,
} from "./components/J3SidebarNav.vue";
import J3NavRail, {
  type J3NavRailEvents, type J3NavRailItem, type J3NavRailMode, type J3NavRailProps,
  type J3NavRailResolvedMode, type J3NavRailSlots, type J3NavRailValue,
} from "./components/J3NavRail.vue";
import J3Prose from "./components/J3Prose.vue";
import J3Splitter from "./components/J3Splitter.vue";
import J3Page from "./components/J3Page.vue";
import J3PageHeader from "./components/J3PageHeader.vue";
import J3CommandPalette from "./components/J3CommandPalette.vue";
import J3Tabs from "./components/J3Tabs.vue";
import J3AppBar from "./components/J3AppBar.vue";
import WorkspaceSwitcher from "./components/J3WorkspaceSwitcher.vue";
import J3Disclosure from "./components/J3Disclosure.vue";
import J3Tree from "./components/J3Tree.vue";
import J3Menu from "./components/J3Menu.vue";
import J3Panel from "./components/J3Panel.vue";
import J3Card from "./components/J3Card.vue";
import J3Dialog from "./components/J3Dialog.vue";
import J3Drawer from "./components/J3Drawer.vue";
import J3DockPanel, {
  type J3DockPanelEvents, type J3DockPanelMethods, type J3DockPanelMode, type J3DockPanelProps,
  type J3DockPanelResolvedMode, type J3DockPanelSide, type J3DockPanelSlots,
} from "./components/J3DockPanel.vue";
import J3ConfirmDialog from "./components/J3ConfirmDialog.vue";
import J3Pagination from "./components/J3Pagination.vue";
import J3Toolbar from "./components/J3Toolbar.vue";
import J3HoverCard from "./components/J3HoverCard.vue";
import J3ShortcutsDialog from "./components/J3ShortcutsDialog.vue";
// C3 components: imports (C3 coordinator).
import J3Badge from "./components/J3Badge.vue";
import J3Chip from "./components/J3Chip.vue";
import J3Avatar from "./components/J3Avatar.vue";
import J3Skeleton from "./components/J3Skeleton.vue";
import J3LoadingIndicator from "./components/J3LoadingIndicator.vue";
import J3Progress from "./components/J3Progress.vue";
import J3RouteProgress from "./components/J3RouteProgress.vue";
import J3Money from "./components/J3Money.vue";
import J3CurrencyCoin from "./components/J3CurrencyCoin.vue";
import J3EmptyState from "./components/J3EmptyState.vue";
import J3ErrorState from "./components/J3ErrorState.vue";
import J3WaitState from "./components/J3WaitState.vue";
import J3Stat from "./components/J3Stat.vue";
import J3StatList from "./components/J3StatList.vue";
import J3DescriptionList from "./components/J3DescriptionList.vue";
import J3Timeline from "./components/J3Timeline.vue";
import J3Board from "./components/J3Board.vue";
import J3Alert from "./components/J3Alert.vue";
import J3Banner from "./components/J3Banner.vue";
import J3Toast from "./components/J3Toast.vue";
import J3Chart from "./components/J3Chart.vue";
import J3List from "./components/J3List.vue";
import J3ListRow from "./components/J3ListRow.vue";
import J3ActivityRow from "./components/J3ActivityRow.vue";
import J3Sparkline from "./components/J3Sparkline.vue";
import J3StackBar from "./components/J3StackBar.vue";
import J3Gauge from "./components/J3Gauge.vue";
import J3Latency from "./components/J3Latency.vue";
import J3Heatmap from "./components/J3Heatmap.vue";
import J3Funnel from "./components/J3Funnel.vue";
import J3Gantt from "./components/J3Gantt.vue";
import J3MilestoneTrack from "./components/J3MilestoneTrack.vue";
import J3UptimeBar from "./components/J3UptimeBar.vue";
import J3Table from "./components/J3Table.vue";
import J3DataTable from "./components/J3DataTable.vue";
import J3FilterBar from "./components/J3FilterBar.vue";
import J3Graph from "./components/J3Graph.vue";
import J3AgentGraph from "./components/J3AgentGraph.vue";
import J3NodeChip from "./components/J3NodeChip.vue";
import J3FxRate from "./components/J3FxRate.vue";
import J3FxConverter from "./components/J3FxConverter.vue";
import J3TimeRange from "./components/J3TimeRange.vue";
import J3AssetRow from "./components/J3AssetRow.vue";
import J3Watchlist from "./components/J3Watchlist.vue";
import J3PriceChart from "./components/J3PriceChart.vue";
import J3Ledger from "./components/J3Ledger.vue";
import J3Reconcile from "./components/J3Reconcile.vue";
import J3BalanceHero from "./components/J3BalanceHero.vue";
import J3AmountField from "./components/J3AmountField.vue";
import J3QuickActions from "./components/J3QuickActions.vue";
import J3AllocationSplit from "./components/J3AllocationSplit.vue";
import J3CashFlow from "./components/J3CashFlow.vue";
import J3Budget from "./components/J3Budget.vue";
import J3PnLCalendar from "./components/J3PnLCalendar.vue";
// C5 components: imports (C5 coordinator).
import J3PlatformMark from "./components/J3PlatformMark.vue";
import { ensureBrandRenderer, installAppMarksStore, registerMarks } from "./icons/brands";
import { registerAppGlyphs } from "./icons/brand-registry";
import { glyphOf } from "./icons/glyphs";
import J3BarcodeLabel from "./components/J3BarcodeLabel.vue";
import { J3BarcodeError } from "./primitives/barcode";
import J3DocumentCard from "./components/J3DocumentCard.vue";
import J3DocumentGallery from "./components/J3DocumentGallery.vue";
import J3DocumentViewer from "./components/J3DocumentViewer.vue";
import J3SheetViewer from "./components/J3SheetViewer.vue";
import J3FileBrowser from "./components/J3FileBrowser.vue";
import J3ImageViewer from "./components/J3ImageViewer.vue";
import J3Lightbox from "./components/J3Lightbox.vue";
import J3RemoteFrame from "./components/J3RemoteFrame.vue";
import J3TextViewer from "./components/J3TextViewer.vue";
// C6 components: imports (C5/C6 coordinator).
import J3Code from "./components/J3Code.vue";
import J3DiffView from "./components/J3DiffView.vue";
import J3Terminal from "./components/J3Terminal.vue";
import J3CodeEditor from "./components/J3CodeEditor.vue";
import J3EditorSearch from "./components/J3EditorSearch.vue";
import J3LogViewer from "./components/J3LogViewer.vue";
import J3JsonViewer from "./components/J3JsonViewer.vue";
import J3Diagnostics from "./components/J3Diagnostics.vue";
import J3SettingsPanel from "./components/J3SettingsPanel.vue";
// C4 components: imports (C4 coordinator).
import J3MessageBubble from "./components/J3MessageBubble.vue";
import J3MessageList from "./components/J3MessageList.vue";
import J3ChatRow from "./components/J3ChatRow.vue";
import J3Composer from "./components/J3Composer.vue";

export { J3Button, J3Cluster, J3Grid, J3Icon, J3Kbd, J3Match, J3Provider, J3ScrollArea, J3Stack, J3Status, J3Thumbnail, J3Tooltip, J3Popover, J3VirtualList };
// C1 components: one export statement each, with its types (C1 coordinator).
export { J3Field, type J3FieldControl, type J3FieldProps };
export { J3Fieldset, type J3FieldsetProps };
export { J3Checkbox, type J3CheckboxProps };
export { J3Switch, type J3SwitchProps };
export { J3TextField, type J3TextFieldProps, type J3TextFieldType, type J3TextInputMode, type J3TextModelModifiers };
export { J3Textarea, type J3TextareaProps };
export { J3NumberField, type J3NumberFieldProps };
export { J3SearchField, type J3SearchFieldProps };
export { J3Wizard, type J3WizardProps, type J3WizardStep };
export { J3RadioGroup, type J3RadioGroupOrientation, type J3RadioGroupProps };
export type { J3ChoiceItem, J3ChoiceOption, J3ChoiceValue } from "./primitives/options";
export { J3Segmented, type J3SegmentedItem, type J3SegmentedOption, type J3SegmentedProps };
export { J3FileInput, type J3FileInputFile, type J3FileInputProps };
export { J3CopyButton, type J3CopyButtonProps, type J3CopyButtonState };
export { J3ToggleButton, type J3ToggleButtonProps };
export { J3ButtonGroup, type J3ButtonGroupProps };
// Vue types generic SFCs as call signatures. Keep the runtime options visible to catalogue readers.
export const J3Select = Select as typeof Select & Pick<import("vue").ComponentOptions, "props" | "emits">;
export type { J3SelectItem, J3SelectOption, J3SelectProps, J3SelectValue } from "./metadata/select";
export {
  J3TimePicker,
  type J3TimePickerEvents,
  type J3TimePickerMode,
  type J3TimePickerOption,
  type J3TimePickerOptionObject,
  type J3TimePickerProps,
};
export { J3Range, type J3RangeProps };
export { J3RangeSlider, type J3RangeSliderProps };
export type { J3RangeTuple } from "./metadata/range";
export const J3Multiselect = Multiselect as typeof Multiselect & Pick<import("vue").ComponentOptions, "props" | "emits">;
export type { J3MultiselectEvents, J3MultiselectProps, J3MultiselectSlots } from "./metadata/multiselect";
export { J3TagInput, type J3TagInputEvents, type J3TagInputMethods, type J3TagInputProps };
export { J3InlineEdit, type J3InlineEditEvents, type J3InlineEditMethods, type J3InlineEditProps };
import type { J3DatePickerModelValue, J3DatePickerProps } from "./metadata/date-picker";

type J3DatePickerPropsWithEvents<Range extends boolean = false> =
  J3DatePickerProps<Range> & {
    "onUpdate:modelValue"?: (value: J3DatePickerModelValue<Range>) => unknown;
    "onUpdate:time"?: (value: string) => unknown;
    onValidity?: (valid: boolean) => unknown;
  };

type J3DatePickerInstance<Range extends boolean = false> =
  Omit<InstanceType<typeof DatePicker>, "$props"> & {
    $props: J3DatePickerPropsWithEvents<Range>;
  };

type J3DatePickerComponent = {
  new <Range extends boolean = false>(props?: J3DatePickerPropsWithEvents<Range>): J3DatePickerInstance<Range>;
} & Pick<import("vue").ComponentOptions, "props" | "emits">;

export const J3DatePicker = DatePicker as unknown as J3DatePickerComponent;
export type {
  J3DatePickerEvents,
  J3DatePickerMethods,
  J3DatePickerModelValue,
  J3DatePickerProps,
  J3DateRangeDisabledDates,
  J3DateRangePreset,
  J3DateRangeValue,
} from "./metadata/date-picker";
import type {
  J3MonthPickerMode,
  J3MonthPickerModelValue,
  J3MonthPickerProps,
} from "./metadata/month-picker";

type J3MonthPickerPropsWithEvents<Mode extends J3MonthPickerMode = "multiple"> =
  J3MonthPickerProps<Mode> & {
    "onUpdate:modelValue"?: (value: J3MonthPickerModelValue<Mode>) => unknown;
    onValidity?: (valid: boolean) => unknown;
  };

type J3MonthPickerInstance<Mode extends J3MonthPickerMode = "multiple"> =
  Omit<InstanceType<typeof MonthPicker>, "$props"> & {
    $props: J3MonthPickerPropsWithEvents<Mode>;
  };

type J3MonthPickerComponent = {
  new <Mode extends J3MonthPickerMode = "multiple">(props?: J3MonthPickerPropsWithEvents<Mode>): J3MonthPickerInstance<Mode>;
} & Pick<import("vue").ComponentOptions, "props" | "emits">;

export const J3MonthPicker = MonthPicker as unknown as J3MonthPickerComponent;
export type {
  J3MonthPickerEvents,
  J3MonthPickerMethods,
  J3MonthPickerMode,
  J3MonthPickerModelValue,
  J3MonthPickerProps,
  J3MonthPickerValue,
  J3MonthPreset,
  J3MonthSpan,
} from "./metadata/month-picker";
export {
  J3FollowUpPicker,
  type J3FollowUpChoice,
  type J3FollowUpChoiceContext,
  type J3FollowUpClock,
  type J3FollowUpDefaultTimes,
  type J3FollowUpDisabledDays,
  type J3FollowUpNow,
  type J3FollowUpPastChoices,
  type J3FollowUpPickerEvents,
  type J3FollowUpPickerMethods,
  type J3FollowUpPickerProps,
  type J3FollowUpValue,
  type J3FollowUpVariant,
};
export { J3ColorField, type J3ColorFieldEvents, type J3ColorFieldMethods, type J3ColorFieldProps };
export {
  J3SplitButton,
  type J3SplitButtonEvents,
  type J3SplitButtonOption,
  type J3SplitButtonOptionObject,
  type J3SplitButtonProps,
  type J3SplitButtonSlots,
  type J3SplitButtonVariant,
};
export { J3IconButton, type J3IconButtonProps };
export { J3Link, type J3LinkProps, type J3LinkVariant };
// C2 components: one export statement each, with its types (C2 coordinator).
export { J3Text };
export type { J3TextKind, J3TextProps, J3TextTone } from "./components/J3Text.vue";
export { J3RelativeTime };
export type { J3RelativeTimeProps } from "./components/J3RelativeTime.vue";
export { J3SkipLink, type J3SkipLinkProps };
export { J3Breadcrumbs, type J3BreadcrumbItem, type J3BreadcrumbsProps, type J3BreadcrumbsSlots };
export {
  J3SidebarNav, type J3RouteLocation, type J3SidebarNavCaption, type J3SidebarNavEntry, type J3SidebarNavGroup,
  type J3SidebarNavItem, type J3SidebarNavLink, type J3SidebarNavProps, type J3SidebarNavValue,
};
export {
  J3NavRail, type J3NavRailEvents, type J3NavRailItem, type J3NavRailMode, type J3NavRailProps,
  type J3NavRailResolvedMode, type J3NavRailSlots, type J3NavRailValue,
};
export {
  J3DockPanel, type J3DockPanelEvents, type J3DockPanelMethods, type J3DockPanelMode, type J3DockPanelProps,
  type J3DockPanelResolvedMode, type J3DockPanelSide, type J3DockPanelSlots,
};
export { J3Prose };
export type { J3ProseElement, J3ProseProps } from "./components/J3Prose.vue";
export { J3Splitter };
export type { J3SplitterProps } from "./components/J3Splitter.vue";
export { J3Page };
export type { J3PageProps } from "./components/J3Page.vue";
export { J3PageHeader };
export type { J3PageHeaderLevel, J3PageHeaderProps } from "./components/J3PageHeader.vue";
export { J3CommandPalette };
export type {
  J3CommandPaletteEvents,
  J3CommandPaletteItem,
  J3CommandPaletteOption,
  J3CommandPaletteProps,
  J3CommandPaletteSlots,
} from "./components/J3CommandPalette.vue";
export { J3Tabs };
export type { J3TabsEvents, J3TabsItem, J3TabsOption, J3TabsProps, J3TabsSlots } from "./components/J3Tabs.vue";
export { J3AppBar };
export { J3_APP_BAR_VERSION_KEY } from "./metadata/app-bar";
export type { J3AppBarFit, J3AppBarProps, J3AppBarSlots, J3AppBarVersionContext } from "./components/J3AppBar.vue";
// Generic, as J3Select: the runtime options stay visible to catalogue readers.
export const J3WorkspaceSwitcher = WorkspaceSwitcher as typeof WorkspaceSwitcher & Pick<import("vue").ComponentOptions, "props" | "emits">;
export type {
  J3WorkspaceSwitcherEvents,
  J3WorkspaceSwitcherItem,
  J3WorkspaceSwitcherProps,
  J3WorkspaceSwitcherSlots,
  J3WorkspaceSwitcherValue,
} from "./metadata/workspace-switcher";
export { J3Disclosure };
export type { J3DisclosureEvents, J3DisclosureProps, J3DisclosureSlots, J3DisclosureVariant } from "./components/J3Disclosure.vue";
export { J3Tree };
export type { J3TreeEvents, J3TreeItem, J3TreeOption, J3TreeProps, J3TreeSlots } from "./components/J3Tree.vue";
export { J3Menu };
export type { J3MenuDivider, J3MenuEntry, J3MenuItem, J3MenuProps } from "./components/J3Menu.vue";
export { J3Panel };
export type { J3PanelProps } from "./components/J3Panel.vue";
export { J3Card };
export type { J3CardProps } from "./components/J3Card.vue";
export { J3Dialog };
export type { J3DialogEvents, J3DialogMethods, J3DialogProps, J3DialogSlots, J3DialogWidth } from "./components/J3Dialog.vue";
export { J3Drawer };
export type { J3DrawerEvents, J3DrawerMethods, J3DrawerProps, J3DrawerSide, J3DrawerSlots } from "./components/J3Drawer.vue";
export { J3ConfirmDialog };
export type { J3ConfirmDialogEvents, J3ConfirmDialogMethods, J3ConfirmDialogProps, J3ConfirmDialogSlots } from "./components/J3ConfirmDialog.vue";
export { J3Pagination };
export type { J3PaginationEvents, J3PaginationProps, J3PaginationSlots } from "./components/J3Pagination.vue";
export { J3Toolbar };
export type { J3ToolbarEvents, J3ToolbarItem, J3ToolbarOption, J3ToolbarProps, J3ToolbarSlots } from "./components/J3Toolbar.vue";
export { J3HoverCard };
export type {
  J3HoverCardEvents,
  J3HoverCardMethods,
  J3HoverCardProps,
  J3HoverCardSlots,
} from "./components/J3HoverCard.vue";
export { J3ShortcutsDialog };
export type { J3Shortcut, J3ShortcutsDialogEvents, J3ShortcutsDialogProps } from "./components/J3ShortcutsDialog.vue";
// C3 components: one export statement each, with its types (C3 coordinator).
export { J3Badge };
export type { J3BadgeEvents, J3BadgeProps, J3BadgeSlots, J3BadgeTone, J3BadgeVariant } from "./components/J3Badge.vue";
export { J3Chip };
export type { J3ChipEvents, J3ChipProps, J3ChipSlots, J3ChipTone, J3ChipVariant } from "./components/J3Chip.vue";
export { J3Avatar };
export type { J3AvatarPresence, J3AvatarProps } from "./components/J3Avatar.vue";
export { J3Skeleton };
export type { J3SkeletonProps } from "./components/J3Skeleton.vue";
export { J3LoadingIndicator };
export type { J3LoadingIndicatorProps, J3LoadingIndicatorSize } from "./components/J3LoadingIndicator.vue";
export { J3Progress };
export type { J3ProgressEvents, J3ProgressItem, J3ProgressProps, J3ProgressSlots } from "./components/J3Progress.vue";
export { J3RouteProgress };
export type { J3RouteProgressProps, J3RouteProgressState } from "./components/J3RouteProgress.vue";
export { J3Money };
export { J3_PRIVACY_KEY, setPrivacyStorage, usePrivacyMode } from "./primitives/money";
export type { J3PrivacyMode, J3PrivacyStorage, J3PrivacyStorageInput } from "./primitives/money";
export type { J3MoneyChange, J3MoneyChangeDirection, J3MoneyKind, J3MoneyProps, J3MoneySize } from "./components/J3Money.vue";
export { J3CurrencyCoin };
export type { J3CurrencyCoinProps } from "./components/J3CurrencyCoin.vue";
export { J3EmptyState };
export type { J3EmptyStateProps } from "./components/J3EmptyState.vue";
export { J3ErrorState };
export type { J3ErrorStateEvents, J3ErrorStateMethods, J3ErrorStateProps } from "./components/J3ErrorState.vue";
export { J3WaitState };
export type { J3WaitStateProps } from "./components/J3WaitState.vue";
export { J3Stat };
export type { J3StatChangeTone, J3StatProps, J3StatResolvedTone, J3StatSlots, J3StatTone } from "./components/J3Stat.vue";
export { J3StatList };
export type { J3StatListItem, J3StatListProps, J3StatListTone } from "./components/J3StatList.vue";
export { J3DescriptionList };
export type {
  J3DescriptionListItem,
  J3DescriptionListItems,
  J3DescriptionListNormalizedItem,
  J3DescriptionListProps,
  J3DescriptionListSlots,
} from "./components/J3DescriptionList.vue";
export { J3Timeline };
export type {
  J3TimelineItem,
  J3TimelineItemObject,
  J3TimelineNodeState,
  J3TimelineProps,
  J3TimelineSlots,
} from "./components/J3Timeline.vue";
export { J3Board };
export type {
  J3BoardColumn,
  J3BoardEvents,
  J3BoardMovePayload,
  J3BoardProps,
  J3BoardSlots,
  J3BoardTask,
} from "./components/J3Board.vue";
export { J3Alert };
export type { J3AlertProps } from "./components/J3Alert.vue";
export { J3Banner };
export type { J3BannerProps } from "./components/J3Banner.vue";
export { J3Toast };
export type { J3MessageEvents, J3MessageSlots, J3MessageState, J3MessageTone, J3ToastProps } from "./components/J3Toast.vue";
export { J3Chart };
export type {
  J3ChartColorRole,
  J3ChartDetailSlotProps,
  J3ChartEvents,
  J3ChartItem,
  J3ChartItemObject,
  J3ChartProps,
  J3ChartSeries,
  J3ChartSlots,
  J3ChartType,
  J3ChartValueEntry,
  J3ChartValueObject,
  J3ChartValuesMode,
} from "./components/J3Chart.vue";
export { J3List };
export type { J3ListEvents, J3ListProps, J3ListReorderPayload, J3ListSlots } from "./components/J3List.vue";
export { J3ListRow };
export type { J3ListRowEvents, J3ListRowProps, J3ListRowSlots } from "./components/J3ListRow.vue";
export { J3ActivityRow };
export type { J3ActivityRowEvents, J3ActivityRowProps, J3ActivityRowSlots } from "./components/J3ActivityRow.vue";
export { J3Sparkline };
export type {
  J3SparklineEvents,
  J3SparklineProps,
  J3SparklineSlots,
  J3SparklineType,
} from "./components/J3Sparkline.vue";
export { J3StackBar };
export type {
  J3StackBarEvents,
  J3StackBarItem,
  J3StackBarItemObject,
  J3StackBarLegendSlotProps,
  J3StackBarProps,
  J3StackBarSlots,
} from "./components/J3StackBar.vue";
export { J3Gauge };
export type { J3GaugeItem, J3GaugeProps, J3GaugeTone } from "./components/J3Gauge.vue";
export { J3Latency };
export type { J3LatencyProps } from "./components/J3Latency.vue";
export { J3Heatmap };
export type {
  J3HeatmapEvents,
  J3HeatmapItem,
  J3HeatmapItemObject,
  J3HeatmapProps,
  J3HeatmapSlots,
} from "./components/J3Heatmap.vue";
export { J3Funnel };
export type {
  J3FunnelEvents,
  J3FunnelItem,
  J3FunnelProps,
  J3FunnelSlots,
} from "./components/J3Funnel.vue";
export { J3Gantt };
export type {
  J3GanttEvents,
  J3GanttItem,
  J3GanttProps,
  J3GanttSlots,
} from "./components/J3Gantt.vue";
export { J3MilestoneTrack };
export type {
  J3MilestoneTrackEvents,
  J3MilestoneTrackItem,
  J3MilestoneTrackProps,
  J3MilestoneTrackSlots,
} from "./components/J3MilestoneTrack.vue";
export { J3UptimeBar };
export type {
  J3UptimeBarEvents,
  J3UptimeBarItem,
  J3UptimeBarProps,
  J3UptimeBarSlots,
  J3UptimeBarState,
} from "./components/J3UptimeBar.vue";
export { J3Table };
export type {
  J3TableAriaSort,
  J3TableColumn,
  J3TableColumnFilter,
  J3TableColumnObject,
  J3TableEvents,
  J3TableProps,
  J3TableRow,
  J3TableRowKey,
  J3TableSlots,
  J3TableSort,
  J3TableSortDirection,
} from "./components/J3Table.vue";
export { J3DataTable };
export type { J3DataTableEvents, J3DataTableMethods, J3DataTableProps, J3DataTableSlots } from "./components/J3DataTable.vue";
export { J3FilterBar };
export type { J3FilterBarEvents, J3FilterBarProps, J3FilterBarSlots } from "./components/J3FilterBar.vue";
export { J3Graph };
export type {
  J3GraphColorRole,
  J3GraphControls,
  J3GraphDensity,
  J3GraphEvents,
  J3GraphGroup,
  J3GraphLayout,
  J3GraphLayoutFn,
  J3GraphLayoutInput,
  J3GraphLayoutPlacement,
  J3GraphLayoutResult,
  J3GraphLegendItem,
  J3GraphLegendSlotProps,
  J3GraphLink,
  J3GraphMethods,
  J3GraphNode,
  J3GraphNodeId,
  J3GraphProps,
  J3GraphPulseKind,
  J3GraphPulseOptions,
  J3GraphSlotProps,
  J3GraphSlots,
} from "./components/J3Graph.vue";
export { J3AgentGraph };
export type {
  J3AgentGraphAgent,
  J3AgentGraphCall,
  J3AgentGraphCallDirection,
  J3AgentGraphCallState,
  J3AgentGraphDensity,
  J3AgentGraphEvents,
  J3AgentGraphFilter,
  J3AgentGraphGroup,
  J3AgentGraphMethods,
  J3AgentGraphProps,
  J3AgentGraphPulseOptions,
  J3AgentGraphSelection,
  J3AgentGraphState,
  J3AgentGraphTool,
  J3AgentGraphView,
} from "./components/J3AgentGraph.vue";
export { J3NodeChip };
export type {
  J3NodeChipEvents,
  J3NodeChipProps,
  J3NodeChipSlotProps,
  J3NodeChipSlots,
} from "./components/J3NodeChip.vue";
export { J3FxRate };
export type {
  J3FxRateEvents,
  J3FxRateProps,
  J3FxRateSlots,
} from "./components/J3FxRate.vue";
export { J3FxConverter };
export type {
  J3FxConverterEvents,
  J3FxConverterProps,
  J3FxConverterSlots,
  J3FxConvertPayload,
} from "./components/J3FxConverter.vue";
export { J3TimeRange };
export type {
  J3TimeRangeEvents,
  J3TimeRangeProps,
  J3TimeRangeSlots,
} from "./components/J3TimeRange.vue";
export { J3AssetRow };
export type {
  J3AssetRowEvents,
  J3AssetRowProps,
  J3AssetRowSelectPayload,
  J3AssetRowSlots,
} from "./components/J3AssetRow.vue";
export { J3Watchlist };
export type {
  J3WatchlistEvents,
  J3WatchlistItem,
  J3WatchlistProps,
  J3WatchlistSlots,
  J3WatchlistSummaryTile,
  J3WatchlistTab,
} from "./components/J3Watchlist.vue";
export { J3PriceChart };
export type {
  J3PriceChartEvents,
  J3PriceChartMode,
  J3PriceChartPoint,
  J3PriceChartPointObject,
  J3PriceChartProps,
  J3PriceChartSelectPayload,
  J3PriceChartSelectPoint,
  J3PriceChartSlots,
} from "./components/J3PriceChart.vue";
export { J3Ledger };
export type { J3LedgerEntry, J3LedgerEvents, J3LedgerGap, J3LedgerGapTone, J3LedgerItem, J3LedgerProps, J3LedgerStatus } from "./components/J3Ledger.vue";
export { J3Reconcile };
export type { J3ReconcileEvents, J3ReconcileProps, J3ReconcileRecord, J3ReconcileState } from "./components/J3Reconcile.vue";
export { J3BalanceHero };
export type { J3BalanceHeroEvents, J3BalanceHeroProps, J3BalanceHeroSlots } from "./components/J3BalanceHero.vue";
export { J3AmountField };
export type { J3AmountFieldEvents, J3AmountFieldMethods, J3AmountFieldProps } from "./components/J3AmountField.vue";
export { J3QuickActions };
export type { J3QuickActionItem, J3QuickActionsEvents, J3QuickActionsProps, J3QuickActionTone } from "./components/J3QuickActions.vue";
export { J3AllocationSplit };
export type {
  J3AllocationSplitColorRole,
  J3AllocationSplitEvents,
  J3AllocationSplitItem,
  J3AllocationSplitProps,
} from "./components/J3AllocationSplit.vue";
export { J3CashFlow };
export type { J3CashFlowEvents, J3CashFlowPeriod, J3CashFlowProps } from "./components/J3CashFlow.vue";
export { J3Budget };
export type { J3BudgetProps, J3BudgetVariant } from "./components/J3Budget.vue";
export { J3PnLCalendar };
export type { J3PnLCalendarEvents, J3PnLCalendarProps, J3PnLDay } from "./components/J3PnLCalendar.vue";
// C5 components: one export statement each, with its types (C5 coordinator).
export { J3PlatformMark, registerMarks };
export type { J3MarkInput, J3PlatformMarkProps } from "./components/J3PlatformMark.vue";
export { J3BarcodeLabel, J3BarcodeError };
export type {
  J3BarcodeErrorCode,
  J3BarcodeGeometry,
  J3BarcodeLabelEvents,
  J3BarcodeLabelKind,
  J3BarcodeLabelMethods,
  J3BarcodeLabelProps,
  J3BarcodeLanguage,
  J3BarcodeLogoSource,
  J3BarcodeRenderResult,
  J3BarcodeSymbology,
} from "./components/J3BarcodeLabel.vue";
export { J3DocumentCard };
export type {
  J3DocumentCardEvents,
  J3DocumentCardProps,
  J3DocumentCardSlots,
  J3DocumentCardView,
} from "./components/J3DocumentCard.vue";
export { J3DocumentGallery };
export type {
  J3DocumentGalleryBulkPayload,
  J3DocumentGalleryEvents,
  J3DocumentGalleryItem,
  J3DocumentGalleryProps,
  J3DocumentGallerySlots,
} from "./components/J3DocumentGallery.vue";
export { J3DocumentViewer };
export type {
  J3DocumentViewerBlock,
  J3DocumentViewerEvents,
  J3DocumentViewerPage,
  J3DocumentViewerProps,
  J3DocumentViewerSlots,
} from "./components/J3DocumentViewer.vue";
export { J3SheetViewer };
export type {
  J3Sheet,
  J3SheetRange,
  J3SheetSelection,
  J3SheetValue,
  J3SheetViewerEvents,
  J3SheetViewerProps,
  J3SheetViewerSlots,
} from "./components/J3SheetViewer.vue";
export { J3FileBrowser };
export type {
  J3FileBrowserEvents,
  J3FileBrowserPathSegment,
  J3FileBrowserPlace,
  J3FileBrowserProps,
  J3FileBrowserRow,
  J3FileBrowserRowKind,
  J3FileBrowserSlots,
  J3FileBrowserTab,
  J3FileBrowserTimeUnit,
} from "./components/J3FileBrowser.vue";
export { J3ImageViewer };
export type {
  J3ImageViewerEvents,
  J3ImageViewerItem,
  J3ImageViewerProps,
  J3ImageViewerSlots,
} from "./components/J3ImageViewer.vue";
export { J3Lightbox };
export type { J3LightboxEvents, J3LightboxProps, J3LightboxSlots } from "./components/J3Lightbox.vue";
export { J3RemoteFrame };
export type {
  J3RemoteFrameDevice,
  J3RemoteFrameEvents,
  J3RemoteFrameProps,
  J3RemoteFrameQuality,
  J3RemoteFrameSlots,
  J3RemoteFrameState,
} from "./components/J3RemoteFrame.vue";
export { J3TextViewer };
export type { J3TextViewerEvents, J3TextViewerProps, J3TextViewerSlots } from "./components/J3TextViewer.vue";
// C6 components: one export statement each, with its types (C5/C6 coordinator).
export { J3Code };
export type { J3CodeEvents, J3CodeProps, J3CodeSlots, J3CodeTab } from "./components/J3Code.vue";
export { J3DiffView };
export type { J3DiffLine, J3DiffLineKind, J3DiffViewProps, J3DiffViewSlots } from "./components/J3DiffView.vue";
export { J3Terminal };
export type {
  J3TerminalLevel,
  J3TerminalLine,
  J3TerminalLineObject,
  J3TerminalPart,
  J3TerminalPrompt,
  J3TerminalProps,
  J3TerminalSlots,
  J3TerminalTone,
} from "./components/J3Terminal.vue";
export { J3CodeEditor };
export type {
  J3CodeEditorEvents,
  J3CodeEditorMarker,
  J3CodeEditorMarkers,
  J3CodeEditorMethods,
  J3CodeEditorProps,
  J3CodeEditorSlots,
} from "./components/J3CodeEditor.vue";
export { J3EditorSearch };
export type {
  J3EditorSearchEvents,
  J3EditorSearchMethods,
  J3EditorSearchMode,
  J3EditorSearchProps,
  J3EditorSearchSlots,
} from "./components/J3EditorSearch.vue";
export { J3LogViewer };
export type {
  J3LogLevel,
  J3LogViewerEvents,
  J3LogViewerItem,
  J3LogViewerItemObject,
  J3LogViewerProps,
  J3LogViewerSlots,
} from "./components/J3LogViewer.vue";
export { J3JsonViewer };
export type {
  J3JsonLiteralKind,
  J3JsonSelectPayload,
  J3JsonTreeRow,
  J3JsonViewerEvents,
  J3JsonViewerProps,
} from "./components/J3JsonViewer.vue";
export { J3Diagnostics };
export type {
  J3DiagnosticItem,
  J3DiagnosticsEvents,
  J3DiagnosticsProps,
  J3DiagnosticsSlots,
  J3DiagnosticState,
} from "./components/J3Diagnostics.vue";
export { J3SettingsPanel };
export type {
  J3SettingsAction,
  J3SettingsChange,
  J3SettingsControl,
  J3SettingsFooterLink,
  J3SettingsItem,
  J3SettingsOption,
  J3SettingsPanelEvents,
  J3SettingsPanelProps,
  J3SettingsPanelSlots,
  J3SettingsRow,
  J3SettingsSection,
  J3SettingsValue,
} from "./components/J3SettingsPanel.vue";
// C4 components: one export statement each, with its types (C4 coordinator).
export { J3MessageBubble };
export type {
  J3MessageBubbleEvents,
  J3MessageBubbleProps,
  J3MessageBubbleSlots,
  J3MessageBubbleState,
  J3MessageLink,
  J3MessagePosition,
  J3MessageQuote,
  J3MessageReaction,
} from "./components/J3MessageBubble.vue";
export { J3MessageList };
export type {
  J3MessageId,
  J3MessageItem,
  J3MessageListEvents,
  J3MessageListProps,
  J3MessageListSlots,
} from "./components/J3MessageList.vue";
export { J3ChatRow };
export type {
  J3ChatRowDelivery,
  J3ChatRowEvents,
  J3ChatRowMedia,
  J3ChatRowProps,
  J3ChatRowSlots,
} from "./components/J3ChatRow.vue";
export { J3Composer };
export type {
  J3ComposerEvents,
  J3ComposerMethods,
  J3ComposerProps,
  J3ComposerSlots,
  J3ComposerState,
} from "./components/J3Composer.vue";
export type { J3IconProps } from "./components/J3Icon.vue";
export type { J3KbdProps, J3KbdVariant } from "./components/J3Kbd.vue";
export type { J3MatchProps } from "./components/J3Match.vue";
export type { J3StatusGlyph, J3StatusProps, J3StatusState, J3StatusTone, J3StatusVariant } from "./components/J3Status.vue";
export type { J3ButtonProps, J3ButtonVariant } from "./components/J3Button.vue";
export type { J3ProviderProps } from "./components/J3Provider.vue";
export type { J3ScrollAreaProps } from "./components/J3ScrollArea.vue";
export type { J3StackProps } from "./components/J3Stack.vue";
export type { J3VirtualListAlign, J3VirtualListKey, J3VirtualListProps, J3VirtualListRange } from "./components/J3VirtualList.vue";
export type { J3ThumbnailFit, J3ThumbnailProps, J3ThumbnailState } from "./components/J3Thumbnail.vue";
export type { J3TooltipProps } from "./components/J3Tooltip.vue";
export type { J3PopoverProps } from "./components/J3Popover.vue";
export type { J3ClusterProps } from "./components/J3Cluster.vue";
export type { J3GridProps } from "./components/J3Grid.vue";
export type { J3LayoutAlign, J3LayoutJustify } from "./metadata/layout";
export { DEFAULT_J3_CONFIG, J3_CONFIG_KEY, useJ3Config, useSelectable, vJ3Selectable } from "./config";
export {
  useMultiSelect,
  type J3MultiSelectKey,
  type J3MultiSelectToggleOptions,
  type UseMultiSelectOptions,
  type UseMultiSelectReturn,
} from "./primitives/multi-select";
export { vJ3Scroll } from "./scroll";
export { vJ3Tooltip, type J3TooltipValue } from "./tooltip";
export {
  useBreakpoint, useClipboard, useConfirm, useHotkeys, useScrollArea, useToast, useTokens,
  type J3Clipboard, type J3ClipboardOptions, type J3Confirm, type J3ConfirmOptions, type J3Hotkey, type J3Hotkeys,
  type J3ScrollPosition, type J3ToastItem, type J3ToastOptions, type J3ToastQueue, type J3Tokens,
} from "./composables";
export type { J3Config, J3Motion, J3Selectable, ResolvedJ3Config } from "./config";

export const VERSION = "5.8.1";

export const components: {
  readonly J3Button: typeof J3Button;
  readonly J3Cluster: typeof J3Cluster;
  readonly J3Grid: typeof J3Grid;
  readonly J3Icon: typeof J3Icon;
  readonly J3Kbd: typeof J3Kbd;
  readonly J3Match: typeof J3Match;
  readonly J3Provider: typeof J3Provider;
  readonly J3ScrollArea: typeof J3ScrollArea;
  readonly J3Stack: typeof J3Stack;
  readonly J3Status: typeof J3Status;
  readonly J3VirtualList: typeof J3VirtualList;
  readonly J3Thumbnail: typeof J3Thumbnail;
  readonly J3Tooltip: typeof J3Tooltip;
  readonly J3Popover: typeof J3Popover;
  // C1 components (C1 coordinator).
  readonly J3Field: typeof J3Field;
  readonly J3Fieldset: typeof J3Fieldset;
  readonly J3Checkbox: typeof J3Checkbox;
  readonly J3Switch: typeof J3Switch;
  readonly J3TextField: typeof J3TextField;
  readonly J3Textarea: typeof J3Textarea;
  readonly J3NumberField: typeof J3NumberField;
  readonly J3SearchField: typeof J3SearchField;
  readonly J3Wizard: typeof J3Wizard;
  readonly J3RadioGroup: typeof J3RadioGroup;
  readonly J3Segmented: typeof J3Segmented;
  readonly J3FileInput: typeof J3FileInput;
  readonly J3CopyButton: typeof J3CopyButton;
  readonly J3ToggleButton: typeof J3ToggleButton;
  readonly J3ButtonGroup: typeof J3ButtonGroup;
  readonly J3Select: typeof J3Select;
  readonly J3TimePicker: typeof J3TimePicker;
  readonly J3Range: typeof J3Range;
  readonly J3RangeSlider: typeof J3RangeSlider;
  readonly J3Multiselect: typeof J3Multiselect;
  readonly J3TagInput: typeof J3TagInput;
  readonly J3InlineEdit: typeof J3InlineEdit;
  readonly J3DatePicker: typeof J3DatePicker;
  readonly J3MonthPicker: typeof J3MonthPicker;
  readonly J3FollowUpPicker: typeof J3FollowUpPicker;
  readonly J3ColorField: typeof J3ColorField;
  readonly J3SplitButton: typeof J3SplitButton;
  readonly J3IconButton: typeof J3IconButton;
  readonly J3Link: typeof J3Link;
  // C2 components (C2 coordinator).
  readonly J3Text: typeof J3Text;
  readonly J3RelativeTime: typeof J3RelativeTime;
  readonly J3SkipLink: typeof J3SkipLink;
  readonly J3Breadcrumbs: typeof J3Breadcrumbs;
  readonly J3SidebarNav: typeof J3SidebarNav;
  readonly J3NavRail: typeof J3NavRail;
  readonly J3Prose: typeof J3Prose;
  readonly J3Splitter: typeof J3Splitter;
  readonly J3Page: typeof J3Page;
  readonly J3PageHeader: typeof J3PageHeader;
  readonly J3CommandPalette: typeof J3CommandPalette;
  readonly J3Tabs: typeof J3Tabs;
  readonly J3AppBar: typeof J3AppBar;
  readonly J3WorkspaceSwitcher: typeof J3WorkspaceSwitcher;
  readonly J3Disclosure: typeof J3Disclosure;
  readonly J3Tree: typeof J3Tree;
  readonly J3Menu: typeof J3Menu;
  readonly J3Panel: typeof J3Panel;
  readonly J3Card: typeof J3Card;
  readonly J3Dialog: typeof J3Dialog;
  readonly J3Drawer: typeof J3Drawer;
  readonly J3DockPanel: typeof J3DockPanel;
  readonly J3ConfirmDialog: typeof J3ConfirmDialog;
  readonly J3Pagination: typeof J3Pagination;
  readonly J3Toolbar: typeof J3Toolbar;
  readonly J3HoverCard: typeof J3HoverCard;
  readonly J3ShortcutsDialog: typeof J3ShortcutsDialog;
  // C3 components (C3 coordinator).
  readonly J3Badge: typeof J3Badge;
  readonly J3Chip: typeof J3Chip;
  readonly J3Avatar: typeof J3Avatar;
  readonly J3Skeleton: typeof J3Skeleton;
  readonly J3LoadingIndicator: typeof J3LoadingIndicator;
  readonly J3Progress: typeof J3Progress;
  readonly J3RouteProgress: typeof J3RouteProgress;
  readonly J3Money: typeof J3Money;
  readonly J3CurrencyCoin: typeof J3CurrencyCoin;
  readonly J3EmptyState: typeof J3EmptyState;
  readonly J3ErrorState: typeof J3ErrorState;
  readonly J3WaitState: typeof J3WaitState;
  readonly J3Stat: typeof J3Stat;
  readonly J3StatList: typeof J3StatList;
  readonly J3DescriptionList: typeof J3DescriptionList;
  readonly J3Timeline: typeof J3Timeline;
  readonly J3Board: typeof J3Board;
  readonly J3Alert: typeof J3Alert;
  readonly J3Banner: typeof J3Banner;
  readonly J3Toast: typeof J3Toast;
  readonly J3Chart: typeof J3Chart;
  readonly J3List: typeof J3List;
  readonly J3ListRow: typeof J3ListRow;
  readonly J3ActivityRow: typeof J3ActivityRow;
  readonly J3Sparkline: typeof J3Sparkline;
  readonly J3StackBar: typeof J3StackBar;
  readonly J3Gauge: typeof J3Gauge;
  readonly J3Latency: typeof J3Latency;
  readonly J3Heatmap: typeof J3Heatmap;
  readonly J3Funnel: typeof J3Funnel;
  readonly J3Gantt: typeof J3Gantt;
  readonly J3MilestoneTrack: typeof J3MilestoneTrack;
  readonly J3UptimeBar: typeof J3UptimeBar;
  readonly J3Table: typeof J3Table;
  readonly J3DataTable: typeof J3DataTable;
  readonly J3FilterBar: typeof J3FilterBar;
  readonly J3Graph: typeof J3Graph;
  readonly J3AgentGraph: typeof J3AgentGraph;
  readonly J3NodeChip: typeof J3NodeChip;
  readonly J3FxRate: typeof J3FxRate;
  readonly J3FxConverter: typeof J3FxConverter;
  readonly J3TimeRange: typeof J3TimeRange;
  readonly J3AssetRow: typeof J3AssetRow;
  readonly J3Watchlist: typeof J3Watchlist;
  readonly J3PriceChart: typeof J3PriceChart;
  readonly J3Ledger: typeof J3Ledger;
  readonly J3Reconcile: typeof J3Reconcile;
  readonly J3BalanceHero: typeof J3BalanceHero;
  readonly J3AmountField: typeof J3AmountField;
  readonly J3QuickActions: typeof J3QuickActions;
  readonly J3AllocationSplit: typeof J3AllocationSplit;
  readonly J3CashFlow: typeof J3CashFlow;
  readonly J3Budget: typeof J3Budget;
  readonly J3PnLCalendar: typeof J3PnLCalendar;
  // C5 components (C5 coordinator).
  readonly J3PlatformMark: typeof J3PlatformMark;
  readonly J3BarcodeLabel: typeof J3BarcodeLabel;
  readonly J3DocumentCard: typeof J3DocumentCard;
  readonly J3DocumentGallery: typeof J3DocumentGallery;
  readonly J3DocumentViewer: typeof J3DocumentViewer;
  readonly J3SheetViewer: typeof J3SheetViewer;
  readonly J3FileBrowser: typeof J3FileBrowser;
  readonly J3ImageViewer: typeof J3ImageViewer;
  readonly J3Lightbox: typeof J3Lightbox;
  readonly J3RemoteFrame: typeof J3RemoteFrame;
  readonly J3TextViewer: typeof J3TextViewer;
  // C6 components (C5/C6 coordinator).
  readonly J3Code: typeof J3Code;
  readonly J3DiffView: typeof J3DiffView;
  readonly J3Terminal: typeof J3Terminal;
  readonly J3CodeEditor: typeof J3CodeEditor;
  readonly J3EditorSearch: typeof J3EditorSearch;
  readonly J3LogViewer: typeof J3LogViewer;
  readonly J3JsonViewer: typeof J3JsonViewer;
  readonly J3Diagnostics: typeof J3Diagnostics;
  readonly J3SettingsPanel: typeof J3SettingsPanel;
  // C4 components (C4 coordinator).
  readonly J3MessageBubble: typeof J3MessageBubble;
  readonly J3MessageList: typeof J3MessageList;
  readonly J3ChatRow: typeof J3ChatRow;
  readonly J3Composer: typeof J3Composer;
} = {
  J3Button,
  J3Cluster,
  J3Grid,
  J3Icon,
  J3Kbd,
  J3Match,
  J3Provider,
  J3ScrollArea,
  J3Stack,
  J3Status,
  J3VirtualList,
  J3Thumbnail,
  J3Tooltip,
  J3Popover,
  // C1 components (C1 coordinator).
  J3Field,
  J3Fieldset,
  J3Checkbox,
  J3Switch,
  J3TextField,
  J3Textarea,
  J3NumberField,
  J3SearchField,
  J3Wizard,
  J3RadioGroup,
  J3Segmented,
  J3FileInput,
  J3CopyButton,
  J3ToggleButton,
  J3ButtonGroup,
  J3Select,
  J3TimePicker,
  J3Range,
  J3RangeSlider,
  J3Multiselect,
  J3TagInput,
  J3InlineEdit,
  J3DatePicker,
  J3MonthPicker,
  J3FollowUpPicker,
  J3ColorField,
  J3SplitButton,
  J3IconButton,
  J3Link,
  // C2 components (C2 coordinator).
  J3Text,
  J3RelativeTime,
  J3SkipLink,
  J3Breadcrumbs,
  J3SidebarNav,
  J3NavRail,
  J3Prose,
  J3Splitter,
  J3Page,
  J3PageHeader,
  J3CommandPalette,
  J3Tabs,
  J3AppBar,
  J3WorkspaceSwitcher,
  J3Disclosure,
  J3Tree,
  J3Menu,
  J3Panel,
  J3Card,
  J3Dialog,
  J3Drawer,
  J3DockPanel,
  J3ConfirmDialog,
  J3Pagination,
  J3Toolbar,
  J3HoverCard,
  J3ShortcutsDialog,
  // C3 components (C3 coordinator).
  J3Badge,
  J3Chip,
  J3Avatar,
  J3Skeleton,
  J3LoadingIndicator,
  J3Progress,
  J3RouteProgress,
  J3Money,
  J3CurrencyCoin,
  J3EmptyState,
  J3ErrorState,
  J3WaitState,
  J3Stat,
  J3StatList,
  J3DescriptionList,
  J3Timeline,
  J3Board,
  J3Alert,
  J3Banner,
  J3Toast,
  J3Chart,
  J3List,
  J3ListRow,
  J3ActivityRow,
  J3Sparkline,
  J3StackBar,
  J3Gauge,
  J3Latency,
  J3Heatmap,
  J3Funnel,
  J3Gantt,
  J3MilestoneTrack,
  J3UptimeBar,
  J3Table,
  J3DataTable,
  J3FilterBar,
  J3Graph,
  J3AgentGraph,
  J3NodeChip,
  J3FxRate,
  J3FxConverter,
  J3TimeRange,
  J3AssetRow,
  J3Watchlist,
  J3PriceChart,
  J3Ledger,
  J3Reconcile,
  J3BalanceHero,
  J3AmountField,
  J3QuickActions,
  J3AllocationSplit,
  J3CashFlow,
  J3Budget,
  J3PnLCalendar,
  // C5 components (C5 coordinator).
  J3PlatformMark,
  J3BarcodeLabel,
  J3DocumentCard,
  J3DocumentGallery,
  J3DocumentViewer,
  J3SheetViewer,
  J3FileBrowser,
  J3ImageViewer,
  J3Lightbox,
  J3RemoteFrame,
  J3TextViewer,
  // C6 components (C5/C6 coordinator).
  J3Code,
  J3DiffView,
  J3Terminal,
  J3CodeEditor,
  J3EditorSearch,
  J3LogViewer,
  J3JsonViewer,
  J3Diagnostics,
  J3SettingsPanel,
  // C4 components (C4 coordinator).
  J3MessageBubble,
  J3MessageList,
  J3ChatRow,
  J3Composer,
};

export function install(app: App, options?: J3Config): void {
  const context = (app as App & { _context?: object })._context;
  ensureBrandRenderer(context);
  registerAppGlyphs(context, glyphOf);
  installAppMarksStore(app);
  app.directive?.("j3-selectable", vJ3Selectable);
  app.directive?.("j3-scroll", vJ3Scroll);
  app.directive?.("j3-tooltip", vJ3Tooltip);
  if (options) {
    app.provide(J3_CONFIG_KEY, computed(() => resolveConfig(DEFAULT_J3_CONFIG, options)));
    app.provide(selectionKey, computed(() => options.selectable));
  }
  for (const [name, component] of Object.entries(components)) {
    app.component(name, component);
  }
}

const J3w1UI: Plugin<[options?: J3Config]> = { install };

export default J3w1UI;

declare module "vue" {
  export interface GlobalDirectives {
    vJ3Selectable: typeof vJ3Selectable;
    vJ3Scroll: typeof vJ3Scroll;
    vJ3Tooltip: typeof vJ3Tooltip;
  }
  export interface GlobalComponents {
    J3Button: typeof J3Button;
    J3Cluster: typeof J3Cluster;
    J3Grid: typeof J3Grid;
    J3Icon: typeof J3Icon;
    J3Kbd: typeof J3Kbd;
    J3Match: typeof J3Match;
    J3Provider: typeof J3Provider;
    J3ScrollArea: typeof J3ScrollArea;
    J3Stack: typeof J3Stack;
    J3Status: typeof J3Status;
    J3VirtualList: typeof J3VirtualList;
    J3Thumbnail: typeof J3Thumbnail;
    J3Tooltip: typeof J3Tooltip;
    J3Popover: typeof J3Popover;
    // C1 components (C1 coordinator).
    J3Field: typeof J3Field;
    J3Fieldset: typeof J3Fieldset;
    J3Checkbox: typeof J3Checkbox;
    J3Switch: typeof J3Switch;
    J3TextField: typeof J3TextField;
    J3Textarea: typeof J3Textarea;
    J3NumberField: typeof J3NumberField;
    J3SearchField: typeof J3SearchField;
    J3Wizard: typeof J3Wizard;
    J3RadioGroup: typeof J3RadioGroup;
    J3Segmented: typeof J3Segmented;
    J3FileInput: typeof J3FileInput;
    J3CopyButton: typeof J3CopyButton;
    J3ToggleButton: typeof J3ToggleButton;
    J3ButtonGroup: typeof J3ButtonGroup;
    J3Select: typeof J3Select;
    J3TimePicker: typeof J3TimePicker;
    J3Range: typeof J3Range;
    J3RangeSlider: typeof J3RangeSlider;
    J3Multiselect: typeof J3Multiselect;
    J3TagInput: typeof J3TagInput;
    J3InlineEdit: typeof J3InlineEdit;
    J3DatePicker: typeof J3DatePicker;
    J3MonthPicker: typeof J3MonthPicker;
    J3FollowUpPicker: typeof J3FollowUpPicker;
    J3ColorField: typeof J3ColorField;
    J3SplitButton: typeof J3SplitButton;
    J3IconButton: typeof J3IconButton;
    J3Link: typeof J3Link;
    // C2 components (C2 coordinator).
    J3Text: typeof J3Text;
    J3RelativeTime: typeof J3RelativeTime;
    J3SkipLink: typeof J3SkipLink;
    J3Breadcrumbs: typeof J3Breadcrumbs;
    J3SidebarNav: typeof J3SidebarNav;
    J3NavRail: typeof J3NavRail;
    J3Prose: typeof J3Prose;
    J3Splitter: typeof J3Splitter;
    J3Page: typeof J3Page;
    J3PageHeader: typeof J3PageHeader;
    J3CommandPalette: typeof J3CommandPalette;
    J3Tabs: typeof J3Tabs;
    J3AppBar: typeof J3AppBar;
    J3WorkspaceSwitcher: typeof J3WorkspaceSwitcher;
    J3Disclosure: typeof J3Disclosure;
    J3Tree: typeof J3Tree;
    J3Menu: typeof J3Menu;
    J3Panel: typeof J3Panel;
    J3Card: typeof J3Card;
    J3Dialog: typeof J3Dialog;
    J3Drawer: typeof J3Drawer;
    J3DockPanel: typeof J3DockPanel;
    J3ConfirmDialog: typeof J3ConfirmDialog;
    J3Pagination: typeof J3Pagination;
    J3Toolbar: typeof J3Toolbar;
    J3HoverCard: typeof J3HoverCard;
    J3ShortcutsDialog: typeof J3ShortcutsDialog;
    // C3 components (C3 coordinator).
    J3Badge: typeof J3Badge;
    J3Chip: typeof J3Chip;
    J3Avatar: typeof J3Avatar;
    J3Skeleton: typeof J3Skeleton;
    J3LoadingIndicator: typeof J3LoadingIndicator;
    J3Progress: typeof J3Progress;
    J3RouteProgress: typeof J3RouteProgress;
    J3Money: typeof J3Money;
    J3CurrencyCoin: typeof J3CurrencyCoin;
    J3EmptyState: typeof J3EmptyState;
    J3ErrorState: typeof J3ErrorState;
    J3WaitState: typeof J3WaitState;
    J3Stat: typeof J3Stat;
    J3StatList: typeof J3StatList;
    J3DescriptionList: typeof J3DescriptionList;
    J3Timeline: typeof J3Timeline;
    J3Board: typeof J3Board;
    J3Alert: typeof J3Alert;
    J3Banner: typeof J3Banner;
    J3Toast: typeof J3Toast;
    J3Chart: typeof J3Chart;
    J3List: typeof J3List;
    J3ListRow: typeof J3ListRow;
    J3ActivityRow: typeof J3ActivityRow;
    J3Sparkline: typeof J3Sparkline;
    J3StackBar: typeof J3StackBar;
    J3Gauge: typeof J3Gauge;
    J3Latency: typeof J3Latency;
    J3Heatmap: typeof J3Heatmap;
    J3Funnel: typeof J3Funnel;
    J3Gantt: typeof J3Gantt;
    J3MilestoneTrack: typeof J3MilestoneTrack;
    J3UptimeBar: typeof J3UptimeBar;
    J3Table: typeof J3Table;
    J3DataTable: typeof J3DataTable;
    J3FilterBar: typeof J3FilterBar;
    J3Graph: typeof J3Graph;
    J3AgentGraph: typeof J3AgentGraph;
    J3NodeChip: typeof J3NodeChip;
    J3FxRate: typeof J3FxRate;
    J3FxConverter: typeof J3FxConverter;
    J3TimeRange: typeof J3TimeRange;
    J3AssetRow: typeof J3AssetRow;
    J3Watchlist: typeof J3Watchlist;
    J3PriceChart: typeof J3PriceChart;
    J3Ledger: typeof J3Ledger;
    J3Reconcile: typeof J3Reconcile;
    J3BalanceHero: typeof J3BalanceHero;
    J3AmountField: typeof J3AmountField;
    J3QuickActions: typeof J3QuickActions;
    J3AllocationSplit: typeof J3AllocationSplit;
    J3CashFlow: typeof J3CashFlow;
    J3Budget: typeof J3Budget;
    J3PnLCalendar: typeof J3PnLCalendar;
    // C5 components (C5 coordinator).
    J3PlatformMark: typeof J3PlatformMark;
    J3BarcodeLabel: typeof J3BarcodeLabel;
    J3DocumentCard: typeof J3DocumentCard;
    J3DocumentGallery: typeof J3DocumentGallery;
    J3DocumentViewer: typeof J3DocumentViewer;
    J3SheetViewer: typeof J3SheetViewer;
    J3FileBrowser: typeof J3FileBrowser;
    J3ImageViewer: typeof J3ImageViewer;
    J3Lightbox: typeof J3Lightbox;
    J3RemoteFrame: typeof J3RemoteFrame;
    J3TextViewer: typeof J3TextViewer;
    // C6 components (C5/C6 coordinator).
    J3Code: typeof J3Code;
    J3DiffView: typeof J3DiffView;
    J3Terminal: typeof J3Terminal;
    J3CodeEditor: typeof J3CodeEditor;
    J3EditorSearch: typeof J3EditorSearch;
    J3LogViewer: typeof J3LogViewer;
    J3JsonViewer: typeof J3JsonViewer;
    J3Diagnostics: typeof J3Diagnostics;
    J3SettingsPanel: typeof J3SettingsPanel;
    // C4 components (C4 coordinator).
    J3MessageBubble: typeof J3MessageBubble;
    J3MessageList: typeof J3MessageList;
    J3ChatRow: typeof J3ChatRow;
    J3Composer: typeof J3Composer;
  }
}
