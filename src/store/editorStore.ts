import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Widget, WidgetType, Module, Page } from '@/types/editor';

const PERSIST_KEY = 'visual-builder-editor-store';

const WIDGET_DEFAULTS: Record<string, { name: string; props: Record<string, unknown> }> = {
  Text:      { name: 'New Text',    props: { text: 'Hello World', fontSize: 14, fontWeight: 400, color: '#0F172A' } },
  Image:     { name: 'New Image',   props: { height: 160, borderRadius: 0, opacity: 1 } },
  Button:    { name: 'New Button',  props: { label: 'Button', bgColor: '#2563EB', textColor: '#FFFFFF', borderRadius: 8, height: 40 } },
  Container: { name: 'Container',   props: { bgColor: '#F8FAFC', borderColor: '#E2E8F0', borderRadius: 8, padding: 16, minHeight: 60 } },
  Divider:   { name: 'Divider',     props: { color: '#E2E8F0' } },
  Icon:      { name: 'Icon',        props: { size: 24, color: '#64748B' } },
  TextField: { name: 'Text Field',  props: { placeholder: 'Enter text...', label: 'Label', height: 32 } },
  Switch:    { name: 'Switch',      props: { label: 'Toggle', isOn: false } },
  Checkbox:  { name: 'Checkbox',    props: { label: 'Check me', isChecked: false } },
  Slider:    { name: 'Slider',      props: { min: 0, max: 100, value: 50 } },
  Dropdown:  { name: 'Dropdown',    props: { label: 'Select', placeholder: 'Choose...', height: 32 } },
  Spacer:    { name: 'Spacer',      props: { height: 24 } },
  Row:       { name: 'Row',    props: { gap: 8, padding: 12, bgColor: '', borderRadius: 0 } },
  Column:    { name: 'Column', props: { gap: 8, padding: 12, bgColor: '', borderRadius: 0 } },
  Stack:     { name: 'Stack',  props: { gap: 0, padding: 0,  bgColor: '', borderRadius: 0 } },
  Grid:      { name: 'Grid',   props: { gap: 8, padding: 12, columns: 2, bgColor: '', borderRadius: 0 } },
  Scroll:    { name: 'Scroll', props: { gap: 8, padding: 12, bgColor: '', borderRadius: 0 } },
  Radio:     { name: 'Radio',       props: { label: 'Option', isSelected: false } },
};

