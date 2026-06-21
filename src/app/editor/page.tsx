import { useEffect, useState } from 'react';
import {
  DndContext, DragOverlay, PointerSensor, closestCenter, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import TopBar from '@/components/editor/TopBar';
import LeftPanel, { WidgetIcon } from '@/components/editor/LeftPanel';
import Canvas from '@/components/editor/Canvas';
import RightPanel from '@/components/editor/RightPanel';
import BottomBar from '@/components/editor/BottomBar';
import { useEditorStore } from '@/store/editorStore';
import type { WidgetType } from '@/types/editor';

type DragData =
  | { source: 'palette'; type: WidgetType }
  | { source: 'canvas-widget' };

export default function EditorPage() {
  const {
    selectedWidgetId, setSelectedWidget, deleteWidget, addWidget, reorderWidget,
    getCurrentWidgets, undo, redo, isPreviewMode, exitPreview,
  } = useEditorStore();
  const [activeDrag, setActiveDrag] = useState<{ id: string; data: DragData } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as DragData | undefined;
    if (data) setActiveDrag({ id: String(event.active.id), data });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDrag(null);
    if (!over) return;
    const data = active.data.current as DragData | undefined;
    if (!data) return;

    if (data.source === 'palette') {
      const widgets = getCurrentWidgets();
      let index = widgets.findIndex(w => w.id === over.id);
      if (index < 0) {
        index = widgets.length; // dropped on the canvas wrapper itself (empty page, or past the last item)
      } else {
        // Decide "insert before" vs "insert after" the hovered widget using the
        // dragged item's live rect vs. the hovered widget's rect (both exposed by
        // dnd-kit) — this is what the old mouse-position math used to compute by hand.
        const draggedRect = active.rect.current.translated;
        const overRect = over.rect;
        if (draggedRect && overRect && draggedRect.top + draggedRect.height / 2 > overRect.top + overRect.height / 2) {
          index += 1;
        }
      }
      addWidget(data.type, index);
    } else if (data.source === 'canvas-widget' && over.id !== active.id) {
      const widgets = getCurrentWidgets();
      const newIndex = widgets.findIndex(w => w.id === over.id);
      if (newIndex >= 0) reorderWidget(String(active.id), newIndex);
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      const isMac = navigator.platform.toUpperCase().includes('MAC');
      const mod = isMac ? e.metaKey : e.ctrlKey;
      const isUndoShortcut = mod && e.key.toLowerCase() === 'z' && !e.shiftKey;
      const isRedoShortcut = mod && ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y');

      if (isUndoShortcut) {
        if (!inInput) {
          e.preventDefault();
          undo();
        }
        return;
      }

      if (isRedoShortcut) {
        if (!inInput) {
          e.preventDefault();
          redo();
        }
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedWidgetId) {
        if (inInput) return;
        e.preventDefault();
        deleteWidget(selectedWidgetId);
      }
      if (e.key === 'Escape') {
        if (isPreviewMode) {
          exitPreview();
          return;
        }
        setSelectedWidget(null);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [selectedWidgetId, setSelectedWidget, deleteWidget, undo, redo, isPreviewMode, exitPreview]);

  const draggedWidget = activeDrag?.data.source === 'canvas-widget'
    ? getCurrentWidgets().find(w => w.id === activeDrag.id)
    : undefined;

  return (
    <div className="flex flex-col w-screen h-screen bg-slate-900 text-slate-100 overflow-hidden">
      <TopBar />
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex flex-1 min-h-0">
          {!isPreviewMode && <LeftPanel />}
          <Canvas />
          {!isPreviewMode && <RightPanel />}
        </div>
        <DragOverlay>
          {activeDrag?.data.source === 'palette' && (
            <div className="flex flex-col items-center justify-center gap-1 w-[72px] h-[58px] rounded-lg border border-blue-500 bg-slate-800 shadow-lg">
              <WidgetIcon type={activeDrag.data.type} />
              <span className="text-[10px] font-medium text-slate-200">{activeDrag.data.type}</span>
            </div>
          )}
          {draggedWidget && (
            <span className="text-[9px] bg-blue-500 text-white px-[5px] py-px rounded-[3px] font-medium tracking-[0.02em] shadow-lg">
              {draggedWidget.type}
            </span>
          )}
        </DragOverlay>
      </DndContext>
      {!isPreviewMode && <BottomBar />}
    </div>
  );
}
