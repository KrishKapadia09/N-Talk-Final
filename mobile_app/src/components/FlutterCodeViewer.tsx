import React, { useState } from 'react';
import { FLUTTER_CODEBASE, FlutterFile } from '../flutterCodebase';
import { FileCode, Copy, Check, FolderTree, Info, Download } from 'lucide-react';

export const FlutterCodeViewer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<FlutterFile>(FLUTTER_CODEBASE[0]);
  const [copied, setCopied] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredFiles = filterCategory === 'all'
    ? FLUTTER_CODEBASE
    : FLUTTER_CODEBASE.filter((f) => f.category === filterCategory);

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden bg-white dark:bg-[#121214] rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm text-left">
      {/* File Tree Sidebar */}
      <div className="w-full md:w-80 border-r border-zinc-200 dark:border-zinc-800 flex flex-col h-1/3 md:h-full bg-zinc-50/50 dark:bg-zinc-950/40">
        <div className="p-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-amber-500" />
            <span className="font-extrabold text-xs tracking-tight text-zinc-900 dark:text-zinc-100">
              Flutter Architecture Files
            </span>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600">
            {FLUTTER_CODEBASE.length} files
          </span>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1 p-2 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800/60 no-scrollbar">
          {['all', 'security', 'network', 'auth', 'chat', 'sql', 'platform', 'core', 'theme', 'config'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-all shrink-0 ${
                filterCategory === cat
                  ? 'bg-amber-500 text-white'
                  : 'text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* File List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredFiles.map((file) => {
            const isSelected = selectedFile.path === file.path;
            return (
              <button
                key={file.path}
                onClick={() => setSelectedFile(file)}
                className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-start gap-2.5 ${
                  isSelected
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 font-bold'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
                }`}
              >
                <FileCode className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-amber-500' : 'text-zinc-400'}`} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono">{file.path}</div>
                  <div className="text-[10px] text-zinc-400 font-normal truncate mt-0.5">
                    {file.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* File Content Preview */}
      <div className="flex-1 flex flex-col h-2/3 md:h-full bg-zinc-950 text-zinc-100 overflow-hidden">
        {/* File Header Bar */}
        <div className="h-12 px-4 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs text-amber-400 font-bold truncate">
              {selectedFile.path}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 uppercase font-bold tracking-wider">
              {selectedFile.category}
            </span>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy File</span>
              </>
            )}
          </button>
        </div>

        {/* Code Body */}
        <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-zinc-300">
          <pre className="whitespace-pre">
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