const AVAILABLE_MODULE_TEMPLATES = [
  {
    name: 'Settings', desc: 'Profile, preferences, notifications',
    pages: [
      { name: 'Profile', widgets: [
        { type: 'Image' as WidgetType,     name: 'Avatar',        props: { height: 80, borderRadius: 40, opacity: 1 } },
        { type: 'Text' as WidgetType,      name: 'Name',          props: { text: 'Alex Johnson', fontSize: 18, fontWeight: 600, color: '#0F172A' } },
        { type: 'Divider' as WidgetType,   name: 'Divider',       props: { color: '#E2E8F0' } },
        { type: 'Switch' as WidgetType,    name: 'Notifications', props: { label: 'Push Notifications', isOn: true } },
        { type: 'Switch' as WidgetType,    name: 'Dark Mode',     props: { label: 'Dark Mode', isOn: false } },
      ]},
      { name: 'Preferences', widgets: [
        { type: 'Text' as WidgetType,     name: 'Title',    props: { text: 'Preferences', fontSize: 20, fontWeight: 700, color: '#0F172A' } },
        { type: 'Dropdown' as WidgetType, name: 'Language', props: { label: 'Language', placeholder: 'English', height: 36 } },
        { type: 'Dropdown' as WidgetType, name: 'Currency', props: { label: 'Currency', placeholder: 'USD ($)', height: 36 } },
      ]},
    ],
  },
  {
    name: 'Social', desc: 'Feed, comments, user profiles',
    pages: [
      { name: 'Feed', widgets: [
        { type: 'Text' as WidgetType,      name: 'Title',      props: { text: 'Activity Feed', fontSize: 18, fontWeight: 600, color: '#0F172A' } },
        { type: 'Container' as WidgetType, name: 'Post Card',  props: { bgColor: '#F8FAFC', borderColor: '#E2E8F0', borderRadius: 12, padding: 16, minHeight: 100 } },
        { type: 'Container' as WidgetType, name: 'Post Card 2',props: { bgColor: '#F8FAFC', borderColor: '#E2E8F0', borderRadius: 12, padding: 16, minHeight: 100 } },
      ]},
      { name: 'Comments', widgets: [
        { type: 'Text' as WidgetType,      name: 'Title',         props: { text: 'Comments', fontSize: 18, fontWeight: 600, color: '#0F172A' } },
        { type: 'TextField' as WidgetType, name: 'Comment Input', props: { placeholder: 'Write a comment...', label: '', height: 36 } },
      ]},
    ],
  },
  {
    name: 'Onboarding', desc: 'Welcome, feature tour, permissions',
    pages: [
      { name: 'Welcome', widgets: [
        { type: 'Spacer' as WidgetType, name: 'Top',          props: { height: 80 } },
        { type: 'Image' as WidgetType,  name: 'Illustration', props: { height: 180, borderRadius: 0, opacity: 1 } },
        { type: 'Text' as WidgetType,   name: 'Title',        props: { text: 'Welcome to ShopFlow', fontSize: 24, fontWeight: 700, color: '#0F172A' } },
        { type: 'Text' as WidgetType,   name: 'Subtitle',     props: { text: 'Discover the best products, curated for you.', fontSize: 14, fontWeight: 400, color: '#64748B' } },
        { type: 'Button' as WidgetType, name: 'Get Started',  props: { label: 'Get Started', bgColor: '#2563EB', textColor: '#FFFFFF', borderRadius: 12, height: 48 } },
      ]},
    ],
  },
];

type HistorySnapshot = {
  modules: Module[];
  standalonePages: Page[];
  currentPageId: string;
  selectedWidgetId: string | null;
  selectedModuleId: string | null;
};

interface EditorState {
  leftTab: 'widgets' | 'modules' | 'layers';
  modules: Module[];
  standalonePages: Page[];
  currentPageId: string;
  selectedWidgetId: string | null;
  selectedModuleId: string | null;
  hoveredWidgetId: string | null;
  nextId: number;
  justDroppedId: string | null;
  expandedModulesInLayers: Record<string, boolean>;
  expandedPagesInLayers: Record<string, boolean>;
  undoStack: HistorySnapshot[];
  redoStack: HistorySnapshot[];
  isPreviewMode: boolean;
  previewSnapshot: { modules: Module[]; standalonePages: Page[] } | null;
}

interface EditorActions {
  setLeftTab: (tab: EditorState['leftTab']) => void;
  setCurrentPage: (pageId: string) => void;
  setSelectedWidget: (id: string | null) => void;
  setSelectedModule: (id: string | null) => void;
  setHoveredWidget: (id: string | null) => void;
  toggleModuleExpanded: (moduleId: string) => void;
  togglePageExpanded: (pageId: string) => void;
  /** Switch the open page while keeping the right sidebar pinned on the module (vs. setCurrentPage, which clears it). */
  selectModulePage: (moduleId: string, pageId: string) => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  enterPreview: () => void;
  exitPreview: () => void;
  updatePreviewWidgetProp: (widgetId: string, key: string, value: unknown) => void;

  // Widget actions
  addWidget: (type: WidgetType, atIndex?: number) => void;
  deleteWidget: (id: string) => void;
  updateWidgetProp: (widgetId: string, key: string, value: unknown) => void;
  updateWidgetName: (widgetId: string, name: string) => void;
  reorderWidget: (widgetId: string, newIndex: number) => void;
  addChildWidget: (parentId: string, type: WidgetType) => void;

  // Module actions
  installModule: (name: string, desc: string, pages: Array<{ name: string; widgets: Array<{ type: WidgetType; name: string; props: Record<string, unknown> }> }>) => void;
  removeModule: (moduleId: string) => void;
  addPageToModule: (moduleId: string) => void;
  addBlankModule: () => void;
  updateModuleName: (moduleId: string, name: string) => void;

