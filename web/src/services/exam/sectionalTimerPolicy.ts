import { ExamPaper, ExamPresentationPaper, ExamSection, ExamTestSession } from '../../types';

export type TimerAccommodationMode = 'standard' | 'scribe_eligible';

export type TimerPolicyId =
  | 'ssc-chsl-tier1-2026'
  | 'ssc-chsl-tier2-2026'
  | 'ssc-cgl-tier1-2026'
  | 'ssc-cgl-tier2-2026';

export type OverallTimerPolicyId =
  | 'ssc-cgl-overall-fallback'
  | 'rrb-ntpc-overall'
  | 'gate-overall'
  | 'ap-ecet-overall'
  | 'tg-ecet-overall'
  | 'ap-eapcet-overall'
  | 'tg-eapcet-overall';

export interface SectionTimingRule {
  sectionId: string;
  label: string;
  standardMinutes: number;
  scribeMinutes: number;
  startIndex: number;
  endIndex: number;
  questionCount: number;
}

export interface SectionalTimerPlan {
  policyId: TimerPolicyId;
  mode: TimerAccommodationMode;
  totalMinutes: number;
  totalSeconds: number;
  sections: SectionTimingRule[];
}

export interface OverallExamTimerPlan {
  kind: 'overall_free';
  policyId: OverallTimerPolicyId;
  label: string;
  mode: TimerAccommodationMode;
  standardMinutes: number;
  scribeMinutes: number;
  totalMinutes: number;
  totalSeconds: number;
}

export type ExamTimerPlan =
  | (SectionalTimerPlan & { kind: 'sectional_locked' })
  | OverallExamTimerPlan;

export interface ReconcileSectionalTimerResult {
  session: ExamTestSession;
  activeSectionIndex: number;
  sectionRemainingSeconds: number;
  overallRemainingSeconds: number;
  autoAdvancedCount: number;
  newlyLockedSectionIds: string[];
  didFinishExam: boolean;
}

export interface AdvanceSectionResult {
  nextSession: ExamTestSession;
  didFinishExam: boolean;
  lockedSectionId: string;
  lockedSectionName: string;
  nextSectionName?: string;
}

const TIER1_SECTION_MINUTES: Record<string, { label: string; standard: number; scribe: number }> = {
  english: { label: 'English Language', standard: 15, scribe: 20 },
  reasoning: { label: 'General Intelligence', standard: 15, scribe: 20 },
  quant: { label: 'Quantitative Aptitude', standard: 15, scribe: 20 },
  general_awareness: { label: 'General Awareness', standard: 15, scribe: 20 },
};

const TIER2_SECTION_MINUTES: Record<string, { label: string; standard: number; scribe: number }> = {
  quant: { label: 'Mathematical Abilities', standard: 30, scribe: 40 },
  reasoning: { label: 'Reasoning & General Intelligence', standard: 30, scribe: 40 },
  english: { label: 'English Language & Comprehension', standard: 40, scribe: 55 },
  general_awareness: { label: 'General Awareness', standard: 20, scribe: 25 },
  computer: { label: 'Computer Knowledge Test', standard: 15, scribe: 20 },
};

export const SSC_CHSL_TIER2_SESSION_II_INFO = [
  { label: 'DEO Skill Test (Data Entry)', standardMinutes: 15, scribeMinutes: 20 },
  { label: 'LDC / JSA Typing Test', standardMinutes: 10, scribeMinutes: 15 },
] as const;

export const SSC_CGL_TIER2_SESSION_II_INFO = [
  { label: 'DEST (Data Entry Speed Test)', standardMinutes: 15, scribeMinutes: 20 },
] as const;

export function getSessionIIInfoForPlan(policyId: TimerPolicyId) {
  if (policyId === 'ssc-chsl-tier2-2026') return SSC_CHSL_TIER2_SESSION_II_INFO;
  if (policyId === 'ssc-cgl-tier2-2026') return SSC_CGL_TIER2_SESSION_II_INFO;
  return [] as const;
}

const SECTIONAL_LOCKED_EXAMS = new Set(['ssc-chsl', 'ssc-cgl']);

const OVERALL_FREE_EXAM_POLICIES: Record<
  string,
  { policyId: OverallTimerPolicyId; label: string; defaultMinutes: number }
