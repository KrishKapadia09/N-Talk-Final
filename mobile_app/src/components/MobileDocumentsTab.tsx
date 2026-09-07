import React, { useState } from 'react';
import {
  FileText,
  Upload,
  Search,
  MessageSquare,
  MoreVertical,
  Trash2,
  Edit2,
  Info,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Plus,
  Filter,
  Layers,
  Sparkles,
  X,
  FileSpreadsheet,
  ArrowRight,
  Eye,
  Check,
} from 'lucide-react';
import { DocumentItem, AccentColorKey, ACCENT_COLORS } from '../types';
import { DocumentQAScreen } from './DocumentQAScreen';

interface Props {
  accentColor?: AccentColorKey;
}

const INITIAL_DOCUMENTS: DocumentItem[] = [
  {
    id: 'doc-1',
    name: 'Tender_RFP_277670_TechSpec.pdf',
    size: '3.4 MB',
    type: 'pdf',
    uploadedAt: 'Today, 09:30 AM',
    status: 'indexed',
    chunksCount: 42,
    category: 'Procurement',
    description: 'Technical specifications, milestone schedules, and penalty clauses for RFP 277670.',
    previewSnippet: 'Clause 8.4: Phase 1 hardware installation and field verification must complete within forty-five (45) calendar days from agreement signing. Liquidated damages shall be calculated at half percent (0.5%) per completed week of delayed handover up to 10% maximum.',
  },
  {
    id: 'doc-2',
    name: 'Dumra_PHC_Beneficiary_Audit_2025.docx',
    size: '1.8 MB',
    type: 'docx',
    uploadedAt: 'Yesterday, 04:15 PM',
    status: 'indexed',
    chunksCount: 28,
    category: 'Health Audit',
    description: 'Annual verification statistics, registration throughput, and compliance breakdown.',
    previewSnippet: 'Center Audit Summary: Total registered beneficiaries across Dumra center reached 35,780. Verified and approved count is 24,500 (68.5%) with 7,200 undergoing secondary review.',
  },
  {
    id: 'doc-3',
    name: 'District_Sales_Revenue_Q3_Financials.xlsx',
    size: '2.1 MB',
    type: 'xlsx',
    uploadedAt: 'Aug 14, 2025',
    status: 'indexed',
    chunksCount: 36,
    category: 'Finance',
    description: 'Q3 state district orders, revenue distribution, and quarterly growth comparison.',
    previewSnippet: 'Sheet 1: Ahmedabad recorded ₹84.5 Lakhs (1,420 orders). Surat recorded ₹68.2 Lakhs. Top 3 districts constitute 73.2% of total state revenue.',
  },
  {
    id: 'doc-4',
    name: 'Biometric_Verification_SOP_Guidelines_v3.pdf',
    size: '5.2 MB',
    type: 'pdf',
    uploadedAt: 'Aug 10, 2025',
    status: 'processing',
    progress: 68,
    chunksCount: 64,
    category: 'Guidelines',
    description: 'Standard Operating Procedures for field biometric reader maintenance and camp protocols.',
    previewSnippet: 'Vector embedding in progress: Splitting into 512-token chunks and generating semantic embeddings with pgvector...',
  },
  {
    id: 'doc-5',
    name: 'Legacy_Procurement_Archive_2023.pdf',
    size: '8.7 MB',
    type: 'pdf',
    uploadedAt: 'Aug 05, 2025',
    status: 'failed',
    error: 'OCR extraction timed out on scanned page 112',
    category: 'Archive',
    description: 'Historical procurement records from previous fiscal year.',
    previewSnippet: 'Processing failed due to OCR timeout. Please tap Retry to restart background indexing.',
  },
];