  // Page (tab) actions
  addStandalonePage: () => void;
  removePage: (pageId: string) => void;
  updatePageName: (pageId: string, name: string) => void;

  // Helpers
  getCurrentWidgets: () => Widget[];
  findPageAndModule: (pageId: string) => { module: Module | null; page: Page | null };
  getAllPages: () => Array<Page & { moduleId: string | null; moduleName: string | null; isFirstInModule?: boolean }>;
  getAvailableModules: () => typeof AVAILABLE_MODULE_TEMPLATES;
}

const initialModules: Module[] = [
  {
    id: 'mod_auth', name: 'Auth', desc: 'Login, register, password recovery',
    pages: [
      { id: 'pg_login', name: 'Login', widgets: [
        { id: 'w1', type: 'Image',     name: 'Logo',           props: { height: 80, borderRadius: 0, opacity: 1 } },
        { id: 'w2', type: 'TextField', name: 'Email Input',    props: { placeholder: 'Email address', label: 'Email', height: 36 } },
        { id: 'w3', type: 'TextField', name: 'Password Input', props: { placeholder: '••••••••', label: 'Password', height: 36 } },
        { id: 'w4', type: 'Button',    name: 'Sign In',        props: { label: 'Sign In', bgColor: '#2563EB', textColor: '#FFFFFF', borderRadius: 10, height: 44 } },
        { id: 'w5', type: 'Divider',   name: 'Divider',        props: { color: '#E2E8F0' } },
        { id: 'w6', type: 'Text',      name: 'Signup Link',    props: { text: "Don't have an account? Sign up", fontSize: 13, fontWeight: 400, color: '#3B82F6' } },
      ]},
      { id: 'pg_register', name: 'Register', widgets: [
        { id: 'w10', type: 'Text',      name: 'Title',        props: { text: 'Create Account', fontSize: 22, fontWeight: 700, color: '#0F172A' } },
        { id: 'w11', type: 'TextField', name: 'Name Input',   props: { placeholder: 'Full name', label: 'Name', height: 36 } },
        { id: 'w12', type: 'TextField', name: 'Email Input',  props: { placeholder: 'Email address', label: 'Email', height: 36 } },
        { id: 'w13', type: 'TextField', name: 'Password',     props: { placeholder: 'Create password', label: 'Password', height: 36 } },
        { id: 'w14', type: 'Button',    name: 'Create Acct',  props: { label: 'Create Account', bgColor: '#2563EB', textColor: '#FFFFFF', borderRadius: 10, height: 44 } },
      ]},
      { id: 'pg_forgot', name: 'Forgot Password', widgets: [
        { id: 'w20', type: 'Text',      name: 'Title', props: { text: 'Reset Password', fontSize: 22, fontWeight: 700, color: '#0F172A' } },
        { id: 'w21', type: 'Text',      name: 'Desc',  props: { text: 'Enter your email to receive a reset link.', fontSize: 13, fontWeight: 400, color: '#64748B' } },
        { id: 'w22', type: 'TextField', name: 'Email', props: { placeholder: 'Email address', label: 'Email', height: 36 } },
        { id: 'w23', type: 'Button',    name: 'Send',  props: { label: 'Send Reset Link', bgColor: '#2563EB', textColor: '#FFFFFF', borderRadius: 10, height: 44 } },
      ]},
    ],
  },
  {
    id: 'mod_shop', name: 'E-Commerce', desc: 'Product browsing and cart',
    pages: [
      { id: 'pg_product', name: 'Product Detail', widgets: [
        { id: 'w30', type: 'Image',    name: 'Hero Image',     props: { height: 220, borderRadius: 0, opacity: 1 } },
        { id: 'w31', type: 'Text',     name: 'Price',          props: { text: '$149.00', fontSize: 22, fontWeight: 700, color: '#0F172A' } },
        { id: 'w32', type: 'Text',     name: 'Product Title',  props: { text: 'Premium Wireless Headphones', fontSize: 16, fontWeight: 600, color: '#0F172A' } },
        { id: 'w33', type: 'Text',     name: 'Description',    props: { text: 'Adaptive noise cancellation with 30-hour battery life.', fontSize: 12, fontWeight: 400, color: '#64748B' } },
        { id: 'w34', type: 'Divider',  name: 'Divider',        props: { color: '#E2E8F0' } },
        { id: 'w35', type: 'Button',   name: 'Add to Cart',    props: { label: 'Add to Cart', bgColor: '#2563EB', textColor: '#FFFFFF', borderRadius: 12, height: 44 } },
      ]},
      { id: 'pg_cart', name: 'Cart', widgets: [
        { id: 'w40', type: 'Text',      name: 'Title',     props: { text: 'Your Cart', fontSize: 20, fontWeight: 700, color: '#0F172A' } },
        { id: 'w41', type: 'Container', name: 'Cart Item', props: { bgColor: '#F8FAFC', borderColor: '#E2E8F0', borderRadius: 12, padding: 16, minHeight: 80 } },
        { id: 'w42', type: 'Divider',   name: 'Divider',   props: { color: '#E2E8F0' } },
        { id: 'w43', type: 'Button',    name: 'Checkout',  props: { label: 'Checkout — $149.00', bgColor: '#0F172A', textColor: '#FFFFFF', borderRadius: 12, height: 48 } },
      ]},
    ],
  },
];