> = {
  'rrb-ntpc': { policyId: 'rrb-ntpc-overall', label: 'RRB NTPC CBT', defaultMinutes: 90 },
  gate: { policyId: 'gate-overall', label: 'GATE', defaultMinutes: 180 },
  'ap-ecet': { policyId: 'ap-ecet-overall', label: 'AP ECET', defaultMinutes: 180 },
  'tg-ecet': { policyId: 'tg-ecet-overall', label: 'TG ECET', defaultMinutes: 180 },
  'ap-eapcet': { policyId: 'ap-eapcet-overall', label: 'AP EAPCET', defaultMinutes: 180 },
  'tg-eapcet': { policyId: 'tg-eapcet-overall', label: 'TG EAPCET', defaultMinutes: 180 },
  'ssc-cgl': { policyId: 'ssc-cgl-overall-fallback', label: 'SSC CGL', defaultMinutes: 60 },
};

type PaperLike = Pick<
  ExamPaper | ExamPresentationPaper,
  'id' | 'examId' | 'tier' | 'paperType' | 'sections' | 'isTopicPractice' | 'isUntimed'
> & { durationMinutes?: number };

function normalizeSectionKey(sec: ExamSection): string | null {
  const id = (sec.id || '').toLowerCase();
  const name = (sec.name || '').toLowerCase();
  if (id === 'english' || (name.includes('english') && !name.includes('descriptive'))) return 'english';
  if (id === 'reasoning' || name.includes('reasoning') || name.includes('intelligence')) return 'reasoning';
  if (id === 'quant' || name.includes('quantitative') || name.includes('mathematical')) return 'quant';
  if (id === 'general_awareness' || name.includes('general awareness')) return 'general_awareness';
  if (id === 'computer' || name.includes('computer')) return 'computer';
  return null;
}

/**
 * Resolve the locked 2026-pattern sectional timer plan for eligible SSC CHSL and SSC CGL papers.
 * Applies to Tier 1 (4-part objective) and Tier 2 Session I (5-module objective) papers.
 * Returns null for ineligible papers (descriptive, topic practice, untimed, malformed/incomplete
 * sections, or exams without sectional locking).
 */
export function resolveSectionalTimerPlan(
  paper: PaperLike | null | undefined,
  mode: TimerAccommodationMode = 'standard'
): SectionalTimerPlan | null {
  if (!paper) return null;
  const examId = (paper.examId || '').toLowerCase();
  if (!SECTIONAL_LOCKED_EXAMS.has(examId)) return null;
  if (paper.paperType === 'DESCRIPTIVE') return null;
  if (paper.isTopicPractice || paper.isUntimed) return null;
  if (!Array.isArray(paper.sections) || paper.sections.length === 0) return null;

  const isCgl = examId === 'ssc-cgl';
  const tierLower = (paper.tier || '').toLowerCase();
  const isTier2 = tierLower.includes('2') || (paper.id || '').toLowerCase().includes('tier2');

  if (!isTier2 && paper.sections.length === 4) {
    const rules: SectionTimingRule[] = [];
    const seen = new Set<string>();
    for (const sec of paper.sections) {
      const key = normalizeSectionKey(sec);
      if (!key || !(key in TIER1_SECTION_MINUTES) || seen.has(key)) return null;
      seen.add(key);
      const spec = TIER1_SECTION_MINUTES[key];
      rules.push({
        sectionId: sec.id,
        label: sec.name || spec.label,
        standardMinutes: spec.standard,
        scribeMinutes: spec.scribe,
        startIndex: sec.startIndex,
        endIndex: sec.endIndex,
        questionCount: sec.questionCount,
      });
    }
    const totalMinutes = rules.reduce(
      (sum, r) => sum + (mode === 'scribe_eligible' ? r.scribeMinutes : r.standardMinutes),
      0
    );
    return {
      policyId: isCgl ? 'ssc-cgl-tier1-2026' : 'ssc-chsl-tier1-2026',
      mode,
      totalMinutes,
      totalSeconds: totalMinutes * 60,
      sections: rules,
    };
  }

  if (isTier2 && paper.sections.length === 5) {
    const rules: SectionTimingRule[] = [];
    const seen = new Set<string>();
    for (const sec of paper.sections) {
      const key = normalizeSectionKey(sec);
      if (!key || !(key in TIER2_SECTION_MINUTES) || seen.has(key)) return null;
      seen.add(key);
      const spec = TIER2_SECTION_MINUTES[key];
      rules.push({
        sectionId: sec.id,
        label: sec.name || spec.label,
        standardMinutes: spec.standard,
        scribeMinutes: spec.scribe,
        startIndex: sec.startIndex,
        endIndex: sec.endIndex,
        questionCount: sec.questionCount,
      });
    }
    const totalMinutes = rules.reduce(
      (sum, r) => sum + (mode === 'scribe_eligible' ? r.scribeMinutes : r.standardMinutes),
      0
    );
    return {
      policyId: isCgl ? 'ssc-cgl-tier2-2026' : 'ssc-chsl-tier2-2026',
      mode,
      totalMinutes,
      totalSeconds: totalMinutes * 60,
      sections: rules,
    };
  }

  return null;
}

