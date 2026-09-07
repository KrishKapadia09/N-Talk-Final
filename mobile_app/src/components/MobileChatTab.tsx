import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Paperclip,
  Mic,
  X,
  FileSpreadsheet,
  FileText,
  History,
  Plus,
  Search,
  Pin,
  Edit2,
  Trash2,
  MoreVertical,
  ChevronRight,
  MessageSquare,
  ArrowDown,
  Square,
} from 'lucide-react';
import { AccentColorKey, ACCENT_COLORS, ChatSession, ChatMessage } from '../types';
import { MarkdownView } from './MarkdownView';

interface Props {
  accentColor?: AccentColorKey;
}

const INITIAL_SESSIONS: ChatSession[] = [
  {
    id: 'session-1',
    title: 'Monthly Sales Revenue Analysis',
    createdAt: 'Today, 10:42 AM',
    updatedAt: '10:42 AM',
    dateGroup: 'Today',
    isPinned: true,
    lastMessageSnippet: 'Based on your request, here is the enterprise revenue breakdown across primary districts...',
    messages: [
      {
        id: 'msg-1',
        sender: 'user',
        content: 'Show monthly sales revenue breakdown by district',
        timestamp: '10:41 AM',
      },
      {
        id: 'msg-2',
        sender: 'assistant',
        content: `Based on your request, here is the enterprise revenue breakdown across primary districts:\n\n### Revenue Highlights\n\n• **Ahmedabad**: Leads total sales at **₹84.5 Lakhs** (1,420 orders, +18.2% MoM)\n• **Surat**: Second largest volume at **₹68.2 Lakhs** (1,180 orders)\n• **Vadodara**: Sustained performance at **₹52.8 Lakhs** (940 orders)\n• **Rajkot & Gandhinagar**: Contributed **₹41.3 Lakhs** and **₹36.9 Lakhs** respectively\n\nOverall quarterly revenue increased by **14.8%** quarter-over-quarter.`,
        timestamp: '10:42 AM',
      },
    ],
  },
  {
    id: 'session-2',
    title: 'Procurement Tender SLA Review',
    createdAt: 'Today, 09:15 AM',
    updatedAt: '09:15 AM',
    dateGroup: 'Today',
    isPinned: true,
    lastMessageSnippet: 'According to Tender RFP 277670 Technical Specifications: Complete rollout required in 45 days...',
    messages: [
      {
        id: 'msg-201',
        sender: 'user',
        content: 'What are the delivery penalties for Tender RFP 277670?',
        timestamp: '09:14 AM',
      },
      {
        id: 'msg-202',
        sender: 'assistant',
        content: `According to **Tender RFP 277670 Technical Specifications**:\n\n• **Phase 1 Delivery Milestone**: Complete rollout across all regional centers is required within **45 calendar days** from work order date.\n• **Penalty Clause**: Liquidated damages of **0.5% per week** of delay, capped at a maximum of **10%**.\n• **Warranty & Support**: 36 months comprehensive onsite support with biometric reader maintenance included.`,
        timestamp: '09:15 AM',
      },
    ],
  },
  {
    id: 'session-3',
    title: 'PHC Beneficiary Verification Status',
    createdAt: 'Yesterday, 04:30 PM',
    updatedAt: 'Yesterday',
    dateGroup: 'Yesterday',
    isPinned: false,
    lastMessageSnippet: 'Total registered beneficiaries: 35,780. Verified & approved: 24,500 (68.5%)...',
    messages: [
      {
        id: 'msg-301',
        sender: 'user',
        content: 'Summarize PHC verification statistics',
        timestamp: 'Yesterday',
      },
      {
        id: 'msg-302',
        sender: 'assistant',
        content: `Here is the current **PHC Beneficiary Verification Status**:\n\n| Status Category | Count | Percentage |\n| :--- | :--- | :--- |\n| Verified & Approved | 24,500 | 68.5% |\n| Document Review | 7,200 | 20.1% |\n| Pending Biometrics | 2,900 | 8.1% |\n| Flagged for Audit | 1,180 | 3.3% |\n\nTotal registered beneficiaries across all centers: **35,780**.`,
        timestamp: 'Yesterday',
      },
    ],
  },
];