const initialStandalonePages: Page[] = [
  { id: 'pg_splash', name: 'Splash', widgets: [
    { id: 'w50', type: 'Spacer', name: 'Top Space', props: { height: 120 } },
    { id: 'w51', type: 'Image',  name: 'App Logo',  props: { height: 100, borderRadius: 20, opacity: 1 } },
    { id: 'w52', type: 'Text',   name: 'App Name',  props: { text: 'ShopFlow', fontSize: 28, fontWeight: 700, color: '#0F172A' } },
    { id: 'w53', type: 'Text',   name: 'Tagline',   props: { text: 'Shop smarter, live better.', fontSize: 14, fontWeight: 400, color: '#94A3B8' } },
  ]},
  { id: 'pg_home', name: 'Home', widgets: [
    { id: 'w60', type: 'Text',      name: 'Greeting',     props: { text: 'Good morning, Alex', fontSize: 18, fontWeight: 600, color: '#0F172A' } },
    { id: 'w61', type: 'TextField', name: 'Search',       props: { placeholder: 'Search products...', label: '', height: 40 } },
    { id: 'w62', type: 'Container', name: 'Featured',     props: { bgColor: '#EFF6FF', borderColor: '#BFDBFE', borderRadius: 12, padding: 16, minHeight: 120 } },
    { id: 'w63', type: 'Text',      name: 'Section Title',props: { text: 'Popular Now', fontSize: 16, fontWeight: 600, color: '#0F172A' } },
    { id: 'w64', type: 'Container', name: 'Product Grid', props: { bgColor: '#F8FAFC', borderColor: '#E2E8F0', borderRadius: 8, padding: 12, minHeight: 160 } },
  ]},
];

// ─── Recursive widget tree helpers ────────────────────────────────────────────
function mutateWidgetInTree(widgets: Widget[], id: string, fn: (w: Widget) => void): boolean {
  for (const w of widgets) {
    if (w.id === id) { fn(w); return true; }
    if (w.children && mutateWidgetInTree(w.children, id, fn)) return true;
  }
  return false;
}

function removeWidgetFromTree(widgets: Widget[], id: string): boolean {
  const idx = widgets.findIndex(w => w.id === id);
  if (idx >= 0) { widgets.splice(idx, 1); return true; }
  for (const w of widgets) {
    if (w.children && removeWidgetFromTree(w.children, id)) return true;
  }
  return false;
}

