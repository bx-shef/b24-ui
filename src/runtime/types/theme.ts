import type { IconProp } from './icons'
import type dictionary from '../dictionary/icons'
import type { LayoutKey, SlotClass, TVConfig } from './tv'
import type * as b24ui from '#build/b24ui'
import type * as ComponentTypes from './index'

/** Augment this interface with the themes of application components. */
export interface CustomThemes {}

type AllThemes = typeof b24ui & CustomThemes

type ThemeSlotOverrides<T> = T extends { slots: infer S extends Record<string, any> }
  ? { [K in keyof S]?: SlotClass }
  : { [K in keyof T]?: T[K] extends any[] ? SlotClass : T[K] extends Record<string, any> ? ThemeSlotOverrides<T[K]> : SlotClass }

/**
 * Flat slot-class override shape: `{ button: { base: '...' }, modal: {...} }`.
 * Powers the `:b24ui` prop on `<B24Theme>`, which remains the recommended way to
 * scope class overrides without touching component prop defaults.
 */
export type ThemeUI = {
  [K in keyof AllThemes]?: ThemeSlotOverrides<(AllThemes)[K]> & (K extends LayoutKey ? { base?: SlotClass } : unknown)
}

type VariantOverrides<T extends Record<string, any>> = {
  [K in keyof T]?: K extends 'prose' ? VariantOverrides<T[K]>
    : NonNullable<TVConfig<T>[K]> extends { variants?: infer V } ? V : never
}

/** Component variant classes inherited through B24Theme. */
export type ThemeVariants = VariantOverrides<AllThemes>

/** Safe substitutions for the Air icon dictionary. */
export type ThemeIcons = Partial<Record<keyof typeof dictionary, IconProp>>

type Color = 'air-primary' | 'air-secondary' | 'air-tertiary' | 'air-primary-success' | 'air-primary-warning' | 'air-primary-alert' | 'air-primary-copilot' | 'air-secondary-accent' | 'air-secondary-accent-1' | (string & {})
type Size = 'xss' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | (string & {})

/** Air defaults shared by app configuration and the wildcard in B24Theme. */
export interface ThemeDefaultVariants {
  color?: Color
  size?: Size
}

interface ThemeGlobalDefaults {
  '*'?: ThemeDefaultVariants
}

/**
 * Strict per-component defaults shape used by `<B24Theme :props>`. Authored as
 * a flat interface with literal keys (rather than a mapped type) so editors —
 * Volar in particular — surface key completions inside template inline
 * objects (`:props="{ button: { … } }"`). Volar reliably iterates interface
 * members but not mapped-type members in this position.
 *
 * Keys mirror the theme registry exposed by `#build/ui` (see
 * `src/templates.ts`): every themable component gets one camelCase entry
 * whose value is a `Partial` of that component's `<PascalCase>Props`.
 */
