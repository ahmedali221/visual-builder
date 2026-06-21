import { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Search, Package2, Layers3, LayoutGrid, Plus } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import type { WidgetType, Widget } from '@/types/editor';

const matches = (name: string, query: string) => name.toLowerCase().includes(query.trim().toLowerCase());

function NoResults({ label }: { label: string }) {
  return <p className="text-center text-[11px] text-slate-500 py-6">No {label} found</p>;
}

// ─── Widget icon SVG paths ────────────────────────────────────────────────────
const WIDGET_ICON: Record<string, React.ReactNode> = {
  Column:    <><rect x="9" y="3" width="6" height="18" rx="1" /></>,
  Row:       <><rect x="3" y="9" width="18" height="6" rx="1" /></>,
  Stack:     <><rect x="2" y="4" width="20" height="16" rx="2" /><rect x="6" y="8" width="12" height="8" rx="1" /></>,
  Grid:      <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  Scroll:    <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /></>,
  Spacer:    <><path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4" /></>,
  Text:      <><path d="M4 7V4h16v3M9 20h6M12 4v16" /></>,
  Image:     <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" /></>,
  Button:    <><rect x="3" y="8" width="18" height="8" rx="4" /></>,
  Icon:      <><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></>,
  Divider:   <><path d="M3 12h18" /></>,
  Container: <><rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="4 2" /></>,
  TextField: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M7 12h4" /></>,
  Switch:    <><rect x="2" y="8" width="20" height="8" rx="4" /><circle cx="16" cy="12" r="2" /></>,
  Checkbox:  <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 12l2 2 4-4" /></>,
  Slider:    <><path d="M3 12h18" /><circle cx="14" cy="12" r="3" /></>,
  Dropdown:  <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="m8 11 4 4 4-4" /></>,
  Radio:     <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" className="fill-slate-400" /></>,
};

export const WidgetIcon = ({ type }: { type: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-slate-400">
    {WIDGET_ICON[type] ?? <rect x="3" y="3" width="18" height="18" rx="2" />}
  </svg>
);

const WIDGET_CATEGORIES = [
  { name: 'Layout', types: ['Column', 'Row', 'Stack', 'Grid', 'Scroll', 'Spacer'] },
  { name: 'Basic',  types: ['Text', 'Image', 'Button', 'Icon', 'Divider', 'Container'] },
  { name: 'Input',  types: ['TextField', 'Switch', 'Checkbox', 'Slider', 'Dropdown', 'Radio'] },
] as const;

// ─── Widgets Tab ──────────────────────────────────────────────────────────────
function PaletteItem({ type }: { type: WidgetType }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { source: 'palette', type },
  });

  return (
    <div
      ref={setNodeRef}
      data-testid={`palette-${type}`}
      {...listeners}
      {...attributes}
      className={`flex flex-col items-center justify-center gap-1 h-[58px] rounded-lg cursor-grab border border-slate-700 bg-[#172032] transition-colors hover:border-blue-500 hover:bg-slate-800 ${
        isDragging ? 'opacity-40' : ''
      }`}
    >
      <WidgetIcon type={type} />
      <span className="text-[10px] font-medium text-slate-400">{type}</span>
    </div>
  );
}

