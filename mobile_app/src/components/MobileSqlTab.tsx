import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  X,
  FileSpreadsheet,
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
  Database,
  Table as TableIcon,
  BarChart2,
  Code2,
  Download,
  Info,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { AccentColorKey, ACCENT_COLORS, SqlSession, SqlMessage, SqlResultPayload } from '../types';
import { MarkdownView } from './MarkdownView';

interface Props {
  accentColor?: AccentColorKey;
}

const INITIAL_SQL_SESSIONS: SqlSession[] = [
  {
    id: 'sql-session-1',
    title: 'District Revenue & Order Volume',
    createdAt: 'Today, 11:20 AM',
    updatedAt: '11:20 AM',
    dateGroup: 'Today',
    isPinned: true,
    lastMessageSnippet: 'Here is the district-wise sales revenue and order volume for Q3...',
    messages: [
      {
        id: 'sql-msg-1',
        sender: 'user',
        content: 'Show district-wise sales revenue and order volume for Q3',
        timestamp: '11:18 AM',
      },
      {
        id: 'sql-msg-2',
        sender: 'assistant',
        content: 'Here is the district-wise sales revenue and order volume breakdown for Q3.\n\n• **Ahmedabad** recorded the highest revenue at **₹84.5 Lakhs** across **1,420 orders**.\n• **Surat** and **Vadodara** followed with **₹68.2 Lakhs** and **₹52.8 Lakhs** respectively.\n• The top 3 districts constitute **73.2%** of total state revenue volume in Q3.',
        timestamp: '11:19 AM',
        selectedView: 'chart',
        chartType: 'bar',
        sqlResult: {
          summary: 'District-wise sales analysis for Q3 2025.',
          sql: `SELECT 
  d.name AS district,
  SUM(o.total_amount) / 100000.0 AS revenue,
  COUNT(o.id) AS orders,
  ROUND((SUM(o.total_amount) * 100.0 / SUM(SUM(o.total_amount)) OVER ()), 1) || '%' AS share
FROM enterprise_orders o
JOIN districts d ON o.district_id = d.id
WHERE o.order_date >= '2025-07-01' AND o.order_date <= '2025-09-30'
GROUP BY d.name
ORDER BY revenue DESC
LIMIT 5;`,
          executionTime: '42ms',
          rowCount: 5,
          data: [
            { district: 'Ahmedabad', revenue: 84.5, orders: 1420, share: '30.1%' },
            { district: 'Surat', revenue: 68.2, orders: 1180, share: '24.3%' },
            { district: 'Vadodara', revenue: 52.8, orders: 940, share: '18.8%' },
            { district: 'Rajkot', revenue: 41.3, orders: 760, share: '14.7%' },
            { district: 'Gandhinagar', revenue: 36.9, orders: 610, share: '12.1%' },
          ],
        },
      },
      {
        id: 'sql-msg-3',
        sender: 'user',
        content: 'Show only top 3 districts and compare share',
        timestamp: '11:20 AM',
      },
      {
        id: 'sql-msg-4',
        sender: 'assistant',
        content: 'Filtered to the top 3 revenue generating districts:\n\n• **Ahmedabad, Surat, and Vadodara** contribute a combined **₹205.5 Lakhs**.\n• Combined order throughput stands at **3,540 verified transactions**.',
        timestamp: '11:20 AM',
        selectedView: 'table',
        chartType: 'bar',
        sqlResult: {
          summary: 'Top 3 district revenue comparison.',
          sql: `SELECT 
  d.name AS district,
  SUM(o.total_amount) / 100000.0 AS revenue,
  COUNT(o.id) AS orders,
  ROUND((SUM(o.total_amount) * 100.0 / SUM(SUM(o.total_amount)) OVER ()), 1) || '%' AS share
FROM enterprise_orders o
JOIN districts d ON o.district_id = d.id
WHERE o.order_date >= '2025-07-01' AND o.order_date <= '2025-09-30'
GROUP BY d.name
ORDER BY revenue DESC
LIMIT 3;`,
          executionTime: '31ms',
          rowCount: 3,
          data: [
            { district: 'Ahmedabad', revenue: 84.5, orders: 1420, share: '41.1%' },
            { district: 'Surat', revenue: 68.2, orders: 1180, share: '33.2%' },
            { district: 'Vadodara', revenue: 52.8, orders: 940, share: '25.7%' },
          ],
        },
      },
    ],
  },
  {
    id: 'sql-session-2',
    title: 'PHC Beneficiary Verification Rates',
    createdAt: 'Yesterday, 03:45 PM',
    updatedAt: 'Yesterday',
    dateGroup: 'Yesterday',
    isPinned: false,
    lastMessageSnippet: 'Here is the beneficiary verification count across health centers...',
    messages: [
      {
        id: 'sql-msg-201',
        sender: 'user',
        content: 'Show beneficiary verification count by PHC center',
        timestamp: 'Yesterday',
      },
      {
        id: 'sql-msg-202',
        sender: 'assistant',
        content: 'Here is the beneficiary verification count across active health centers.\n\n• **Dumra PHC**: 9,450 verified beneficiaries (74.2% completion rate).\n• **Sitamarhi Central**: 8,120 verified beneficiaries.\n• **Riga Rural Center**: 6,930 verified beneficiaries.',
        timestamp: 'Yesterday',
        selectedView: 'chart',
        chartType: 'bar',
        sqlResult: {
          summary: 'Beneficiary verification statistics by PHC.',
          sql: `SELECT 
  p.center_name AS district,
  COUNT(b.id) / 100.0 AS revenue,
  COUNT(b.id) AS orders,
  ROUND(COUNT(b.id) * 100.0 / 24500, 1) || '%' AS share
FROM beneficiaries b
JOIN phc_centers p ON b.phc_id = p.id
WHERE b.verification_status = 'approved'
GROUP BY p.center_name
ORDER BY orders DESC
LIMIT 3;`,
          executionTime: '38ms',
          rowCount: 3,
          data: [
            { district: 'Dumra PHC', revenue: 94.5, orders: 9450, share: '38.6%' },
            { district: 'Sitamarhi Central', revenue: 81.2, orders: 8120, share: '33.1%' },
            { district: 'Riga Rural', revenue: 69.3, orders: 6930, share: '28.3%' },
          ],
        },
      },
    ],
  },
];

