import fs from 'fs';
import path from 'path';
import type {
  ActivityItem,
  AgreementDocument,
  ReminderItem,
  SupportedLanguage,
  UserProfile,
  VersionComparisonResult,
  WhatIfResult,
} from '../shared/types.ts';
import { generateId, hashPassword } from './auth.ts';
import { DEMO_LEASE_TEXT } from './demoLease.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
  isDemo?: boolean;
}

export interface StoredSession {
  token: string;
  userId: string;
  expiresAt: string;
}

interface StoreShape {
  users: StoredUser[];
  sessions: StoredSession[];
  documents: AgreementDocument[];
  reminders: ReminderItem[];
  activities: ActivityItem[];
  whatIfHistory: WhatIfResult[];
  comparisons: VersionComparisonResult[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'clauseclear_store.json');
const DEMO_EMAIL = 'demo@clauseclear.app';

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function buildDemoSeed(): {
  user: StoredUser;
  document: AgreementDocument;
  reminders: ReminderItem[];
  activities: ActivityItem[];
} {
  const userId = 'user_demo_clauseclear';
  const docId = 'doc_demo_meridian_4b';
  const now = new Date().toISOString();

  const user: StoredUser = {
    id: userId,
    fullName: 'Ananya Rao',
    email: DEMO_EMAIL,
    passwordHash: hashPassword('ClauseDemo!2026'),
    preferredLanguage: 'English',
    notifications: {
      deadlineReminders: true,
      riskAlerts: true,
      weeklySummary: false,
    },
    privacy: {
      autoDeleteDays: 90,
      anonymizeReports: false,
    },
    isDemo: true,
    createdAt: now,
  };

  const document: AgreementDocument = {
    id: docId,
    userId,
    name: 'Sample Demo — Meridian Heights Apt 4B Lease',
    originalFileName: 'meridian-heights-rental-agreement.txt',
    fileType: 'text/plain',
    language: 'English' as SupportedLanguage,
    status: 'demo',
    pageCount: 3,
    isDemoSample: true,
    extractedText: DEMO_LEASE_TEXT,
    createdAt: now,
    updatedAt: now,
    analysis: {
      summary: {
        agreementType: {
          value: 'Residential Rental Agreement (Fixed 12-Month Term)',
          trustStatus: 'supported',
          quote: 'This Residential Rental Agreement ("Agreement") is entered into on February 1, 2027... for a fixed term of twelve (12) months.',
          page: '1',
        },
        tenantName: {
          value: 'Ananya Rao',
          trustStatus: 'supported',
          quote: 'Tenant: Ananya Rao ("Tenant")',
          page: '1',
        },
        landlordName: {
          value: 'Meridian Heights Properties LLC (Vikram Malhotra)',
          trustStatus: 'supported',
          quote: 'Landlord: Meridian Heights Properties LLC, represented by Vikram Malhotra ("Landlord")',
          page: '1',
        },
        propertyAddress: {
          value: 'Apartment 4B, 118 Maplewood Terrace, Indiranagar, Bengaluru 560038',
          trustStatus: 'supported',
          quote: 'Property Address: Apartment 4B, 118 Maplewood Terrace, Indiranagar, Bengaluru 560038',
          page: '1',
        },
        startDate: {
          value: 'February 1, 2027',
          trustStatus: 'supported',
          quote: 'The tenancy shall commence on February 1, 2027 ("Start Date")',
          page: '1',
        },
        endDate: {
          value: 'January 31, 2028',
          trustStatus: 'supported',
          quote: 'and expire on January 31, 2028 ("End Date")',
          page: '1',
        },
        monthlyRent: {
          value: 'INR 38,000',
          trustStatus: 'supported',
          quote: 'The Tenant shall pay a monthly rent of INR 38,000, payable in advance on or before the 5th day of each calendar month',
          page: '1',
        },
        securityDeposit: {
          value: 'INR 1,52,000 (4 months rent)',
          trustStatus: 'supported',
          quote: 'Prior to taking possession, the Tenant shall deposit INR 1,52,000 (four months\' rent) as an interest-free security deposit.',
          page: '1',
        },
      },
      clauses: [
        {
          id: 'c_1',
          title: 'Asymmetric Termination Notice & Lock-In Forfeiture',
          category: 'Termination',
          originalText:
            'The Tenant may terminate this Agreement prior to the End Date only by providing sixty (60) days\' prior written notice and forfeiting the entire security deposit as liquidated damages if terminating within the first nine (9) months (lock-in period). The Landlord may terminate this Agreement at any time by providing fifteen (15) days\' written notice to the Tenant without stating a reason and without compensation.',
          riskLevel: 'RED',
          explanation:
            'You must give 60 days notice and lose your full INR 1,52,000 deposit if you leave in the first 9 months. The landlord can end the lease at any time with only 15 days notice and no penalty.',
          whyItMatters:
            'This creates uneven financial risk and housing instability. If an urgent job or family move happens, losing four months of rent is substantial.',
          page: '2',
          sourceQuote:
            'forfeiting the entire security deposit as liquidated damages if terminating within the first nine (9) months... Landlord may terminate this Agreement at any time by providing fifteen (15) days\' written notice',
          trustStatus: 'supported',
        },
        {
          id: 'c_2',
          title: 'Unrestricted Deposit Deductions Without Refund Deadline',
          category: 'Security Deposit',
          originalText:
            'The Landlord may deduct any amounts deemed necessary in the Landlord\'s sole discretion for cleaning, repainting, wear and tear, unpaid dues, or repairs without providing itemized receipts. Refund timing shall be determined after inspection by the Landlord, with no fixed refund deadline specified.',
          riskLevel: 'RED',
          explanation:
            'The landlord can deduct money for normal wear and tear without showing bills, and there is no stated deadline for when you receive your deposit back.',
          whyItMatters:
            'Without itemized receipts and a fixed refund window, recovering your full deposit after move-out may become delayed or disputed.',
          page: '1',
          sourceQuote:
            'deduct any amounts deemed necessary in the Landlord\'s sole discretion... without providing itemized receipts... no fixed refund deadline specified.',
          trustStatus: 'supported',
        },
        {
          id: 'c_3',
          title: 'Landlord Entry Without Prior Notice',
          category: 'Privacy',
          originalText:
            'The Landlord, its agents, or prospective buyers may enter the Property at any time during daylight or evening hours without prior written notice to inspect the premises, verify compliance, or show the unit to prospective tenants or purchasers.',
          riskLevel: 'RED',
          explanation:
            'The landlord, agents, or prospective buyers can walk into the apartment during daytime or evening hours without giving you advance notice.',
          whyItMatters:
            'Broad unannounced entry affects personal privacy, safety, and quiet enjoyment of your home.',
          page: '2',
          sourceQuote:
            'may enter the Property at any time during daylight or evening hours without prior written notice',
          trustStatus: 'supported',
        },
        {
          id: 'c_4',
          title: 'All Structural & Pre-Existing Repairs Assigned to Tenant',
          category: 'Maintenance',
          originalText:
            'The Tenant shall be solely responsible for all interior and exterior repairs, appliance servicing, plumbing leaks, electrical wiring replacements, and painting regardless of whether the damage existed before move-in or resulted from structural ageing.',
          riskLevel: 'RED',
          explanation:
            'You are asked to pay for every repair—including exterior damage, major wiring, plumbing, and problems that already existed before you moved in.',
          whyItMatters:
            'Major structural or hidden electrical failures can cost tens of thousands of rupees that typically fall outside ordinary tenant upkeep.',
          page: '2',
          sourceQuote:
            'solely responsible for all interior and exterior repairs... regardless of whether the damage existed before move-in or resulted from structural ageing.',
          trustStatus: 'supported',
        },
        {
          id: 'c_5',
          title: 'No Grace Period & Compounding Daily Late Fee',
          category: 'Payments & Penalties',
          originalText:
            'Rent received after the 5th day shall immediately incur a late payment fee of INR 1,500 plus INR 350 per additional day of delay until paid in full. No grace period is granted under this Agreement.',
          riskLevel: 'ORANGE',
          explanation:
            'Paying rent even one day after the 5th triggers an immediate INR 1,500 fee plus INR 350 for every extra day delayed.',
          whyItMatters:
            'A bank holiday or delayed salary transfer could rapidly accumulate steep penalties—a 10-day delay adds INR 4,650.',
          page: '1',
          sourceQuote:
            'immediately incur a late payment fee of INR 1,500 plus INR 350 per additional day of delay... No grace period is granted',
          trustStatus: 'supported',
        },
        {
          id: 'c_6',
          title: 'Automatic 12% Holdover Rent Increase',
          category: 'Renewal',
          originalText:
            'Any renewal requires written agreement executed at least thirty (30) days prior to January 31, 2028; otherwise, rent shall automatically escalate by 12% on a month-to-month holdover basis.',
          riskLevel: 'ORANGE',
          explanation:
            'If a new written lease is not signed at least 30 days before the end date, staying past January 31, 2028 automatically raises monthly rent by 12%.',
          whyItMatters:
            'Missing the renewal window pushes monthly rent from INR 38,000 up to INR 42,560.',
          page: '1',
          sourceQuote:
            'at least thirty (30) days prior to January 31, 2028; otherwise, rent shall automatically escalate by 12%',
          trustStatus: 'supported',
        },
        {
          id: 'c_7',
          title: 'Pre-Move-In Cancellation Forfeiture',
          category: 'Cancellation',
          originalText:
            'If the Tenant cancels this Agreement prior to February 1, 2027, all booking advances and fifty percent (50%) of the security deposit shall be forfeited immediately.',
          riskLevel: 'ORANGE',
          explanation:
            'Cancelling before the start date forfeits all booking advances and half of your security deposit (INR 76,000).',
          whyItMatters:
            'If the apartment is delayed or plans change prior to handover, half your deposit is at risk.',
          page: '3',
          sourceQuote:
            'all booking advances and fifty percent (50%) of the security deposit shall be forfeited immediately.',
          trustStatus: 'supported',
        },
        {
          id: 'c_8',
          title: 'Monthly Utility & Society Maintenance Responsibility',
          category: 'Utilities',
          originalText:
            'The Tenant shall pay electricity, water, internet, cooking gas, and monthly apartment association maintenance charges of INR 4,200 directly to the respective providers.',
          riskLevel: 'GREEN',
          explanation:
            'The clause clearly states which recurring bills you pay, including INR 4,200 monthly society charges.',
          whyItMatters:
            'Confirming this upfront helps you budget your true monthly cost (INR 38,000 + INR 4,200 = INR 42,200 plus metered utilities).',
          page: '2',
          sourceQuote:
            'electricity, water, internet, cooking gas, and monthly apartment association maintenance charges of INR 4,200',
          trustStatus: 'supported',
        },
        {
          id: 'c_9',
          title: 'Governing Law With Missing Dispute Resolution Forum',
          category: 'Dispute Resolution',
          originalText:
            'This Agreement shall be interpreted under the applicable local tenancy regulations. No specific mediation, arbitration, or dispute resolution forum is named in this document.',
          riskLevel: 'GREEN',
          explanation:
            'It references local tenancy rules, though it leaves out a specific mediation or arbitration process if a disagreement occurs.',
          whyItMatters:
            'Agreeing on an informal mediation step can help resolve deposit or repair disputes faster before escalating.',
          page: '3',
          sourceQuote:
            'No specific mediation, arbitration, or dispute resolution forum is named in this document.',
          trustStatus: 'supported',
        },
      ],
      deadlines: [
        {
          id: 'd_1',
          title: 'Agreement Start Date',
          type: 'start_date',
          date: '2027-02-01',
          displayDate: 'Feb 1, 2027',
          relativeRule: 'Fixed tenancy commencement date',
          isPast: false,
          sourceQuote: 'The tenancy shall commence on February 1, 2027 ("Start Date")',
          page: '1',
          trustStatus: 'supported',
        },
        {
          id: 'd_2',
          title: 'Pre-Move-In Cancellation Deadline',
          type: 'cancellation',
          date: '2027-01-31',
          displayDate: 'Before Feb 1, 2027',
          relativeRule: '50% deposit & booking advance forfeited if cancelled prior to start date',
          isPast: false,
          sourceQuote: 'If the Tenant cancels this Agreement prior to February 1, 2027',
          page: '3',
          trustStatus: 'supported',
        },
        {
          id: 'd_3',
          title: 'Monthly Rent Due Date',
          type: 'rent_due',
          date: '2027-02-05',
          displayDate: '5th of every month',
          relativeRule: 'No grace period; late fee starts immediately after the 5th',
          isPast: false,
          sourceQuote: 'payable in advance on or before the 5th day of each calendar month',
          page: '1',
          trustStatus: 'supported',
        },
        {
          id: 'd_4',
          title: '9-Month Lock-In Period Ends',
          type: 'notice_period',
          date: '2027-10-31',
          displayDate: 'Oct 31, 2027',
          relativeRule: 'Leaving inside first 9 months triggers full security deposit forfeiture',
          isPast: false,
          sourceQuote: 'if terminating within the first nine (9) months (lock-in period)',
          page: '2',
          trustStatus: 'supported',
        },
        {
          id: 'd_5',
          title: 'Renewal Decision Deadline',
          type: 'renewal',
          date: '2028-01-01',
          displayDate: 'Jan 1, 2028',
          relativeRule: 'Written agreement needed 30 days prior to end date to avoid 12% holdover increase',
          isPast: false,
          sourceQuote: 'executed at least thirty (30) days prior to January 31, 2028',
          page: '1',
          trustStatus: 'supported',
        },
        {
          id: 'd_6',
          title: 'Agreement End Date',
          type: 'end_date',
          date: '2028-01-31',
          displayDate: 'Jan 31, 2028',
          relativeRule: 'End of 12-month fixed term',
          isPast: false,
          sourceQuote: 'and expire on January 31, 2028 ("End Date")',
          page: '1',
          trustStatus: 'supported',
        },
        {
          id: 'd_7',
          title: 'Security Deposit Refund Deadline',
          type: 'deposit_refund',
          date: '',
          displayDate: 'Not found in document',
          relativeRule: 'No fixed refund deadline is stated after move-out inspection',
          isPast: false,
          sourceQuote: 'Refund timing shall be determined after inspection by the Landlord, with no fixed refund deadline specified.',
          page: '1',
          trustStatus: 'not_found',
        },
      ],
      missingClauses: [
        {
          id: 'm_1',
          item: 'Rent amount',
          status: 'Present',
          explanation: 'Monthly rent is clearly defined as INR 38,000 due by the 5th of each month.',
          whyItMatters: 'Prevents ambiguity over base monthly payment obligations.',
          sourceQuote: 'monthly rent of INR 38,000, payable in advance on or before the 5th day',
          page: '1',
        },
        {
          id: 'm_2',
          item: 'Security deposit',
          status: 'Present',
          explanation: 'Deposit amount of INR 1,52,000 (4 months rent) is stated clearly.',
          whyItMatters: 'Confirms upfront cash commitment prior to taking possession.',
          sourceQuote: 'deposit INR 1,52,000 (four months\' rent) as an interest-free security deposit.',
          page: '1',
        },
        {
          id: 'm_3',
          item: 'Deposit refund conditions',
          status: 'Unclear',
          explanation: 'Allows broad landlord discretion without itemized receipts and omits any fixed refund timeline.',
          whyItMatters: 'Without a return timeline and documentation rule, deposit recovery becomes uncertain.',
          sourceQuote: 'without providing itemized receipts... with no fixed refund deadline specified.',
          page: '1',
        },
        {
          id: 'm_4',
          item: 'Maintenance responsibilities',
          status: 'Unclear',
          explanation: 'Shifts all interior, exterior, structural, and pre-existing repairs entirely to the tenant.',
          whyItMatters: 'Most tenants expect a clear split between routine upkeep and landlord structural obligations.',
          sourceQuote: 'solely responsible for all interior and exterior repairs... regardless of whether the damage existed before move-in',
          page: '2',
        },
        {
          id: 'm_5',
          item: 'Notice period',
          status: 'Present',
          explanation: 'States 60 days notice for tenant and 15 days notice for landlord.',
          whyItMatters: 'Notice terms are present but unequal between both parties.',
          sourceQuote: 'sixty (60) days\' prior written notice... fifteen (15) days\' written notice',
          page: '2',
        },
        {
          id: 'm_6',
          item: 'Termination conditions',
          status: 'Present',
          explanation: 'Specifies early exit rules, 9-month lock-in period, and forfeiture conditions.',
          whyItMatters: 'Helps you evaluate financial risk if you need to relocate early.',
          sourceQuote: 'forfeiting the entire security deposit as liquidated damages if terminating within the first nine (9) months',
          page: '2',
        },
        {
          id: 'm_7',
          item: 'Renewal terms',
          status: 'Present',
          explanation: 'Requires written renewal 30 days prior to expiry, or a 12% holdover escalation applies.',
          whyItMatters: 'Sets expectations for rent changes if extending past one year.',
          sourceQuote: 'written agreement executed at least thirty (30) days prior to January 31, 2028',
          page: '1',
        },
        {
          id: 'm_8',
          item: 'Utility payment responsibilities',
          status: 'Present',
          explanation: 'Lists electricity, water, internet, gas, and INR 4,200 society maintenance charges.',
          whyItMatters: 'Establishes exact recurring costs beyond base rent.',
          sourceQuote: 'electricity, water, internet, cooking gas, and monthly apartment association maintenance charges of INR 4,200',
          page: '2',
        },
        {
          id: 'm_9',
          item: 'Property damage conditions',
          status: 'Unclear',
          explanation: 'Allows charging for ordinary wear and tear and lacks a move-in condition checklist.',
          whyItMatters: 'Without baseline photos or a normal-wear exclusion, pre-existing flaws may be billed to you.',
          sourceQuote: 'for cleaning, repainting, wear and tear, unpaid dues, or repairs',
          page: '1',
        },
        {
          id: 'm_10',
          item: 'Dispute resolution',
          status: 'Missing',
          explanation: 'The agreement explicitly notes that no mediation, arbitration, or dispute forum is named.',
          whyItMatters: 'Having a defined step for resolving disagreements helps prevent protracted conflict.',
          sourceQuote: 'No specific mediation, arbitration, or dispute resolution forum is named in this document.',
          page: '3',
        },
      ],
      fairnessChecks: [
        {
          id: 'f_1',
          clauseTitle: 'Termination Rights (Section 4)',
          imbalanceType: 'Unequal notice & exit penalties',
          explanation:
            'The tenant must serve 60 days notice and risks forfeiting INR 1,52,000 during the first 9 months, whereas the landlord can terminate at any time with 15 days notice and no stated compensation.',
          questionsToAsk: [
            'Can the notice period be made mutual (for example, 30 days for both sides)?',
            'Can the lock-in period apply mutually to the landlord as well?',
          ],
          sourceQuote: 'sixty (60) days\' prior written notice... Landlord may terminate this Agreement at any time by providing fifteen (15) days\' written notice',
          page: '2',
          trustStatus: 'supported',
        },
        {
          id: 'f_2',
          clauseTitle: 'Security Deposit Deductions (Section 3)',
          imbalanceType: 'Unverified deduction discretion',
          explanation:
            'Permits deductions for normal wear and tear without receipts or a fixed refund deadline.',
          questionsToAsk: [
            'Will deductions require itemized vendor invoices and move-in photo comparison?',
            'Can we write in a 30-day deadline for refunding the deposit after key handover?',
          ],
          sourceQuote: 'in the Landlord\'s sole discretion... without providing itemized receipts',
          page: '1',
          trustStatus: 'supported',
        },
        {
          id: 'f_3',
          clauseTitle: 'Landlord Entry Permissions (Section 5)',
          imbalanceType: 'Broad entry without notice',
          explanation:
            'Allows unannounced entry during daytime or evening hours by the landlord, agents, or prospective buyers.',
          questionsToAsk: [
            'Can we add a minimum 24-hour advance written notice requirement for non-emergency visits?',
          ],
          sourceQuote: 'enter the Property at any time during daylight or evening hours without prior written notice',
          page: '2',
          trustStatus: 'supported',
        },
        {
          id: 'f_4',
          clauseTitle: 'Maintenance & Repair Split (Section 6)',
          imbalanceType: 'One-sided repair liability',
          explanation:
            'Places structural, exterior, and pre-existing defects entirely on the tenant.',
          questionsToAsk: [
            'Could major structural, wiring, and plumbing defects remain the landlord\'s responsibility while I cover minor upkeep?',
          ],
          sourceQuote: 'solely responsible for all interior and exterior repairs... regardless of whether the damage existed before move-in',
          page: '2',
          trustStatus: 'supported',
        },
      ],
      negotiationSuggestions: [
        {
          id: 'n_1',
          topic: 'Deposit Refund Timeline & Receipts',
          existingWording:
            'The Landlord may deduct any amounts deemed necessary in the Landlord\'s sole discretion for cleaning, repainting, wear and tear, unpaid dues, or repairs without providing itemized receipts. Refund timing shall be determined after inspection by the Landlord, with no fixed refund deadline specified.',
          suggestedWording:
            'The Landlord may deduct only documented costs for damage beyond normal wear and tear, supported by itemized receipts. The remaining security deposit shall be refunded within 30 days of move-out handover.',
          reason:
            'Clarifies exact refund timing and ensures both parties rely on verifiable receipts rather than subjective deductions.',
          questionToAsk:
            'Could we specify a 30-day refund deadline and agree that normal wear and tear is excluded with itemized receipts for any repair deductions?',
          page: '1',
          sourceQuote: 'without providing itemized receipts... no fixed refund deadline specified.',
        },
        {
          id: 'n_2',
          topic: 'Mutual Termination Notice Period',
          existingWording:
            'The Tenant may terminate... by providing sixty (60) days\' prior written notice... The Landlord may terminate this Agreement at any time by providing fifteen (15) days\' written notice.',
          suggestedWording:
            'Either party may terminate this Agreement after the agreed lock-in period by providing thirty (30) days\' prior written notice to the other party.',
          reason:
            'Balances housing security for the tenant with predictable exit timing for the landlord.',
          questionToAsk:
            'Would you be open to making the notice period and lock-in commitment mutual for both of us?',
          page: '2',
          sourceQuote: 'sixty (60) days\' prior written notice... fifteen (15) days\' written notice',
        },
        {
          id: 'n_3',
          topic: 'Advance Notice for Entry',
          existingWording:
            'The Landlord, its agents, or prospective buyers may enter the Property at any time during daylight or evening hours without prior written notice.',
          suggestedWording:
            'For non-emergency inspections or repairs, the Landlord shall provide at least 24 hours\' advance written notice and schedule entry at a mutually convenient time.',
          reason:
            'Protects daily privacy while still letting the landlord inspect and maintain the property.',
          questionToAsk:
            'Can we include 24-hour advance notice for non-emergency inspections and showings?',
          page: '2',
          sourceQuote: 'without prior written notice to inspect the premises',
        },
        {
          id: 'n_4',
          topic: 'Grace Period for Monthly Rent',
          existingWording:
            'Rent received after the 5th day shall immediately incur a late payment fee of INR 1,500 plus INR 350 per additional day of delay... No grace period is granted.',
          suggestedWording:
            'A 5-day grace period applies after the 5th of each month. Rent received after the 10th incurs a flat late fee of INR 500.',
          reason:
            'Reduces risk of steep daily penalties caused by routine bank clearing delays.',
          questionToAsk:
            'Would you consider adding a short 5-day grace period and capping the late fee instead of a compounding daily charge?',
          page: '1',
          sourceQuote: 'immediately incur a late payment fee of INR 1,500 plus INR 350 per additional day',
        },
      ],
      disclaimer:
        'ClauseClear provides informational analysis based solely on the uploaded document text and is not a substitute for professional legal advice. Verify important clauses and local tenancy rules with a qualified legal professional before signing. Suggested wording is a draft for discussion only.',
    },
  };

  const reminders: ReminderItem[] = [
    {
      id: 'rem_demo_1',
      userId,
      documentId: docId,
      documentName: document.name,
      title: 'Confirm Move-In Condition Photos & Receipt',
      dueDate: '2027-02-01',
      note: 'Photograph existing wall marks, plumbing, and appliances before handover.',
      completed: false,
      createdAt: now,
    },
    {
      id: 'rem_demo_2',
      userId,
      documentId: docId,
      documentName: document.name,
      title: 'Renewal Decision Window (Avoid 12% Auto-Escalation)',
      dueDate: '2028-01-01',
      note: 'Send written renewal or non-renewal notice at least 30 days before Jan 31, 2028.',
      completed: false,
      createdAt: now,
    },
  ];

  const activities: ActivityItem[] = [
    {
      id: 'act_demo_1',
      userId,
      action: 'Sample agreement loaded',
      detail: 'Meridian Heights Apt 4B Lease ready for exploration, What-If simulation, and comparison.',
      documentId: docId,
      createdAt: now,
    },
  ];

  return { user, document, reminders, activities };
}

function emptyStore(): StoreShape {
  const seed = buildDemoSeed();
  return {
    users: [seed.user],
    sessions: [],
    documents: [seed.document],
    reminders: seed.reminders,
    activities: seed.activities,
    whatIfHistory: [],
    comparisons: [],
  };
}

let cachedStore: StoreShape | null = null;

export function loadStore(): StoreShape {
  if (cachedStore) return cachedStore;
  ensureDataDir();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      cachedStore = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        documents: Array.isArray(parsed.documents) ? parsed.documents : [],
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        whatIfHistory: Array.isArray(parsed.whatIfHistory) ? parsed.whatIfHistory : [],
        comparisons: Array.isArray(parsed.comparisons) ? parsed.comparisons : [],
      };
      // Ensure demo user always exists for effortless hackathon demonstration
      if (!cachedStore.users.some((u) => u.email === DEMO_EMAIL)) {
        const seed = buildDemoSeed();
        cachedStore.users.push(seed.user);
        cachedStore.documents.push(seed.document);
        cachedStore.reminders.push(...seed.reminders);
        cachedStore.activities.push(...seed.activities);
        saveStore(cachedStore);
      }
      return cachedStore;
    } catch {
      cachedStore = emptyStore();
      saveStore(cachedStore);
      return cachedStore;
    }
  }
  cachedStore = emptyStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: StoreShape): void {
  ensureDataDir();
  cachedStore = store;
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function toPublicUser(user: StoredUser): UserProfile {
  const { passwordHash: _passwordHash, isDemo: _isDemo, ...rest } = user;
  return rest;
}

export function addActivity(
  store: StoreShape,
  userId: string,
  action: string,
  detail: string,
  documentId?: string
): void {
  store.activities.unshift({
    id: generateId('act'),
    userId,
    action,
    detail,
    documentId,
    createdAt: new Date().toISOString(),
  });
  if (store.activities.length > 200) {
    store.activities = store.activities.slice(0, 200);
  }
}

export { DEMO_EMAIL };
