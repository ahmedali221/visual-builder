import { Variable, Code2, History, CheckCircle2 } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';

export default function BottomBar() {
  const { modules } = useEditorStore();

  return (
    <div className="flex items-center h-8 min-h-[32px] px-3 gap-4 select-none bg-[#172032] border-t border-slate-700">
      <button className="flex items-center gap-1.5 text-[10px] font-medium py-0.5 px-2 rounded transition-colors bg-transparent border-0 text-slate-500 cursor-pointer hover:text-slate-400 hover:bg-slate-800">
        <Variable size={12} />
        Variables
        <span className="px-1.5 py-0 rounded-full text-[9px] bg-[#2A3547] text-slate-400">3</span>
      </button>

      <button className="flex items-center gap-1.5 text-[10px] font-medium py-0.5 px-2 rounded transition-colors bg-transparent border-0 text-slate-500 cursor-pointer hover:text-slate-400 hover:bg-slate-800">
        <Code2 size={12} />
        Expressions
      </button>

      <button className="flex items-center gap-1.5 text-[10px] font-medium py-0.5 px-2 rounded transition-colors bg-transparent border-0 text-slate-500 cursor-pointer hover:text-slate-400 hover:bg-slate-800">
        <History size={12} />
        History
      </button>

      <div className="flex-1" />

      <div className="flex items-center gap-1 text-[10px] text-green-500">
        <CheckCircle2 size={12} />
        0 errors
      </div>

      <div className="flex items-center gap-2.5 text-[10px] text-slate-500">
        {modules.map(m => (
          <div key={m.id} className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-[2px] bg-purple-600" />
            <span>{m.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