export const MobileChatTab: React.FC<Props> = ({ accentColor = 'default' }) => {
  const [sessions, setSessions] = useState<ChatSession[]>(INITIAL_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState<string>('session-1');
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showHistorySheet, setShowHistorySheet] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');
  const [showAttachModal, setShowAttachModal] = useState(false);
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  // Overflow action state for sessions
  const [activeSessionMenu, setActiveSessionMenu] = useState<string | null>(null);
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  const activeAccent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.default;
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const streamTimeoutRef = useRef<any>(null);

  const currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const messages = currentSession ? currentSession.messages : [];

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 2000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 120;
    setShowScrollBottom(isUp);
  };

  const handleNewChat = () => {
    const newSessionId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newSessionId,
      title: 'New Conversation',
      createdAt: 'Just now',
      updatedAt: 'Just now',
      dateGroup: 'Today',
      isPinned: false,
      lastMessageSnippet: 'No messages yet',
      messages: [],
    };

    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSessionId);
    setShowHistorySheet(false);
    showToast('Started new conversation');
  };

  const handleTogglePin = (sessionId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, isPinned: !s.isPinned } : s))
    );
    setActiveSessionMenu(null);
    showToast('Conversation pin updated');
  };

  const handleStartRename = (session: ChatSession, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setRenamingSessionId(session.id);
    setRenameValue(session.title);
    setActiveSessionMenu(null);
  };

  const handleSaveRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingSessionId || !renameValue.trim()) return;

    setSessions((prev) =>
      prev.map((s) => (s.id === renamingSessionId ? { ...s, title: renameValue.trim() } : s))
    );
    setRenamingSessionId(null);
    showToast('Conversation renamed');
  };

  const handleDeleteSession = (sessionId: string) => {
    const remaining = sessions.filter((s) => s.id !== sessionId);
    setSessions(remaining);
    if (activeSessionId === sessionId) {
      if (remaining.length > 0) {
        setActiveSessionId(remaining[0].id);
      } else {
        handleNewChat();
      }
    }
    setDeletingSessionId(null);
    setActiveSessionMenu(null);
    showToast('Conversation deleted');
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleFeedback = (id: string, isLike: boolean) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSessionId
          ? {
              ...s,
              messages: s.messages.map((m) =>
                m.id === id ? { ...m, isLiked: m.isLiked === isLike ? null : isLike } : m
              ),
            }
          : s
      )
    );
    showToast(isLike ? 'Feedback recorded 👍' : 'Feedback recorded 👎');
  };

  const handleStopStream = () => {
    if (streamTimeoutRef.current) {
      clearTimeout(streamTimeoutRef.current);
    }
    setIsStreaming(false);
    showToast('Generation stopped');
  };

  const handleRegenerate = (msgIndex: number) => {
    if (isStreaming) return;
    setIsStreaming(true);

    streamTimeoutRef.current = setTimeout(() => {
      const refreshedContent = `### Updated Response Analysis\n\n• **Recalculated Metrics**: Data refreshed from primary warehouse tables.\n• **Benchmark Performance**: All service level indicators are within compliance parameters.\n• **Next Action**: You can drill down into specific regional tables via the SQL Studio tab.`;

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === activeSessionId) {
            const updatedMsgs = [...s.messages];
            if (updatedMsgs[msgIndex]) {
              updatedMsgs[msgIndex] = {
                ...updatedMsgs[msgIndex],
                content: refreshedContent,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              };
            }
            return {
              ...s,
              lastMessageSnippet: refreshedContent.slice(0, 80) + '...',
              messages: updatedMsgs,
            };
          }
          return s;
        })
      );
      setIsStreaming(false);
      showToast('Response regenerated');
    }, 700);
  };

  const handleSend = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text && !attachedFile) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachmentName: attachedFile || undefined,
    };

    // Update active session with user message
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id === activeSessionId) {
          const isFirstMessage = s.messages.length === 0;
          return {
            ...s,
            title: isFirstMessage ? (text.slice(0, 32) || 'Document Query') : s.title,
            updatedAt: 'Just now',
            lastMessageSnippet: text,
            messages: [...s.messages, userMsg],
          };
        }
        return s;
      })
    );

    setInputText('');
    setAttachedFile(null);
    setIsStreaming(true);

    // Realistic Assistant Response simulation
    streamTimeoutRef.current = setTimeout(() => {
      let responseContent = `Based on your request, I analyzed the enterprise records:\n\n### Operational Summary\n\n• **Performance Growth**: Core transaction throughput reflects a **+14.8% increase** over previous benchmark.\n• **Regional Volume**: Ahmedabad and Surat lead overall volume, representing **63%** of activity.\n• **Compliance Status**: 96.2% of biometric verification batches passed validation without exception.`;

      if (text.toLowerCase().includes('tender') || text.toLowerCase().includes('sla') || text.toLowerCase().includes('contract')) {
        responseContent = `According to **Tender Technical Specifications**:\n\n• **Phase 1 Delivery**: Mandatory within 45 calendar days from work order issuance.\n• **Penalty Clause**: Liquidated damages of 0.5% per week of delay (capped at 10%).\n• **Payment Milestones**: 60% upon dispatch inspection, 30% upon installation, 10% post-warranty sign-off.`;
      } else if (text.toLowerCase().includes('phc') || text.toLowerCase().includes('audit') || text.toLowerCase().includes('beneficiary')) {
        responseContent = `### Beneficiary Verification Audit\n\n• **Total Registered**: 35,780 beneficiaries\n• **Approved & Verified**: 24,500 (68.5%)\n• **In Document Review**: 7,200 (20.1%)\n• **Pending Camps**: 2,900 (8.1%)\n• **Flagged for Audit**: 1,180 (3.3%)\n\nAudit processing cycle time has improved from 4.2 days down to **1.8 days**.`;
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        content: responseContent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? {
                ...s,
                lastMessageSnippet: responseContent.slice(0, 80) + '...',
                messages: [...s.messages, assistantMsg],
              }
            : s
        )
      );
      setIsStreaming(false);
    }, 700);
  };

  const toggleMic = () => {
    if (!isRecording) {
      setIsRecording(true);
      showToast('Listening... Speak your query');
      setTimeout(() => {
        setIsRecording(false);
        setInputText('Show monthly sales revenue breakdown by district');
        showToast('Transcribed audio');
      }, 2200);
    } else {
      setIsRecording(false);
    }
  };

  // Filter sessions for history sheet
  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(sessionSearch.toLowerCase()) ||
    (s.lastMessageSnippet && s.lastMessageSnippet.toLowerCase().includes(sessionSearch.toLowerCase()))
  );
  const pinnedSessions = filteredSessions.filter((s) => s.isPinned);
  const unpinnedSessions = filteredSessions.filter((s) => !s.isPinned);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-left bg-[#F8F7F4] dark:bg-[#0C0C0E] relative">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold shadow-lg animate-fade-in pointer-events-none">
          {toastMessage}
        </div>
      )}

      {/* Top Mobile Chat Navigation Header */}
      <div className="px-3.5 py-2 bg-white/95 dark:bg-[#16161A]/95 backdrop-blur-md border-b border-[#E6E2D8] dark:border-[#33333D] flex items-center justify-between shrink-0 z-10">
        <button
          onClick={() => setShowHistorySheet(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold transition border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700"
          title="Conversation History"
        >
          <History className="w-4 h-4 text-zinc-500" />
          <span className="truncate max-w-[150px]">{currentSession?.title || 'Conversations'}</span>
        </button>

        <button
          onClick={handleNewChat}
          style={{
            color: activeAccent.color,
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-extrabold transition border border-zinc-200/60 dark:border-zinc-800/80 shadow-2xs"
          title="Start New Chat"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Messages Scroll Area or Empty State */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-3 space-y-4 relative"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md mb-2.5"
              style={{
                background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
              }}
            >
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
              Good morning, Krish
            </h3>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-0.5 max-w-[260px]">
              What would you like to explore today?
            </p>

            {/* Context-Aware Quick Starters */}
            <div className="w-full max-w-xs mt-5 space-y-2 text-left">
              {[
                {
                  title: 'Analyze enterprise data',
                  desc: 'Show monthly sales revenue breakdown by district',
                  query: 'Show monthly sales revenue breakdown by district',
                  icon: FileSpreadsheet,
                },
                {
                  title: 'Ask about documents',
                  desc: 'What are delivery penalties for Tender RFP 277670?',
                  query: 'What are delivery penalties for Tender RFP 277670?',
                  icon: FileText,
                },
                {
                  title: 'Generate SQL',
                  desc: 'Generate PostgreSQL query for district order totals',
                  query: 'Generate PostgreSQL query for district order totals',
                  icon: Search,
                },
                {
                  title: 'Summarize information',
                  desc: 'Summarize PHC beneficiary verification statistics',
                  query: 'Summarize PHC verification statistics',
                  icon: Sparkles,
                },
              ].map((starter, idx) => {
                const IconComponent = starter.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSend(starter.query)}
                    className="w-full p-2.5 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 transition flex items-center gap-2.5 shadow-2xs group"
                  >
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: activeAccent.lightContainer,
                        color: activeAccent.color,
                      }}
                    >
                      <IconComponent className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {starter.title}
                      </div>
                      <div className="text-[10px] text-zinc-400 font-normal truncate">
                        {starter.desc}
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          messages.map((msg, index) => {
            if (msg.sender === 'user') {
              return (
                <div key={msg.id} className="flex justify-end animate-fade-in">
                  <div
                    className="max-w-[85%] rounded-2xl rounded-tr-xs text-white px-3.5 py-2.5 shadow-xs space-y-1.5"
                    style={{
                      background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
                    }}
                  >
                    {msg.attachmentName && (
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/20 text-[11px] font-medium">
                        <FileText className="w-3.5 h-3.5" />
                        <span className="truncate">{msg.attachmentName}</span>
                      </div>
                    )}
                    <div className="text-xs font-semibold leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </div>
                    <div className="text-[9px] opacity-80 text-right font-medium">
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex flex-col gap-1.5 animate-fade-in text-left">
                {/* Natural Header: ✦ n-Talk */}
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-900 dark:text-zinc-100 pl-0.5">
                  <Sparkles className="w-3.5 h-3.5" style={{ color: activeAccent.color }} />
                  <span>n-Talk</span>
                </div>

                {/* Natural Formatted Markdown Body */}
                <div className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed pl-1">
                  <MarkdownView content={msg.content} accentColor={activeAccent.color} />
                </div>

                {/* Subtle Action Row */}
                <div className="flex items-center justify-between text-[10px] text-zinc-400 pl-1 pt-1">
                  <span className="font-medium">{msg.timestamp}</span>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleRegenerate(index)}
                      className="p-1 rounded hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 flex items-center gap-0.5"
                      title="Regenerate response"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span className="text-[9px] font-bold">Retry</span>
                    </button>
                    <button
                      onClick={() => handleFeedback(msg.id, true)}
                      className={`p-1 rounded hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition ${
                        msg.isLiked === true ? 'text-emerald-500 font-bold' : ''
                      }`}
                      title="Helpful"
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleFeedback(msg.id, false)}
                      className={`p-1 rounded hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition ${
                        msg.isLiked === false ? 'text-red-500 font-bold' : ''
                      }`}
                      title="Unhelpful"
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="p-1 rounded hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {isStreaming && (
          <div className="flex flex-col gap-1.5 text-left animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                <Sparkles className="w-3.5 h-3.5 animate-spin" style={{ color: activeAccent.color }} />
                <span>n-Talk is thinking...</span>
              </div>
              <button
                onClick={handleStopStream}
                className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900 transition"
              >
                <Square className="w-2.5 h-2.5 fill-current" />
                <span>Stop</span>
              </button>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 w-fit">
              <span className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: activeAccent.color }} />
              <span className="text-[11px] text-zinc-500 font-medium">Generating structured response...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to bottom floating button */}
      {showScrollBottom && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-16 right-4 z-20 w-8 h-8 rounded-full bg-white dark:bg-[#1F1F24] border border-[#E6E2D8] dark:border-[#33333D] text-zinc-700 dark:text-zinc-200 flex items-center justify-center shadow-lg hover:scale-105 transition"
          title="Scroll to latest message"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Attachment Chip if file selected */}
      {attachedFile && (
        <div
          className="px-3 py-1.5 border-t flex items-center justify-between text-xs font-bold shrink-0"
          style={{
            backgroundColor: activeAccent.lightContainer,
            borderColor: `${activeAccent.color}33`,
            color: activeAccent.color,
          }}
        >
          <div className="flex items-center gap-1.5 truncate">
            <Paperclip className="w-3.5 h-3.5" />
            <span className="truncate">Attached: {attachedFile}</span>
          </div>
          <button
            onClick={() => setAttachedFile(null)}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bottom Chat Input Bar */}
      <div className="p-2.5 border-t border-[#E6E2D8] dark:border-[#33333D] bg-white dark:bg-[#16161A] shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-900 p-1.5 pl-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 transition-all shadow-2xs focus-within:border-zinc-400 dark:focus-within:border-zinc-600"
        >
          {/* Attachment button */}
          <button
            type="button"
            onClick={() => setShowAttachModal(true)}
            className="p-1.5 rounded-xl text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition"
            title="Attach File"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {/* Text Input */}
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask n-Talk anything..."
            className="flex-1 bg-transparent text-xs font-medium focus:outline-none placeholder:text-zinc-400 text-zinc-900 dark:text-zinc-100"
          />

          {/* Voice Mic Button */}
          <button
            type="button"
            onClick={toggleMic}
            className={`p-1.5 rounded-xl transition ${
              isRecording
                ? 'bg-red-500 text-white animate-pulse'
                : 'text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
            }`}
            title="Voice Input"
          >
            <Mic className="w-4 h-4" />
          </button>

          {/* Send Button */}
          <button
            type="submit"
            disabled={(!inputText.trim() && !attachedFile) || isStreaming}
            style={{
              background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
            }}
            className="w-8 h-8 rounded-xl text-white flex items-center justify-center disabled:opacity-40 transition-all shadow-xs shrink-0"
            title="Send Message"
          >
            {isStreaming ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
          </button>
        </form>
      </div>

      {/* Conversation History Drawer Sheet */}
      {showHistorySheet && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end justify-center"
          onClick={() => {
            setShowHistorySheet(false);
            setActiveSessionMenu(null);
          }}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-t-3xl border-t border-[#E6E2D8] dark:border-[#33333D] p-5 max-h-[85vh] flex flex-col text-left animate-slide-up shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-3" />
            
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
                  Conversations
                </h4>
                <p className="text-[10px] text-zinc-400 font-medium">
                  {sessions.length} total sessions
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleNewChat}
                  style={{ backgroundColor: activeAccent.color }}
                  className="px-2.5 py-1 rounded-xl text-white text-xs font-bold flex items-center gap-1 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
                <button
                  onClick={() => {
                    setShowHistorySheet(false);
                    setActiveSessionMenu(null);
                  }}
                  className="text-xs font-bold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                >
                  Done
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div className="mb-3">
              <div className="flex items-center gap-2 p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                <Search className="w-3.5 h-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={sessionSearch}
                  onChange={(e) => setSessionSearch(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full bg-transparent text-xs font-medium focus:outline-none text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* Sessions List */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {/* PINNED SECTION */}
              {pinnedSessions.length > 0 && (
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-500 mb-2 flex items-center gap-1">
                    <Pin className="w-3 h-3 fill-current" /> Pinned Conversations
                  </div>
                  <div className="space-y-2">
                    {pinnedSessions.map((s) => renderSessionItem(s))}
                  </div>
                </div>
              )}

              {/* UNPINNED / TIME GROUPS */}
              {['Today', 'Yesterday', 'Previous 7 Days', 'Older'].map((group) => {
                const groupItems = unpinnedSessions.filter((s) => s.dateGroup === group);
                if (groupItems.length === 0) return null;

                return (
                  <div key={group}>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 mb-2">
                      {group}
                    </div>
                    <div className="space-y-2">
                      {groupItems.map((s) => renderSessionItem(s))}
                    </div>
                  </div>
                );
              })}

              {filteredSessions.length === 0 && (
                <div className="p-6 text-center text-xs text-zinc-400">
                  No conversations match "{sessionSearch}"
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rename Dialog */}
      {renamingSessionId && (
        <div
          className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRenamingSessionId(null)}
        >
          <div
            className="w-full max-w-xs bg-white dark:bg-[#16161A] rounded-2xl border border-[#E6E2D8] dark:border-[#33333D] p-4 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mb-2">
              Rename Conversation
            </h4>
            <form onSubmit={handleSaveRename} className="space-y-3">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenamingSessionId(null)}
                  className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: activeAccent.color }}
                  className="px-3 py-1.5 rounded-xl text-white text-xs font-bold"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingSessionId && (
        <div
          className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeletingSessionId(null)}
        >
          <div
            className="w-full max-w-xs bg-white dark:bg-[#16161A] rounded-2xl border border-[#E6E2D8] dark:border-[#33333D] p-4 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mb-1">
              Delete Conversation?
            </h4>
            <p className="text-[11px] text-zinc-500 mb-4 leading-relaxed">
              This will remove all messages from this session. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingSessionId(null)}
                className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSession(deletingSessionId)}
                className="px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attachment Sheet */}
      {showAttachModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end justify-center"
          onClick={() => setShowAttachModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-t-3xl border-t border-[#E6E2D8] dark:border-[#33333D] p-5 space-y-3 animate-slide-up shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 mx-auto mb-2" />
            <div className="text-sm font-black text-zinc-900 dark:text-zinc-100">
              Attach Document to Prompt
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setAttachedFile('Tender_RFP_277670.pdf');
                  setShowAttachModal(false);
                  showToast('Attached Tender RFP 277670');
                }}
                className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center gap-2 hover:border-zinc-400 transition text-center"
              >
                <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  PDF Document
                </span>
              </button>

              <button
                onClick={() => {
                  setAttachedFile('Sales_Revenue_Q3.xlsx');
                  setShowAttachModal(false);
                  showToast('Attached Sales Spreadsheet');
                }}
                className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center gap-2 hover:border-zinc-400 transition text-center"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  Excel / CSV
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  function renderSessionItem(s: ChatSession) {
    const isCurrent = s.id === activeSessionId;
    const isMenuOpen = activeSessionMenu === s.id;

    return (
      <div
        key={s.id}
        onClick={() => {
          setActiveSessionId(s.id);
          setShowHistorySheet(false);
          setActiveSessionMenu(null);
        }}
        className={`p-3 rounded-2xl border flex items-center justify-between transition cursor-pointer relative ${
          isCurrent
            ? 'shadow-xs font-bold'
            : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800/80 hover:border-zinc-400 dark:hover:border-zinc-600'
        }`}
        style={{
          backgroundColor: isCurrent ? activeAccent.lightContainer : undefined,
          borderColor: isCurrent ? activeAccent.color : undefined,
        }}
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {s.isPinned ? (
            <Pin className="w-3.5 h-3.5 shrink-0 mt-0.5 fill-current" style={{ color: activeAccent.color }} />
          ) : (
            <MessageSquare className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
          )}
          <div className="truncate flex-1 min-w-0">
            <div className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {s.title}
            </div>
            {s.lastMessageSnippet && (
              <div className="truncate text-[11px] text-zinc-500 dark:text-zinc-400 font-normal mt-0.5">
                {s.lastMessageSnippet}
              </div>
            )}
            <div className="text-[10px] text-zinc-400 font-medium mt-0.5">
              {s.messages.length} messages • {s.updatedAt}
            </div>
          </div>
        </div>

        {/* Overflow Menu Button */}
        <div className="relative shrink-0 ml-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveSessionMenu(isMenuOpen ? null : s.id);
            }}
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {isMenuOpen && (
            <div
              className="absolute right-0 top-7 w-32 bg-white dark:bg-[#1F1F24] rounded-xl border border-[#E6E2D8] dark:border-[#33333D] shadow-xl py-1 z-30 divide-y divide-zinc-100 dark:divide-zinc-800"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={(e) => handleTogglePin(s.id, e)}
                className="w-full px-3 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2"
              >
                <Pin className="w-3 h-3" />
                <span>{s.isPinned ? 'Unpin' : 'Pin'}</span>
              </button>
              <button
                onClick={(e) => handleStartRename(s, e)}
                className="w-full px-3 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2"
              >
                <Edit2 className="w-3 h-3" />
                <span>Rename</span>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDeletingSessionId(s.id);
                  setActiveSessionMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-2"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
};