/**
 * Resolve the official timer accommodation plan for any supported competitive exam paper:
 * - 'sectional_locked': SSC CHSL & SSC CGL Tier 1 (4-part) / Tier 2 Session I (5-module).
 * - 'overall_free': RRB NTPC (90/120m), GATE (180/240m), AP/TG ECET (180/240m),
 *   AP/TG EAPCET (180/240m), and partial SSC CGL papers (60/80m) using RPwD +20 min/hr.
 */
export function resolveExamTimerPlan(
  paper: PaperLike | null | undefined,
  mode: TimerAccommodationMode = 'standard'
): ExamTimerPlan | null {
  if (!paper) return null;
  if (paper.paperType === 'DESCRIPTIVE') return null;
  if (paper.isTopicPractice || paper.isUntimed) return null;

  const sectional = resolveSectionalTimerPlan(paper, mode);
  if (sectional) {
    return {
      ...sectional,
      kind: 'sectional_locked',
    };
  }

  const examId = (paper.examId || '').toLowerCase();
  const overallSpec = OVERALL_FREE_EXAM_POLICIES[examId];
  if (!overallSpec) return null;

  const rawMinutes = Number(paper.durationMinutes);
  const standardMinutes =
    Number.isFinite(rawMinutes) && rawMinutes > 0 ? Math.round(rawMinutes) : overallSpec.defaultMinutes;
  // Standard RPwD compensatory time: +20 minutes per hour of examination (exact 4/3 scaling)
  const scribeMinutes = Math.round((standardMinutes * 4) / 3);
  const totalMinutes = mode === 'scribe_eligible' ? scribeMinutes : standardMinutes;

  return {
    kind: 'overall_free',
    policyId: overallSpec.policyId,
    label: overallSpec.label,
    mode,
    standardMinutes,
    scribeMinutes,
    totalMinutes,
    totalSeconds: totalMinutes * 60,
  };
}

export function isPaperSectionallyTimed(paper: PaperLike | null | undefined): boolean {
  return resolveSectionalTimerPlan(paper, 'standard') !== null;
}

export function getSectionDurationSeconds(
  plan: SectionalTimerPlan,
  sectionIndex: number
): number {
  const rule = plan.sections[sectionIndex];
  if (!rule) return 0;
  return (plan.mode === 'scribe_eligible' ? rule.scribeMinutes : rule.standardMinutes) * 60;
}

export function getFutureSectionsDurationSeconds(
  plan: SectionalTimerPlan,
  activeSectionIndex: number
): number {
  let total = 0;
  for (let i = activeSectionIndex + 1; i < plan.sections.length; i++) {
    total += getSectionDurationSeconds(plan, i);
  }
  return total;
}

export function getActiveSectionIndex(
  session: Pick<ExamTestSession, 'activeSectionIndex' | 'currentSectionId'>,
  plan: SectionalTimerPlan
): number {
  if (
    typeof session.activeSectionIndex === 'number' &&
    Number.isInteger(session.activeSectionIndex) &&
    session.activeSectionIndex >= 0 &&
    session.activeSectionIndex < plan.sections.length
  ) {
    return session.activeSectionIndex;
  }
  if (session.currentSectionId) {
    const byId = plan.sections.findIndex((s) => s.sectionId === session.currentSectionId);
    if (byId >= 0) return byId;
  }
  return 0;
}

