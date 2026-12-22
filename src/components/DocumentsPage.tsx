import { Eye, FileText, Search, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import type { AgreementDocument } from '../../shared/types.ts';
import { ClauseEmptyState } from './RiskUI.tsx';

interface DocumentsPageProps {
  documents: AgreementDocument[];
  onOpenDocument: (docId: string) => void;
  onDeleteDocument: (docId: string) => Promise<void>;
  onNavigateUpload: () => void;
}

export function DocumentsPage({
  documents,
  onOpenDocument,
  onDeleteDocument,
  onNavigateUpload,
}: DocumentsPageProps) {
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = documents.filter((d) =>
    d.name.toLowerCase().includes(query.trim().toLowerCase()) ||
    d.language.toLowerCase().includes(query.trim().toLowerCase())
  );

  async function handleConfirmDelete(id: string) {
    setDeletingId(id);
    try {
      await onDeleteDocument(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  return (
    <div className="space-y-6 animate-soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
            My Documents
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Reopen saved rental agreement analyses, download reports, or safely delete files.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateUpload}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] rounded-lg transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          Upload New
        </button>
      </div>

      {documents.length === 0 ? (
        <ClauseEmptyState
          title="Your document library is empty"
          description="Upload a rental agreement to analyze risks, dates, missing clauses, and fairness."
          actionLabel="Upload Agreement"
          onAction={onNavigateUpload}
          icon={<FileText className="w-5 h-5" />}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center gap-3">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents by name or language..."
              className="w-full text-sm text-[#0F1D3A] placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-5">Document Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">Upload Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Language</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Risk Clauses</th>
                  <th className="py-3 px-5 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((doc) => {
                  const highCount = doc.analysis.clauses.filter(
                    (c) => c.riskLevel === 'RED'
                  ).length;
                  const medCount = doc.analysis.clauses.filter(
                    (c) => c.riskLevel === 'ORANGE'
                  ).length;

                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 max-w-xs">
                        <p className="font-semibold text-[#0F1D3A] truncate">
                          {doc.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {doc.originalFileName} · {doc.pageCount} pg
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {doc.language}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-emerald-700 whitespace-nowrap">
                        {doc.isDemoSample ? 'Demo Sample' : 'Analyzed'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-red-700">
                          {highCount} high
                        </span>
                        <span className="text-slate-400"> · </span>
                        <span className="text-amber-700">{medCount} med</span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {confirmDeleteId === doc.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(doc.id)}
                              disabled={deletingId === doc.id}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer disabled:opacity-60"
                            >
                              {deletingId === doc.id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-[#0F1D3A] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1D3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Report
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(doc.id)}
                              aria-label={`Delete ${doc.name}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      No documents match &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