export interface ThemeDefaults extends ThemeGlobalDefaults {
  accordion?: Partial<ComponentTypes.AccordionProps>
  alert?: Partial<ComponentTypes.AlertProps>
  authForm?: Partial<ComponentTypes.AuthFormProps>
  avatar?: Partial<ComponentTypes.AvatarProps>
  avatarGroup?: Partial<ComponentTypes.AvatarGroupProps>
  badge?: Partial<ComponentTypes.BadgeProps>
  banner?: Partial<ComponentTypes.BannerProps>
  blogPost?: Partial<ComponentTypes.BlogPostProps>
  blogPosts?: Partial<ComponentTypes.BlogPostsProps>
  breadcrumb?: Partial<ComponentTypes.BreadcrumbProps>
  button?: Partial<ComponentTypes.ButtonProps>
  calendar?: Partial<ComponentTypes.CalendarProps>
  card?: Partial<ComponentTypes.CardProps>
  carousel?: Partial<ComponentTypes.CarouselProps>
  changelogVersion?: Partial<ComponentTypes.ChangelogVersionProps>
  changelogVersions?: Partial<ComponentTypes.ChangelogVersionsProps>
  chart?: Partial<ComponentTypes.ChartProps>
  chatApproval?: Partial<ComponentTypes.ChatApprovalProps>
  chatAsk?: Partial<ComponentTypes.ChatAskProps>
  chatAttachment?: Partial<ComponentTypes.ChatAttachmentProps>
  chatFindBar?: Partial<ComponentTypes.ChatFindBarProps>
  chatMessage?: Partial<ComponentTypes.ChatMessageProps>
  chatMessages?: Partial<ComponentTypes.ChatMessagesProps>
  chatPalette?: Partial<ComponentTypes.ChatPaletteProps>
  chatPending?: Partial<ComponentTypes.ChatPendingProps>
  chatPrompt?: Partial<ComponentTypes.ChatPromptProps>
  chatPromptSubmit?: Partial<ComponentTypes.ChatPromptSubmitProps>
  chatReasoning?: Partial<ComponentTypes.ChatReasoningProps>
  chatShimmer?: Partial<ComponentTypes.ChatShimmerProps>
  chatTool?: Partial<ComponentTypes.ChatToolProps>
  chatTurn?: Partial<ComponentTypes.ChatTurnProps>
  checkbox?: Partial<ComponentTypes.CheckboxProps>
  checkboxGroup?: Partial<ComponentTypes.CheckboxGroupProps>
  chip?: Partial<ComponentTypes.ChipProps>
  collapsible?: Partial<ComponentTypes.CollapsibleProps>
  colorPicker?: Partial<ComponentTypes.ColorPickerProps>
  commandPalette?: Partial<ComponentTypes.CommandPaletteProps>
  container?: Partial<ComponentTypes.ContainerProps>
  contentNavigation?: Partial<ComponentTypes.ContentNavigationProps>
  contentSearch?: Partial<ComponentTypes.ContentSearchProps>
  contentSearchButton?: Partial<ComponentTypes.ContentSearchButtonProps>
  contentSurround?: Partial<ComponentTypes.ContentSurroundProps>
  contentToc?: Partial<ComponentTypes.ContentTocProps>
  contextMenu?: Partial<ComponentTypes.ContextMenuProps>
  copyBlock?: Partial<ComponentTypes.CopyBlockProps>
  copyButton?: Partial<ComponentTypes.CopyButtonProps>
  dashboardGroup?: Partial<ComponentTypes.DashboardGroupProps>
  dashboardNavbar?: Partial<ComponentTypes.DashboardNavbarProps>
  dashboardPanel?: Partial<ComponentTypes.DashboardPanelProps>
  dashboardResizeHandle?: Partial<ComponentTypes.DashboardResizeHandleProps>
  dashboardSearch?: Partial<ComponentTypes.DashboardSearchProps>
  dashboardSearchButton?: Partial<ComponentTypes.DashboardSearchButtonProps>
  dashboardSidebar?: Partial<ComponentTypes.DashboardSidebarProps>
  dashboardSidebarCollapse?: Partial<ComponentTypes.DashboardSidebarCollapseProps>
  dashboardSidebarToggle?: Partial<ComponentTypes.DashboardSidebarToggleProps>
  dashboardToolbar?: Partial<ComponentTypes.DashboardToolbarProps>
  datasetSelector?: Partial<ComponentTypes.DatasetSelectorProps>
  dateTimePicker?: Partial<ComponentTypes.DateTimePickerProps>
  drawer?: Partial<ComponentTypes.DrawerProps>
  dropdownMenu?: Partial<ComponentTypes.DropdownMenuProps>
  editor?: Partial<ComponentTypes.EditorProps>
  editorDragHandle?: Partial<ComponentTypes.EditorDragHandleProps>
  editorEmojiMenu?: Pick<ComponentTypes.EditorEmojiMenuProps, 'size'>
  editorMentionMenu?: Pick<ComponentTypes.EditorMentionMenuProps, 'size'>
  editorSuggestionMenu?: Pick<ComponentTypes.EditorSuggestionMenuProps, 'size'>
  editorToolbar?: Partial<ComponentTypes.EditorToolbarProps>
  empty?: Partial<ComponentTypes.EmptyProps>
  entitySelector?: Partial<ComponentTypes.EntitySelectorProps>
  error?: Partial<ComponentTypes.ErrorProps>
  fieldCatalogDialog?: Partial<ComponentTypes.FieldCatalogDialogProps>
  fieldGroup?: Partial<ComponentTypes.FieldGroupProps>
  fileUpload?: Partial<ComponentTypes.FileUploadProps>
  filterField?: Partial<ComponentTypes.FilterFieldProps>
  filterPanel?: Partial<ComponentTypes.FilterPanelProps>
  filterTrigger?: Partial<ComponentTypes.FilterTriggerProps>
  footer?: Partial<ComponentTypes.FooterProps>
  footerColumns?: Partial<ComponentTypes.FooterColumnsProps>
  // TODO: `FormProps` carries three generics for state, schema, and fields —
  // none of which are themable defaults. Loosened to `any` so this entry stays
  // assignable from any concrete `Form` instance.
  form?: Partial<ComponentTypes.FormProps<any, any, any>>
  formField?: Partial<ComponentTypes.FormFieldProps>
  header?: Partial<ComponentTypes.HeaderProps>
  input?: Partial<ComponentTypes.InputProps>
  inputDate?: Partial<ComponentTypes.InputDateProps>
  inputMenu?: Partial<ComponentTypes.InputMenuProps>
  inputNumber?: Partial<ComponentTypes.InputNumberProps>
  inputRating?: Partial<ComponentTypes.InputRatingProps>
  inputTags?: Partial<ComponentTypes.InputTagsProps>
  inputTime?: Partial<ComponentTypes.InputTimeProps>
  kbd?: Partial<ComponentTypes.KbdProps>
  listbox?: Partial<ComponentTypes.ListboxProps>
  main?: Partial<ComponentTypes.MainProps>
  marquee?: Partial<ComponentTypes.MarqueeProps>
  modal?: Partial<ComponentTypes.ModalProps>
  navigationMenu?: Partial<ComponentTypes.NavigationMenuProps>
  page?: Partial<ComponentTypes.PageProps>
  pageAnchors?: Partial<ComponentTypes.PageAnchorsProps>
  pageAside?: Partial<ComponentTypes.PageAsideProps>
  pageBody?: Partial<ComponentTypes.PageBodyProps>
  pageCTA?: Partial<ComponentTypes.PageCTAProps>
  pageCard?: Partial<ComponentTypes.PageCardProps>
  pageCardGroup?: Partial<ComponentTypes.PageCardGroupProps>
  pageColumns?: Partial<ComponentTypes.PageColumnsProps>
  pageFeature?: Partial<ComponentTypes.PageFeatureProps>
  pageGrid?: Partial<ComponentTypes.PageGridProps>
  pageHeader?: Partial<ComponentTypes.PageHeaderProps>
  pageHero?: Partial<ComponentTypes.PageHeroProps>
  pageLinks?: Partial<ComponentTypes.PageLinksProps>
  pageList?: Partial<ComponentTypes.PageListProps>
  pageLogos?: Partial<ComponentTypes.PageLogosProps>
  pageSection?: Partial<ComponentTypes.PageSectionProps>
  pagination?: Partial<ComponentTypes.PaginationProps>
  pinInput?: Partial<ComponentTypes.PinInputProps>
  popover?: Partial<ComponentTypes.PopoverProps>
  presetList?: Partial<ComponentTypes.PresetListProps>
  pricingPlan?: Partial<ComponentTypes.PricingPlanProps>
  pricingPlans?: Partial<ComponentTypes.PricingPlansProps>
  pricingTable?: Partial<ComponentTypes.PricingTableProps>
  barList?: Partial<ComponentTypes.BarListProps>
  progress?: Partial<ComponentTypes.ProgressProps>
  progressGroup?: Partial<ComponentTypes.ProgressGroupProps>
  promoModal?: Partial<ComponentTypes.PromoModalProps>
  /**
   * Prose components that expose overridable props, under a `prose` namespace
   * (mirrors `app.config.b24ui.prose` and `useComponentProps('prose.<tag>', …)`).
   * Set prop defaults per element to scope behavior for a subtree, e.g.
   * `{ prose: { h2: { anchor: true }, pre: { copy: false } } }`. Class-only
   * elements (`p`, `li`, `table`, `em`, …) are omitted — restyle them via `:b24ui`.
   */
  prose?: {
    a?: Partial<ComponentTypes.ProseAProps>
    accordion?: Partial<ComponentTypes.ProseAccordionProps>
    callout?: Partial<ComponentTypes.ProseCalloutProps>
    card?: Partial<ComponentTypes.ProseCardProps>
    code?: Partial<ComponentTypes.ProseCodeProps>
    codeCollapse?: Partial<ComponentTypes.ProseCodeCollapseProps>
    codeGroup?: Partial<ComponentTypes.ProseCodeGroupProps>
    codeTree?: Partial<ComponentTypes.ProseCodeTreeProps>
    collapsible?: Partial<ComponentTypes.ProseCollapsibleProps>
    field?: Partial<ComponentTypes.ProseFieldProps>
    fieldGroup?: Partial<ComponentTypes.ProseFieldGroupProps>
    h1?: Partial<ComponentTypes.ProseH1Props>
    h2?: Partial<ComponentTypes.ProseH2Props>
    h3?: Partial<ComponentTypes.ProseH3Props>
    h4?: Partial<ComponentTypes.ProseH4Props>
    icon?: Partial<ComponentTypes.ProseIconProps>
    img?: Partial<ComponentTypes.ProseImgProps>
    pre?: Partial<ComponentTypes.ProsePreProps>
    prompt?: Partial<ComponentTypes.ProsePromptProps>
    steps?: Partial<ComponentTypes.ProseStepsProps>
    tabs?: Partial<ComponentTypes.ProseTabsProps>
    td?: Partial<ComponentTypes.ProseTdProps>
    th?: Partial<ComponentTypes.ProseThProps>
  }
  radioGroup?: Partial<ComponentTypes.RadioGroupProps>
  range?: Partial<ComponentTypes.RangeProps> // this is slider
  scrollArea?: Partial<ComponentTypes.ScrollAreaProps>
  select?: Partial<ComponentTypes.SelectProps>
  selectMenu?: Partial<ComponentTypes.SelectMenuProps>
  separator?: Partial<ComponentTypes.SeparatorProps>
  sidebar?: Partial<ComponentTypes.SidebarProps>
  skeleton?: Partial<ComponentTypes.SkeletonProps>
  slideover?: Partial<ComponentTypes.SlideoverProps>
  // slider?: Partial<ComponentTypes.SliderProps> - move to range
  splitter?: Partial<ComponentTypes.SplitterProps>
  stat?: Partial<ComponentTypes.StatProps>
  stepper?: Partial<ComponentTypes.StepperProps>
  switch?: Partial<ComponentTypes.SwitchProps>
  table?: Partial<ComponentTypes.TableProps>
  tabs?: Partial<ComponentTypes.TabsProps>
  textarea?: Partial<ComponentTypes.TextareaProps>
  timeline?: Partial<ComponentTypes.TimelineProps>
  toast?: Partial<ComponentTypes.ToastProps>
  toaster?: Partial<ComponentTypes.ToasterProps>
  toggle?: Partial<ComponentTypes.ToggleProps>
  toggleGroup?: Partial<ComponentTypes.ToggleGroupProps>
  tooltip?: Partial<ComponentTypes.TooltipProps>
  tree?: Partial<ComponentTypes.TreeProps>
  user?: Partial<ComponentTypes.UserProps>
  // custom ////
  advice?: Partial<ComponentTypes.AdviceProps>
  countdown?: Partial<ComponentTypes.CountdownProps>
  descriptionList?: Partial<ComponentTypes.DescriptionListProps>
  // modalDialogClose?: Partial<ComponentTypes.ModalDialogCloseProps>
  tableWrapper?: Partial<ComponentTypes.TableWrapperProps>
  // @deprecated
  navbar?: Partial<ComponentTypes.NavbarProps>
  navbarDivider?: Partial<ComponentTypes.NavbarDividerProps>
  navbarSection?: Partial<ComponentTypes.NavbarSectionProps>
  navbarSpacer?: Partial<ComponentTypes.NavbarSpacerProps>
  sidebarBody?: Partial<ComponentTypes.SidebarBodyProps>
  sidebarFooter?: Partial<ComponentTypes.SidebarFooterProps>
  sidebarHeader?: Partial<ComponentTypes.SidebarHeaderProps>
  sidebarHeading?: Partial<ComponentTypes.SidebarHeadingProps>
  sidebarLayout?: Partial<ComponentTypes.SidebarLayoutProps>
  sidebarSection?: Partial<ComponentTypes.SidebarSectionProps>
  sidebarSpacer?: Partial<ComponentTypes.SidebarSpacerProps>
}

/**
 * Loose internal shape stored on the injected `ThemeContext`. Allows the
 * `prose` namespace (lifted by `normalizeUi`) and any unknown keys to flow
 * through without polluting the user-facing `ThemeDefaults` type.
 */
export type ThemeContextDefaults = ThemeDefaults & {
  [name: string]: Record<string, any> | undefined
}
