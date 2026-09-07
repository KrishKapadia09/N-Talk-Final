import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Send,
  Sparkles,
  FileText,
  Copy,
  Check,
  ChevronDown,
  RefreshCw,
  ExternalLink,
  BookOpen,
  Layers,
  Search,
} from 'lucide-react';
import { DocumentItem, AccentColorKey, ACCENT_COLORS } from '../types';
import { MarkdownView } from './MarkdownView';

interface QAMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: {
    docName: string;
    page: number;
    score: string;
    snippet: string;
  }[];
}

interface Props {
  documents: DocumentItem[];
  initialDocScope?: string; // 'all' or doc ID
  onBack: () => void;
  accentColor?: AccentColorKey;
}

export const DocumentQAScreen: React.FC<Props> = ({
  documents,
  initialDocScope = 'all',
  onBack,
  accentColor = 'default',
}) => {
  const [selectedScope, setSelectedScope] = useState<string>(initialDocScope);
  const [showScopeDropdown, setShowScopeDropdown] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewSource, setPreviewSource] = useState<{
    docName: string;
    page: number;
    snippet: string;
  } | null>(null);

  const activeAccent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.default;
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<QAMessage[]>([
    {
      id: 'qa-1',
      sender: 'assistant',
      content: `I'm ready to search your indexed enterprise documents using semantic pgvector embeddings.\n\nYou can ask questions about procurement clauses, SLA milestones, health audits, or operational guidelines.`,
      timestamp: '09:41 AM',
    },
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSearching]);

  const selectedDocObj = documents.find((d) => d.id === selectedScope);
  const scopeLabel = selectedScope === 'all' ? 'All Enterprise Documents' : selectedDocObj?.name || 'Selected Document';

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSend = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text) return;

    const userMsg: QAMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsSearching(true);

    setTimeout(() => {
      let answer = `Based on the latest indexed clauses in **${selectedDocObj ? selectedDocObj.name : 'Procurement & Audit Documentation'}**:\n\n• **Phase 1 Delivery Milestone**: Complete rollout across all regional centers is mandated within **45 calendar days** from issuance of work order.\n• **Delay Penalty**: Liquidated damages are assessed at **0.5% per completed week** of delay, with an aggregate cap of **10%** of total contract value.\n• **Support Warranty**: Mandatory **36 months comprehensive onsite support** including biometric reader hardware replacements.`;

      let sources = [
        {
          docName: selectedDocObj?.name || 'Tender_RFP_277670_TechSpec.pdf',
          page: 14,
          score: '96.8% match',
          snippet: 'Clause 8.4: Phase 1 hardware installation and field verification must complete within forty-five (45) calendar days from agreement signing.',
        },
        {
          docName: 'Procurement_SOP_Standard_v4.pdf',
          page: 22,
          score: '91.2% match',
          snippet: 'Section 4.1: Liquidated damages shall be calculated at half percent (0.5%) per completed week of delayed handover up to 10% maximum.',
        },
      ];

      if (text.toLowerCase().includes('audit') || text.toLowerCase().includes('phc') || text.toLowerCase().includes('beneficiary')) {
        answer = `According to the **PHC Beneficiary Audit Reports**:\n\n• **Total Registered**: 35,780 beneficiaries\n• **Verified & Approved**: 24,500 (68.5%)\n• **In Review**: 7,200 (20.1%)\n• **Pending Biometric Camp**: 2,900 (8.1%)\n• **Flagged for Audit**: 1,180 (3.3%)\n\nAudit turnaround time has improved from 4.2 days down to **1.8 days**.`;
        sources = [
          {
            docName: 'Dumra_PHC_Audit_Report_2025.docx',
            page: 3,
            score: '98.1% match',
            snippet: 'Verification summary: 24,500 beneficiaries successfully matched with biometric state registry records.',
          },
        ];
      }

      const assistantMsg: QAMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        content: answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsSearching(false);
    }, 700);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-left bg-[#F8F7F4] dark:bg-[#0C0C0E] transition-colors duration-200">
      {/* Header with Scope Switcher */}
      <div className="px-3.5 py-2.5 border-b border-[#E6E2D8] dark:border-[#33333D] bg-white/95 dark:bg-[#16161A]/95 backdrop-blur-md flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 -ml-1 rounded-xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            title="Back to Documents"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <h3 className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <span>Ask Documents</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                RAG Engine
              </span>
            </h3>
            {/* Scope dropdown button */}
            <button
              onClick={() => setShowScopeDropdown(!showScopeDropdown)}
              className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium truncate mt-0.5"
            >
              <span>Scope: <strong className="text-zinc-800 dark:text-zinc-200">{scopeLabel}</strong></span>
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Scope Selector Dropdown Sheet / Modal */}
      {showScopeDropdown && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end justify-center"
          onClick={() => setShowScopeDropdown(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-t-3xl border-t border-[#E6E2D8] dark:border-[#33333D] p-5 space-y-3 animate-slide-up shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-2" />
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
                Select Document Scope
              </h4>
              <button
                onClick={() => setShowScopeDropdown(false)}
                className="text-xs font-bold"
                style={{ color: activeAccent.color }}
              >
                Done
              </button>
            </div>

            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
              <button
                onClick={() => {
                  setSelectedScope('all');
                  setShowScopeDropdown(false);
                }}
                className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                  selectedScope === 'all'
                    ? 'border-transparent font-bold text-white shadow-xs'
                    : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
                }`}
                style={{
                  backgroundColor: selectedScope === 'all' ? activeAccent.color : undefined,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4" />
                  <div>
                    <div className="text-xs font-bold">All Enterprise Documents</div>
                    <div className={`text-[10px] ${selectedScope === 'all' ? 'text-white/80' : 'text-zinc-400'}`}>
                      Search across all {documents.length} indexed files
                    </div>
                  </div>
                </div>
                {selectedScope === 'all' && <Check className="w-4 h-4" />}
              </button>

              {documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => {
                    setSelectedScope(doc.id);
                    setShowScopeDropdown(false);
                  }}
                  className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                    selectedScope === doc.id
                      ? 'border-transparent font-bold text-white shadow-xs'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
                  }`}
                  style={{
                    backgroundColor: selectedScope === doc.id ? activeAccent.color : undefined,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 shrink-0" />
                    <div className="truncate">
                      <div className="text-xs font-bold truncate">{doc.name}</div>
                      <div className={`text-[10px] ${selectedScope === doc.id ? 'text-white/80' : 'text-zinc-400'}`}>
                        {doc.size} • {doc.chunksCount || 24} chunks
                      </div>
                    </div>
                  </div>
                  {selectedScope === doc.id && <Check className="w-4 h-4 shrink-0 ml-2" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {messages.map((msg) => {
          if (msg.sender === 'user') {
            return (
              <div key={msg.id} className="flex justify-end animate-fade-in">
                <div
                  className="max-w-[85%] rounded-2xl rounded-tr-xs text-white px-3.5 py-2.5 shadow-sm"
                  style={{
                    background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
                  }}
                >
                  <div className="text-xs font-semibold leading-relaxed">{msg.content}</div>
                  <div className="text-[9px] opacity-75 text-right mt-1 font-medium">{msg.timestamp}</div>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex flex-col gap-2 animate-fade-in text-left">
              {/* Natural AI Header */}
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                <Sparkles className="w-3.5 h-3.5" style={{ color: activeAccent.color }} />
                <span>n-Talk Knowledge Assistant</span>
              </div>

              {/* Natural Markdown Content */}
              <div className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed pl-1">
                <MarkdownView content={msg.content} accentColor={activeAccent.color} />
              </div>

              {/* Citations Card if present */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-2 p-3 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-xs space-y-2">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    <span>Document Citations & Sources ({msg.sources.length})</span>
                  </div>

                  <div className="space-y-1.5">
                    {msg.sources.map((src, sIdx) => (
                      <div
                        key={sIdx}
                        onClick={() => setPreviewSource(src)}
                        className="p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between hover:border-zinc-400 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-3.5 h-3.5 shrink-0" style={{ color: activeAccent.color }} />
                          <div className="truncate">
                            <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200 truncate block">
                              {src.docName}
                            </span>
                            <span className="text-[9.5px] text-zinc-400">Page {src.page}</span>
                          </div>
                        </div>

                        <span
                          className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ml-2"
                          style={{
                            backgroundColor: activeAccent.lightContainer,
                            color: activeAccent.color,
                          }}
                        >
                          {src.score}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action bar */}
              <div className="flex items-center justify-between text-[10px] text-zinc-400 pl-1">
                <span>{msg.timestamp}</span>
                <button
                  onClick={() => handleCopy(msg.id, msg.content)}
                  className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition flex items-center gap-1"
                >
                  {copiedId === msg.id ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>Copy</span>
                </button>
              </div>
            </div>
          );
        })}

        {isSearching && (
          <div className="flex items-center gap-2 p-3 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] animate-pulse text-left">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ color: activeAccent.color }} />
            <span className="text-xs text-zinc-500 font-bold">
              Executing vector distance search across document knowledge base...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Question Input */}
      <div className="p-2.5 border-t border-[#E6E2D8] dark:border-[#33333D] bg-white dark:bg-[#16161A] shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-900 p-1.5 pl-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 transition-all shadow-xs"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Ask about ${selectedScope === 'all' ? 'all documents' : selectedDocObj?.name}...`}
            className="flex-1 bg-transparent text-xs font-medium focus:outline-none placeholder:text-zinc-400 text-zinc-900 dark:text-zinc-100"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isSearching}
            style={{
              background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
            }}
            className="w-8 h-8 rounded-xl text-white flex items-center justify-center disabled:opacity-40 transition-all shadow-xs shrink-0"
            title="Search & Ask"
          >
            {isSearching ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
          </button>
        </form>
      </div>

      {/* Source Citation Modal */}
      {previewSource && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewSource(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-3xl border border-[#E6E2D8] dark:border-[#33333D] p-5 text-left shadow-2xl animate-scale-in space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" style={{ color: activeAccent.color }} />
                <h4 className="text-xs font-black text-zinc-900 dark:text-zinc-100 truncate">
                  {previewSource.docName}
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                Page {previewSource.page}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 leading-relaxed italic">
              "{previewSource.snippet}"
            </div>

            <button
              onClick={() => setPreviewSource(null)}
              style={{
                backgroundColor: activeAccent.color,
              }}
              className="w-full py-2.5 rounded-xl text-white text-xs font-bold shadow-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
