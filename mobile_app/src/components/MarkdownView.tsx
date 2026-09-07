import React, { useState } from 'react';
import { Copy, Check, Terminal } from 'lucide-react';

interface Props {
  content: string;
  className?: string;
  accentColor?: string;
}

export const MarkdownView: React.FC<Props> = ({ content, className = '', accentColor = '#DE7F31' }) => {
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);

  if (!content) return null;

  const handleCopyCode = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIndex(index);
    setTimeout(() => setCopiedCodeIndex(null), 1800);
  };

  const parts: React.ReactNode[] = [];
  const lines = content.split('\n');

  let currentBlockType: 'code' | 'table' | 'text' = 'text';
  let codeBuffer: string[] = [];
  let codeLang = '';
  let tableBuffer: string[] = [];

  const flushTable = (key: number) => {
    if (tableBuffer.length === 0) return null;
    const headerRow = tableBuffer[0];
    const dataRows = tableBuffer.slice(1).filter((r) => !r.match(/^\|?\s*[-:]+[-|\s:]*$/));

    const parseRow = (rowStr: string) =>
      rowStr
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim());

    const headers = parseRow(headerRow);

    const tableEl = (
      <div key={`table-${key}`} className="my-2.5 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-2xs">
        <table className="min-w-full text-xs text-left">
          <thead className="bg-zinc-100 dark:bg-zinc-800/80 font-bold text-zinc-700 dark:text-zinc-200 border-b border-zinc-200 dark:border-zinc-800">
            <tr>
              {headers.map((h, i) => (
                <th key={i} className="py-2 px-3 font-semibold whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
            {dataRows.map((dr, rIdx) => {
              const cells = parseRow(dr);
              return (
                <tr key={rIdx} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30 font-medium">
                  {cells.map((c, cIdx) => (
                    <td key={cIdx} className="py-2 px-3 text-zinc-800 dark:text-zinc-300">
                      {formatInlineText(c, accentColor)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
    tableBuffer = [];
    return tableEl;
  };

  const flushCode = (key: number) => {
    if (codeBuffer.length === 0) return null;
    const codeText = codeBuffer.join('\n');
    const isCopied = copiedCodeIndex === key;
    const lang = codeLang || 'code';

    const codeEl = (
      <div
        key={`code-${key}`}
        className="my-3 rounded-xl bg-[#0d1117] dark:bg-[#090b10] border border-zinc-800 shadow-md overflow-hidden text-left"
      >
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#161b22] border-b border-zinc-800/80">
          <div className="flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 font-mono">
              {lang}
            </span>
          </div>
          <button
            onClick={() => handleCopyCode(codeText, key)}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition"
            title="Copy code"
          >
            {isCopied ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <div className="p-3 font-mono text-[11px] leading-relaxed text-zinc-200 overflow-x-auto">
          <pre className="whitespace-pre">{codeText}</pre>
        </div>
      </div>
    );
    codeBuffer = [];
    codeLang = '';
    return codeEl;
  };

  let blockIdx = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check code fence
    if (line.trim().startsWith('```')) {
      if (currentBlockType === 'code') {
        const codeEl = flushCode(blockIdx++);
        if (codeEl) parts.push(codeEl);
        currentBlockType = 'text';
      } else {
        if (currentBlockType === 'table') {
          const tblEl = flushTable(blockIdx++);
          if (tblEl) parts.push(tblEl);
        }
        currentBlockType = 'code';
        codeLang = line.trim().slice(3).trim();
      }
      continue;
    }

    if (currentBlockType === 'code') {
      codeBuffer.push(line);
      continue;
    }

    // Check table line
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      currentBlockType = 'table';
      tableBuffer.push(line.trim());
      continue;
    } else if (currentBlockType === 'table') {
      const tblEl = flushTable(blockIdx++);
      if (tblEl) parts.push(tblEl);
      currentBlockType = 'text';
    }

    // Heading 3
    if (line.startsWith('### ')) {
      parts.push(
        <h4 key={`h3-${i}`} className="font-bold text-xs text-zinc-900 dark:text-zinc-100 mt-2.5 mb-1">
          {formatInlineText(line.slice(4), accentColor)}
        </h4>
      );
      continue;
    }

    // Heading 2
    if (line.startsWith('## ')) {
      parts.push(
        <h3 key={`h2-${i}`} className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100 mt-3 mb-1.5">
          {formatInlineText(line.slice(3), accentColor)}
        </h3>
      );
      continue;
    }

    // Heading 1
    if (line.startsWith('# ')) {
      parts.push(
        <h2 key={`h1-${i}`} className="font-black text-sm text-zinc-900 dark:text-zinc-100 mt-3.5 mb-2">
          {formatInlineText(line.slice(2), accentColor)}
        </h2>
      );
      continue;
    }

    // Bullet List Item
    const bulletMatch = line.match(/^(\s*)([-*•])\s+(.+)$/);
    if (bulletMatch) {
      parts.push(
        <div key={`bullet-${i}`} className="flex items-start gap-2 my-1 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <span className="text-zinc-400 mt-1 shrink-0 text-[10px]">•</span>
          <span className="flex-1">{formatInlineText(bulletMatch[3], accentColor)}</span>
        </div>
      );
      continue;
    }

    // Numbered List Item
    const numMatch = line.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (numMatch) {
      parts.push(
        <div key={`num-${i}`} className="flex items-start gap-2 my-1 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <span className="font-bold text-zinc-500 shrink-0 text-[11px] min-w-3.5">{numMatch[2]}.</span>
          <span className="flex-1">{formatInlineText(numMatch[3], accentColor)}</span>
        </div>
      );
      continue;
    }

    // Regular line / Paragraph
    if (line.trim() === '') {
      parts.push(<div key={`empty-${i}`} className="h-1.5" />);
    } else {
      parts.push(
        <p key={`p-${i}`} className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed my-0.5">
          {formatInlineText(line, accentColor)}
        </p>
      );
    }
  }

  if (currentBlockType === 'code') {
    const codeEl = flushCode(blockIdx++);
    if (codeEl) parts.push(codeEl);
  }
  if (currentBlockType === 'table') {
    const tblEl = flushTable(blockIdx++);
    if (tblEl) parts.push(tblEl);
  }

  return <div className={`space-y-0.5 text-left ${className}`}>{parts}</div>;
};

function formatInlineText(text: string, accentColor: string): React.ReactNode {
  if (!text) return null;

  // Split by inline code first `...`
  const codeParts = text.split(/(`[^`]+`)/g);

  return codeParts.map((segment, segIdx) => {
    if (segment.startsWith('`') && segment.endsWith('`') && segment.length > 2) {
      return (
        <code
          key={segIdx}
          className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono text-[11px] border border-zinc-200 dark:border-zinc-700"
        >
          {segment.slice(1, -1)}
        </code>
      );
    }

    // Process bold (**...** or __...__) and italic (*...* or _..._)
    const tokens: React.ReactNode[] = [];
    const pattern = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;
    const pieces = segment.split(pattern);

    pieces.forEach((piece, pIdx) => {
      if ((piece.startsWith('**') && piece.endsWith('**')) || (piece.startsWith('__') && piece.endsWith('__'))) {
        tokens.push(
          <strong key={`${segIdx}-${pIdx}`} className="font-bold text-zinc-900 dark:text-zinc-100">
            {piece.slice(2, -2)}
          </strong>
        );
      } else if ((piece.startsWith('*') && piece.endsWith('*')) || (piece.startsWith('_') && piece.endsWith('_'))) {
        tokens.push(
          <em key={`${segIdx}-${pIdx}`} className="italic text-zinc-800 dark:text-zinc-200">
            {piece.slice(1, -1)}
          </em>
        );
      } else {
        tokens.push(piece);
      }
    });

    return <React.Fragment key={segIdx}>{tokens}</React.Fragment>;
  });
}