export function isSectionNavigable(
  plan: SectionalTimerPlan | null,
  activeSectionIndex: number,
  targetSectionId: string
): boolean {
  if (!plan) return true;
  const activeRule = plan.sections[activeSectionIndex];
  return Boolean(activeRule && activeRule.sectionId === targetSectionId);
}

/**
 * Lock the active section when its timer hits zero and transition cleanly to the next section
 * with its full independent duration (no unused-minute carry-over).
 */
export function advanceSectionOnExpiry(
  session: ExamTestSession,
  plan: SectionalTimerPlan,
  now: number = Date.now()
): AdvanceSectionResult {
  const activeIdx = getActiveSectionIndex(session, plan);
  const currentRule = plan.sections[activeIdx];
  const lockedIds = Array.from(
    new Set([...(session.lockedSectionIds || []), ...(currentRule ? [currentRule.sectionId] : [])])
  );

  if (activeIdx >= plan.sections.length - 1) {
    return {
      nextSession: {
        ...session,
        activeSectionIndex: activeIdx,
        lockedSectionIds: lockedIds,
        sectionTimeRemainingSeconds: 0,
        timeRemainingSeconds: 0,
        sectionExpiresAt: now,
        expiresAt: now,
      },
      didFinishExam: true,
      lockedSectionId: currentRule?.sectionId || '',
      lockedSectionName: currentRule?.label || 'Current section',
    };
  }

  const nextIdx = activeIdx + 1;
  const nextRule = plan.sections[nextIdx];
  const nextSecDuration = getSectionDurationSeconds(plan, nextIdx);
  const futureDuration = getFutureSectionsDurationSeconds(plan, nextIdx);
  const overallRemaining = nextSecDuration + futureDuration;

  const nextStatuses = { ...(session.questionStatuses || {}) };
  if (nextStatuses[nextRule.startIndex] === 'NOT_VISITED') {
    nextStatuses[nextRule.startIndex] = 'NOT_ANSWERED';
  }

  return {
    nextSession: {
      ...session,
      sectionalTimerEnabled: true,
      timerMode: plan.mode,
      activeSectionIndex: nextIdx,
      currentSectionId: nextRule.sectionId,
      currentQuestionIndex: nextRule.startIndex,
      lockedSectionIds: lockedIds,
      questionStatuses: nextStatuses,
      sectionStartedAt: now,
      sectionDurationSeconds: nextSecDuration,
      sectionTimeRemainingSeconds: nextSecDuration,
      sectionExpiresAt: now + nextSecDuration * 1000,
      timeRemainingSeconds: overallRemaining,
      expiresAt: now + overallRemaining * 1000,
      lastSavedAt: now,
    },
    didFinishExam: false,
    lockedSectionId: currentRule?.sectionId || '',
    lockedSectionName: currentRule?.label || 'Previous section',
    nextSectionName: nextRule.label,
  };
}

/**
 * Reconcile an in-progress or legacy session against wall-clock time under the locked sectional
 * timer plan, advancing through any expired sections with zero time carry-over.
 */