export const useEditorStore = create<EditorState & EditorActions>()(
  persist(
    immer((set, get) => {
      const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

      const makeHistorySnapshot = (s: EditorState): HistorySnapshot => ({
        modules: clone(s.modules),
        standalonePages: clone(s.standalonePages),
        currentPageId: s.currentPageId,
        selectedWidgetId: s.selectedWidgetId,
        selectedModuleId: s.selectedModuleId,
      });

      const pushHistorySnapshot = () => {
        const snapshot = makeHistorySnapshot(get());
        set(draft => {
          draft.undoStack.push(snapshot);
          if (draft.undoStack.length > 50) draft.undoStack.shift();
          draft.redoStack = [];
        });
      };

      return ({
    leftTab: 'modules',
    modules: initialModules,
    standalonePages: initialStandalonePages,
    currentPageId: 'pg_login',
    selectedWidgetId: null,
    selectedModuleId: null,
    hoveredWidgetId: null,
    nextId: 100,
    justDroppedId: null,
    expandedModulesInLayers: { mod_auth: true, mod_shop: true },
    expandedPagesInLayers: { pg_login: true },
    undoStack: [],
    redoStack: [],
    isPreviewMode: false,
    previewSnapshot: null,

    setLeftTab: (tab) => set(s => { s.leftTab = tab; }),
    setCurrentPage: (pageId) => set(s => { s.currentPageId = pageId; s.selectedWidgetId = null; s.selectedModuleId = null; }),
    setSelectedWidget: (id) => set(s => { s.selectedWidgetId = id; s.selectedModuleId = null; }),
    setSelectedModule: (id) => set(s => { s.selectedModuleId = id; s.selectedWidgetId = null; }),
    setHoveredWidget: (id) => set(s => { s.hoveredWidgetId = id; }),
    toggleModuleExpanded: (moduleId) => set(s => {
      s.expandedModulesInLayers[moduleId] = !s.expandedModulesInLayers[moduleId];
    }),
    togglePageExpanded: (pageId) => set(s => {
      s.expandedPagesInLayers[pageId] = !s.expandedPagesInLayers[pageId];
    }),
    selectModulePage: (moduleId, pageId) => set(s => {
      s.currentPageId = pageId;
      s.selectedModuleId = moduleId;
      s.selectedWidgetId = null;
    }),

    pushHistory: () => {
      pushHistorySnapshot();
    },

    undo: () => set(draft => {
      const snapshot = draft.undoStack.pop();
      if (!snapshot) return;
      const current = makeHistorySnapshot(draft);
      draft.redoStack.push(current);
      draft.modules = snapshot.modules;
      draft.standalonePages = snapshot.standalonePages;
      draft.currentPageId = snapshot.currentPageId;
      draft.selectedWidgetId = snapshot.selectedWidgetId;
      draft.selectedModuleId = snapshot.selectedModuleId;
    }),

    redo: () => set(draft => {
      const snapshot = draft.redoStack.pop();
      if (!snapshot) return;
      const current = makeHistorySnapshot(draft);
      draft.undoStack.push(current);
      draft.modules = snapshot.modules;
      draft.standalonePages = snapshot.standalonePages;
      draft.currentPageId = snapshot.currentPageId;
      draft.selectedWidgetId = snapshot.selectedWidgetId;
      draft.selectedModuleId = snapshot.selectedModuleId;
    }),

    enterPreview: () => set(draft => {
      draft.previewSnapshot = {
        modules: clone(draft.modules),
        standalonePages: clone(draft.standalonePages),
      };
      draft.isPreviewMode = true;
      draft.selectedWidgetId = null;
      draft.selectedModuleId = null;
    }),

    exitPreview: () => set(draft => {
      draft.previewSnapshot = null;
      draft.isPreviewMode = false;
    }),

    updatePreviewWidgetProp: (widgetId, key, value) => set(draft => {
      if (!draft.previewSnapshot) return;
      const pageId = draft.currentPageId;
      const update = (page: Page) => {
        mutateWidgetInTree(page.widgets as Widget[], widgetId, w => { w.props[key] = value; });
      };
      for (const mod of draft.previewSnapshot.modules) {
        const pg = mod.pages.find(p => p.id === pageId);
        if (pg) { update(pg); return; }
      }
      const sp = draft.previewSnapshot.standalonePages.find(p => p.id === pageId);
      if (sp) update(sp);
    }),

    findPageAndModule: (pageId) => {
      const s = get();
      for (const mod of s.modules) {
        const pg = mod.pages.find(p => p.id === pageId);
        if (pg) return { module: mod, page: pg };
      }
      const sp = s.standalonePages.find(p => p.id === pageId);
      return { module: null, page: sp ?? null };
    },

    getCurrentWidgets: () => {
      const s = get();
      if (s.isPreviewMode && s.previewSnapshot) {
        for (const mod of s.previewSnapshot.modules) {
          const pg = mod.pages.find(p => p.id === s.currentPageId);
          if (pg) return pg.widgets;
        }
        return s.previewSnapshot.standalonePages.find(p => p.id === s.currentPageId)?.widgets ?? [];
      }
      const { page } = s.findPageAndModule(s.currentPageId);
      return page?.widgets ?? [];
    },

    getAllPages: () => {
      const s = get();
      const source = s.isPreviewMode && s.previewSnapshot
        ? { modules: s.previewSnapshot.modules, standalonePages: s.previewSnapshot.standalonePages }
        : { modules: s.modules, standalonePages: s.standalonePages };
      const pages: Array<Page & { moduleId: string | null; moduleName: string | null; isFirstInModule?: boolean }> = [];
      source.standalonePages.forEach(p => pages.push({ ...p, moduleId: null, moduleName: null }));
      source.modules.forEach(m => m.pages.forEach((p, i) => pages.push({ ...p, moduleId: m.id, moduleName: m.name, isFirstInModule: i === 0 })));
      return pages;
    },

    getAvailableModules: () => {
      const installedNames = get().modules.map(m => m.name);
      return AVAILABLE_MODULE_TEMPLATES.filter(t => !installedNames.includes(t.name));
    },

    addWidget: (type, atIndex) => {
      pushHistorySnapshot();
      const s = get();
      const id = 'w' + s.nextId;
      const d = WIDGET_DEFAULTS[type] ?? { name: type, props: {} };
      const newWidget: Widget = { id, type, name: d.name, props: { ...d.props } };
      const pageId = s.currentPageId;

      set(draft => {
        draft.nextId += 1;
        draft.justDroppedId = id;
        draft.selectedWidgetId = id;

        const updatePage = (page: Page) => {
          if (atIndex !== undefined && atIndex >= 0) {
            page.widgets.splice(atIndex, 0, newWidget);
          } else {
            page.widgets.push(newWidget);
          }
        };

        for (const mod of draft.modules) {
          const pg = mod.pages.find(p => p.id === pageId);
          if (pg) { updatePage(pg); return; }
        }
        const sp = draft.standalonePages.find(p => p.id === pageId);
        if (sp) updatePage(sp);
      });

      setTimeout(() => set(draft => { draft.justDroppedId = null; }), 700);
    },

    deleteWidget: (id) => {
      pushHistorySnapshot();
      set(draft => {
      const pageId = draft.currentPageId;
      for (const mod of draft.modules) {
        const pg = mod.pages.find(p => p.id === pageId);
        if (pg) { removeWidgetFromTree(pg.widgets as Widget[], id); draft.selectedWidgetId = null; return; }
      }
      const sp = draft.standalonePages.find(p => p.id === pageId);
      if (sp) { removeWidgetFromTree(sp.widgets as Widget[], id); draft.selectedWidgetId = null; }
      });
    },

    updateWidgetProp: (widgetId, key, value) => set(draft => {
      const pageId = draft.currentPageId;
      const update = (page: Page) => {
        mutateWidgetInTree(page.widgets as Widget[], widgetId, w => { w.props[key] = value; });
      };
      for (const mod of draft.modules) {
        const pg = mod.pages.find(p => p.id === pageId);
        if (pg) { update(pg); return; }
      }
      const sp = draft.standalonePages.find(p => p.id === pageId);
      if (sp) update(sp);
    }),

    updateWidgetName: (widgetId, name) => {
      pushHistorySnapshot();
      set(draft => {
      const pageId = draft.currentPageId;
      const update = (page: Page) => {
        mutateWidgetInTree(page.widgets as Widget[], widgetId, w => { w.name = name; });
      };
      for (const mod of draft.modules) {
        const pg = mod.pages.find(p => p.id === pageId);
        if (pg) { update(pg); return; }
      }
      const sp = draft.standalonePages.find(p => p.id === pageId);
      if (sp) update(sp);
      });
    },

    addChildWidget: (parentId, type) => {
      pushHistorySnapshot();
      set(draft => {
      const id = 'w' + draft.nextId++;
      const d = WIDGET_DEFAULTS[type] ?? { name: type, props: {} };
      const newWidget: Widget = { id, type, name: d.name, props: { ...d.props } };
      const pageId = draft.currentPageId;
      for (const mod of draft.modules) {
        const pg = mod.pages.find(p => p.id === pageId);
        if (pg) {
          mutateWidgetInTree(pg.widgets as Widget[], parentId, parent => {
            if (!parent.children) parent.children = [];
            parent.children.push(newWidget);
          });
          draft.selectedWidgetId = id;
          return;
        }
      }
      const sp = draft.standalonePages.find(p => p.id === pageId);
      if (sp) {
        mutateWidgetInTree(sp.widgets as Widget[], parentId, parent => {
          if (!parent.children) parent.children = [];
          parent.children.push(newWidget);
        });
        draft.selectedWidgetId = id;
      }
      });
    },

    reorderWidget: (widgetId, newIndex) => {
      pushHistorySnapshot();
      set(draft => {
      const pageId = draft.currentPageId;
      const reorder = (page: Page) => {
        const oldIndex = page.widgets.findIndex(w => w.id === widgetId);
        if (oldIndex < 0) return;
        const [w] = page.widgets.splice(oldIndex, 1);
        const insertAt = Math.max(0, Math.min(newIndex, page.widgets.length));
        page.widgets.splice(insertAt, 0, w);
      };
      for (const mod of draft.modules) {
        const pg = mod.pages.find(p => p.id === pageId);
        if (pg) { reorder(pg); return; }
      }
      const sp = draft.standalonePages.find(p => p.id === pageId);
      if (sp) reorder(sp);
      });
    },

    installModule: (name, desc, pages) => {
      pushHistorySnapshot();
      set(draft => {
      const moduleId = 'mod_' + draft.nextId++;
      const modulePgs: Page[] = pages.map(pg => {
        const pageId = 'pg_' + draft.nextId++;
        const widgets: Widget[] = pg.widgets.map(w => ({
          id: 'w' + draft.nextId++,
          type: w.type,
          name: w.name,
          props: { ...w.props },
        }));
        return { id: pageId, name: pg.name, widgets };
      });
      draft.modules.push({ id: moduleId, name, desc, pages: modulePgs });
      draft.currentPageId = modulePgs[0].id;
      draft.selectedModuleId = moduleId;
      draft.selectedWidgetId = null;
      draft.leftTab = 'modules';
      });
    },

    removeModule: (moduleId) => {
      pushHistorySnapshot();
      set(draft => {
      const mod = draft.modules.find(m => m.id === moduleId);
      draft.modules = draft.modules.filter(m => m.id !== moduleId);
      if (mod?.pages.some(p => p.id === draft.currentPageId)) {
        const allPages = [...draft.modules.flatMap(m => m.pages), ...draft.standalonePages];
        draft.currentPageId = allPages[0]?.id ?? '';
        draft.selectedWidgetId = null;
      }
      draft.selectedModuleId = null;
      });
    },

    addPageToModule: (moduleId) => {
      pushHistorySnapshot();
      set(draft => {
      const mod = draft.modules.find(m => m.id === moduleId);
      if (!mod) return;
      const newPage: Page = {
        id: 'pg_' + draft.nextId++,
        name: 'New Page',
        widgets: [{ id: 'w' + draft.nextId++, type: 'Text', name: 'Title', props: { text: 'New Page', fontSize: 20, fontWeight: 700, color: '#0F172A' } }],
      };
      mod.pages.push(newPage);
      draft.currentPageId = newPage.id;
      draft.expandedPagesInLayers[newPage.id] = true;
      });
    },

    addBlankModule: () => {
      pushHistorySnapshot();
      set(draft => {
      // Kept distinct from the word "Module" — the UI appends " Module" itself
      // when labeling badges (e.g. "Auth Module"), so a name like "New Module"
      // would render as "New Module Module".
      const baseName = 'Untitled';
      const existingCount = draft.modules.filter(m => m.name === baseName || /^Untitled \d+$/.test(m.name)).length;
      const name = existingCount === 0 ? baseName : `${baseName} ${existingCount + 1}`;

      const moduleId = 'mod_' + draft.nextId++;
      const pageId = 'pg_' + draft.nextId++;
      const newPage: Page = { id: pageId, name: 'New Page', widgets: [] };

      draft.modules.push({ id: moduleId, name, desc: 'Custom module', pages: [newPage] });
      draft.currentPageId = pageId;
      draft.selectedModuleId = moduleId;
      draft.selectedWidgetId = null;
      draft.expandedModulesInLayers[moduleId] = true;
      draft.expandedPagesInLayers[pageId] = true;
      });
    },

    addStandalonePage: () => {
      pushHistorySnapshot();
      set(draft => {
      const id = 'pg_' + draft.nextId++;
      const newPage: Page = { id, name: 'New Page', widgets: [] };
      draft.standalonePages.push(newPage);
      draft.currentPageId = id;
      draft.selectedWidgetId = null;
      draft.selectedModuleId = null;
      draft.expandedPagesInLayers[id] = true;
      });
    },

    removePage: (pageId) => {
      pushHistorySnapshot();
      set(draft => {
      let removed = false;
      for (const mod of draft.modules) {
        const idx = mod.pages.findIndex(p => p.id === pageId);
        if (idx >= 0) { mod.pages.splice(idx, 1); removed = true; break; }
      }
      if (!removed) {
        const idx = draft.standalonePages.findIndex(p => p.id === pageId);
        if (idx >= 0) { draft.standalonePages.splice(idx, 1); removed = true; }
      }
      if (!removed) return;
      delete draft.expandedPagesInLayers[pageId];

      if (draft.currentPageId === pageId) {
        const remaining = [...draft.standalonePages, ...draft.modules.flatMap(m => m.pages)];
        draft.currentPageId = remaining[0]?.id ?? '';
        draft.selectedWidgetId = null;
        draft.selectedModuleId = null;
      }
      });
    },

    updateModuleName: (moduleId, name) => {
      pushHistorySnapshot();
      set(draft => {
      const mod = draft.modules.find(m => m.id === moduleId);
      if (mod) mod.name = name;
      });
    },

    updatePageName: (pageId, name) => {
      pushHistorySnapshot();
      set(draft => {
      for (const mod of draft.modules) {
        const pg = mod.pages.find(p => p.id === pageId);
        if (pg) { pg.name = name; return; }
      }
      const sp = draft.standalonePages.find(p => p.id === pageId);
      if (sp) sp.name = name;
      });
    },
      });
    }),
    {
      name: PERSIST_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Transient UI state (selection, hover, in-progress drag, etc.) is intentionally
      // left out — it resets to its `create()` default on every load.
      partialize: (state) => ({
        modules: state.modules,
        standalonePages: state.standalonePages,
        currentPageId: state.currentPageId,
        leftTab: state.leftTab,
        nextId: state.nextId,
        expandedModulesInLayers: state.expandedModulesInLayers,
        expandedPagesInLayers: state.expandedPagesInLayers,
      }),
      migrate: (persistedState) => persistedState as EditorState & EditorActions,
    }
  )
);
