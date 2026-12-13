/**
 * UADUE Phase 3.5 — Scoring & Evaluation Delivery Adapter
 * Specification: UADUE-P3-SCORE-008
 * Architecture Reference: docs/phase3/PHASE_3_SCORING_BOUNDARY.md
 *
 * Implements:
 * 1. Operational Delivery Orchestration wrapping ScoringEvaluationCore (pure Phase 2D-5 consumer)
 * 2. Fail-closed contract validation:
 *    - Session must be in terminal state (SUBMITTED or EXPIRED)
 *    - Package ID and integrity seal must match PostgreSQL canonical persistence
 *    - Scoring policy version and answer keys must be present and verified
 * 3. Append-only Corrigendum DAG:
 *    - Monotonic run_iteration (Iteration 1 -> 2 -> N)
 *    - supersedes_run_id linkage to immediate predecessor
 *    - Forked successor rejection
 *    - Rejection of identical contract re-runs without amendments
 * 4. Deterministic Evaluation Run Identifiers:
 *    - Pure input hashing via deriveEvaluationRunId() (ZERO Date.now() / Math.random())
 * 5. Cryptographic RFC 8785 SHA-256 evaluation signature for tamper-evident audit
 */

import { createHash } from 'crypto';
import { DeliveryPostgresAdapter } from './deliveryPostgresAdapter';
import {
  AuthoritativeResolutionBinding,
  CandidateEvaluationRunRecord,
  CandidateQuestionScoreRecord,
  CandidateQuestionStateRecord,
  EvaluationAuditVerificationResult,
  EvaluationRunResult,
  ScoringEvaluationOptions,
} from './deliveryTypes';
import {
  CoreEvaluationInput,
  CoreEvaluationItemInput,
  ScoringEvaluationCore,
} from './scoringEvaluationCore';
import {
  computeCanonicalSha256,
  rfc8785Canonicalize,
} from '../canonical/canonicalHashing';
import { UserAttemptResponse } from '../canonical/types';

export class EvaluationError extends Error {
  constructor(message: string) {
    super(`Evaluation Error: ${message}`);
    this.name = 'EvaluationError';
  }
}

/**
 * Derives a deterministic evaluation run ID strictly from the immutable contract tuple.
 */
export function deriveEvaluationRunId(input: {
  examSessionId: string;
  packageId: string;
  packageIntegritySeal: string;
  scoringPolicyVersionId: string;
  runIteration: number;
}): string {
  return `eval_run_${computeCanonicalSha256('eval_run', {
    examSessionId: input.examSessionId,
    packageId: input.packageId,
    packageIntegritySeal: input.packageIntegritySeal,
    runIteration: input.runIteration,
    scoringPolicyVersionId: input.scoringPolicyVersionId,
  }).substring(0, 32)}`;
}

export class ScoringEvaluationAdapter {
  constructor(private readonly adapter: DeliveryPostgresAdapter) {}

