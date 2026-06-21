import { useEffect, useRef, useState } from 'react';
import { Undo2, Redo2, Cloud, Play, Download, ChevronLeft, ChevronRight, Plus, FileText, Package2, X } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';

export default function TopBar() {
  const {
    getAllPages, currentPageId, setCurrentPage, setSelectedModule, setLeftTab,
    addStandalonePage, addBlankModule, removePage,
    undo, redo, undoStack, redoStack,
    isPreviewMode, enterPreview, exitPreview,
  } = useEditorStore();
  const allPages = getAllPages();

  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const addMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showAddMenu) return;
    const onClickOutside = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) setShowAddMenu(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [showAddMenu]);

  const updateScrollState = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  };

  useEffect(() => {
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [allPages.length]);

  const scrollByAmount = (delta: number) => scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });

  const screenTabs: Array<{
    id: string;
    name: string;
    isActive: boolean;
    isModuleLabel: boolean;
    showPhoneIcon: boolean;
    moduleId?: string;
  }> = [];

  let lastModuleId: string | null = null;
  allPages.forEach(p => {
    if (p.moduleId && p.moduleId !== lastModuleId) {
      screenTabs.push({
        id: `label-${p.moduleId}`,
        name: p.moduleName ?? '',
        isActive: false,
        isModuleLabel: true,
        showPhoneIcon: false,
        moduleId: p.moduleId,
      });
      lastModuleId = p.moduleId;
    }
    screenTabs.push({
      id: p.id,
      name: p.name,
      isActive: p.id === currentPageId,
      isModuleLabel: false,
      showPhoneIcon: true,
    });
  });

  return (
    <div className="flex items-center h-12 min-h-[48px] px-3 gap-3 z-50 select-none bg-[#172032] border-b border-slate-700">
      {/* Logo */}
      <div className="flex items-center gap-2 pr-3 border-r border-slate-700">
        <div className="grid grid-cols-2 gap-0.5 w-[18px] h-[18px]">
          <div className="bg-blue-500 rounded-sm" />
          <div className="bg-blue-400 rounded-sm" />
          <div className="bg-blue-400 rounded-sm" />
          <div className="bg-blue-500 rounded-sm" />
        </div>
        <span className="text-[13px] font-semibold tracking-tight text-slate-100">Builder</span>
      </div>

      {/* Project name */}
      <div className="flex items-center gap-1.5 px-2 py-1 rounded-md cursor-text hover:bg-slate-800 transition-colors">
        <span className="text-[13px] font-medium text-slate-200">ShopFlow App</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500">
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        </svg>
      </div>

      {/* Screen Tabs */}
      <div className="flex items-stretch h-full flex-1 min-w-0 ml-2 gap-1">
        <div className="relative flex-1 min-w-0">
          {/* Left scroll fade + arrow */}
          {canScrollLeft && (
            <button
              onClick={() => scrollByAmount(-160)}
              className="absolute left-0 top-0 h-full w-7 flex items-center justify-center z-10 bg-gradient-to-r from-[#172032] via-[#172032] to-transparent border-0 text-slate-400 cursor-pointer hover:text-slate-200"
            >
              <ChevronLeft size={14} />
            </button>
          )}

          <div
            ref={scrollRef}
            onScroll={updateScrollState}
            className="flex items-stretch h-full gap-0.5 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {screenTabs.map(tab =>
            tab.isModuleLabel ? (
              <button
                key={tab.id}
                onClick={() => {
                  if (!tab.moduleId) return;
                  setSelectedModule(tab.moduleId);
                  setLeftTab('modules');
                }}
                className="flex items-center gap-1.5 my-2.5 mx-1 px-2.5 rounded-full text-[10px] font-semibold uppercase tracking-wide cursor-pointer shrink-0 whitespace-nowrap transition-colors bg-purple-600/10 border-0 text-purple-400 hover:bg-purple-600/20"
              >
                <div className="w-1.5 h-1.5 rounded-[2px] bg-purple-500" />
                {tab.name}
              </button>
            ) : (
              <button
                key={tab.id}
                onClick={() => setCurrentPage(tab.id)}
                className={`group relative flex items-center gap-1.5 pl-3 pr-1.5 my-1.5 rounded-md text-xs font-medium cursor-pointer shrink-0 whitespace-nowrap transition-colors border-0 ${
                  tab.isActive ? 'bg-slate-800 text-slate-100' : 'bg-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                {tab.showPhoneIcon && (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
                    <path d="M12 18h.01" />
                  </svg>
                )}
                <span>{tab.name}</span>
                {!isPreviewMode && (
                  <span
                    role="button"
                    aria-label={`Close ${tab.name}`}
                    onClick={e => { e.stopPropagation(); removePage(tab.id); }}
                    className={`flex items-center justify-center w-4 h-4 rounded-sm transition-opacity hover:bg-slate-700 hover:text-slate-100 ${
                      tab.isActive ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-70 hover:!opacity-100'
                    }`}
                  >
                    <X size={11} />
                  </span>
                )}
                {tab.isActive && <span className="absolute left-2.5 right-2.5 -bottom-px h-[2px] rounded-full bg-blue-500" />}
              </button>
            )
            )}
          </div>

          {/* Right scroll fade + arrow */}
          {canScrollRight && (
            <button
              onClick={() => scrollByAmount(160)}
              className="absolute right-0 top-0 h-full w-7 flex items-center justify-center z-10 bg-gradient-to-l from-[#172032] via-[#172032] to-transparent border-0 text-slate-400 cursor-pointer hover:text-slate-200"
            >
              <ChevronRight size={14} />
            </button>
          )}
        </div>

        {/* Add tab / module — kept outside the scroll strip so the dropdown isn't clipped */}
        {!isPreviewMode && <div ref={addMenuRef} className="relative my-auto shrink-0">
          <button
            data-testid="add-tab-btn"
            onClick={() => setShowAddMenu(v => !v)}
            className={`flex items-center justify-center w-7 h-7 rounded-md transition-colors border-0 cursor-pointer ${
              showAddMenu ? 'bg-slate-800 text-slate-200' : 'bg-transparent text-slate-500 hover:bg-slate-800 hover:text-slate-300'
            }`}
          >
            <Plus size={14} />
          </button>
          {showAddMenu && (
            <div className="absolute top-full right-0 mt-1 w-44 rounded-lg border border-slate-700 bg-[#172032] shadow-lg z-50 py-1">
              <button
                onClick={() => { addStandalonePage(); setShowAddMenu(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 bg-transparent border-0 cursor-pointer transition-colors hover:bg-slate-800 hover:text-slate-100"
              >
                <FileText size={13} />
                Blank Page
              </button>
              <button
                onClick={() => { addBlankModule(); setLeftTab('widgets'); setShowAddMenu(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 bg-transparent border-0 cursor-pointer transition-colors hover:bg-slate-800 hover:text-slate-100"
              >
                <Package2 size={13} />
                Add Module
              </button>
            </div>
          )}
        </div>}
      </div>

      {/* Undo / Redo */}
      <div className="flex items-center gap-0.5">
        <button
          data-testid="undo-btn"
          onClick={undo}
          disabled={undoStack.length === 0}
          className={`flex items-center justify-center w-[30px] h-7 rounded-md transition-colors bg-transparent border-0 ${
            undoStack.length > 0
              ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer'
              : 'text-slate-700 cursor-not-allowed'
          }`}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={16} />
        </button>
        <button
          data-testid="redo-btn"
          onClick={redo}
          disabled={redoStack.length === 0}
          className={`flex items-center justify-center w-[30px] h-7 rounded-md transition-colors bg-transparent border-0 ${
            redoStack.length > 0
              ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer'
              : 'text-slate-700 cursor-not-allowed'
          }`}
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 size={16} />
        </button>
      </div>

      <div className="w-px h-5 bg-slate-700" />

      {/* Saved indicator */}
      <div className="flex items-center gap-1.5 px-2 text-[11px] text-slate-500">
        <Cloud size={14} />
        <span>Saved</span>
      </div>

      {/* Preview */}
      <button
        data-testid="preview-btn"
        onClick={isPreviewMode ? exitPreview : enterPreview}
        className={`flex items-center gap-1.5 px-2.5 h-[30px] rounded-md text-[12px] font-medium transition-colors border ${
          isPreviewMode
            ? 'bg-green-600 border-green-500 text-white hover:bg-green-700'
            : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200'
        }`}
      >
        {isPreviewMode ? (
          <>
            <X size={14} />
            <span>Exit Preview</span>
          </>
        ) : (
          <>
            <Play size={14} />
            <span>Preview</span>
          </>
        )}
      </button>

      {/* Export */}
      <button className="flex items-center gap-1.5 px-3 h-[30px] rounded-md text-[12px] font-semibold text-white transition-colors bg-blue-600 border-0 hover:bg-blue-700">
        <Download size={14} />
        <span>Export</span>
      </button>
    </div>
  );
}
