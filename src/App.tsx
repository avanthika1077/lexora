/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AlertTriangle,
  CalendarClock,
  CheckSquare,
  FileDiff,
  FileText,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Scale,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type {
  ActivityItem,
  AgreementDocument,
  ReminderItem,
  UserProfile,
  WhatIfResult,
} from '../shared/types.ts';
import { AuthPages } from './components/AuthPages.tsx';
import { DeadlineRadarPage } from './components/DeadlineRadarPage.tsx';
import { DocumentsPage } from './components/DocumentsPage.tsx';
import { FairnessPage } from './components/FairnessPage.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { MissingClausesPage } from './components/MissingClausesPage.tsx';
import { NegotiationPage } from './components/NegotiationPage.tsx';
import { OverviewPage } from './components/OverviewPage.tsx';
import { RiskAnalysisPage } from './components/RiskAnalysisPage.tsx';
import { SettingsPage } from './components/SettingsPage.tsx';
import { ToastStack, type ToastMessage } from './components/Toast.tsx';
import { UploadPage } from './components/UploadPage.tsx';
import { VersionDiffPage } from './components/VersionDiffPage.tsx';
import { WhatIfPage } from './components/WhatIfPage.tsx';
import { api, setApiToken } from './lib/api.ts';

type PublicView = 'landing' | 'login' | 'signup';
type AppTab =
  | 'overview'
  | 'upload'
  | 'documents'
  | 'deadlines'
  | 'risk'
  | 'whatif'
  | 'missing'
  | 'fairness'
  | 'diff'
  | 'negotiation'
  | 'settings';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Agreement', icon: Upload },
  { id: 'documents', label: 'My Documents', icon: FileText },
  { id: 'deadlines', label: 'Deadline Radar', icon: CalendarClock },
  { id: 'risk', label: 'Risk Analysis', icon: AlertTriangle },
  { id: 'whatif', label: 'What-If Simulator', icon: GitBranch },
  { id: 'missing', label: 'Missing Clauses', icon: CheckSquare },
  { id: 'fairness', label: 'Fairness Check', icon: Scale },
  { id: 'diff', label: 'Version Comparison', icon: FileDiff },
  { id: 'negotiation', label: 'Negotiation Helper', icon: MessageSquareText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [publicView, setPublicView] = useState<PublicView>('landing');
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [documents, setDocuments] = useState<AgreementDocument[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [whatIfHistory, setWhatIfHistory] = useState<WhatIfResult[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: 'success' | 'error' | 'info', text: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const loadWorkspaceData = useCallback(async () => {
    setLoadingWorkspace(true);
    try {
      const data = await api.getDashboard();
      setDocuments(data.documents);
      setReminders(data.reminders);
      setActivities(data.activities);
      setSelectedDocId((prev) =>
        prev && data.documents.some((d) => d.id === prev)
          ? prev
          : data.documents[0]?.id || null
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load workspace.');
    } finally {
      setLoadingWorkspace(false);
    }
  }, [notify]);

  // Load What-If history whenever selected doc changes
  useEffect(() => {
    if (!user || !selectedDocId) {
      setWhatIfHistory([]);
      return;
    }
    let cancelled = false;
    api
      .getDocument(selectedDocId)
      .then((res) => {
        if (!cancelled) setWhatIfHistory(res.whatIfHistory || []);
      })
      .catch(() => {
        if (!cancelled) setWhatIfHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user, selectedDocId]);

  const handleAuthenticated = useCallback(
    async (authedUser: UserProfile, token: string) => {
      setApiToken(token);
      setUser(authedUser);
      setActiveTab('overview');
      await loadWorkspaceData();
    },
    [loadWorkspaceData]
  );

  const handleTryDemo = useCallback(async () => {
    setDemoLoading(true);
    try {
      const res = await api.demoLogin();
      await handleAuthenticated(res.user, res.token);
      notify('info', 'Exploring the ClauseClear Demo Account with a preloaded lease.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Demo login unavailable.');
    } finally {
      setDemoLoading(false);
    }
  }, [handleAuthenticated, notify]);

  const handleLogout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Clear local state regardless
    }
    setApiToken(null);
    setUser(null);
    setDocuments([]);
    setReminders([]);
    setActivities([]);
    setWhatIfHistory([]);
    setSelectedDocId(null);
    setPublicView('landing');
    notify('info', 'You have been logged out safely.');
  }, [notify]);

  const handleAnalysisComplete = useCallback(
    (doc: AgreementDocument) => {
      setDocuments((prev) => [doc, ...prev]);
      setSelectedDocId(doc.id);
      setWhatIfHistory([]);
      setActiveTab('risk');
      loadWorkspaceData().catch(() => {});
    },
    [loadWorkspaceData]
  );

  const handleDeleteDocument = useCallback(
    async (docId: string) => {
      try {
        await api.deleteDocument(docId);
        setDocuments((prev) => {
          const next = prev.filter((d) => d.id !== docId);
          setSelectedDocId((curr) => (curr === docId ? next[0]?.id || null : curr));
          return next;
        });
        setReminders((prev) => prev.filter((r) => r.documentId !== docId));
        notify('info', 'Document deleted from your account.');
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Delete failed.');
      }
    },
    [notify]
  );

  const activeDocument =
    documents.find((d) => d.id === selectedDocId) || documents[0] || null;

  // Unauthenticated Routes
  if (!user) {
    return (
      <>
        {publicView === 'landing' ? (
          <LandingPage
            onNavigateAuth={(mode) => setPublicView(mode)}
            onTryDemo={handleTryDemo}
            demoLoading={demoLoading}
          />
        ) : (
          <AuthPages
            mode={publicView}
            onSwitchMode={(mode) => setPublicView(mode)}
            onBackHome={() => setPublicView('landing')}
            onAuthenticated={handleAuthenticated}
            onNotify={notify}
          />
        )}
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const currentNavLabel =
    NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Overview';

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#0F1D3A] text-white">
      <div className="px-6 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveTab('overview');
            setMobileNavOpen(false);
          }}
          className="font-display font-bold text-lg tracking-tight text-white cursor-pointer whitespace-nowrap"
        >
          ClauseClear
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1 text-slate-300 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer text-left ${
                active
                  ? 'bg-[#6D28D9] text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 shrink-0">
        <div className="px-3 py-2 mb-1">
          <p className="text-sm font-medium text-white truncate">{user.fullName}</p>
          <p className="text-xs text-slate-400 truncate">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30 no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#091224]/60 backdrop-blur-xs no-print"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#0F1D3A] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">ClauseClear</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F1D3A] truncate">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {documents.length > 0 && activeTab !== 'upload' && activeTab !== 'diff' && activeTab !== 'settings' && (
              <select
                aria-label="Select active rental agreement"
                value={activeDocument?.id || ''}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="max-w-[180px] sm:max-w-[260px] text-xs font-medium text-[#0F1D3A] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#6D28D9]"
              >
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </header>

        {/* Active Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loadingWorkspace && documents.length === 0 ? (
            <div className="space-y-4">
              <div className="h-8 w-56 bg-slate-200 rounded-md animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewPage
                  user={user}
                  documents={documents}
                  reminders={reminders}
                  activities={activities}
                  onOpenDocument={(id) => {
                    setSelectedDocId(id);
                    setActiveTab('risk');
                  }}
                  onNavigate={(tab) => setActiveTab(tab as AppTab)}
                />
              )}
              {activeTab === 'upload' && (
                <UploadPage
                  defaultLanguage={user.preferredLanguage}
                  onAnalysisComplete={handleAnalysisComplete}
                  onNotify={notify}
                />
              )}
              {activeTab === 'documents' && (
                <DocumentsPage
                  documents={documents}
                  onOpenDocument={(id) => {
                    setSelectedDocId(id);
                    setActiveTab('risk');
                  }}
                  onDeleteDocument={handleDeleteDocument}
                  onNavigateUpload={() => setActiveTab('upload')}
                />
              )}
              {activeTab === 'deadlines' && (
                <DeadlineRadarPage
                  document={activeDocument}
                  reminders={reminders}
                  onRemindersChange={setReminders}
                  onNavigateUpload={() => setActiveTab('upload')}
                  onNotify={notify}
                />
              )}
              {activeTab === 'risk' && (
                <RiskAnalysisPage
                  document={activeDocument}
                  whatIfHistory={whatIfHistory}
                  anonymizeReports={user.privacy.anonymizeReports}
                  onNavigateUpload={() => setActiveTab('upload')}
                  onNotify={notify}
                />
              )}
              {activeTab === 'whatif' && (
                <WhatIfPage
                  document={activeDocument}
                  history={whatIfHistory}
                  defaultLanguage={user.preferredLanguage}
                  onResultAdded={(res) => setWhatIfHistory((prev) => [res, ...prev])}
                  onNavigateUpload={() => setActiveTab('upload')}
                  onNotify={notify}
                />
              )}
              {activeTab === 'missing' && (
                <MissingClausesPage
                  document={activeDocument}
                  onNavigateUpload={() => setActiveTab('upload')}
                />
              )}
              {activeTab === 'fairness' && (
                <FairnessPage
                  document={activeDocument}
                  onNavigateUpload={() => setActiveTab('upload')}
                />
              )}
              {activeTab === 'diff' && (
                <VersionDiffPage
                  documents={documents}
                  defaultLanguage={user.preferredLanguage}
                  onNotify={notify}
                />
              )}
              {activeTab === 'negotiation' && (
                <NegotiationPage
                  document={activeDocument}
                  onNavigateUpload={() => setActiveTab('upload')}
                  onNotify={notify}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsPage
                  user={user}
                  onUserUpdated={setUser}
                  onLogout={handleLogout}
                  onAccountDeleted={handleLogout}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