  /**
   * Authoritative examination session evaluation against real PostgreSQL.
   * Fails closed on any contract violation, delegates calculation to pure ScoringEvaluationCore,
   * and persists append-only records with cryptographic RFC 8785 signature.
   */
  public async evaluateSession(
    options: ScoringEvaluationOptions
  ): Promise<EvaluationRunResult> {
    // Fail-closed preflight input validation
    if (!options.scoringPolicy || !options.scoringPolicy.policyVersionId) {
      throw new EvaluationError('Missing scoring policy version; fails closed');
    }
    if (!options.authoritativeKeys || options.authoritativeKeys.length === 0) {
      throw new EvaluationError('Missing authoritative answer keys; fails closed');
    }

    return this.adapter.withTransaction(options.tenantId, async (client) => {
      // 1. Acquire authoritative lock on exam session and verify terminal state (P3-I07)
      const sessionRes = await client.query(
        `SELECT * FROM public.exam_sessions WHERE exam_session_id = $1 FOR UPDATE`,
        [options.examSessionId]
      );
      if (sessionRes.rows.length === 0) {
        throw new EvaluationError(`Exam session not found: ${options.examSessionId}; fails closed`);
      }
      const sRow = sessionRes.rows[0];
      if (sRow.session_state !== 'SUBMITTED' && sRow.session_state !== 'EXPIRED') {
        throw new EvaluationError(
          `Cannot evaluate session '${options.examSessionId}' in non-terminal state '${sRow.session_state}'. Session must be SUBMITTED or EXPIRED; fails closed`
        );
      }

      // 2. Fail-closed package and integrity seal verification inside tenant RLS transaction
      const pkgRes = await client.query(
        `SELECT package_id, package_integrity_seal FROM public.canonical_assessment_packages WHERE package_id = $1`,
        [options.packageId]
      );
      if (pkgRes.rows.length === 0) {
        throw new EvaluationError(`Canonical package not found: ${options.packageId}; fails closed`);
      }
      if (pkgRes.rows[0].package_integrity_seal !== options.packageIntegritySeal) {
        throw new EvaluationError(
          `Package integrity seal mismatch: expected ${pkgRes.rows[0].package_integrity_seal}, received ${options.packageIntegritySeal}; fails closed`
        );
      }
      if (sRow.package_id !== options.packageId || sRow.package_integrity_seal !== options.packageIntegritySeal) {
        throw new EvaluationError(
          `Session package or seal does not match evaluation contract; fails closed`
        );
      }

      // 3. Corrigendum DAG traversal & head resolution under session lock
      const priorRunsRes = await client.query(
        `SELECT * FROM public.candidate_evaluation_runs
         WHERE exam_session_id = $1
         ORDER BY run_iteration DESC`,
        [options.examSessionId]
      );
      const priorRuns = priorRunsRes.rows.map((r: any) => ({
        evaluationRunId: r.evaluation_run_id as string,
        scoringPolicyVersion: r.scoring_policy_version as string,
        packageIntegritySeal: r.package_integrity_seal as string,
        packageId: r.package_id as string,
        evaluationContractTuple: r.evaluation_contract_tuple as Record<string, unknown>,
        runIteration: Number(r.run_iteration),
        supersedesRunId: r.supersedes_run_id as string | null,
      }));

      let runIteration = 1;
      let supersedesRunId: string | null = null;
      if (priorRuns.length > 0) {
        const latestRun = priorRuns[0];
        runIteration = latestRun.runIteration + 1;
        supersedesRunId = latestRun.evaluationRunId;

        const isIdenticalContract =
          latestRun.scoringPolicyVersion === options.scoringPolicy.policyVersionId &&
          latestRun.packageIntegritySeal === options.packageIntegritySeal &&
          latestRun.packageId === options.packageId;

        const priorTuple = latestRun.evaluationContractTuple;
        const priorKeyCount = Number(priorTuple?.authoritativeKeyCount ?? 0);
        if (isIdenticalContract && priorKeyCount === options.authoritativeKeys.length) {
          const priorKeysHash = priorTuple?.authoritativeKeysHash as string;
          const currentKeysHash = computeCanonicalSha256('keys', {
            keys: options.authoritativeKeys.map((k) => ({
              id: k.canonicalQuestionId,
              resId: k.resolution.resolutionVersionId,
            })),
          });
          if (priorKeysHash === currentKeysHash) {
            throw new EvaluationError(
              `Identical evaluation contract re-run rejected: run ${latestRun.evaluationRunId} already exists for this exact contract; fails closed under append-only DAG invariant`
            );
          }
        }

        const existingSuccessors = priorRuns.filter((r) => r.supersedesRunId === supersedesRunId);
        if (existingSuccessors.length > 0) {
          throw new EvaluationError(
            `Forked successor rejected: predecessor ${supersedesRunId} is already superseded by ${existingSuccessors[0].evaluationRunId}; fails closed under single-head DAG invariant`
          );
        }
      }

      // 4. Retrieve candidate question states inside the same locked transaction
      const qStateRes = await client.query(
        `SELECT * FROM public.candidate_question_states WHERE exam_session_id = $1 ORDER BY canonical_question_id`,
        [options.examSessionId]
      );
      const questionStates: CandidateQuestionStateRecord[] = qStateRes.rows.map((r: any) => ({
        stateId: r.state_id,
        examSessionId: r.exam_session_id,
        tenantId: r.tenant_id,
        canonicalQuestionId: r.canonical_question_id,
        currentStateVersion: r.current_state_version,
        selectedOptionId: r.selected_option_id,
        responsePayload: r.response_payload,
        payloadFingerprint: r.payload_fingerprint,
        lastServerSequence: Number(r.last_server_sequence),
        lastClientEventId: r.last_client_event_id,
        isAnswered: r.is_answered,
        updatedAt: r.updated_at.toISOString(),
      }));
    const qStateMap = new Map<string, CandidateQuestionStateRecord>();
    for (const qs of questionStates) {
      qStateMap.set(qs.canonicalQuestionId, qs);
    }

    // 6. Assemble inputs for pure ScoringEvaluationCore
    const coreItems: CoreEvaluationItemInput[] = [];
    for (const keyBinding of options.authoritativeKeys) {
      const qState = qStateMap.get(keyBinding.canonicalQuestionId);

      // Convert CandidateQuestionStateRecord to Phase 2D-5 UserAttemptResponse
      const userSelectedOptionIds = qState?.selectedOptionId
        ? [qState.selectedOptionId]
        : ((qState?.responsePayload?.selectedOptionIds as string[]) || (qState?.responsePayload?.selectedOptionId ? [qState.responsePayload.selectedOptionId as string] : []));

      const userNumericalInput =
        qState?.responsePayload?.enteredValue !== undefined
          ? String(qState.responsePayload.enteredValue)
          : (qState?.responsePayload?.numericalInput !== undefined
              ? String(qState.responsePayload.numericalInput)
              : undefined);

      const userMatrixPairs = qState?.responsePayload?.matrixPairs as { source: string; target: string }[] | undefined;

      const isSkipped = !qState?.isAnswered || Boolean(qState?.responsePayload?.isSkipped);

      const responseFingerprint =
        qState?.payloadFingerprint ||
        computeCanonicalSha256('attempt_fp', {
          isSkipped,
          userMatrixPairs: userMatrixPairs || [],
          userNumericalInput: userNumericalInput || '',
          userSelectedOptionIds: userSelectedOptionIds.slice().sort(),
        });

      const attempt: UserAttemptResponse = {
        attemptId: qState?.stateId || computeCanonicalSha256('att', { qId: keyBinding.canonicalQuestionId, sId: options.examSessionId }),
        canonicalQuestionId: keyBinding.canonicalQuestionId,
        userSelectedOptionIds: userSelectedOptionIds.length > 0 ? userSelectedOptionIds : undefined,
        userNumericalInput,
        userMatrixPairs,
        isSkipped,
        responseFingerprint,
        submittedAt: 0,
      };

      coreItems.push({
        canonicalQuestionId: keyBinding.canonicalQuestionId,
        attempt,
        resolution: keyBinding.resolution,
        candidate: keyBinding.candidate,
        questionTraits: keyBinding.questionTraits,
      });
    }

    const coreInput: CoreEvaluationInput = {
      policyVersion: options.scoringPolicy,
      items: coreItems,
    };

    // 7. Execute pure Phase 2D-5 evaluation
    const evaluation = ScoringEvaluationCore.evaluateAttempt(coreInput);

    // 8. Deterministic evaluation run ID derivation (ZERO Date.now() / Math.random())
    const evaluationRunId = deriveEvaluationRunId({
      examSessionId: options.examSessionId,
      packageId: options.packageId,
      packageIntegritySeal: options.packageIntegritySeal,
      scoringPolicyVersionId: options.scoringPolicy.policyVersionId,
      runIteration,
    });

    const nowIso = new Date().toISOString();

    // 9. Map item scores to database records
    const questionScores: CandidateQuestionScoreRecord[] = evaluation.itemScores.map((item) => ({
      questionScoreId: item.evaluationId,
      evaluationRunId,
      tenantId: options.tenantId,
      canonicalQuestionId: item.canonicalQuestionId,
      candidateResponseRaw: item.candidateResponseRaw,
      resolvedCorrectKey: item.resolvedCorrectKey,
      isCorrect: item.isCorrect,
      isPartiallyCorrect: item.isPartiallyCorrect,
      marksAwarded: item.marksAwarded,
      penaltyDeducted: item.penaltyDeducted,
      netScore: item.netScore,
      disposition: item.scoringDisposition,
      createdAt: nowIso,
    }));

    // 10. Compute cryptographic RFC 8785 SHA-256 evaluation signature
    const scorecardPayload = {
      examSessionId: options.examSessionId,
      packageId: options.packageId,
      packageIntegritySeal: options.packageIntegritySeal,
      scoringPolicyVersion: options.scoringPolicy.policyVersionId,
      runIteration,
      supersedesRunId,
      totalRawScore: evaluation.totalRawScore,
      totalNormalizedScore: evaluation.totalNormalizedScore,
      questionsAttempted: evaluation.questionsAttempted,
      questionsCorrect: evaluation.questionsCorrect,
      questionsIncorrect: evaluation.questionsIncorrect,
      questionsUnanswered: evaluation.questionsUnanswered,
      questionScores: questionScores
        .map((qs) => ({
          canonicalQuestionId: qs.canonicalQuestionId,
          isCorrect: qs.isCorrect,
          isPartiallyCorrect: qs.isPartiallyCorrect,
          marksAwarded: qs.marksAwarded,
          penaltyDeducted: qs.penaltyDeducted,
          netScore: qs.netScore,
          disposition: qs.disposition,
        }))
        .sort((a, b) => a.canonicalQuestionId.localeCompare(b.canonicalQuestionId)),
    };

    const canonicalScorecard = rfc8785Canonicalize(scorecardPayload);
    const evaluationSignature = createHash('sha256').update(canonicalScorecard).digest('hex');

    const authoritativeKeysHash = computeCanonicalSha256('keys', {
      keys: options.authoritativeKeys.map((k) => ({
        id: k.canonicalQuestionId,
        resId: k.resolution.resolutionVersionId,
      })),
    });

    const evaluationContractTuple = {
      attemptSnapshotCount: questionStates.length,
      packageId: options.packageId,
      packageIntegritySeal: options.packageIntegritySeal,
      scoringPolicyVersion: options.scoringPolicy.policyVersionId,
      authoritativeKeyCount: options.authoritativeKeys.length,
      authoritativeKeysHash,
      runIteration,
    };

    const runRecord: CandidateEvaluationRunRecord = {
      evaluationRunId,
      examSessionId: options.examSessionId,
      tenantId: options.tenantId,
      packageId: options.packageId,
      packageIntegritySeal: options.packageIntegritySeal,
      scoringPolicyVersion: options.scoringPolicy.policyVersionId,
      answerKeyVersion: options.authoritativeKeys[0]?.resolution.resolutionVersionId || 'authoritative_v1',
      evaluationContractTuple,
      runIteration,
      supersedesRunId,
      totalRawScore: evaluation.totalRawScore,
      totalNormalizedScore: evaluation.totalNormalizedScore,
      questionsAttempted: evaluation.questionsAttempted,
      questionsCorrect: evaluation.questionsCorrect,
      questionsIncorrect: evaluation.questionsIncorrect,
      questionsUnanswered: evaluation.questionsUnanswered,
      evaluationSignature,
      evaluatedAt: nowIso,
    };

      // 11. Atomically persist evaluation run, granular question scores, and governance audit event
      await client.query(
        `INSERT INTO public.candidate_evaluation_runs (
          evaluation_run_id, exam_session_id, tenant_id, package_id, package_integrity_seal,
          scoring_policy_version, answer_key_version, evaluation_contract_tuple, run_iteration,
          supersedes_run_id, total_raw_score, total_normalized_score, questions_attempted,
          questions_correct, questions_incorrect, questions_unanswered, evaluation_signature,
          evaluated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
        [
          runRecord.evaluationRunId,
          runRecord.examSessionId,
          runRecord.tenantId,
          runRecord.packageId,
          runRecord.packageIntegritySeal,
          runRecord.scoringPolicyVersion,
          runRecord.answerKeyVersion,
          JSON.stringify(runRecord.evaluationContractTuple),
          runRecord.runIteration,
          runRecord.supersedesRunId,
          runRecord.totalRawScore,
          runRecord.totalNormalizedScore,
          runRecord.questionsAttempted,
          runRecord.questionsCorrect,
          runRecord.questionsIncorrect,
          runRecord.questionsUnanswered,
          runRecord.evaluationSignature,
          runRecord.evaluatedAt,
        ]
      );

      if (questionScores.length > 0) {
        const colsPerRow = 13;
        const placeholders: string[] = [];
        const values: unknown[] = [];
        for (let i = 0; i < questionScores.length; i++) {
          const s = questionScores[i];
          const base = i * colsPerRow;
          placeholders.push(
            `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13})`
          );
          values.push(
            s.questionScoreId,
            s.evaluationRunId,
            s.tenantId,
            s.canonicalQuestionId,
            JSON.stringify(s.candidateResponseRaw),
            JSON.stringify(s.resolvedCorrectKey),
            s.isCorrect,
            s.isPartiallyCorrect,
            s.marksAwarded,
            s.penaltyDeducted,
            s.netScore,
            s.disposition,
            s.createdAt
          );
        }
        await client.query(
          `INSERT INTO public.candidate_question_scores (
            question_score_id, evaluation_run_id, tenant_id, canonical_question_id,
            candidate_response_raw, resolved_correct_key, is_correct, is_partially_correct,
            marks_awarded, penalty_deducted, net_score, disposition, created_at
          ) VALUES ${placeholders.join(', ')}`,
          values
        );
      }

      const auditEventId = computeCanonicalSha256('aud_eval', {
        evaluationRunId,
        evaluatedAt: nowIso,
      });
      await client.query(
        `INSERT INTO public.audit_events (
          audit_event_id, tenant_id, event_type, severity, actor_type, actor_id,
          resource_type, resource_id, event_payload, recorded_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          auditEventId,
          options.tenantId,
          'EVALUATION_RUN_COMPLETED',
          'INFO',
          'SYSTEM',
          'scoring_evaluator_adapter',
          'candidate_evaluation_runs',
          evaluationRunId,
          JSON.stringify({
            examSessionId: options.examSessionId,
            runIteration,
            supersedesRunId,
            totalRawScore: evaluation.totalRawScore,
            totalNormalizedScore: evaluation.totalNormalizedScore,
            questionsAttempted: evaluation.questionsAttempted,
            questionsCorrect: evaluation.questionsCorrect,
            questionsIncorrect: evaluation.questionsIncorrect,
            questionsUnanswered: evaluation.questionsUnanswered,
            evaluationSignature,
          }),
          nowIso,
        ]
      );

      return {
        run: runRecord,
        questionScores,
      };
    });
  }

  /**
   * Reconstructs evaluation scorecard and verifies cryptographic integrity against database records.
   * Immediately flags tampering if stored signature != recomputed signature.
   */
  public async verifyEvaluationAudit(
    evaluationRunId: string,
    tenantId: string
  ): Promise<EvaluationAuditVerificationResult> {
    const run = await this.adapter.getEvaluationRun(evaluationRunId, tenantId);
    if (!run) {
      return {
        isValid: false,
        evaluationRunId,
        storedSignature: '',
        recomputedSignature: '',
        isTamperDetected: true,
        scoreMatch: false,
        storedRawScore: 0,
        recomputedRawScore: 0,
        discrepancies: [`Evaluation run ${evaluationRunId} not found for tenant ${tenantId}`],
      };
    }

    const questionScores = await this.adapter.getQuestionScores(evaluationRunId, tenantId);

    const scorecardPayload = {
      examSessionId: run.examSessionId,
      packageId: run.packageId,
      packageIntegritySeal: run.packageIntegritySeal,
      scoringPolicyVersion: run.scoringPolicyVersion,
      runIteration: run.runIteration,
      supersedesRunId: run.supersedesRunId,
      totalRawScore: run.totalRawScore,
      totalNormalizedScore: run.totalNormalizedScore,
      questionsAttempted: run.questionsAttempted,
      questionsCorrect: run.questionsCorrect,
      questionsIncorrect: run.questionsIncorrect,
      questionsUnanswered: run.questionsUnanswered,
      questionScores: questionScores
        .map((qs) => ({
          canonicalQuestionId: qs.canonicalQuestionId,
          isCorrect: qs.isCorrect,
          isPartiallyCorrect: qs.isPartiallyCorrect,
          marksAwarded: qs.marksAwarded,
          penaltyDeducted: qs.penaltyDeducted,
          netScore: qs.netScore,
          disposition: qs.disposition,
        }))
        .sort((a, b) => a.canonicalQuestionId.localeCompare(b.canonicalQuestionId)),
    };

    const canonicalScorecard = rfc8785Canonicalize(scorecardPayload);
    const recomputedSignature = createHash('sha256').update(canonicalScorecard).digest('hex');

    const recomputedRawScore = Number(
      questionScores.reduce((acc, qs) => acc + qs.netScore, 0).toFixed(4)
    );
    const scoreMatch = Math.abs(run.totalRawScore - recomputedRawScore) < 0.0001;
    const signatureMatch = run.evaluationSignature === recomputedSignature;

    const discrepancies: string[] = [];
    if (!signatureMatch) {
      discrepancies.push(
        `Signature mismatch: stored [${run.evaluationSignature}] vs recomputed [${recomputedSignature}]`
      );
    }
    if (!scoreMatch) {
      discrepancies.push(
        `Score mismatch: stored totalRawScore [${run.totalRawScore}] vs sum of net scores [${recomputedRawScore}]`
      );
    }

    const isValid = signatureMatch && scoreMatch;

    return {
      isValid,
      evaluationRunId,
      storedSignature: run.evaluationSignature,
      recomputedSignature,
      isTamperDetected: !isValid,
      scoreMatch,
      storedRawScore: run.totalRawScore,
      recomputedRawScore,
      discrepancies: discrepancies.length > 0 ? discrepancies : undefined,
    };
  }
}
