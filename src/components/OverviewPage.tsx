import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  Upload,
} from 'lucide-react';
import type {
  ActivityItem,
  AgreementDocument,
  ReminderItem,
  UserProfile,
} from '../../shared/types.ts';
import { ClauseEmptyState } from './RiskUI.tsx';

interface OverviewPageProps {
  user: UserProfile;
  documents: AgreementDocument[];
  reminders: ReminderItem[];
  activities: ActivityItem[];
  onOpenDocument: (docId: string) => void;
  onNavigate: (tab: string) => void;
}

export function OverviewPage({
  user,
  documents,
  reminders,
  activities,
  onOpenDocument,
  onNavigate,
}: OverviewPageProps) {
  const totalDocs = documents.length;
  const analyzedDocs = documents.filter((d) => d.status === 'analyzed' || d.status === 'demo').length;

  const redClauses = documents.reduce(
    (sum, doc) => sum + doc.analysis.clauses.filter((c) => c.riskLevel === 'RED').length,
    0
  );
  const orangeClauses = documents.reduce(
    (sum, doc) => sum + doc.analysis.clauses.filter((c) => c.riskLevel === 'ORANGE').length,
    0
  );
  const greenClauses = documents.reduce(
    (sum, doc) => sum + doc.analysis.clauses.filter((c) => c.riskLevel === 'GREEN').length,
    0
  );
  const totalClauses = redClauses + orangeClauses + greenClauses;

  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingDeadlines = documents.flatMap((doc) =>
    doc.analysis.deadlines
      .filter((d) => d.date && d.date >= todayStr)
      .map((d) => ({ ...d, documentId: doc.id, documentName: doc.name }))
  ).sort((a, b) => a.date.localeCompare(b.date));

  const pendingReminders = reminders.filter((r) => !r.completed && r.dueDate >= todayStr);

  return (
    <div className="space-y-6 animate-soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
            Welcome back, {user.fullName.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review risk summaries, approaching lease deadlines, and recent agreement analyses.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] rounded-lg transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Upload className="w-4 h-4" />
          Upload Agreement
        </button>
      </div>

      {/* 4 Overview Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Total Documents</span>
            <FileText className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#0F1D3A] tabular-nums">
            {totalDocs}
          </p>
          <p className="text-xs text-slate-500 mt-1">Saved in your library</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Documents Analyzed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-3xl font-bold text-[#0F1D3A] tabular-nums">
            {analyzedDocs}
          </p>
          <p className="text-xs text-slate-500 mt-1">With source citations</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">High-Risk Clauses</span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <p className="font-display text-3xl font-bold text-red-700 tabular-nums">
            {redClauses}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {orangeClauses} medium risk noted
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Upcoming Deadlines</span>
            <CalendarClock className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#0F1D3A] tabular-nums">
            {upcomingDeadlines.length + pendingReminders.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {pendingReminders.length} active reminders
          </p>
        </div>
      </div>

      {documents.length === 0 ? (
        <ClauseEmptyState
          title="No rental agreements uploaded yet"
          description="Upload a PDF, DOCX, TXT, or scanned agreement photo to generate your risk heatmap, deadline radar, missing clause checklist, and negotiation drafts."
          actionLabel="Analyze First Agreement"
          onAction={() => onNavigate('upload')}
          icon={<Upload className="w-5 h-5" />}
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Recent Documents + Risk Summary Chart */}
          <div className="lg:col-span-7 space-y-6">
            {/* Risk Summary Chart */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-[#0F1D3A]">
                    Risk Summary Across Clauses
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {totalClauses} total clauses reviewed across {totalDocs} document
                    {totalDocs === 1 ? '' : 's'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('risk')}
                  className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open Heatmap
                </button>
              </div>

              {totalClauses > 0 ? (
                <div className="space-y-4">
                  {/* Horizontal stacked proportional SVG/div bar */}
                  <div className="w-full h-7 rounded-lg overflow-hidden flex bg-slate-100">
                    {redClauses > 0 && (
                      <div
                        style={{ width: `${(redClauses / totalClauses) * 100}%` }}
                        className="bg-red-600 h-full transition-all"
                        title={`High Risk: ${redClauses}`}
                      />
                    )}
                    {orangeClauses > 0 && (
                      <div
                        style={{ width: `${(orangeClauses / totalClauses) * 100}%` }}
                        className="bg-amber-500 h-full transition-all"
                        title={`Medium Risk: ${orangeClauses}`}
                      />
                    )}
                    {greenClauses > 0 && (
                      <div
                        style={{ width: `${(greenClauses / totalClauses) * 100}%` }}
                        className="bg-emerald-600 h-full transition-all"
                        title={`Low Apparent Risk: ${greenClauses}`}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                    <div>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-red-600 inline-block" />
                        High Risk
                      </p>
                      <p className="font-mono text-lg font-semibold text-[#0F1D3A] tabular-nums mt-1">
                        {redClauses}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                        Medium Risk
                      </p>
                      <p className="font-mono text-lg font-semibold text-[#0F1D3A] tabular-nums mt-1">
                        {orangeClauses}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                        Low Apparent Risk
                      </p>
                      <p className="font-mono text-lg font-semibold text-[#0F1D3A] tabular-nums mt-1">
                        {greenClauses}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">No clauses analyzed yet.</p>
              )}
            </div>

            {/* Recent Documents */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#0F1D3A]">
                  Recent Documents
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-slate-200">
                {documents.slice(0, 5).map((doc) => {
                  const highCount = doc.analysis.clauses.filter(
                    (c) => c.riskLevel === 'RED'
                  ).length;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onOpenDocument(doc.id)}
                      className="w-full px-6 py-4 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F1D3A] truncate">
                          {doc.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {doc.language} · {doc.pageCount} page
                          {doc.pageCount === 1 ? '' : 's'} ·{' '}
                          {new Date(doc.createdAt).toLocaleDateString()}
                          {doc.isDemoSample ? ' · Sample Demo' : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-xs font-medium text-red-700 tabular-nums whitespace-nowrap">
                          {highCount} high risk
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Upcoming Deadlines + Recent Activities */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#0F1D3A]">
                  Upcoming Deadlines
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('deadlines')}
                  className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                >
                  Deadline Radar
                </button>
              </div>
              {upcomingDeadlines.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">
                  No dated future deadlines detected yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {upcomingDeadlines.slice(0, 5).map((item) => (
                    <button
                      key={`${item.documentId}-${item.id}`}
                      type="button"
                      onClick={() => {
                        onOpenDocument(item.documentId);
                        onNavigate('deadlines');
                      }}
                      className="w-full px-6 py-3.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[#0F1D3A] truncate">
                          {item.title}
                        </p>
                        <span className="font-mono text-xs text-[#6D28D9] tabular-nums whitespace-nowrap shrink-0">
                          {item.displayDate}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {item.documentName} · Page {item.page}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-semibold text-[#0F1D3A]">
                  Recent Activities
                </h2>
              </div>
              {activities.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">No recent activity yet.</p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {activities.slice(0, 6).map((act) => (
                    <div key={act.id} className="px-6 py-3.5 flex items-start gap-3">
                      <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F1D3A]">
                          {act.action}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                          {act.detail}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          {new Date(act.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