function WidgetsTab({ query }: { query: string }) {
  const filteredCategories = WIDGET_CATEGORIES
    .map(cat => ({ ...cat, types: cat.types.filter(type => matches(type, query)) }))
    .filter(cat => cat.types.length > 0);

  return (
    <div className="flex-1 overflow-y-auto px-3 pb-3">
      {filteredCategories.length === 0 && <NoResults label="widgets" />}
      {filteredCategories.map(cat => (
        <div key={cat.name} className="mb-4">
          <div className="text-[10px] font-semibold uppercase tracking-[0.06em] py-1 pb-2 text-slate-500">
            {cat.name}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {cat.types.map(type => (
              <PaletteItem key={type} type={type as WidgetType} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Modules Tab ─────────────────────────────────────────────────────────────
function ModulesTab({ query }: { query: string }) {
  const { modules, selectedModuleId, setSelectedModule, installModule, removeModule, addPageToModule, setCurrentPage, getAvailableModules } = useEditorStore();
  const availableModules = getAvailableModules();
  const filteredModules = modules.filter(mod => matches(mod.name, query));
  const filteredAvailable = availableModules.filter(am => matches(am.name, query));
  const noResults = query.trim() !== '' && filteredModules.length === 0 && filteredAvailable.length === 0;

  return (
    <div className="flex-1 overflow-y-auto px-3 pb-3">
      {noResults && <NoResults label="modules" />}

      {/* Installed */}
      {filteredModules.length > 0 && (
      <div className="mb-4">
        <div className="text-[10px] font-semibold uppercase tracking-[0.06em] py-1 pb-2 text-slate-500">Installed</div>
        {filteredModules.map(mod => (
          <div key={mod.id}>
            <button
              onClick={() => setSelectedModule(selectedModuleId === mod.id ? null : mod.id)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer mb-1.5 text-left border transition-colors hover:border-purple-400 ${
                selectedModuleId === mod.id ? 'bg-purple-600/10 border-purple-400' : 'bg-[#172032] border-slate-700'
              }`}
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0 bg-purple-100">
                <Package2 size={16} className="text-purple-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-semibold ${selectedModuleId === mod.id ? 'text-purple-200' : 'text-slate-200'}`}>{mod.name}</span>
                  <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full text-purple-400 bg-purple-600/15">{mod.pages.length} pages</span>
                </div>
                <div className="text-[10px] mt-0.5 text-slate-500">{mod.desc}</div>
              </div>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-600">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>

            {/* Expanded module pages */}
            {selectedModuleId === mod.id && (
              <div className="ml-3 mb-2 rounded-lg overflow-hidden border border-purple-600/30 bg-purple-600/[0.04]">
                {mod.pages.map(pg => (
                  <button
                    key={pg.id}
                    onClick={() => { setCurrentPage(pg.id); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-purple-600/[0.08] text-[11px] text-slate-300 bg-transparent border-0 border-b border-purple-600/15 last:border-b-0"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
                      <rect width="14" height="20" x="5" y="2" rx="2" />
                    </svg>
                    {pg.name}
                  </button>
                ))}
                <div className="flex items-center gap-1.5 px-3 py-2 border-t border-purple-600/20">
                  <button onClick={() => addPageToModule(mod.id)} className="flex items-center gap-1 text-[10px] transition-colors text-slate-500 hover:text-purple-400 bg-transparent border-0 cursor-pointer">
                    <Plus size={10} /> Add Page
                  </button>
                  <div className="flex-1" />
                  <button onClick={() => removeModule(mod.id)} className="text-[10px] transition-colors text-slate-600 hover:text-red-400 bg-transparent border-0 cursor-pointer">
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      )}

      {/* Available */}
      {filteredAvailable.length > 0 && (
        <div className="mb-4">
          <div className="text-[10px] font-semibold uppercase tracking-[0.06em] py-1 pb-2 text-slate-500">Available</div>
          {filteredAvailable.map(am => (
            <div
              key={am.name}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer mb-1.5 border border-slate-700 bg-[#172032] transition-colors hover:border-purple-400"
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-lg flex-shrink-0 border border-dashed border-purple-400 bg-purple-600/[0.08]">
                <Package2 size={16} className="text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-slate-300">{am.name}</div>
                <div className="text-[10px] mt-0.5 text-slate-500">{am.desc}</div>
              </div>
              <button
                onClick={e => { e.stopPropagation(); installModule(am.name, am.desc, am.pages); }}
                className="flex items-center justify-center w-6 h-6 rounded-md flex-shrink-0 transition-colors bg-purple-600 border-0 cursor-pointer hover:bg-purple-700"
              >
                <Plus size={12} className="text-white" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Browse Marketplace */}
      <button className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-[11px] font-medium border border-dashed border-slate-700 text-slate-500 bg-transparent cursor-pointer transition-colors hover:border-purple-400 hover:text-purple-400">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" />
          <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
        </svg>
        Browse Marketplace
      </button>
    </div>
  );
}

// ─── Layer widget row (recursive) ────────────────────────────────────────────
function LayerWidgetRow({ w, depth, basePL, pageId }: { w: Widget; depth: number; basePL: number; pageId: string }) {
  const { selectedWidgetId, setCurrentPage, setSelectedWidget } = useEditorStore();
  const isSelected = w.id === selectedWidgetId;
  const pl = basePL + depth * 14;
  const hasChildren = !!w.children?.length;

  return (
    <>
      <div
        onClick={() => {
          setCurrentPage(pageId);
          setSelectedWidget(w.id);
        }}
        style={{ paddingLeft: pl }}
        className={`flex items-center gap-1.5 py-[4px] pr-2 rounded-md cursor-pointer transition-colors ${
          isSelected ? 'bg-blue-500/10' : 'hover:bg-slate-700/20'
        }`}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={isSelected ? 'text-blue-400' : 'text-slate-500'}>
          {WIDGET_ICON[w.type] ?? <rect x="3" y="3" width="18" height="18" rx="2" />}
        </svg>
        <span className={`text-[10px] truncate flex-1 ${isSelected ? 'text-blue-300' : 'text-slate-400'}`}>{w.name}</span>
        {hasChildren && <span className="text-[9px] text-slate-600">{w.children!.length}</span>}
        {isSelected && !hasChildren && <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />}
      </div>
      {w.children?.map(child => (
        <LayerWidgetRow key={child.id} w={child} depth={depth + 1} basePL={basePL} pageId={pageId} />
      ))}
    </>
  );
}

// ─── Layers Tab ───────────────────────────────────────────────────────────────
function LayersTab({ query }: { query: string }) {
  const {
    modules, standalonePages, currentPageId, selectedModuleId,
    setCurrentPage, setSelectedModule,
    toggleModuleExpanded, togglePageExpanded,
    expandedModulesInLayers, expandedPagesInLayers,
  } = useEditorStore();

  // A module matching by name shows all its pages; otherwise only its matching pages show.
  // The "widgets under the currently open page" sublist further down is intentionally
  // left unfiltered — it's an inline detail of whatever page happens to be open, not a search target.
  const filteredStandalone = standalonePages.filter(pg => matches(pg.name, query));
  const filteredModules = modules
    .map(m => {
      const moduleNameMatches = matches(m.name, query);
      return { ...m, pages: moduleNameMatches ? m.pages : m.pages.filter(pg => matches(pg.name, query)), moduleNameMatches };
    })
    .filter(m => m.moduleNameMatches || m.pages.length > 0);
  const noResults = query.trim() !== '' && filteredStandalone.length === 0 && filteredModules.length === 0;

  return (
    <div className="flex-1 overflow-y-auto pb-3">
      {noResults && <NoResults label="layers" />}

      {/* Standalone pages */}
      {filteredStandalone.map(pg => {
        const isCurrent = pg.id === currentPageId;
        const isExpanded = !!expandedPagesInLayers[pg.id];
        return (
          <div key={pg.id}>
            <button
              onClick={() => {
                setCurrentPage(pg.id);
                togglePageExpanded(pg.id);
              }}
              className={`w-full flex items-center gap-1.5 px-2 py-[5px] rounded-md cursor-pointer mx-1 transition-colors text-left bg-transparent border-0 ${
                isCurrent ? 'bg-blue-500/[0.08]' : 'bg-transparent'
              }`}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500">
                <path d={isExpanded ? 'm6 9 6 6 6-6' : 'm9 18 6-6-6-6'} />
              </svg>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
                <rect x="5" y="2" width="14" height="20" rx="2" />
              </svg>
              <span className={`text-[11px] flex-1 truncate font-medium ${isCurrent ? 'text-slate-200' : 'text-slate-300'}`}>{pg.name}</span>
              <span className="text-[9px] text-slate-600">{pg.widgets.length}</span>
            </button>
            {isExpanded && (
              <div className="mt-0.5">
                {pg.widgets.length > 0 ? (
                  pg.widgets.map(w => (
                    <LayerWidgetRow key={w.id} w={w} depth={0} basePL={28} pageId={pg.id} />
                  ))
                ) : (
                  <div className="py-1 pr-2 text-[10px] italic text-slate-600" style={{ paddingLeft: 28 }}>
                    No components
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Module groups */}
      {filteredModules.map(m => {
        const expanded = expandedModulesInLayers[m.id];
        const isSelectedMod = selectedModuleId === m.id;
        return (
          <div key={m.id}>
            <button
              onClick={() => { toggleModuleExpanded(m.id); setSelectedModule(m.id); }}
              className={`w-full flex items-center gap-1.5 px-2 py-[5px] rounded-md cursor-pointer mx-1 transition-colors text-left bg-transparent border-0 ${
                isSelectedMod ? 'bg-purple-600/[0.12]' : 'bg-transparent'
              }`}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-400">
                <path d={expanded ? 'm6 9 6 6 6-6' : 'm9 18 6-6-6-6'} />
              </svg>
              <Package2 size={14} className="text-purple-400" />
              <span className="text-[11px] flex-1 truncate font-semibold text-purple-200">{m.name}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-full text-purple-400 bg-purple-600/15">{m.pages.length}pg</span>
            </button>

            {expanded && m.pages.map(pg => {
              const isCurrent = pg.id === currentPageId;
              const isExpanded = !!expandedPagesInLayers[pg.id];
              return (
                <div key={pg.id}>
                  <button
                    onClick={() => {
                      setCurrentPage(pg.id);
                      togglePageExpanded(pg.id);
                    }}
                    className={`w-full flex items-center gap-1.5 py-[5px] pl-8 pr-2 rounded-md cursor-pointer transition-colors text-left bg-transparent border-0 ${
                      isCurrent ? 'bg-blue-500/[0.08]' : 'bg-transparent'
                    }`}
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500">
                      <path d={isExpanded ? 'm6 9 6 6 6-6' : 'm9 18 6-6-6-6'} />
                    </svg>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={isCurrent ? 'text-blue-400' : 'text-slate-400'}>
                      <rect x="5" y="2" width="14" height="20" rx="2" />
                    </svg>
                    <span className={`text-[11px] flex-1 truncate ${isCurrent ? 'text-blue-400 font-medium' : 'text-slate-300 font-normal'}`}>{pg.name}</span>
                    <span className="text-[9px] text-slate-600">{pg.widgets.length}</span>
                  </button>
                  {isExpanded && (
                    <div>
                      {pg.widgets.length > 0 ? (
                        pg.widgets.map(w => (
                          <LayerWidgetRow key={w.id} w={w} depth={0} basePL={48} pageId={pg.id} />
                        ))
                      ) : (
                        <div className="py-1 pr-2 text-[10px] italic text-slate-600" style={{ paddingLeft: 48 }}>
                          No components
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Left Panel ──────────────────────────────────────────────────────────
export default function LeftPanel() {
  const { leftTab, setLeftTab } = useEditorStore();
  const [searchQuery, setSearchQuery] = useState('');

  const tabs = [
    { id: 'widgets' as const, label: 'Widgets', icon: <LayoutGrid size={12} /> },
    { id: 'modules' as const, label: 'Modules', icon: <Package2 size={12} /> },
    { id: 'layers'  as const, label: 'Layers',  icon: <Layers3 size={12} /> },
  ];

  return (
    <div data-testid="left-panel" className="flex flex-col w-[252px] min-w-[252px] bg-slate-800 border-r border-slate-700">
      {/* Tab header */}
      <div className="flex h-9 min-h-[36px] border-b border-slate-700">
        {tabs.map(t => {
          const isActive = leftTab === t.id;
          const isModuleTab = t.id === 'modules';
          return (
            <button
              key={t.id}
              onClick={() => { setLeftTab(t.id); setSearchQuery(''); }}
              className={`flex-1 flex items-center justify-center gap-[5px] text-[11px] font-medium cursor-pointer transition-colors bg-transparent border-0 border-b-2 hover:text-slate-200 ${
                isActive
                  ? isModuleTab ? 'text-purple-400 border-purple-600' : 'text-slate-100 border-blue-500'
                  : 'text-slate-400 border-transparent'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="px-3 py-2">
        <div className="flex items-center gap-1.5 h-7 px-2 rounded-md bg-[#172032] border border-slate-700">
          <Search size={13} className="text-slate-500" />
          <input
            data-testid="panel-search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={leftTab === 'widgets' ? 'Search widgets…' : leftTab === 'modules' ? 'Search modules…' : 'Search layers…'}
            className="flex-1 text-[11px] text-slate-200 placeholder:text-slate-500 bg-transparent border-0 outline-none"
          />
        </div>
      </div>

      {/* Panel body */}
      {leftTab === 'widgets' && <WidgetsTab query={searchQuery} />}
      {leftTab === 'modules' && <ModulesTab query={searchQuery} />}
      {leftTab === 'layers'  && <LayersTab query={searchQuery} />}
    </div>
  );
}