export const MobileSqlTab: React.FC<Props> = ({ accentColor = 'default' }) => {
  const [sessions, setSessions] = useState<SqlSession[]>(INITIAL_SQL_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState<string>('sql-session-1');
  const [inputText, setInputText] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [showHistorySheet, setShowHistorySheet] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');
  const [showSchemaModal, setShowSchemaModal] = useState(false);
  const [copiedSqlId, setCopiedSqlId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  // Per-message view state overrides
  const [messageViews, setMessageViews] = useState<Record<string, 'chart' | 'table' | 'sql'>>({});
  const [messageChartTypes, setMessageChartTypes] = useState<Record<string, 'bar' | 'donut'>>({});
  const [explainedSqlId, setExplainedSqlId] = useState<string | null>(null);

  // Session overflow actions
  const [activeSessionMenu, setActiveSessionMenu] = useState<string | null>(null);
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);

  const activeAccent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.default;
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const executionTimeoutRef = useRef<any>(null);

  const currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const messages = currentSession ? currentSession.messages : [];

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 2000);
  };

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom('auto');
  }, [activeSessionId]);

  useEffect(() => {
    if (isExecuting) {
      scrollToBottom('smooth');
    }
  }, [isExecuting]);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 100;
    setShowScrollBottom(isUp);
  };

  const handleNewChat = () => {
    const newSessionId = `sql-session-${Date.now()}`;
    const newSession: SqlSession = {
      id: newSessionId,
      title: 'New SQL Conversation',
      createdAt: 'Just now',
      updatedAt: 'Just now',
      dateGroup: 'Today',
      messages: [],
      isPinned: false,
    };

    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSessionId);
    setShowHistorySheet(false);
    showToast('New SQL session created');
  };

  const handleSend = (overrideQuery?: string) => {
    const queryText = (overrideQuery || inputText).trim();
    if (!queryText || isExecuting) return;

    const userMessageId = `sql-user-${Date.now()}`;
    const assistantMessageId = `sql-asst-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMsg: SqlMessage = {
      id: userMessageId,
      sender: 'user',
      content: queryText,
      timestamp: nowTime,
    };

    const loadingMsg: SqlMessage = {
      id: assistantMessageId,
      sender: 'assistant',
      content: '',
      timestamp: nowTime,
      isLoading: true,
      loadingStage: 'Analyzing natural language query...',
    };

    // Append user message and loading assistant message directly into the conversation stream!
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id === currentSession.id) {
          const isFirstMessage = s.messages.length === 0;
          const updatedTitle = isFirstMessage
            ? queryText.length > 28
              ? queryText.substring(0, 28) + '...'
              : queryText
            : s.title;

          return {
            ...s,
            title: updatedTitle,
            updatedAt: nowTime,
            lastMessageSnippet: queryText,
            messages: [...s.messages, userMsg, loadingMsg],
          };
        }
        return s;
      })
    );

    setInputText('');
    setIsExecuting(true);

    // Multi-stage loading updates in conversation
    setTimeout(() => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSession.id
            ? {
                ...s,
                messages: s.messages.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, loadingStage: 'Generating PostgreSQL query...' }
                    : m
                ),
              }
            : s
        )
      );
    }, 300);

    setTimeout(() => {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSession.id
            ? {
                ...s,
                messages: s.messages.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, loadingStage: 'Executing query on database...' }
                    : m
                ),
              }
            : s
        )
      );
    }, 600);

    // Complete Execution and generate realistic SQL results
    executionTimeoutRef.current = setTimeout(() => {
      const isTopQuery = queryText.toLowerCase().includes('top 3') || queryText.toLowerCase().includes('top 5');
      const isPhcQuery = queryText.toLowerCase().includes('phc') || queryText.toLowerCase().includes('beneficiary');
      const isProcurementQuery = queryText.toLowerCase().includes('procurement') || queryText.toLowerCase().includes('order');

      let responseContent = '';
      let sqlPayload: SqlResultPayload;

      if (isPhcQuery) {
        responseContent = `Here is the beneficiary verification analysis across PHC centers:\n\n• **Dumra PHC**: 9,450 verified beneficiaries (74.2% completion rate).\n• **Sitamarhi Central**: 8,120 beneficiaries (68.9%).\n• **Riga Rural**: 6,930 beneficiaries (62.4%).\n\nOverall verification throughput is **+14.8%** above target for this quarter.`;
        sqlPayload = {
          summary: 'PHC Beneficiary Verification Rates',
          sql: `SELECT 
  p.center_name AS district,
  COUNT(b.id) / 100.0 AS revenue,
  COUNT(b.id) AS orders,
  ROUND(COUNT(b.id) * 100.0 / 24500, 1) || '%' AS share
FROM beneficiaries b
JOIN phc_centers p ON b.phc_id = p.id
WHERE b.verification_status = 'approved'
GROUP BY p.center_name
ORDER BY orders DESC
LIMIT 3;`,
          executionTime: '36ms',
          rowCount: 3,
          data: [
            { district: 'Dumra PHC', revenue: 94.5, orders: 9450, share: '38.6%' },
            { district: 'Sitamarhi Central', revenue: 81.2, orders: 8120, share: '33.1%' },
            { district: 'Riga Rural', revenue: 69.3, orders: 6930, share: '28.3%' },
          ],
        };
      } else if (isTopQuery) {
        responseContent = `Filtered results for the top 3 high-volume enterprise districts:\n\n• **Ahmedabad, Surat, and Vadodara** contribute **73.2%** of total revenue.\n• Total combined volume reached **₹205.5 Lakhs**.`;
        sqlPayload = {
          summary: 'Top 3 district revenue breakdown',
          sql: `SELECT 
  d.name AS district,
  SUM(o.total_amount) / 100000.0 AS revenue,
  COUNT(o.id) AS orders,
  ROUND((SUM(o.total_amount) * 100.0 / SUM(SUM(o.total_amount)) OVER ()), 1) || '%' AS share
FROM enterprise_orders o
JOIN districts d ON o.district_id = d.id
WHERE o.order_date >= '2025-07-01'
GROUP BY d.name
ORDER BY revenue DESC
LIMIT 3;`,
          executionTime: '28ms',
          rowCount: 3,
          data: [
            { district: 'Ahmedabad', revenue: 84.5, orders: 1420, share: '41.1%' },
            { district: 'Surat', revenue: 68.2, orders: 1180, share: '33.2%' },
            { district: 'Vadodara', revenue: 52.8, orders: 940, share: '25.7%' },
          ],
        };
      } else {
        responseContent = `Here is the query result from the connected PostgreSQL database:\n\n• **Ahmedabad** generated **₹84.5 Lakhs** (1,420 orders).\n• **Surat** followed with **₹68.2 Lakhs** (1,180 orders).\n• **Vadodara**, **Rajkot**, and **Gandhinagar** maintained steady performance.`;
        sqlPayload = {
          summary: 'Enterprise orders and revenue distribution',
          sql: `SELECT 
  d.name AS district,
  SUM(o.total_amount) / 100000.0 AS revenue,
  COUNT(o.id) AS orders,
  ROUND((SUM(o.total_amount) * 100.0 / SUM(SUM(o.total_amount)) OVER ()), 1) || '%' AS share
FROM enterprise_orders o
JOIN districts d ON o.district_id = d.id
GROUP BY d.name
ORDER BY revenue DESC
LIMIT 5;`,
          executionTime: '44ms',
          rowCount: 5,
          data: [
            { district: 'Ahmedabad', revenue: 84.5, orders: 1420, share: '30.1%' },
            { district: 'Surat', revenue: 68.2, orders: 1180, share: '24.3%' },
            { district: 'Vadodara', revenue: 52.8, orders: 940, share: '18.8%' },
            { district: 'Rajkot', revenue: 41.3, orders: 760, share: '14.7%' },
            { district: 'Gandhinagar', revenue: 36.9, orders: 610, share: '12.1%' },
          ],
        };
      }

      setSessions((prev) =>
        prev.map((s) =>
          s.id === currentSession.id
            ? {
                ...s,
                messages: s.messages.map((m) =>
                  m.id === assistantMessageId
                    ? {
                        ...m,
                        isLoading: false,
                        loadingStage: undefined,
                        content: responseContent,
                        sqlResult: sqlPayload,
                        selectedView: 'chart',
                        chartType: 'bar',
                      }
                    : m
                ),
              }
            : s
        )
      );

      setIsExecuting(false);
      scrollToBottom('smooth');
    }, 1100);
  };

  const handleStopExecution = () => {
    if (executionTimeoutRef.current) {
      clearTimeout(executionTimeoutRef.current);
    }
    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSession.id
          ? {
              ...s,
              messages: s.messages.map((m) =>
                m.isLoading
                  ? {
                      ...m,
                      isLoading: false,
                      loadingStage: undefined,
                      content: 'Query execution was cancelled by user.',
                    }
                  : m
              ),
            }
          : s
      )
    );
    setIsExecuting(false);
    showToast('Execution stopped');
  };

  const handleCopySql = (messageId: string, sqlString: string) => {
    navigator.clipboard.writeText(sqlString);
    setCopiedSqlId(messageId);
    showToast('SQL query copied to clipboard');
    setTimeout(() => setCopiedSqlId(null), 1800);
  };

  const handleExportCsv = (data?: Array<Record<string, any>>) => {
    if (!data || data.length === 0) return;
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map((row) => Object.values(row).join(',')).join('\n');
    const csvContent = `data:text/csv;charset=utf-8,${headers}\n${rows}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `sql_query_result_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('CSV downloaded successfully');
  };

  const handleTogglePinSession = (sessionId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, isPinned: !s.isPinned } : s))
    );
    setActiveSessionMenu(null);
    showToast('Session updated');
  };

  const handleStartRename = (session: SqlSession, e?: React.MouseEvent) => {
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
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== sessionId);
      if (filtered.length === 0) {
        const fresh: SqlSession = {
          id: `sql-session-${Date.now()}`,
          title: 'New SQL Conversation',
          createdAt: 'Just now',
          updatedAt: 'Just now',
          dateGroup: 'Today',
          messages: [],
        };
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === sessionId) {
        setActiveSessionId(filtered[0].id);
      }
      return filtered;
    });

    setDeletingSessionId(null);
    setActiveSessionMenu(null);
    showToast('Conversation deleted');
  };

  const filteredSessions = sessions.filter(
    (s) =>
      s.title.toLowerCase().includes(sessionSearch.toLowerCase()) ||
      (s.lastMessageSnippet &&
        s.lastMessageSnippet.toLowerCase().includes(sessionSearch.toLowerCase()))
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

      {/* Top Header Bar */}
      <div className="p-3 bg-white dark:bg-[#16161A] border-b border-[#E6E2D8] dark:border-[#33333D] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setShowHistorySheet(true)}
            className="p-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 transition shrink-0"
            title="SQL History"
          >
            <History className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-xs font-black text-zinc-900 dark:text-zinc-100 truncate flex items-center gap-1.5">
              <span>{currentSession ? currentSession.title : 'SQL AI'}</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                pgvector
              </span>
            </h2>
            <p className="text-[10px] text-zinc-400 font-medium truncate">
              Connected PostgreSQL database • Natural language to SQL
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setShowSchemaModal(true)}
            className="px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/70 text-zinc-700 dark:text-zinc-300 text-xs font-bold flex items-center gap-1 transition"
            title="View Database Schema"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Schema</span>
          </button>

          <button
            onClick={handleNewChat}
            style={{ backgroundColor: activeAccent.color }}
            className="px-2.5 py-1.5 rounded-xl text-white text-xs font-bold flex items-center gap-1 shadow-xs hover:opacity-90 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* Conversation Message List */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-3.5 space-y-4 text-left"
      >
        {messages.length === 0 ? (
          /* Strictly Minimal Empty State - NO SUGGESTION CARDS */
          <div className="h-full flex flex-col items-center justify-center p-6 text-center animate-fade-in select-none">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md mb-2.5"
              style={{
                background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
              }}
            >
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
              SQL AI
            </h3>
            <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-1 max-w-[260px] leading-relaxed">
              Ask questions about your connected database.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const activeView = messageViews[msg.id] || msg.selectedView || 'chart';
            const activeChart = messageChartTypes[msg.id] || msg.chartType || 'bar';
            const maxVal = msg.sqlResult?.data
              ? Math.max(...msg.sqlResult.data.map((d) => d.revenue || 0), 1)
              : 1;

            if (isUser) {
              return (
                <div key={msg.id} className="flex justify-end animate-fade-in">
                  <div
                    style={{
                      backgroundColor: activeAccent.color,
                    }}
                    className="max-w-[85%] rounded-2xl rounded-tr-xs px-3.5 py-2.5 text-white shadow-xs"
                  >
                    <p className="text-xs font-semibold whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </p>
                    <div className="text-[9px] text-white/70 text-right mt-1 font-medium">
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            }

            // Assistant Loading State inside conversation
            if (msg.isLoading) {
              return (
                <div key={msg.id} className="flex items-start gap-2.5 animate-fade-in">
                  <div
                    className="w-7 h-7 rounded-xl flex items-center justify-center text-white shrink-0 mt-0.5"
                    style={{
                      background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
                    }}
                  >
                    <Database className="w-3.5 h-3.5" />
                  </div>
                  <div className="p-3 rounded-2xl rounded-tl-xs bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-2xs space-y-2 max-w-[85%]">
                    <div className="flex items-center gap-2 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ color: activeAccent.color }} />
                      <span>{msg.loadingStage || 'Analyzing database query...'}</span>
                    </div>
                    <div className="w-48 bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full animate-pulse"
                        style={{
                          width: '75%',
                          backgroundColor: activeAccent.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            }

            // Assistant SQL Message with natural markdown + optional Chart/Table/SQL block
            return (
              <div key={msg.id} className="flex items-start gap-2.5 animate-fade-in">
                <div
                  className="w-7 h-7 rounded-xl flex items-center justify-center text-white shrink-0 mt-0.5"
                  style={{
                    background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
                  }}
                >
                  <Database className="w-3.5 h-3.5" />
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="p-3.5 rounded-2xl rounded-tl-xs bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-2xs space-y-3">
                    {/* Natural language summary */}
                    <div className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
                      <MarkdownView content={msg.content} />
                    </div>

                    {/* Interactive Result Section if SQL payload exists */}
                    {msg.sqlResult && (
                      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
                        {/* Result View Tabs */}
                        <div className="flex items-center justify-between gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() =>
                                setMessageViews((prev) => ({ ...prev, [msg.id]: 'chart' }))
                              }
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                                activeView === 'chart'
                                  ? 'bg-white dark:bg-[#16161A] text-zinc-900 dark:text-zinc-100 shadow-2xs'
                                  : 'text-zinc-500 hover:text-zinc-800'
                              }`}
                            >
                              <BarChart2 className="w-3 h-3" />
                              <span>Chart</span>
                            </button>

                            <button
                              onClick={() =>
                                setMessageViews((prev) => ({ ...prev, [msg.id]: 'table' }))
                              }
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                                activeView === 'table'
                                  ? 'bg-white dark:bg-[#16161A] text-zinc-900 dark:text-zinc-100 shadow-2xs'
                                  : 'text-zinc-500 hover:text-zinc-800'
                              }`}
                            >
                              <TableIcon className="w-3 h-3" />
                              <span>Table</span>
                            </button>

                            <button
                              onClick={() =>
                                setMessageViews((prev) => ({ ...prev, [msg.id]: 'sql' }))
                              }
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                                activeView === 'sql'
                                  ? 'bg-white dark:bg-[#16161A] text-zinc-900 dark:text-zinc-100 shadow-2xs'
                                  : 'text-zinc-500 hover:text-zinc-800'
                              }`}
                            >
                              <Code2 className="w-3 h-3" />
                              <span>SQL</span>
                            </button>
                          </div>

                          {msg.sqlResult.executionTime && (
                            <span className="text-[10px] font-semibold text-zinc-400 px-1.5">
                              {msg.sqlResult.executionTime}
                            </span>
                          )}
                        </div>

                        {/* View 1: Chart */}
                        {activeView === 'chart' && msg.sqlResult.data && (
                          <div className="space-y-2.5 p-2 rounded-xl bg-zinc-50/70 dark:bg-zinc-900/50 border border-zinc-200/50 dark:border-zinc-800/50">
                            <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400">
                              <span>District / Revenue (₹ Lakhs)</span>
                              <div className="flex gap-1">
                                <button
                                  onClick={() =>
                                    setMessageChartTypes((prev) => ({ ...prev, [msg.id]: 'bar' }))
                                  }
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                    activeChart === 'bar'
                                      ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                                      : 'text-zinc-400'
                                  }`}
                                >
                                  Bar
                                </button>
                                <button
                                  onClick={() =>
                                    setMessageChartTypes((prev) => ({
                                      ...prev,
                                      [msg.id]: 'donut',
                                    }))
                                  }
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                    activeChart === 'donut'
                                      ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                                      : 'text-zinc-400'
                                  }`}
                                >
                                  Share
                                </button>
                              </div>
                            </div>

                            {activeChart === 'bar' ? (
                              <div className="space-y-2 pt-1">
                                {msg.sqlResult.data.map((item, idx) => (
                                  <div key={idx} className="space-y-1">
                                    <div className="flex justify-between text-[11px] font-bold text-zinc-800 dark:text-zinc-200">
                                      <span className="truncate">{item.district}</span>
                                      <span className="shrink-0 font-mono">
                                        ₹{item.revenue}L ({item.orders} orders)
                                      </span>
                                    </div>
                                    <div className="w-full bg-zinc-200/60 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                                      <div
                                        className="h-full rounded-full transition-all duration-500"
                                        style={{
                                          width: `${(item.revenue / maxVal) * 100}%`,
                                          backgroundColor: activeAccent.color,
                                        }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 gap-2 pt-1">
                                {msg.sqlResult.data.map((item, idx) => (
                                  <div
                                    key={idx}
                                    className="p-2 rounded-xl bg-white dark:bg-[#16161A] border border-zinc-200 dark:border-zinc-800 text-center space-y-0.5"
                                  >
                                    <div className="text-[10px] font-bold text-zinc-400 truncate">
                                      {item.district}
                                    </div>
                                    <div
                                      className="text-xs font-black"
                                      style={{ color: activeAccent.color }}
                                    >
                                      {item.share}
                                    </div>
                                    <div className="text-[9px] text-zinc-500 font-mono">
                                      ₹{item.revenue}L
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* View 2: Table */}
                        {activeView === 'table' && msg.sqlResult.data && (
                          <div className="space-y-2">
                            <div className="overflow-x-auto rounded-xl border border-[#E6E2D8] dark:border-[#33333D]">
                              <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                  <tr className="bg-zinc-100 dark:bg-zinc-900 border-b border-[#E6E2D8] dark:border-[#33333D] text-zinc-500 text-[10px] font-bold uppercase">
                                    <th className="p-2">District</th>
                                    <th className="p-2 text-right">Revenue (₹L)</th>
                                    <th className="p-2 text-right">Orders</th>
                                    <th className="p-2 text-right">Share</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-zinc-800 dark:text-zinc-200">
                                  {msg.sqlResult.data.map((row, rIdx) => (
                                    <tr
                                      key={rIdx}
                                      className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                                    >
                                      <td className="p-2 font-semibold truncate max-w-[100px]">
                                        {row.district}
                                      </td>
                                      <td className="p-2 text-right font-mono font-bold">
                                        ₹{row.revenue}
                                      </td>
                                      <td className="p-2 text-right font-mono">{row.orders}</td>
                                      <td className="p-2 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                        {row.share}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            <div className="flex justify-end">
                              <button
                                onClick={() => handleExportCsv(msg.sqlResult?.data)}
                                className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 flex items-center gap-1 transition"
                              >
                                <Download className="w-3 h-3" />
                                <span>Export CSV</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* View 3: SQL Code */}
                        {activeView === 'sql' && (
                          <div className="space-y-2">
                            <div className="relative rounded-xl bg-zinc-900 p-3 text-zinc-100 font-mono text-[11px] leading-relaxed border border-zinc-800 overflow-x-auto">
                              <pre className="text-zinc-200 whitespace-pre-wrap">
                                {msg.sqlResult.sql}
                              </pre>
                              <button
                                onClick={() => handleCopySql(msg.id, msg.sqlResult!.sql)}
                                className="absolute top-2 right-2 p-1.5 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 text-zinc-300 transition"
                                title="Copy SQL"
                              >
                                {copiedSqlId === msg.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>

                            <div className="flex items-center justify-between">
                              <button
                                onClick={() =>
                                  setExplainedSqlId(explainedSqlId === msg.id ? null : msg.id)
                                }
                                style={{ color: activeAccent.color }}
                                className="text-[11px] font-bold flex items-center gap-1 hover:underline"
                              >
                                <HelpCircle className="w-3 h-3" />
                                <span>
                                  {explainedSqlId === msg.id ? 'Hide Explanation' : 'Explain SQL Query'}
                                </span>
                              </button>
                            </div>

                            {explainedSqlId === msg.id && (
                              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-400 space-y-1 animate-fade-in">
                                <span className="font-bold text-zinc-800 dark:text-zinc-200 block">
                                  Query Logic:
                                </span>
                                <p>
                                  Joins <code className="text-amber-600 font-mono">enterprise_orders</code> with <code className="text-amber-600 font-mono">districts</code> on district IDs, aggregates order amounts with SUM/COUNT, computes relative percentage using window functions, and filters for Q3 date thresholds.
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Message Bottom Action Bar */}
                  <div className="flex items-center gap-2 px-1 text-[10px] text-zinc-400">
                    <span>{msg.timestamp}</span>
                    <span>•</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(msg.content);
                        showToast('Response copied to clipboard');
                      }}
                      className="hover:text-zinc-600 dark:hover:text-zinc-200 flex items-center gap-0.5"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                    <span>•</span>
                    <button
                      onClick={() => {
                        setSessions((prev) =>
                          prev.map((s) =>
                            s.id === currentSession.id
                              ? {
                                  ...s,
                                  messages: s.messages.map((m) =>
                                    m.id === msg.id
                                      ? { ...m, isLiked: m.isLiked === true ? null : true }
                                      : m
                                  ),
                                }
                              : s
                          )
                        );
                        showToast('Feedback recorded');
                      }}
                      className={`hover:text-zinc-600 dark:hover:text-zinc-200 ${
                        msg.isLiked === true ? 'text-emerald-500 font-bold' : ''
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => {
                        setSessions((prev) =>
                          prev.map((s) =>
                            s.id === currentSession.id
                              ? {
                                  ...s,
                                  messages: s.messages.map((m) =>
                                    m.id === msg.id
                                      ? { ...m, isLiked: m.isLiked === false ? null : false }
                                      : m
                                  ),
                                }
                              : s
                          )
                        );
                        showToast('Feedback recorded');
                      }}
                      className={`hover:text-zinc-600 dark:hover:text-zinc-200 ${
                        msg.isLiked === false ? 'text-red-500 font-bold' : ''
                      }`}
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll to Latest Button */}
      {showScrollBottom && (
        <button
          onClick={() => scrollToBottom('smooth')}
          className="absolute bottom-20 right-4 z-20 p-2 rounded-full bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 shadow-lg hover:scale-105 transition animate-fade-in"
          title="Scroll to latest"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Persistent Bottom Input Bar */}
      <div className="p-3 bg-white dark:bg-[#16161A] border-t border-[#E6E2D8] dark:border-[#33333D] shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <div className="flex-1 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#F8F7F4] dark:bg-[#0C0C0E] border border-[#E6E2D8] dark:border-[#33333D] focus-within:border-zinc-400 dark:focus-within:border-zinc-500 transition">
            <Database className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask your database..."
              className="w-full bg-transparent text-xs font-medium focus:outline-none text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
              disabled={isExecuting}
            />
          </div>

          {isExecuting ? (
            <button
              type="button"
              onClick={handleStopExecution}
              className="p-2.5 rounded-2xl bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-xs transition shrink-0"
              title="Stop execution"
            >
              <Square className="w-4 h-4 fill-white" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!inputText.trim()}
              style={{
                backgroundColor: inputText.trim() ? activeAccent.color : undefined,
              }}
              className={`p-2.5 rounded-2xl flex items-center justify-center transition shrink-0 shadow-xs ${
                inputText.trim()
                  ? 'text-white hover:opacity-90 active:scale-95'
                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>

      {/* SQL Conversation History Drawer */}
      {showHistorySheet && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-start p-0"
          onClick={() => setShowHistorySheet(false)}
        >
          <div
            className="w-full sm:w-80 h-[85vh] sm:h-full bg-white dark:bg-[#16161A] border-r border-[#E6E2D8] dark:border-[#33333D] p-4 flex flex-col justify-between shadow-2xl animate-slide-right text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="space-y-3 shrink-0">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
                  <h3 className="text-xs font-black text-zinc-900 dark:text-zinc-100">
                    SQL Conversations
                  </h3>
                </div>
                <button
                  onClick={() => setShowHistorySheet(false)}
                  className="p-1 rounded text-zinc-400 hover:text-zinc-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                <Search className="w-3.5 h-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={sessionSearch}
                  onChange={(e) => setSessionSearch(e.target.value)}
                  placeholder="Search SQL chats..."
                  className="w-full bg-transparent text-xs font-medium focus:outline-none text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <button
                onClick={handleNewChat}
                style={{ backgroundColor: activeAccent.color }}
                className="w-full py-2 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs hover:opacity-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New SQL Chat</span>
              </button>
            </div>

            {/* Session List */}
            <div className="flex-1 overflow-y-auto my-3 space-y-4 pr-1">
              {/* Pinned */}
              {pinnedSessions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                    <Pin className="w-3 h-3 text-amber-500 fill-amber-500" />
                    <span>Pinned</span>
                  </div>
                  {pinnedSessions.map((session) => (
                    <div
                      key={session.id}
                      onClick={() => {
                        setActiveSessionId(session.id);
                        setShowHistorySheet(false);
                      }}
                      className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between group relative ${
                        session.id === activeSessionId
                          ? 'border-zinc-400 dark:border-zinc-600 bg-zinc-100/80 dark:bg-zinc-800/80'
                          : 'border-zinc-200/60 dark:border-zinc-800/60 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {session.title}
                        </div>
                        <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                          {session.lastMessageSnippet || 'No messages'}
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSessionMenu(activeSessionMenu === session.id ? null : session.id);
                        }}
                        className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                      >
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>

                      {activeSessionMenu === session.id && (
                        <div
                          className="absolute right-2 top-8 w-28 bg-white dark:bg-[#1F1F24] rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-xl py-1 z-30 divide-y divide-zinc-100 dark:divide-zinc-800"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={(e) => handleTogglePinSession(session.id, e)}
                            className="w-full px-2.5 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5"
                          >
                            <Pin className="w-3 h-3" />
                            <span>Unpin</span>
                          </button>
                          <button
                            onClick={(e) => handleStartRename(session, e)}
                            className="w-full px-2.5 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Rename</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingSessionId(session.id);
                              setActiveSessionMenu(null);
                            }}
                            className="w-full px-2.5 py-1.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* All / Recent */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                  Recent Conversations
                </div>
                {unpinnedSessions.map((session) => (
                  <div
                    key={session.id}
                    onClick={() => {
                      setActiveSessionId(session.id);
                      setShowHistorySheet(false);
                    }}
                    className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between group relative ${
                      session.id === activeSessionId
                        ? 'border-zinc-400 dark:border-zinc-600 bg-zinc-100/80 dark:bg-zinc-800/80'
                        : 'border-zinc-200/60 dark:border-zinc-800/60 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {session.title}
                      </div>
                      <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                        {session.lastMessageSnippet || 'No messages'}
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSessionMenu(activeSessionMenu === session.id ? null : session.id);
                      }}
                      className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>

                    {activeSessionMenu === session.id && (
                      <div
                        className="absolute right-2 top-8 w-28 bg-white dark:bg-[#1F1F24] rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-xl py-1 z-30 divide-y divide-zinc-100 dark:divide-zinc-800"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={(e) => handleTogglePinSession(session.id, e)}
                          className="w-full px-2.5 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5"
                        >
                          <Pin className="w-3 h-3" />
                          <span>Pin</span>
                        </button>
                        <button
                          onClick={(e) => handleStartRename(session, e)}
                          className="w-full px-2.5 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Rename</span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingSessionId(session.id);
                            setActiveSessionMenu(null);
                          }}
                          className="w-full px-2.5 py-1.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schema Modal */}
      {showSchemaModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowSchemaModal(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#16161A] rounded-t-3xl sm:rounded-3xl border border-[#E6E2D8] dark:border-[#33333D] p-5 text-left shadow-2xl space-y-4 animate-slide-up max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-zinc-900 dark:text-zinc-100" />
                <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
                  PostgreSQL Schema Explorer
                </h4>
              </div>
              <button
                onClick={() => setShowSchemaModal(false)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/80 space-y-1.5">
                <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                  <span className="font-mono text-amber-600">enterprise_orders</span>
                  <span className="text-[10px] text-zinc-400">14,280 rows</span>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Primary transactional orders table tracking revenue, district references, and timestamps.
                </p>
                <div className="text-[10px] font-mono text-zinc-400 pt-1 space-y-0.5">
                  <div>• id: UUID PRIMARY KEY</div>
                  <div>• district_id: UUID REFERENCES districts(id)</div>
                  <div>• total_amount: NUMERIC(12, 2)</div>
                  <div>• order_date: DATE</div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/80 space-y-1.5">
                <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                  <span className="font-mono text-blue-600">beneficiaries</span>
                  <span className="text-[10px] text-zinc-400">35,780 rows</span>
                </div>
                <p className="text-[11px] text-zinc-500">
                  PHC health audit registrations, demographic profiles, and biometric verification statuses.
                </p>
                <div className="text-[10px] font-mono text-zinc-400 pt-1 space-y-0.5">
                  <div>• id: UUID PRIMARY KEY</div>
                  <div>• phc_id: UUID REFERENCES phc_centers(id)</div>
                  <div>• verification_status: VARCHAR (approved, review, pending)</div>
                  <div>• registered_at: TIMESTAMP</div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/80 space-y-1.5">
                <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                  <span className="font-mono text-emerald-600">districts</span>
                  <span className="text-[10px] text-zinc-400">33 records</span>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Regional and state geographical division boundaries.
                </p>
              </div>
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
              Rename SQL Chat
            </h4>
            <form onSubmit={handleSaveRename} className="space-y-3">
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none text-zinc-900 dark:text-zinc-100"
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

      {/* Delete Dialog */}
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
              Delete SQL Conversation?
            </h4>
            <p className="text-[11px] text-zinc-500 mb-4">
              This will remove the conversation and all associated query results.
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
    </div>
  );
};