export function reconcileSectionalTimer(
  session: ExamTestSession,
  plan: SectionalTimerPlan,
  now: number = Date.now()
): ReconcileSectionalTimerResult {
  const isFrozen =
    session.status === 'PAUSED' || session.status === 'SUBMITTED' || session.status === 'COMPLETED';
  let activeIdx = getActiveSectionIndex(session, plan);
  const activeRule = plan.sections[activeIdx];
  const secDuration = getSectionDurationSeconds(plan, activeIdx);
  const lockedIds = new Set<string>(session.lockedSectionIds || []);

  // Ensure any sections before activeIdx are marked locked
  for (let i = 0; i < activeIdx; i++) {
    lockedIds.add(plan.sections[i].sectionId);
  }

  if (isFrozen) {
    const frozenSecRemaining =
      typeof session.sectionTimeRemainingSeconds === 'number' && Number.isFinite(session.sectionTimeRemainingSeconds)
        ? Math.max(0, Math.min(secDuration, Math.floor(session.sectionTimeRemainingSeconds)))
        : secDuration;
    const overall = frozenSecRemaining + getFutureSectionsDurationSeconds(plan, activeIdx);
    return {
      session: {
        ...session,
        sectionalTimerEnabled: true,
        timerMode: plan.mode,
        activeSectionIndex: activeIdx,
        lockedSectionIds: Array.from(lockedIds),
        sectionDurationSeconds: secDuration,
        sectionTimeRemainingSeconds: frozenSecRemaining,
        durationSeconds: plan.totalSeconds,
        timeRemainingSeconds: overall,
      },
      activeSectionIndex: activeIdx,
      sectionRemainingSeconds: frozenSecRemaining,
      overallRemainingSeconds: overall,
      autoAdvancedCount: 0,
      newlyLockedSectionIds: [],
      didFinishExam: false,
    };
  }

  // Hydrate missing sectionExpiresAt safely (e.g. legacy in-progress session saved before sectional timers)
  let sectionExpiresAt = Number(session.sectionExpiresAt);
  let sectionStartedAt = Number(session.sectionStartedAt);
  if (!Number.isFinite(sectionExpiresAt) || sectionExpiresAt <= 0) {
    const seedRemaining =
      typeof session.sectionTimeRemainingSeconds === 'number' &&
      Number.isFinite(session.sectionTimeRemainingSeconds)
        ? Math.max(0, Math.min(secDuration, Math.floor(session.sectionTimeRemainingSeconds)))
        : secDuration;
    sectionStartedAt = now;
    sectionExpiresAt = now + seedRemaining * 1000;
  }

  const newlyLockedSectionIds: string[] = [];
  let autoAdvancedCount = 0;
  let didFinishExam = false;
  let sectionRemainingSeconds = Math.max(0, Math.floor((sectionExpiresAt - now) / 1000));

  while (sectionExpiresAt <= now) {
    const expiringRule = plan.sections[activeIdx];
    if (expiringRule && !lockedIds.has(expiringRule.sectionId)) {
      lockedIds.add(expiringRule.sectionId);
      newlyLockedSectionIds.push(expiringRule.sectionId);
    }

    if (activeIdx >= plan.sections.length - 1) {
      didFinishExam = true;
      sectionRemainingSeconds = 0;
      break;
    }

    // Carry expired deficit into the next section clock strictly as elapsed wall time (no bonus carry-over)
    const expiredAt = sectionExpiresAt;
    activeIdx += 1;
    autoAdvancedCount += 1;
    const nextDuration = getSectionDurationSeconds(plan, activeIdx);
    sectionStartedAt = expiredAt;
    sectionExpiresAt = expiredAt + nextDuration * 1000;
    sectionRemainingSeconds = Math.max(0, Math.floor((sectionExpiresAt - now) / 1000));
  }

  const finalRule = plan.sections[activeIdx] || activeRule;
  const finalSecDuration = getSectionDurationSeconds(plan, activeIdx);
  const overallRemainingSeconds = didFinishExam
    ? 0
    : sectionRemainingSeconds + getFutureSectionsDurationSeconds(plan, activeIdx);

  const clampedQIndex =
    autoAdvancedCount > 0 ||
    session.currentQuestionIndex < finalRule.startIndex ||
    session.currentQuestionIndex > finalRule.endIndex
      ? finalRule.startIndex
      : session.currentQuestionIndex;

  const nextStatuses = { ...(session.questionStatuses || {}) };
  if (!didFinishExam && nextStatuses[clampedQIndex] === 'NOT_VISITED') {
    nextStatuses[clampedQIndex] = 'NOT_ANSWERED';
  }

  return {
    session: {
      ...session,
      sectionalTimerEnabled: true,
      timerMode: plan.mode,
      activeSectionIndex: activeIdx,
      currentSectionId: finalRule.sectionId,
      currentQuestionIndex: clampedQIndex,
      lockedSectionIds: Array.from(lockedIds),
      questionStatuses: nextStatuses,
      durationSeconds: plan.totalSeconds,
      sectionDurationSeconds: finalSecDuration,
      sectionStartedAt,
      sectionExpiresAt,
      sectionTimeRemainingSeconds: sectionRemainingSeconds,
      timeRemainingSeconds: overallRemainingSeconds,
      expiresAt: now + overallRemainingSeconds * 1000,
    },
    activeSectionIndex: activeIdx,
    sectionRemainingSeconds,
    overallRemainingSeconds,
    autoAdvancedCount,
    newlyLockedSectionIds,
    didFinishExam,
  };
}
