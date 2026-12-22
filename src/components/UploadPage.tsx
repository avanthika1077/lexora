import {
  CheckCircle2,
  FileText,
  FileUp,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { AgreementDocument, SupportedLanguage } from '../../shared/types.ts';
import { api } from '../lib/api.ts';

interface UploadPageProps {
  defaultLanguage: SupportedLanguage;
  onAnalysisComplete: (doc: AgreementDocument) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const PROGRESS_STAGES = [
  'Uploading document',
  'Extracting text',
  'Identifying clauses',
  'Checking deadlines',
  'Detecting risks',
  'Generating report',
];

const MAX_SIZE_BYTES = 12 * 1024 * 1024;
const ALLOWED_EXT = /\.(pdf|docx|txt|png|jpe?g|webp)$/i;

export function UploadPage({
  defaultLanguage,
  onAnalysisComplete,
  onNotify,
}: UploadPageProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [language, setLanguage] = useState<SupportedLanguage>(defaultLanguage);
  const [isDragging, setIsDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState('');
  const [loadingDemo, setLoadingDemo] = useState(false);

  useEffect(() => {
    setLanguage(defaultLanguage);
  }, [defaultLanguage]);

  useEffect(() => {
    if (!selectedFile || !selectedFile.type.startsWith('image/')) {
      setImagePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  useEffect(() => {
    if (!analyzing) return;
    setStageIndex(0);
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < PROGRESS_STAGES.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => window.clearInterval(timer);
  }, [analyzing]);

  function acceptFile(file: File | undefined) {
    setError('');
    if (!file) return;
    if (!ALLOWED_EXT.test(file.name)) {
      setError('Unsupported format. Upload PDF, DOCX, TXT, PNG, JPG, or WEBP.');
      return;
    }
    if (file.size === 0) {
      setError('The selected file is empty.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('File exceeds the 12 MB maximum size limit.');
      return;
    }
    setSelectedFile(file);
    if (!documentName.trim()) {
      setDocumentName(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    acceptFile(file);
  }

  async function handleLoadDemoAgreement() {
    setLoadingDemo(true);
    setError('');
    try {
      const tpl = await api.getDemoTemplates();
      setInputMode('paste');
      setSelectedFile(null);
      setPastedText(tpl.originalText);
      setDocumentName(tpl.originalTitle);
      onNotify('info', 'Demo rental agreement loaded. Click Analyze Agreement to run AI analysis.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load demo template.');
    } finally {
      setLoadingDemo(false);
    }
  }

  async function handleAnalyze() {
    setError('');
    if (inputMode === 'file' && !selectedFile) {
      setError('Please upload a rental agreement file first.');
      return;
    }
    if (inputMode === 'paste' && pastedText.trim().length < 40) {
      setError('Please paste at least 40 characters of agreement text.');
      return;
    }

    const formData = new FormData();
    formData.append('language', language);
    formData.append(
      'documentName',
      documentName.trim() || selectedFile?.name.replace(/\.[^.]+$/, '') || 'Rental Agreement'
    );

    if (inputMode === 'file' && selectedFile) {
      formData.append('file', selectedFile);
    } else {
      formData.append('text', pastedText.trim());
    }

    setAnalyzing(true);
    try {
      const res = await api.analyzeAgreement(formData);
      setStageIndex(PROGRESS_STAGES.length - 1);
      onNotify('success', `Analysis ready for "${res.document.name}".`);
      onAnalysisComplete(res.document);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed. Please try again.');
      onNotify('error', err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
            Upload Rental Agreement
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload PDF, DOCX, TXT, or scanned agreement photos for real AI extraction and analysis.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadDemoAgreement}
          disabled={loadingDemo || analyzing}
          className="px-4 py-2 text-sm font-medium text-[#6D28D9] bg-[#F5F3FF] border border-[#DDD6FE] hover:bg-[#EDE9FE] rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap self-start sm:self-auto"
        >
          {loadingDemo ? 'Loading...' : 'Load Demo Agreement'}
        </button>
      </div>

      {analyzing ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
          <div className="flex items-center gap-3 mb-6">
            <Loader2 className="w-5 h-5 text-[#6D28D9] animate-spin" />
            <div>
              <h2 className="text-base font-semibold text-[#0F1D3A]">
                Analyzing your agreement in {language}
              </h2>
              <p className="text-xs text-slate-500">
                Please keep this tab open while ClauseClear extracts clauses and citations.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {PROGRESS_STAGES.map((stage, idx) => {
              const done = idx < stageIndex;
              const active = idx === stageIndex;
              return (
                <div
                  key={stage}
                  className={`flex items-center justify-between px-4 py-3 rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#F5F3FF] border-[#DDD6FE] text-[#0F1D3A]'
                      : done
                        ? 'bg-emerald-50/50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-3 text-sm font-medium">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : active ? (
                      <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span>{stage}</span>
                  </div>
                  <span className="text-xs tabular-nums">
                    {done ? 'Done' : active ? 'In progress' : 'Pending'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {/* Segmented control: File Upload vs Paste Text */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setInputMode('file');
                setError('');
              }}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                inputMode === 'file'
                  ? 'bg-white text-[#0F1D3A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1D3A]'
              }`}
            >
              Upload File
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMode('paste');
                setError('');
              }}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                inputMode === 'paste'
                  ? 'bg-white text-[#0F1D3A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1D3A]'
              }`}
            >
              Paste Text / Demo
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {inputMode === 'file' ? (
            <>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => acceptFile(e.target.files?.[0])}
              />

              {!selectedFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
                    isDragging
                      ? 'border-[#6D28D9] bg-[#F5F3FF]'
                      : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 text-[#6D28D9] flex items-center justify-center mx-auto mb-4">
                    <FileUp className="w-6 h-6" />
                  </div>
                  <p className="text-base font-semibold text-[#0F1D3A] mb-1">
                    Drag and drop your rental agreement here
                  </p>
                  <p className="text-sm text-slate-500 mb-5">
                    Supports PDF, DOCX, TXT, PNG, JPG, WEBP (scanned OCR supported) · Max 12 MB
                  </p>
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] rounded-lg transition-colors cursor-pointer"
                  >
                    Browse Files
                  </button>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50/60">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 text-[#6D28D9] flex items-center justify-center shrink-0">
                        {selectedFile.type.startsWith('image/') ? (
                          <ImageIcon className="w-5 h-5" />
                        ) : (
                          <FileText className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F1D3A] truncate">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          {(selectedFile.size / 1024).toFixed(1)} KB ·{' '}
                          {selectedFile.type || 'Document'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        className="px-3 py-1.5 text-xs font-medium text-[#0F1D3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                      >
                        Replace File
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          if (inputRef.current) inputRef.current.value = '';
                        }}
                        aria-label="Remove file"
                        className="p-2 text-red-600 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {imagePreviewUrl && (
                    <div className="mt-4 rounded-lg overflow-hidden border border-slate-200 bg-white max-h-64 flex items-center justify-center">
                      <img
                        src={imagePreviewUrl}
                        alt="Uploaded scanned agreement preview"
                        className="max-h-64 object-contain"
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div>
              <label
                htmlFor="paste-agreement"
                className="block text-sm font-medium text-[#0F1D3A] mb-1.5"
              >
                Rental Agreement Text
              </label>
              <textarea
                id="paste-agreement"
                rows={10}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your rental agreement text here, or click 'Load Demo Agreement' above..."
                className="w-full px-3.5 py-3 text-sm font-mono leading-relaxed border border-slate-300 rounded-lg bg-white text-[#0F1D3A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
              />
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                {pastedText.length.toLocaleString()} characters entered
              </p>
            </div>
          )}

          {/* Document name & Language selector */}
          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <div>
              <label
                htmlFor="doc-name"
                className="block text-sm font-medium text-[#0F1D3A] mb-1.5"
              >
                Document Name
              </label>
              <input
                id="doc-name"
                type="text"
                value={documentName}
                onChange={(e) => setDocumentName(e.target.value)}
                placeholder="e.g., Indiranagar 2BHK Lease 2027"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-[#0F1D3A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
              />
            </div>

            <div>
              <label
                htmlFor="doc-language"
                className="block text-sm font-medium text-[#0F1D3A] mb-1.5"
              >
                Explanation Language
              </label>
              <select
                id="doc-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-[#0F1D3A] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
                <option value="Telugu">Telugu (తెలుగు)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="text-xs text-slate-500">
              Uploaded content is treated strictly as untrusted data. Informational
              analysis only, not legal advice.
            </p>
            <button
              type="button"
              onClick={handleAnalyze}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Analyze Agreement
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
