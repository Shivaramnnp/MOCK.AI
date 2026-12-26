/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  SSC_CGL_TIER2_SESSION_II_INFO,
  SSC_CHSL_TIER2_SESSION_II_INFO,
  advanceSectionOnExpiry,
  getSectionDurationSeconds,
  getSessionIIInfoForPlan,
  isPaperSectionallyTimed,
  isSectionNavigable,
  reconcileSectionalTimer,
  resolveExamTimerPlan,
  resolveSectionalTimerPlan,
} from './sectionalTimerPolicy';
import { ExamService } from '../examService';
import { ExamSessionService } from '../examSessionService';
import { ExamPaper } from '../../types';

describe('SSC CHSL 2026-pattern locked sectional timer policy', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('exposes official Tier 2 Session II skill/typing test durations', () => {
    expect(SSC_CHSL_TIER2_SESSION_II_INFO).toEqual([
      { label: 'DEO Skill Test (Data Entry)', standardMinutes: 15, scribeMinutes: 20 },
      { label: 'LDC / JSA Typing Test', standardMinutes: 10, scribeMinutes: 15 },
    ]);
  });

  it('resolves Tier 1 (15m×4 / 20m×4) across english-first 2025, reasoning-first 2019, and partial-section papers', () => {
    const p2025 = ExamService.getPaperById('ssc-chsl-2025-13nov-s2')!;
    const p2019 = ExamService.getPaperById('ssc-chsl-2019-01jul-s3')!;
    const p2019Partial = ExamService.getPaperById('ssc-chsl-2019-04jul-s1')!;
    const p2025Partial = ExamService.getPaperById('ssc-chsl-2025-18nov-s1')!;

    for (const p of [p2025, p2019, p2019Partial, p2025Partial]) {
      expect(p).toBeDefined();
      expect(isPaperSectionallyTimed(p)).toBe(true);

      const stdPlan = resolveSectionalTimerPlan(p, 'standard')!;
      expect(stdPlan.policyId).toBe('ssc-chsl-tier1-2026');
      expect(stdPlan.totalMinutes).toBe(60);
      expect(stdPlan.totalSeconds).toBe(3600);
      expect(stdPlan.sections.map((s) => s.standardMinutes)).toEqual([15, 15, 15, 15]);
      // Preserves exact paper section order
      expect(stdPlan.sections.map((s) => s.sectionId)).toEqual(p.sections.map((s) => s.id));

      const scribePlan = resolveSectionalTimerPlan(p, 'scribe_eligible')!;
      expect(scribePlan.totalMinutes).toBe(80);
      expect(scribePlan.totalSeconds).toBe(4800);
      expect(scribePlan.sections.map((s) => s.scribeMinutes)).toEqual([20, 20, 20, 20]);
    }
  });

  it('resolves Tier 2 objective Session I modules (30/30/40/20/15m = 135m | 40/40/55/25/20m = 180m)', () => {
    const tier2Papers = [
      ExamService.getPaperById('ssc-chsl-2022-02nov-s1-tier2')!,
      ExamService.getPaperById('ssc-chsl-2025-10apr-s1-tier2')!,
    ];

    for (const p of tier2Papers) {
      expect(p).toBeDefined();
      const std = resolveSectionalTimerPlan(p, 'standard')!;
      expect(std.policyId).toBe('ssc-chsl-tier2-2026');
      expect(std.totalMinutes).toBe(135);
      expect(std.totalSeconds).toBe(8100);
      expect(std.sections.map((s) => s.standardMinutes)).toEqual([30, 30, 40, 20, 15]);

      const scribe = resolveSectionalTimerPlan(p, 'scribe_eligible')!;
      expect(scribe.totalMinutes).toBe(180);
      expect(scribe.totalSeconds).toBe(10800);
      expect(scribe.sections.map((s) => s.scribeMinutes)).toEqual([40, 40, 55, 25, 20]);
    }
  });

  it('automatically applies to future synthetic SSC CHSL 2026 Tier 1 and Tier 2 papers', () => {
    const futureT1: Pick<ExamPaper, 'id' | 'examId' | 'tier' | 'paperType' | 'sections'> = {
      id: 'ssc-chsl-2026-01jun-s1',
      examId: 'ssc-chsl',
      tier: 'Tier 1',
      paperType: 'CBE_OBJECTIVE',
      sections: [
        { id: 'english', name: 'English Language', questionCount: 25, maxMarks: 50, startIndex: 0, endIndex: 24 },
        { id: 'reasoning', name: 'General Intelligence', questionCount: 25, maxMarks: 50, startIndex: 25, endIndex: 49 },
        { id: 'quant', name: 'Quantitative Aptitude', questionCount: 25, maxMarks: 50, startIndex: 50, endIndex: 74 },
        { id: 'general_awareness', name: 'General Awareness', questionCount: 25, maxMarks: 50, startIndex: 75, endIndex: 99 },
      ],
    };
    const futureT2: Pick<ExamPaper, 'id' | 'examId' | 'tier' | 'paperType' | 'sections'> = {
      id: 'ssc-chsl-2026-01sep-s1-tier2',
      examId: 'ssc-chsl',
      tier: 'Tier 2',
      paperType: 'CBE_OBJECTIVE',
      sections: [
        { id: 'quant', name: 'Mathematical Abilities', questionCount: 30, maxMarks: 90, startIndex: 0, endIndex: 29 },
        { id: 'reasoning', name: 'Reasoning & General Intelligence', questionCount: 30, maxMarks: 90, startIndex: 30, endIndex: 59 },
        { id: 'english', name: 'English Language & Comprehension', questionCount: 40, maxMarks: 120, startIndex: 60, endIndex: 99 },
        { id: 'general_awareness', name: 'General Awareness', questionCount: 20, maxMarks: 60, startIndex: 100, endIndex: 119 },
        { id: 'computer', name: 'Computer Knowledge Test', questionCount: 15, maxMarks: 45, startIndex: 120, endIndex: 134 },
      ],
    };

    expect(resolveSectionalTimerPlan(futureT1, 'standard')?.totalMinutes).toBe(60);
    expect(resolveSectionalTimerPlan(futureT1, 'scribe_eligible')?.totalMinutes).toBe(80);
    expect(resolveSectionalTimerPlan(futureT2, 'standard')?.totalMinutes).toBe(135);
    expect(resolveSectionalTimerPlan(futureT2, 'scribe_eligible')?.totalMinutes).toBe(180);
  });

  it('returns null from resolveSectionalTimerPlan for descriptive, empty-section, incomplete, free-nav, topic-practice, and untimed papers', () => {
    const descriptive = ExamService.getPaperById('ssc-chsl-2019-14feb-tier2-descriptive');
    const emptyT1 = ExamService.getPaperById('ssc-chsl-2020-14oct-s3');
    const emptyT2 = ExamService.getPaperById('ssc-chsl-2020-01jan-s1-tier2');
    const validChsl = ExamService.getPaperById('ssc-chsl-2025-13nov-s2')!;
    const incompleteCgl = ExamService.getPaperById('ssc-cgl-2025-16sep-s3');
    const gate = ExamService.getPaperById('gate-2025-cs-1');
    const ntpc = ExamService.getPapersForExam('rrb-ntpc')[0];

    expect(resolveSectionalTimerPlan(descriptive)).toBeNull();
    expect(resolveSectionalTimerPlan(emptyT1)).toBeNull();
    expect(resolveSectionalTimerPlan(emptyT2)).toBeNull();
    expect(resolveSectionalTimerPlan({ ...validChsl, isTopicPractice: true })).toBeNull();
    expect(resolveSectionalTimerPlan({ ...validChsl, isUntimed: true })).toBeNull();
    expect(resolveSectionalTimerPlan(incompleteCgl)).toBeNull();
    expect(resolveSectionalTimerPlan(gate)).toBeNull();
    expect(resolveSectionalTimerPlan(ntpc)).toBeNull();
  });

  it('resolves SSC CGL Tier 1 (15m×4 / 20m×4) and Tier 2 Session I (30/30/40/20/15m | 40/40/55/25/20m) locked plans', () => {
    const cglT1 = ExamService.getPaperById('ssc-cgl-2025-12sep-s1')!;
    const cglT2 = ExamService.getPaperById('ssc-cgl-2025-19jan-s1-tier2')!;
    const cglPartial = ExamService.getPaperById('ssc-cgl-2025-16sep-s3')!;

    expect(isPaperSectionallyTimed(cglT1)).toBe(true);
    const t1Std = resolveSectionalTimerPlan(cglT1, 'standard')!;
    const t1Scribe = resolveSectionalTimerPlan(cglT1, 'scribe_eligible')!;
    expect(t1Std.policyId).toBe('ssc-cgl-tier1-2026');
    expect(t1Std.totalMinutes).toBe(60);
    expect(t1Std.sections.map((s) => s.standardMinutes)).toEqual([15, 15, 15, 15]);
    expect(t1Scribe.totalMinutes).toBe(80);
    expect(t1Scribe.sections.map((s) => s.scribeMinutes)).toEqual([20, 20, 20, 20]);

    expect(isPaperSectionallyTimed(cglT2)).toBe(true);
    const t2Std = resolveSectionalTimerPlan(cglT2, 'standard')!;
    const t2Scribe = resolveSectionalTimerPlan(cglT2, 'scribe_eligible')!;
    expect(t2Std.policyId).toBe('ssc-cgl-tier2-2026');
    expect(t2Std.totalMinutes).toBe(135);
    expect(t2Std.sections.map((s) => s.standardMinutes)).toEqual([30, 30, 40, 20, 15]);
    expect(t2Scribe.totalMinutes).toBe(180);
    expect(t2Scribe.sections.map((s) => s.scribeMinutes)).toEqual([40, 40, 55, 25, 20]);
    expect(getSessionIIInfoForPlan('ssc-cgl-tier2-2026')).toEqual(SSC_CGL_TIER2_SESSION_II_INFO);
    expect(getSessionIIInfoForPlan('ssc-chsl-tier2-2026')).toEqual(SSC_CHSL_TIER2_SESSION_II_INFO);

    // Incomplete 3-section CGL falls back to overall free-navigation timer (60/80m)
    const fallbackStd = resolveExamTimerPlan(cglPartial, 'standard')!;
    const fallbackScribe = resolveExamTimerPlan(cglPartial, 'scribe_eligible')!;
    expect(fallbackStd.kind).toBe('overall_free');
    expect(fallbackStd.totalMinutes).toBe(60);
    expect(fallbackScribe.totalMinutes).toBe(80);
  });

  it('resolves free-navigation RPwD compensatory timers for RRB NTPC, GATE, AP/TG ECET, and AP/TG EAPCET', () => {
    const ntpc = ExamService.getPapersForExam('rrb-ntpc')[0];
    const gate = ExamService.getPaperById('gate-2025-cs-1')!;
    const apEcet = ExamService.getPapersForExam('ap-ecet')[0];
    const tgEcet = ExamService.getPapersForExam('tg-ecet')[0];

    expect(resolveExamTimerPlan(ntpc, 'standard')).toMatchObject({ kind: 'overall_free', totalMinutes: 90 });
    expect(resolveExamTimerPlan(ntpc, 'scribe_eligible')).toMatchObject({ kind: 'overall_free', totalMinutes: 120 });

    for (const p of [gate, apEcet, tgEcet]) {
      expect(resolveExamTimerPlan(p, 'standard')).toMatchObject({ kind: 'overall_free', totalMinutes: 180 });
      expect(resolveExamTimerPlan(p, 'scribe_eligible')).toMatchObject({ kind: 'overall_free', totalMinutes: 240 });
    }

    for (const examId of ['ap-eapcet', 'tg-eapcet'] as const) {
      const synthetic: Pick<ExamPaper, 'id' | 'examId' | 'tier' | 'paperType' | 'sections' | 'durationMinutes'> = {
        id: `${examId}-2026-s1`,
        examId,
        tier: 'Engineering (MPC)',
        paperType: 'CBE_OBJECTIVE',
        durationMinutes: 180,
        sections: [],
      };
      expect(resolveExamTimerPlan(synthetic, 'standard')).toMatchObject({ kind: 'overall_free', totalMinutes: 180 });
      expect(resolveExamTimerPlan(synthetic, 'scribe_eligible')).toMatchObject({ kind: 'overall_free', totalMinutes: 240 });
    }

    // Session creation persists scribe_eligible duration without enabling sectional locks
    const ntpcScribe = ExamSessionService.createSession(ntpc, 'u_ntpc', { timerMode: 'scribe_eligible' });
    expect(ntpcScribe.sectionalTimerEnabled).toBe(false);
    expect(ntpcScribe.timerMode).toBe('scribe_eligible');
    expect(ntpcScribe.durationSeconds).toBe(7200);
    expect(ntpcScribe.timeRemainingSeconds).toBe(7200);

    const gateScribe = ExamSessionService.createSession(gate, 'u_gate', { timerMode: 'scribe_eligible' });
    expect(gateScribe.sectionalTimerEnabled).toBe(false);
    expect(gateScribe.timerMode).toBe('scribe_eligible');
    expect(gateScribe.durationSeconds).toBe(14400);
  });

  it('locks previous and future sections via isSectionNavigable', () => {
    const paper = ExamService.getPaperById('ssc-chsl-2025-13nov-s2')!;
    const plan = resolveSectionalTimerPlan(paper, 'standard')!;

    expect(isSectionNavigable(plan, 1, 'english')).toBe(false);
    expect(isSectionNavigable(plan, 1, 'reasoning')).toBe(true);
    expect(isSectionNavigable(plan, 1, 'quant')).toBe(false);
    expect(isSectionNavigable(plan, 1, 'general_awareness')).toBe(false);
    expect(isSectionNavigable(null, 1, 'english')).toBe(true);
  });

  it('advanceSectionOnExpiry locks active section with zero carry-over and ends on final section', () => {
    const paper = ExamService.getPaperById('ssc-chsl-2025-13nov-s2')!;
    const plan = resolveSectionalTimerPlan(paper, 'scribe_eligible')!;
    const start = 1_700_000_000_000;
    const session = ExamSessionService.createSession(paper, 'u1', { timerMode: 'scribe_eligible' });

    const step1 = advanceSectionOnExpiry(session, plan, start + 1_200_000);
    expect(step1.didFinishExam).toBe(false);
    expect(step1.lockedSectionId).toBe('english');
    expect(step1.nextSession.activeSectionIndex).toBe(1);
    expect(step1.nextSession.currentSectionId).toBe('reasoning');
    expect(step1.nextSession.currentQuestionIndex).toBe(25);
    expect(step1.nextSession.lockedSectionIds).toEqual(['english']);
    expect(step1.nextSession.sectionDurationSeconds).toBe(getSectionDurationSeconds(plan, 1));
    expect(step1.nextSession.sectionTimeRemainingSeconds).toBe(1200);
    expect(step1.nextSession.timeRemainingSeconds).toBe(3600);

    const stepFinal = advanceSectionOnExpiry(
      { ...step1.nextSession, activeSectionIndex: 3, currentSectionId: 'general_awareness' },
      plan,
      start + 4_800_000
    );
    expect(stepFinal.didFinishExam).toBe(true);
    expect(stepFinal.nextSession.lockedSectionIds).toEqual(['english', 'general_awareness']);
    expect(stepFinal.nextSession.sectionTimeRemainingSeconds).toBe(0);
    expect(stepFinal.nextSession.timeRemainingSeconds).toBe(0);
  });

  it('reconcileSectionalTimer catches up across multiple expired sections without bonus time and freezes when PAUSED', () => {
    const paper = ExamService.getPaperById('ssc-chsl-2025-13nov-s2')!;
    const plan = resolveSectionalTimerPlan(paper, 'standard')!;
    const session = ExamSessionService.createSession(paper, 'u1', { timerMode: 'standard' });
    const base = 1_700_000_000_000;
    session.sectionStartedAt = base;
    session.sectionExpiresAt = base + 900_000; // 15m

    // 32 minutes elapsed: Section 0 (15m) + Section 1 (15m) expired, 2m into Section 2 (13m left)
    const caughtUp = reconcileSectionalTimer(session, plan, base + 32 * 60 * 1000);
    expect(caughtUp.didFinishExam).toBe(false);
    expect(caughtUp.activeSectionIndex).toBe(2);
    expect(caughtUp.autoAdvancedCount).toBe(2);
    expect(caughtUp.newlyLockedSectionIds).toEqual(['english', 'reasoning']);
    expect(caughtUp.sectionRemainingSeconds).toBe(13 * 60);
    expect(caughtUp.overallRemainingSeconds).toBe(28 * 60);
    expect(caughtUp.session.currentQuestionIndex).toBe(50);

    // 61 minutes elapsed: all 4 sections expired -> exam finished
    const finished = reconcileSectionalTimer(session, plan, base + 61 * 60 * 1000);
    expect(finished.didFinishExam).toBe(true);
    expect(finished.sectionRemainingSeconds).toBe(0);
    expect(finished.overallRemainingSeconds).toBe(0);

    // PAUSED session freezes remaining clock regardless of wall-clock advance
    const paused = {
      ...session,
      status: 'PAUSED' as const,
      activeSectionIndex: 1,
      currentSectionId: 'reasoning',
      sectionTimeRemainingSeconds: 420,
    };
    const frozen = reconcileSectionalTimer(paused, plan, base + 999 * 60 * 1000);
    expect(frozen.didFinishExam).toBe(false);
    expect(frozen.autoAdvancedCount).toBe(0);
    expect(frozen.sectionRemainingSeconds).toBe(420);
    expect(frozen.overallRemainingSeconds).toBe(420 + 30 * 60);
  });

  it('ExamSessionService preserves sectional state on pause/resume and retains expired deadline on crashed IN_PROGRESS resume', async () => {
    const paper = ExamService.getPaperById('ssc-chsl-2025-13nov-s2')!;
    const created = ExamSessionService.createSession(paper, 'u_sec', { timerMode: 'scribe_eligible' });
    expect(created.sectionalTimerEnabled).toBe(true);
    expect(created.timerMode).toBe('scribe_eligible');
    expect(created.activeSectionIndex).toBe(0);
    expect(created.sectionDurationSeconds).toBe(1200);
    expect(created.durationSeconds).toBe(4800);

    const paused = await ExamSessionService.saveAndExit({
      ...created,
      sectionTimeRemainingSeconds: 500,
      sectionExpiresAt: Date.now() + 500_000,
    });
    expect(paused.status).toBe('PAUSED');
    expect(paused.sectionTimeRemainingSeconds).toBe(500);

    const resumedFromPause = await ExamSessionService.resumeSession(paused.sessionId, 'u_sec');
    expect(resumedFromPause).not.toBeNull();
    expect(resumedFromPause!.status).toBe('IN_PROGRESS');
    expect(resumedFromPause!.timerMode).toBe('scribe_eligible');
    expect(resumedFromPause!.sectionExpiresAt!).toBeGreaterThan(Date.now() + 450_000);

    // Crashed IN_PROGRESS session with already-expired deadline must NOT get free time
    const pastDeadline = Date.now() - 10_000;
    const crashed = {
      ...resumedFromPause!,
      status: 'IN_PROGRESS' as const,
      sectionExpiresAt: pastDeadline,
    };
    ExamSessionService.saveSessionLocal(crashed);
    const resumedAfterCrash = await ExamSessionService.resumeSession(crashed.sessionId, 'u_sec');
    expect(resumedAfterCrash).not.toBeNull();
    expect(resumedAfterCrash!.sectionExpiresAt).toBe(pastDeadline);
  });
});
