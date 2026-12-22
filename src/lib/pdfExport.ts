import { jsPDF } from 'jspdf';
import type { AgreementDocument, DeadlineItem, WhatIfResult } from '../../shared/types.ts';

function sanitizePdfText(value: string): string {
  // jsPDF standard fonts support Latin-1 cleanly; keep readable fallback for spaces/quotes
  return (value || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014|\u2013/g, '-')
    .replace(/\u2022/g, '*');
}

export function downloadAgreementPdfReport(
  doc: AgreementDocument,
  whatIfHistory: WhatIfResult[] = [],
  anonymize = false
): void {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 40) => {
    if (y + needed > pageHeight - 48) {
      pdf.addPage();
      y = 52;
    }
  };

  const addSectionHeader = (title: string) => {
    ensureSpace(44);
    y += 10;
    pdf.setDrawColor(15, 29, 58);
    pdf.setLineWidth(1);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 18;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.setTextColor(15, 29, 58);
    pdf.text(sanitizePdfText(title), margin, y);
    y += 16;
  };

  const addWrappedText = (
    text: string,
    opts?: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number; gap?: number }
  ) => {
    const size = opts?.size ?? 9.5;
    const indent = opts?.indent ?? 0;
    const color = opts?.color ?? [51, 65, 85];
    pdf.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(color[0], color[1], color[2]);
    const lines = pdf.splitTextToSize(sanitizePdfText(text), maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(size + 6);
      pdf.text(line, margin + indent, y);
      y += size + 4;
    }
    if (opts?.gap) y += opts.gap;
  };

  // Header Banner
  pdf.setFillColor(15, 29, 58);
  pdf.rect(0, 0, pageWidth, 88, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(255, 255, 255);
  pdf.text('ClauseClear Rental Agreement Report', margin, 40);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor(226, 232, 240);
  pdf.text(
    sanitizePdfText(`Document: ${doc.name}  |  Language: ${doc.language}  |  Generated: ${new Date().toLocaleDateString()}`),
    margin,
    62
  );
  y = 112;

  // 1. Document Summary
  addSectionHeader('1. Document Summary');
  const s = doc.analysis.summary;
  const summaryRows: Array<[string, string, string]> = [
    ['Agreement Type', s.agreementType.value, s.agreementType.page],
    [
      'Tenant Name',
      anonymize ? '[Redacted for Privacy]' : s.tenantName.value,
      s.tenantName.page,
    ],
    [
      'Landlord Name',
      anonymize ? '[Redacted for Privacy]' : s.landlordName.value,
      s.landlordName.page,
    ],
    [
      'Property Address',
      anonymize ? '[Redacted for Privacy]' : s.propertyAddress.value,
      s.propertyAddress.page,
    ],
    ['Start Date', s.startDate.value, s.startDate.page],
    ['End Date', s.endDate.value, s.endDate.page],
    ['Monthly Rent', s.monthlyRent.value, s.monthlyRent.page],
    ['Security Deposit', s.securityDeposit.value, s.securityDeposit.page],
  ];
  for (const [label, value, pg] of summaryRows) {
    addWrappedText(`${label}: ${value} (Page ${pg})`, { size: 9.5, gap: 2 });
  }

  // 2. Important Dates
  addSectionHeader('2. Important Dates (Deadline Radar)');
  for (const d of doc.analysis.deadlines) {
    addWrappedText(
      `- ${d.title}: ${d.displayDate} — ${d.relativeRule} (Page ${d.page})`,
      { size: 9.5, gap: 2 }
    );
  }

  // 3. Risk Heatmap Overview
  addSectionHeader('3. Risk Heatmap Summary');
  const redCount = doc.analysis.clauses.filter((c) => c.riskLevel === 'RED').length;
  const orangeCount = doc.analysis.clauses.filter((c) => c.riskLevel === 'ORANGE').length;
  const greenCount = doc.analysis.clauses.filter((c) => c.riskLevel === 'GREEN').length;
  addWrappedText(
    `High Risk (RED): ${redCount} clauses   |   Medium Risk (ORANGE): ${orangeCount} clauses   |   Low Apparent Risk (GREEN): ${greenCount} clauses`,
    { size: 10, bold: true, color: [15, 29, 58], gap: 6 }
  );

  // 4. High-Risk Clauses
  addSectionHeader('4. High-Risk & Key Clauses');
  const orderedClauses = [...doc.analysis.clauses].sort((a, b) => {
    const rank = { RED: 0, ORANGE: 1, GREEN: 2 };
    return rank[a.riskLevel] - rank[b.riskLevel];
  });
  for (const c of orderedClauses) {
    const color: [number, number, number] =
      c.riskLevel === 'RED'
        ? [185, 28, 28]
        : c.riskLevel === 'ORANGE'
          ? [180, 83, 9]
          : [21, 128, 61];
    addWrappedText(`[${c.riskLevel}] ${c.title} (Page ${c.page})`, {
      size: 10,
      bold: true,
      color,
    });
    addWrappedText(`Plain explanation: ${c.explanation}`, { size: 9, indent: 10 });
    addWrappedText(`Why it matters: ${c.whyItMatters}`, { size: 9, indent: 10 });
    if (c.sourceQuote) {
      addWrappedText(`Source quote: "${c.sourceQuote}"`, {
        size: 8.5,
        indent: 10,
        color: [71, 85, 105],
        gap: 6,
      });
    }
  }

  // 5. Missing Clauses
  addSectionHeader('5. Missing Clause Checklist');
  for (const m of doc.analysis.missingClauses) {
    addWrappedText(`[${m.status.toUpperCase()}] ${m.item}: ${m.explanation}`, {
      size: 9,
      bold: m.status !== 'Present',
    });
    addWrappedText(`Why it matters: ${m.whyItMatters}`, {
      size: 8.5,
      indent: 10,
      color: [71, 85, 105],
      gap: 4,
    });
  }

  // 6. Fairness Observations
  addSectionHeader('6. Fairness Check Observations');
  for (const f of doc.analysis.fairnessChecks) {
    addWrappedText(`${f.clauseTitle} — ${f.imbalanceType} (Page ${f.page})`, {
      size: 9.5,
      bold: true,
      color: [15, 29, 58],
    });
    addWrappedText(f.explanation, { size: 9, indent: 10 });
    for (const q of f.questionsToAsk) {
      addWrappedText(`Question: ${q}`, { size: 8.5, indent: 10, color: [91, 33, 182] });
    }
    y += 4;
  }

  // 7. What-If Analysis
  addSectionHeader('7. What-If Scenario Analysis');
  if (whatIfHistory.length === 0) {
    addWrappedText('No What-If scenarios have been run for this document yet.', {
      size: 9,
      color: [100, 116, 139],
      gap: 4,
    });
  } else {
    for (const w of whatIfHistory.slice(0, 5)) {
      addWrappedText(`Scenario: ${w.question}`, { size: 9.5, bold: true });
      addWrappedText(w.summary, { size: 9, indent: 10, gap: 2 });
      for (const step of w.steps) {
        addWrappedText(
          `${step.stepNumber}. ${step.label}: ${step.detail} (Page ${step.page})`,
          { size: 8.5, indent: 14 }
        );
      }
      y += 4;
    }
  }

  // 8. Negotiation Suggestions
  addSectionHeader('8. Negotiation Helper (Drafts for Discussion Only)');
  for (const n of doc.analysis.negotiationSuggestions) {
    addWrappedText(`${n.topic} (Page ${n.page})`, { size: 9.5, bold: true });
    addWrappedText(`Draft wording: "${n.suggestedWording}"`, { size: 9, indent: 10 });
    addWrappedText(`Question to ask: ${n.questionToAsk}`, {
      size: 8.5,
      indent: 10,
      color: [91, 33, 182],
      gap: 5,
    });
  }

  // 9. Source References
  addSectionHeader('9. Source References');
  for (const c of doc.analysis.clauses) {
    if (c.sourceQuote) {
      addWrappedText(`Page ${c.page} — ${c.title}: "${c.sourceQuote}"`, {
        size: 8,
        color: [71, 85, 105],
        gap: 2,
      });
    }
  }

  // 10. AI Limitations Disclaimer
  addSectionHeader('10. AI Limitations & Informational Disclaimer');
  addWrappedText(doc.analysis.disclaimer, {
    size: 9,
    color: [71, 85, 105],
    gap: 4,
  });

  const safeFile = doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
  pdf.save(`clauseclear-report-${safeFile || 'agreement'}.pdf`);
}

export function downloadDeadlineIcs(deadline: DeadlineItem, docName: string): void {
  if (!deadline.date) return;
  const dateCompact = deadline.date.replace(/-/g, '');
  const uid = `${deadline.id}-${dateCompact}@clauseclear.app`;
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ClauseClear//Deadline Radar//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${dateCompact}`,
    `SUMMARY:${deadline.title} (${docName})`,
    `DESCRIPTION:${deadline.relativeRule.replace(/\n/g, ' ')} — Page ${deadline.page}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `clauseclear-${deadline.id}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
