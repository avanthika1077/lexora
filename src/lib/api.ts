import type {
  ActivityItem,
  AgreementDocument,
  ReminderItem,
  SupportedLanguage,
  UserProfile,
  VersionComparisonResult,
  WhatIfResult,
} from '../../shared/types.ts';

let authToken: string | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

export function getApiToken(): string | null {
  return authToken;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errMsg =
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status}).`;
    throw new Error(errMsg);
  }

  return data as T;
}

export const api = {
  signup: (payload: {
    fullName: string;
    email: string;
    password: string;
    preferredLanguage?: SupportedLanguage;
  }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string; rememberMe: boolean }) =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demoLogin: () =>
    apiRequest<{ token: string; user: UserProfile }>('/api/auth/demo', {
      method: 'POST',
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  logout: () =>
    apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  me: () => apiRequest<{ user: UserProfile }>('/api/auth/me'),

  getDemoTemplates: () =>
    apiRequest<{
      originalTitle: string;
      originalText: string;
      revisedTitle: string;
      revisedText: string;
    }>('/api/demo/templates'),

  getDashboard: () =>
    apiRequest<{
      documents: AgreementDocument[];
      reminders: ReminderItem[];
      activities: ActivityItem[];
    }>('/api/dashboard'),

  getDocuments: () =>
    apiRequest<{ documents: AgreementDocument[] }>('/api/documents'),

  getDocument: (id: string) =>
    apiRequest<{ document: AgreementDocument; whatIfHistory: WhatIfResult[] }>(
      `/api/documents/${encodeURIComponent(id)}`
    ),

  analyzeAgreement: (formData: FormData) =>
    apiRequest<{ document: AgreementDocument }>('/api/documents/analyze', {
      method: 'POST',
      body: formData,
    }),

  deleteDocument: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/documents/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  runWhatIf: (
    documentId: string,
    payload: { question: string; language?: SupportedLanguage }
  ) =>
    apiRequest<{ result: WhatIfResult }>(
      `/api/documents/${encodeURIComponent(documentId)}/what-if`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getComparisons: () =>
    apiRequest<{ comparisons: VersionComparisonResult[] }>('/api/comparisons'),

  compareVersions: (formData: FormData) =>
    apiRequest<{
      comparison: VersionComparisonResult;
      oldText: string;
      newText: string;
    }>('/api/documents/compare', {
      method: 'POST',
      body: formData,
    }),

  getReminders: () =>
    apiRequest<{ reminders: ReminderItem[] }>('/api/reminders'),

  createReminder: (payload: {
    documentId: string;
    title: string;
    dueDate: string;
    note?: string;
  }) =>
    apiRequest<{ reminder: ReminderItem }>('/api/reminders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleReminder: (id: string, completed: boolean) =>
    apiRequest<{ reminder: ReminderItem }>(
      `/api/reminders/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }
    ),

  deleteReminder: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/reminders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateProfile: (payload: Partial<UserProfile>) =>
    apiRequest<{ user: UserProfile }>('/api/settings/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiRequest<{ ok: boolean; message: string }>('/api/settings/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteAccount: () =>
    apiRequest<{ ok: boolean }>('/api/settings/account', { method: 'DELETE' }),
};