export const MobileDocumentsTab: React.FC<Props> = ({ accentColor = 'default' }) => {
  const [documents, setDocuments] = useState<DocumentItem[]>(INITIAL_DOCUMENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'ready' | 'processing'>('all');
  const [activeQAScope, setActiveQAScope] = useState<string | null>(null); // null = library view, 'all' or doc ID = QA view
  
  // Document action modals
  const [activeMenuDocId, setActiveMenuDocId] = useState<string | null>(null);
  const [selectedDocDetails, setSelectedDocDetails] = useState<DocumentItem | null>(null);
  const [renamingDoc, setRenamingDoc] = useState<DocumentItem | null>(null);
  const [renameDocName, setRenameDocName] = useState('');
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadCategory, setUploadCategory] = useState('Procurement');
  const [uploadingProgress, setUploadingProgress] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeAccent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.default;

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 2000);
  };

  // If in QA mode, render dedicated Document Q&A screen!
  if (activeQAScope !== null) {
    return (
      <DocumentQAScreen
        documents={documents}
        initialDocScope={activeQAScope}
        onBack={() => setActiveQAScope(null)}
        accentColor={accentColor}
      />
    );
  }

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.category && doc.category.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (!matchesSearch) return false;
    if (activeFilter === 'ready') return doc.status === 'indexed' || doc.status === 'ready';
    if (activeFilter === 'processing') return doc.status === 'processing' || doc.status === 'uploading';
    return true;
  });

  const handleStartRename = (doc: DocumentItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setRenamingDoc(doc);
    setRenameDocName(doc.name);
    setActiveMenuDocId(null);
  };

  const handleSaveRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingDoc || !renameDocName.trim()) return;

    setDocuments((prev) =>
      prev.map((d) => (d.id === renamingDoc.id ? { ...d, name: renameDocName.trim() } : d))
    );
    setRenamingDoc(null);
    showToast('Document renamed');
  };

  const handleDeleteDoc = (docId: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
    setDeletingDocId(null);
    setActiveMenuDocId(null);
    setSelectedDocDetails(null);
    showToast('Document deleted');
  };

  const handleRetryProcessing = (docId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? { ...d, status: 'processing', progress: 25, error: undefined }
          : d
      )
    );
    showToast('Retrying vector indexing...');

    setTimeout(() => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId
            ? { ...d, status: 'indexed', progress: 100, chunksCount: 48 }
            : d
        )
      );
      showToast('Document indexed successfully ✓');
    }, 2000);
  };

  const handleUploadSimulate = (docName: string, type: 'pdf' | 'docx' | 'xlsx' | 'txt') => {
    setShowUploadModal(false);
    setUploadingProgress(10);
    showToast('Uploading document...');

    const newDocId = `doc-${Date.now()}`;
    const newDoc: DocumentItem = {
      id: newDocId,
      name: docName,
      size: '2.8 MB',
      type: type,
      uploadedAt: 'Just now',
      status: 'uploading',
      progress: 20,
      category: uploadCategory,
      description: 'Uploaded via enterprise portal for vector indexing.',
      previewSnippet: 'Generating text embeddings and vector indexing in progress...',
    };

    setDocuments((prev) => [newDoc, ...prev]);

    // Progress step 1
    setTimeout(() => {
      setUploadingProgress(55);
      setDocuments((prev) =>
        prev.map((d) => (d.id === newDocId ? { ...d, status: 'processing', progress: 65 } : d))
      );
    }, 800);

    // Progress step 2: complete
    setTimeout(() => {
      setUploadingProgress(null);
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === newDocId
            ? {
                ...d,
                status: 'indexed',
                progress: 100,
                chunksCount: 32,
                previewSnippet: 'Document successfully parsed and indexed into pgvector.',
              }
            : d
        )
      );
      showToast('Document indexed and ready for Q&A ✓');
    }, 1800);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-left bg-[#F8F7F4] dark:bg-[#0C0C0E] relative">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold shadow-lg animate-fade-in pointer-events-none">
          {toastMessage}
        </div>
      )}

      {/* Global Knowledge Base Hero Banner */}
      <div className="p-3 bg-white dark:bg-[#16161A] border-b border-[#E6E2D8] dark:border-[#33333D] shrink-0">
        <div
          className="p-3.5 rounded-2xl border flex items-center justify-between shadow-xs transition"
          style={{
            backgroundColor: activeAccent.lightContainer,
            borderColor: `${activeAccent.color}33`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className="w-10 h-10 rounded-xl text-white flex items-center justify-center shadow-xs shrink-0"
              style={{
                background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
              }}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <span>Ask Knowledge Base</span>
              </h3>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
                Search semantic insights across all {documents.length} indexed files
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveQAScope('all')}
            style={{
              background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
            }}
            className="px-3 py-1.5 rounded-xl text-white text-xs font-bold flex items-center gap-1 shadow-xs hover:opacity-95 transition shrink-0 ml-2"
          >
            <span>Ask AI</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="px-3.5 pt-3 pb-2 space-y-2 bg-[#F8F7F4] dark:bg-[#0C0C0E] shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-2xs">
            <Search className="w-3.5 h-3.5 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by file name or category..."
              className="w-full bg-transparent text-xs font-medium focus:outline-none text-zinc-900 dark:text-zinc-100"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')}>
                <X className="w-3 h-3 text-zinc-400" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowUploadModal(true)}
            style={{ backgroundColor: activeAccent.color }}
            className="p-2 rounded-xl text-white flex items-center justify-center shadow-xs hover:opacity-90 transition shrink-0"
            title="Upload Document"
          >
            <Upload className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { key: 'all', label: `All Files (${documents.length})` },
              {
                key: 'ready',
                label: `Ready (${documents.filter((d) => d.status === 'indexed' || d.status === 'ready').length})`,
              },
              {
                key: 'processing',
                label: `Processing (${documents.filter((d) => d.status === 'processing' || d.status === 'uploading').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                activeFilter === tab.key
                  ? 'text-white shadow-2xs'
                  : 'bg-white dark:bg-[#16161A] text-zinc-600 dark:text-zinc-400 border border-[#E6E2D8] dark:border-[#33333D]'
              }`}
              style={{
                backgroundColor: activeFilter === tab.key ? activeAccent.color : undefined,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Documents List */}
      <div className="flex-1 overflow-y-auto px-3.5 py-1 space-y-2.5">
        {filteredDocs.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-[#16161A] rounded-2xl border border-[#E6E2D8] dark:border-[#33333D] my-4">
            <Layers className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
            <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              No documents found
            </h4>
            <p className="text-[11px] text-zinc-400 mt-1">
              Try searching with another query or upload a new file.
            </p>
          </div>
        ) : (
          filteredDocs.map((doc) => {
            const isMenuOpen = activeMenuDocId === doc.id;
            const isReady = doc.status === 'indexed' || doc.status === 'ready';
            const isProcessing = doc.status === 'processing' || doc.status === 'uploading';
            const isFailed = doc.status === 'failed';

            return (
              <div
                key={doc.id}
                onClick={() => setSelectedDocDetails(doc)}
                className="p-3 rounded-2xl bg-white dark:bg-[#16161A] border border-[#E6E2D8] dark:border-[#33333D] shadow-2xs hover:border-zinc-400 dark:hover:border-zinc-600 transition cursor-pointer relative"
              >
                <div className="flex items-start gap-3">
                  {/* File Type Icon */}
                  <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0 font-bold text-xs">
                    {doc.type === 'pdf' ? (
                      <span className="text-red-500 font-extrabold text-[10px]">PDF</span>
                    ) : doc.type === 'xlsx' ? (
                      <span className="text-emerald-500 font-extrabold text-[10px]">XLS</span>
                    ) : doc.type === 'docx' ? (
                      <span className="text-blue-500 font-extrabold text-[10px]">DOC</span>
                    ) : (
                      <FileText className="w-4 h-4 text-zinc-400" />
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {doc.name}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-400 font-medium mt-0.5">
                      <span>{doc.size}</span>
                      <span>•</span>
                      <span>{doc.uploadedAt}</span>
                      {doc.category && (
                        <>
                          <span>•</span>
                          <span className="px-1.5 py-0.2 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                            {doc.category}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Status Display */}
                    <div className="mt-2 flex items-center justify-between">
                      {isReady && (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Ready ({doc.chunksCount || 32} vectors)</span>
                        </div>
                      )}

                      {isProcessing && (
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-500">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          <span>Processing vector indexing ({doc.progress || 50}%)</span>
                        </div>
                      )}

                      {isFailed && (
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-red-500">
                          <AlertCircle className="w-3 h-3" />
                          <span>Processing failed</span>
                        </div>
                      )}

                      {/* Quick Q&A Button */}
                      {isReady && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveQAScope(doc.id);
                          }}
                          style={{
                            color: activeAccent.color,
                          }}
                          className="flex items-center gap-1 text-[11px] font-bold hover:underline"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Ask AI</span>
                        </button>
                      )}

                      {isFailed && (
                        <button
                          onClick={(e) => handleRetryProcessing(doc.id, e)}
                          className="flex items-center gap-1 text-[11px] font-bold text-amber-600 hover:underline"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Retry</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Overflow 3-dots */}
                  <div className="relative shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenuDocId(isMenuOpen ? null : doc.id);
                      }}
                      className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>

                    {isMenuOpen && (
                      <div
                        className="absolute right-0 top-6 w-32 bg-white dark:bg-[#1F1F24] rounded-xl border border-[#E6E2D8] dark:border-[#33333D] shadow-xl py-1 z-30 divide-y divide-zinc-100 dark:divide-zinc-800"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => {
                            setSelectedDocDetails(doc);
                            setActiveMenuDocId(null);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Details</span>
                        </button>
                        {isReady && (
                          <button
                            onClick={() => {
                              setActiveQAScope(doc.id);
                              setActiveMenuDocId(null);
                            }}
                            className="w-full px-3 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>Ask AI</span>
                          </button>
                        )}
                        <button
                          onClick={(e) => handleStartRename(doc, e)}
                          className="w-full px-3 py-1.5 text-left text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Rename</span>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingDocId(doc.id);
                            setActiveMenuDocId(null);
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
              </div>
            );
          })
        )}
      </div>

      {/* Document Details Modal */}
      {selectedDocDetails && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedDocDetails(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-t-3xl sm:rounded-3xl border border-[#E6E2D8] dark:border-[#33333D] p-5 text-left shadow-2xl space-y-4 animate-slide-up max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-xs"
                  style={{ backgroundColor: activeAccent.color }}
                >
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 truncate max-w-[200px]">
                    {selectedDocDetails.name}
                  </h4>
                  <p className="text-[10px] text-zinc-400">Document Overview & Metadata</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDocDetails(null)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Description & Preview */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                Summary & Snippet
              </div>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed bg-zinc-50 dark:bg-zinc-900 p-2.5 rounded-xl border border-zinc-200/60 dark:border-zinc-800/80">
                {selectedDocDetails.previewSnippet || selectedDocDetails.description}
              </p>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/80">
                <span className="text-[10px] font-bold text-zinc-400 block">File Size</span>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {selectedDocDetails.size}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/80">
                <span className="text-[10px] font-bold text-zinc-400 block">Category</span>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {selectedDocDetails.category || 'General'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/80">
                <span className="text-[10px] font-bold text-zinc-400 block">Vector Chunks</span>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {selectedDocDetails.chunksCount || 0} chunks (pgvector)
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800/80">
                <span className="text-[10px] font-bold text-zinc-400 block">Indexing Status</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {selectedDocDetails.status === 'indexed' ? '✓ Indexed' : selectedDocDetails.status}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => {
                  setActiveQAScope(selectedDocDetails.id);
                  setSelectedDocDetails(null);
                }}
                style={{
                  background: `linear-gradient(135deg, ${activeAccent.gradientStart}, ${activeAccent.gradientEnd})`,
                }}
                className="w-full py-2.5 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Ask AI About This Document</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => handleStartRename(selectedDocDetails, e)}
                  className="flex-1 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-xs font-bold flex items-center justify-center gap-1 hover:bg-zinc-200/60 transition"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Rename</span>
                </button>
                <button
                  onClick={() => {
                    setDeletingDocId(selectedDocDetails.id);
                    setSelectedDocDetails(null);
                  }}
                  className="py-2 px-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 text-xs font-bold flex items-center justify-center gap-1 hover:bg-red-100 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowUploadModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#16161A] rounded-t-3xl sm:rounded-3xl border border-[#E6E2D8] dark:border-[#33333D] p-5 text-left shadow-2xl space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
                Upload New Document
              </h4>
              <button onClick={() => setShowUploadModal(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                Document Category
              </label>
              <div className="flex gap-2">
                {['Procurement', 'Finance', 'Health Audit', 'Guidelines'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setUploadCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      uploadCategory === cat
                        ? 'text-white'
                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                    }`}
                    style={{
                      backgroundColor: uploadCategory === cat ? activeAccent.color : undefined,
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                Select File to Simulate Upload
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleUploadSimulate('New_Audit_Evaluation_Criteria.pdf', 'pdf')
                  }
                  className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center gap-2 hover:border-zinc-400 transition"
                >
                  <div className="w-8 h-8 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200">
                    PDF Document
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleUploadSimulate('Vendor_Pricing_Benchmark_2025.xlsx', 'xlsx')
                  }
                  className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center gap-2 hover:border-zinc-400 transition"
                >
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200">
                    Excel Sheet
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rename Dialog */}
      {renamingDoc && (
        <div
          className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRenamingDoc(null)}
        >
          <div
            className="w-full max-w-xs bg-white dark:bg-[#16161A] rounded-2xl border border-[#E6E2D8] dark:border-[#33333D] p-4 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mb-2">
              Rename Document
            </h4>
            <form onSubmit={handleSaveRename} className="space-y-3">
              <input
                type="text"
                value={renameDocName}
                onChange={(e) => setRenameDocName(e.target.value)}
                className="w-full p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none text-zinc-900 dark:text-zinc-100"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenamingDoc(null)}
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
      {deletingDocId && (
        <div
          className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeletingDocId(null)}
        >
          <div
            className="w-full max-w-xs bg-white dark:bg-[#16161A] rounded-2xl border border-[#E6E2D8] dark:border-[#33333D] p-4 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mb-1">
              Delete Document?
            </h4>
            <p className="text-[11px] text-zinc-500 mb-4 leading-relaxed">
              This will remove the file and all associated pgvector embedding records.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingDocId(null)}
                className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteDoc(deletingDocId)}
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
