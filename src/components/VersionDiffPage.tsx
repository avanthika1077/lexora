import { diffLines } from 'diff';
import { FileDiff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import type {
  AgreementDocument,
  SupportedLanguage,
  VersionComparisonResult,
} from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { RiskIndicator } from './RiskUI.tsx';

interface VersionDiffPageProps {
  documents: AgreementDocument[];
  defaultLanguage: SupportedLanguage;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function VersionDiffPage({
  documents,
  defaultLanguage,
  onNotify,
}: VersionDiffPageProps) {
  const [oldTitle, setOldTitle] = useState('Original Version');
  const [newTitle, setNewTitle] = useState('New Version');
  const [oldText, setOldText] = useState('');
  const [newText, setNewText] = useState('');
  const [oldFile, setOldFile] = useState<File | null>(null);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [result, setResult] = useState<VersionComparisonResult | null>(null);
  const [comparedOldText, setComparedOldText] = useState('');
  const [comparedNewText, setComparedNewText] = useState('');
  const [error, setError] = useState('');

  async function handleLoadDemoPair() {
    setLoadingDemo(true);
    setError('');
    try {
      const tpl = await api.getDemoTemplates();
      setOldTitle(tpl.originalTitle);
      setOldText(tpl.originalText);
      setNewTitle(tpl.revisedTitle);
      setNewText(tpl.revisedText);
      setOldFile(null);
      setNewFile(null);
      onNotify('info', 'Loaded Original Draft vs Revised Draft v2. Click Compare Versions.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load demo drafts.');
    } finally {
      setLoadingDemo(false);
    }
  }

  async function handleCompare() {
    setError('');
    const formData = new FormData();
    formData.append('oldTitle', oldTitle.trim() || 'Original Version');
    formData.append('newTitle', newTitle.trim() || 'New Version');
    formData.append('language', defaultLanguage);

    if (oldFile) {
      formData.append('oldFile', oldFile);
    } else {
      formData.append('oldText', oldText);
    }

    if (newFile) {
      formData.append('newFile', newFile);
    } else {
      formData.append('newText', newText);
    }

    setLoading(true);
    try {
      const res = await api.compareVersions(formData);
      setResult(res.comparison);
      setComparedOldText(res.oldText);
      setComparedNewText(res.newText);
      onNotify('success', 'Version comparison complete.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  }

  const lineChanges =
    comparedOldText && comparedNewText
      ? diffLines(comparedOldText, comparedNewText)
      : [];

  return (
    <div className="space-y-6 animate-soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6D28D9] mb-1">Version Difference</p>
          <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
            Compare Two Agreement Versions
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Inspect added clauses (green), removed clauses (red), and changes to rent, deposit, notice period, and penalties.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadDemoPair}
          disabled={loadingDemo || loading}
          className="px-4 py-2 text-sm font-medium text-[#6D28D9] bg-[#F5F3FF] border border-[#DDD6FE] hover:bg-[#EDE9FE] rounded-lg cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          {loadingDemo ? 'Loading...' : 'Load Demo v1 vs v2'}
        </button>
      </div>

      {/* Inputs */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <input
              type="text"
              value={oldTitle}
              onChange={(e) => setOldTitle(e.target.value)}
              className="text-sm font-semibold text-[#0F1D3A] bg-transparent border-b border-transparent focus:border-[#6D28D9] focus:outline-none"
            />
            {documents.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  const found = documents.find((d) => d.id === e.target.value);
                  if (found) {
                    setOldTitle(found.name);
                    setOldText(found.extractedText);
                    setOldFile(null);
                  }
                }}
                className="text-xs border border-slate-200 rounded-md px-2 py-1 text-slate-600"
              >
                <option value="">Pick saved doc...</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name.slice(0, 32)}
                  </option>
                ))}
              </select>
            )}
          </div>
          <textarea
            rows={7}
            value={oldText}
            onChange={(e) => {
              setOldText(e.target.value);
              setOldFile(null);
            }}
            placeholder="Paste original agreement text here, or upload a TXT/DOCX below..."
            className="w-full px-3 py-2 text-xs font-mono leading-relaxed border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
          />
          <input
            type="file"
            accept=".txt,.docx"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setOldFile(f);
              if (f) setOldTitle(f.name);
            }}
            className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-slate-100 file:text-[#0F1D3A] hover:file:bg-slate-200"
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="text-sm font-semibold text-[#0F1D3A] bg-transparent border-b border-transparent focus:border-[#6D28D9] focus:outline-none"
            />
            {documents.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  const found = documents.find((d) => d.id === e.target.value);
                  if (found) {
                    setNewTitle(found.name);
                    setNewText(found.extractedText);
                    setNewFile(null);
                  }
                }}
                className="text-xs border border-slate-200 rounded-md px-2 py-1 text-slate-600"
              >
                <option value="">Pick saved doc...</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name.slice(0, 32)}
                  </option>
                ))}
              </select>
            )}
          </div>
          <textarea
            rows={7}
            value={newText}
            onChange={(e) => {
              setNewText(e.target.value);
              setNewFile(null);
            }}
            placeholder="Paste revised agreement text here, or upload a TXT/DOCX below..."
            className="w-full px-3 py-2 text-xs font-mono leading-relaxed border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
          />
          <input
            type="file"
            accept=".txt,.docx"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setNewFile(f);
              if (f) setNewTitle(f.name);
            }}
            className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-slate-100 file:text-[#0F1D3A] hover:file:bg-slate-200"
          />
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleCompare}
          disabled={loading}
          className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] disabled:opacity-60 rounded-lg cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FileDiff className="w-4 h-4" />
          )}
          {loading ? 'Comparing Versions...' : 'Compare Versions'}
        </button>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F1D3A]">
              Comparison Summary
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">{result.summary}</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Rent Change</p>
                <p className="text-sm font-medium text-[#0F1D3A] mt-1">
                  {result.keyChanges.rentChange}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Deposit Change</p>
                <p className="text-sm font-medium text-[#0F1D3A] mt-1">
                  {result.keyChanges.depositChange}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Notice Period</p>
                <p className="text-sm font-medium text-[#0F1D3A] mt-1">
                  {result.keyChanges.noticePeriodChange}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Penalties</p>
                <p className="text-sm font-medium text-[#0F1D3A] mt-1">
                  {result.keyChanges.penaltyChange}
                </p>
              </div>
            </div>
          </div>

          {/* Clause-by-clause Side-by-Side Comparison */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#0F1D3A]">
              Old Version | New Version — Key Clause Impacts
            </h3>
            {result.changes.map((chg, idx) => (
              <div
                key={`${chg.title}-${idx}`}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#6D28D9]">
                      {chg.category}
                    </span>
                    <span className="text-sm font-semibold text-[#0F1D3A]">
                      {chg.title}
                    </span>
                  </div>
                  <RiskIndicator level={chg.severity} />
                </div>
                <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                  <div className="p-4 bg-red-50/35">
                    <p className="text-[11px] font-semibold text-red-700 mb-1.5">
                      Old Version ({result.oldTitle})
                    </p>
                    <p className="text-xs font-mono text-slate-700 leading-relaxed">
                      {chg.oldText || '— Not present in original version —'}
                    </p>
                  </div>
                  <div className="p-4 bg-emerald-50/35">
                    <p className="text-[11px] font-semibold text-emerald-700 mb-1.5">
                      New Version ({result.newTitle})
                    </p>
                    <p className="text-xs font-mono text-slate-700 leading-relaxed">
                      {chg.newText || '— Removed in new version —'}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-slate-200 text-sm text-slate-700">
                  <strong className="text-[#0F1D3A] font-medium">
                    Impact on tenant:
                  </strong>{' '}
                  {chg.tenantImpact}
                </div>
              </div>
            ))}
          </div>

          {/* Raw Line-by-Line Diff */}
          {lineChanges.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-[#0F1D3A]">
                  Exact Text Diff (Green = Added, Red = Removed)
                </h3>
              </div>
              <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-96 overflow-y-auto">
                {lineChanges.map((part, i) => (
                  <span
                    key={i}
                    className={
                      part.added
                        ? 'bg-emerald-100 text-emerald-950 block px-2'
                        : part.removed
                          ? 'bg-red-100 text-red-950 block px-2 line-through'
                          : 'text-slate-600 block px-2'
                    }
                  >
                    {part.added ? '+ ' : part.removed ? '- ' : '  '}
                    {part.value}
                  </span>
                ))}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
