// @vitest-environment node
/**
 * UADUE Cross-Layer Bug Fix Regression Suite
 *
 * Covers fixed bugs across Layers 1-5, Canonical Engine, Delivery API/Client,
 * SessionOrchestrator, QuestionStateMachine, CanonicalPlayerAdapter, and Security Boundaries.
 */

import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { Pool } from 'pg';
import { DocxSourceAdapter } from './adapters/DocxSourceAdapter';
import { PdfSourceValidator } from './adapters/pdf/pdfSourceValidator';
import { DocumentGraph, DocumentGraphNode } from './contracts/documentGraph';
import { TokenClassifier } from './questionGraph/tokenClassifier';
import { QuestionGraphBuilder } from './questionGraph/questionGraphBuilder';
import { UniversalQuestionSegmenter } from './segmentation/universalQuestionSegmenter';
import { CanonicalPipelineOrchestrator } from './canonical/canonicalPipelineOrchestrator';
import { parseExactNumericInput, evaluateExactNumericMatch } from './canonical/exactNumericEvaluator';
import { evaluateUserAttempt } from './canonical/scoringEvaluator';
import { CanonicalProjectionGateway } from './canonical/canonicalProjectionGateway';
import { CanonicalPlayerAdapter } from './delivery/canonicalPlayerAdapter';
import { QuestionStateMachine } from './delivery/questionStateMachine';
import { DeliveryPostgresAdapter } from './delivery/deliveryPostgresAdapter';
import { SessionOrchestrator } from './delivery/sessionOrchestrator';
import { CandidateDeliveryApi, ICandidateDeliveryBackend } from './delivery/candidateDeliveryApi';
import { CandidateSessionAuthorizer, IAuthorizerSessionStore, IAuthorizerPackageStore } from './delivery/candidateSessionAuthorizer';
import { ExamSessionRecord } from './delivery/deliveryTypes';
import { DocumentIR } from './contracts/documentIR';
import { ScoringPolicyVersion, AnswerAuthorityResolutionVersion, AnswerCandidate } from './canonical/types';

function makeDocGraph(totalPages = 1): DocumentGraph {
  return {
    graphId: 'dg_reg_001',
    documentId: 'doc_reg_001',
    sourceDocumentId: 'doc_reg_001',
    sourceSnapshotId: 'snap_reg_001',
    sourceSha256: 'a'.repeat(64),
    pageNumber: 0,
    totalPages,
    schemaVersion: 'uadue_document_graph_v2b_schema',
    algorithmVersion: '1.0.0',
    configurationVersion: '1.0.0',
    nodes: new Map(),
    edges: [],
    columns: Array.from({ length: totalPages }, (_, i) => ({
      columnIndex: 0,
      pageNumber: i + 1,
      bounds: { minX: 0, maxX: 595, minY: 0, maxY: 842 },
      elementIds: [],
    })),
    spatialRegions: [],
    readingFlow: [],
    readingOrderDAG: {
      rootNodeIds: [],
      terminalNodeIds: [],
      edges: [],
      topologicalOrder: [],
      ambiguousRegions: [],
    },
    crossPageContinuations: [],
    degradedNodes: [],
    provenance: {
      algorithmId: 'test',
      algorithmVersion: '1.0.0',
      configurationVersion: 'test',
      sourceSnapshotId: 'snap_reg_001',
      sourceDocumentId: 'doc_reg_001',
      sourceSha256: 'a'.repeat(64),
      createdAt: 1700000000000,
    },
    isSealed: true,
    sealedHash: 'b'.repeat(64),
    sealedAt: 1700000000000,
  };
}

function makeTextNode(
  graph: DocumentGraph,
  nodeId: string,
  textContent: string,
  bbox: { x0: number; y0: number; x1: number; y1: number },
  pageNumber = 1,
  fontFamily = 'TimesNewRoman'
): DocumentGraphNode {
  const fullBox = {
    ...bbox,
    width: bbox.x1 - bbox.x0,
    height: bbox.y1 - bbox.y0,
    pageWidth: 595,
    pageHeight: 842,
    unit: 'pt' as const,
  };
  const node: DocumentGraphNode = {
    nodeId,
    elementId: nodeId,
    pageNumber,
    nodeType: 'TEXT_RUN',
    bbox: fullBox,
    geometry: {
      bbox: fullBox,
      rotationDeg: 0,
      transformMatrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
    },
    textContent,
    style: { fontSizePt: 11, fontId: fontFamily },
    evidenceClassification: 'DERIVED_PHYSICAL_OBSERVATION',
    sourceEvidence: {
      sourceSnapshotId: graph.sourceSnapshotId,
      sourceDocumentId: graph.sourceDocumentId,
      sourceObjectId: nodeId,
      resolutionStatus: 'EXACT_SOURCE_BYTE',
    },
    provenance: {
      algorithmId: 'test',
      algorithmVersion: '1.0.0',
      sourceSnapshotId: graph.sourceSnapshotId,
      sourceDocumentId: graph.sourceDocumentId,
      sourceObjectId: nodeId,
      resolutionStatus: 'EXACT_SOURCE_BYTE',
      createdAt: 1700000000000,
    },
  };
  graph.nodes.set(nodeId, node);
  graph.readingFlow.push(nodeId);
  return node;
}

describe('UADUE Cross-Layer Bug Fix Regressions', () => {
  it('REG-01: TokenClassifier does not classify left-edge English word "said" or "six" as Question 8', () => {
    const graph = makeDocGraph(1);
    const nodeSaid = makeTextNode(graph, 'n_said', 'said the witness yesterday', { x0: 45, y0: 210, x1: 200, y1: 224 }, 1);
    const nodeSix = makeTextNode(graph, 'n_six', 'six months later', { x0: 45, y0: 230, x1: 160, y1: 244 }, 1);
    const nodeKruti = makeTextNode(graph, 'n_kruti', 's.', { x0: 45, y0: 250, x1: 60, y1: 264 }, 1, 'KrutiDev010');

    const resSaid = TokenClassifier.classifyToken(nodeSaid, 842, 595, 7);
    const resSix = TokenClassifier.classifyToken(nodeSix, 842, 595, 7);
    const resKruti = TokenClassifier.classifyToken(nodeKruti, 842, 595, 7);

    expect(resSaid.tokenType).not.toBe('QUESTION_NUMBER');
    expect(resSix.tokenType).not.toBe('QUESTION_NUMBER');
    expect(resKruti.tokenType).toBe('QUESTION_NUMBER');
    expect(resKruti.detectedNumber).toBe(8);
  });

  it('REG-02: StimulusDetector scopes explicit Q.1-Q.2 passage across pages and excludes Q.3', async () => {
    const graph = makeDocGraph(2);
    makeTextNode(graph, 'p1_dir', 'Directions (Q. 1-2): Read the passage carefully.', { x0: 40, y0: 70, x1: 420, y1: 86 }, 1);
    makeTextNode(graph, 'p1_q1', '1. First passage question?', { x0: 40, y0: 120, x1: 300, y1: 136 }, 1);
    makeTextNode(graph, 'p1_q1_a', '(A) Yes', { x0: 55, y0: 145, x1: 120, y1: 160 }, 1);
    makeTextNode(graph, 'p2_q2', '2. Second passage question on page 2?', { x0: 40, y0: 100, x1: 320, y1: 116 }, 2);
    makeTextNode(graph, 'p2_q2_a', '(A) Maybe', { x0: 55, y0: 125, x1: 140, y1: 140 }, 2);
    makeTextNode(graph, 'p2_q3', '3. Unrelated standalone question?', { x0: 40, y0: 200, x1: 320, y1: 216 }, 2);
    makeTextNode(graph, 'p2_q3_a', '(A) No', { x0: 55, y0: 225, x1: 120, y1: 240 }, 2);

    const qg = await new QuestionGraphBuilder().buildGraph(graph);
    const q1 = qg.questions.find((q) => q.identityCandidate.detectedNumber === 1);
    const q2 = qg.questions.find((q) => q.identityCandidate.detectedNumber === 2);
    const q3 = qg.questions.find((q) => q.identityCandidate.detectedNumber === 3);

    expect(q1?.stimulusRefIds.length).toBe(1);
    expect(q2?.stimulusRefIds.length).toBe(1);
    expect(q2?.stimulusRefIds[0]).toBe(q1?.stimulusRefIds[0]);
    expect(q3?.stimulusRefIds.length).toBe(0);
  });

  it('REG-03: UniversalQuestionSegmenter leaves unkeyed questions UNRESOLVED instead of guessing Option A or 0.0', () => {
    const seg = new UniversalQuestionSegmenter();
    const docIR: DocumentIR = {
      documentId: 'doc_seg_01',
      sourceFormat: 'DOCX',
      sourceFileName: 'test.docx',
      fileSizeBytes: 1200,
      sourceHash: 'c'.repeat(64),
      totalPages: 1,
      pages: [
        {
          pageNumber: 1,
          dimensions: { width: 595, height: 842, unit: 'pt' },
          pageHash: 'd'.repeat(64),
          readingOrder: ['e1', 'e2', 'e3'],
          elements: [
            {
              elementId: 'e1',
              pageNumber: 1,
              type: 'TEXT_LINE',
              bbox: { x0: 40, y0: 100, x1: 300, y1: 115, width: 260, height: 15, unit: 'pt' },
              geometry: { bbox: { x0: 40, y0: 100, x1: 300, y1: 115, width: 260, height: 15, unit: 'pt' }, rotationDeg: 0, transformMatrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
              rawContent: '1. Capital of France?',
              confidence: 1,
              readingOrderIndex: 0,
            },
            {
              elementId: 'e2',
              pageNumber: 1,
              type: 'TEXT_LINE',
              bbox: { x0: 50, y0: 120, x1: 150, y1: 135, width: 100, height: 15, unit: 'pt' },
              geometry: { bbox: { x0: 50, y0: 120, x1: 150, y1: 135, width: 100, height: 15, unit: 'pt' }, rotationDeg: 0, transformMatrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
              rawContent: '(A) Berlin',
              confidence: 1,
              readingOrderIndex: 1,
            },
            {
              elementId: 'e3',
              pageNumber: 1,
              type: 'TEXT_LINE',
              bbox: { x0: 50, y0: 140, x1: 150, y1: 155, width: 100, height: 15, unit: 'pt' },
              geometry: { bbox: { x0: 50, y0: 140, x1: 150, y1: 155, width: 100, height: 15, unit: 'pt' }, rotationDeg: 0, transformMatrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
              rawContent: '(B) Paris',
              confidence: 1,
              readingOrderIndex: 2,
            },
          ],
        },
      ],
      embeddedMedia: [],
      metadata: { title: 'Test' },
      createdAt: 1700000000000,
    };

    const unkeyed = seg.segmentDocument(docIR, new Map());
    expect(unkeyed.questions[0].answer?.provenance).toBe('UNRESOLVED');
    expect(unkeyed.questions[0].answer?.correctKeys).toBeUndefined();

    const keyed = seg.segmentDocument(docIR, new Map(), undefined, {
      answerKeys: { 1: { correctKeys: ['B'], provenance: 'SOURCE_OFFICIAL_KEY' } },
    });
    expect(keyed.questions[0].answer?.provenance).toBe('SOURCE_OFFICIAL_KEY');
    expect(keyed.questions[0].answer?.correctKeys).toEqual(['B']);
  });

  it('REG-04: CanonicalPipelineOrchestrator resolves real stem and option text when documentGraph is supplied', async () => {
    const graph = makeDocGraph(1);
    makeTextNode(graph, 'q1_num', '1.', { x0: 40, y0: 100, x1: 55, y1: 115 }, 1);
    makeTextNode(graph, 'q1_stem', 'Which planet is nearest to the Sun?', { x0: 60, y0: 100, x1: 350, y1: 115 }, 1);
    makeTextNode(graph, 'q1_optA', '(A) Mercury', { x0: 55, y0: 125, x1: 180, y1: 140 }, 1);
    makeTextNode(graph, 'q1_optB', '(B) Venus', { x0: 55, y0: 145, x1: 180, y1: 160 }, 1);

    const qg = await new QuestionGraphBuilder().buildGraph(graph);
    const res = new CanonicalPipelineOrchestrator().executePipeline({
      questionGraph: qg,
      documentGraph: graph,
    });
    expect(res.isSuccess).toBe(true);
    const rep = res.package!.canonicalQuestions[0].representations[0];
    expect(rep.stemRawText).toContain('nearest to the Sun');
    expect(rep.options.map((o) => o.sourceRawText).join(' ')).toContain('Mercury');
  });

  it('REG-05: exactNumericEvaluator parses leading-dot ".5", zero mantissa "0.000e-1000", and fails closed on invalid tolerance', () => {
    const dotHalf = parseExactNumericInput('.5');
    expect(dotHalf.isSuccess).toBe(true);
    expect(dotHalf.parsedRepresentation?.format).toBe('EXACT_DECIMAL');
    if (dotHalf.parsedRepresentation?.format === 'EXACT_DECIMAL') {
      expect(dotHalf.parsedRepresentation.coefficientDigits).toBe('5');
      expect(dotHalf.parsedRepresentation.exponent).toBe('-1');
    }

    const zeroExp = parseExactNumericInput('0.000e-1000');
    expect(zeroExp.isSuccess).toBe(true);
    if (zeroExp.parsedRepresentation?.format === 'EXACT_DECIMAL') {
      expect(zeroExp.parsedRepresentation.coefficientDigits).toBe('0');
    }

    const invalidTol = evaluateExactNumericMatch(dotHalf.parsedRepresentation!, dotHalf.parsedRepresentation!, {
      absoluteTolerance: 'not_a_number',
      boundsInclusivity: 'INCLUSIVE',
    });
    expect(invalidTol.isMatch).toBe(false);
    expect(invalidTol.details).toContain('fails closed');
  });

  it('REG-06: scoringEvaluator treats empty MCQ as unanswered (0 marks) and blocks duplicate MATRIX_MATCH pairs', () => {
    const policy: ScoringPolicyVersion = {
      policyVersionId: 'pol_reg_1',
      policyId: 'pol_reg',
      versionNumber: 1,
      policyFingerprint: 'fp',
      effectiveFrom: '2026-01-01T00:00:00Z',
      createdAt: 0,
      rules: [
        {
          ruleId: 'r_mcq',
          policyType: 'MCQ_FIXED_PENALTY',
          canonicalQuestionType: 'SINGLE_CHOICE_MCQ',
          positiveMarks: 2,
          negativeMarks: 0.66,
          unansweredMarks: 0,
        },
        {
          ruleId: 'r_mat',
          policyType: 'MATRIX_EXACT',
          canonicalQuestionType: 'MATRIX_MATCH',
          positiveMarks: 4,
          negativeMarks: 1,
          unansweredMarks: 0,
        },
      ],
    };

    const mcqCand: AnswerCandidate = {
      candidateAnswerId: 'ca_1',
      canonicalQuestionId: 'q_mcq',
      sourceEntryId: 'e1',
      parsedPayload: { type: 'SINGLE_CHOICE_MCQ', correctOptionLabel: 'A' },
      evidence: [],
      verificationStatus: 'VERIFIED',
      confidenceScore: 1,
      provenance: { sourceSnapshotId: 's', sourceDocumentId: 'd', adapterVersion: '1' },
    };
    const mcqRes: AnswerAuthorityResolutionVersion = {
      resolutionVersionId: 'rv_1',
      resolutionFamilyId: 'rf_1',
      canonicalQuestionId: 'q_mcq',
      versionNumber: 1,
      candidateAnswerId: 'ca_1',
      verificationStatus: 'VERIFIED',
      authorityDocumentSourceId: 'src',
      supersedesVersionId: null,
      questionDisposition: 'ACTIVE',
      scoringDisposition: 'STANDARD_EVALUATION',
      effectiveFrom: '2026-01-01T00:00:00Z',
      createdAt: 0,
    };

    const emptyMcqEval = evaluateUserAttempt({
      attempt: {
        attemptId: 'att_empty',
        canonicalQuestionId: 'q_mcq',
        userSelectedOptionIds: [],
        isSkipped: false,
        submittedAt: 0,
        responseFingerprint: 'rfp1',
      },
      resolution: mcqRes,
      candidate: mcqCand,
      policyVersion: policy,
      questionTraits: { canonicalQuestionType: 'SINGLE_CHOICE_MCQ' },
    });
    expect(emptyMcqEval.isEvaluated).toBe(true);
    expect(emptyMcqEval.record?.isSkipped).toBe(true);
    expect(emptyMcqEval.record?.awardedMarks).toBe(0);
    expect(emptyMcqEval.record?.evaluatedAt).toBe(0);

    const matCand: AnswerCandidate = {
      ...mcqCand,
      canonicalQuestionId: 'q_mat',
      parsedPayload: {
        type: 'MATRIX_MATCH',
        pairs: [
          { sourceLabel: 'P', targetLabels: ['1'] },
          { sourceLabel: 'Q', targetLabels: ['2'] },
        ],
      },
    };
    const matEval = evaluateUserAttempt({
      attempt: {
        attemptId: 'att_dup_mat',
        canonicalQuestionId: 'q_mat',
        userMatrixPairs: [
          { source: 'P', target: '1' },
          { source: 'P', target: '1' },
        ],
        isSkipped: false,
        submittedAt: 0,
        responseFingerprint: 'rfp2',
      },
      resolution: { ...mcqRes, canonicalQuestionId: 'q_mat' },
      candidate: matCand,
      policyVersion: policy,
      questionTraits: { canonicalQuestionType: 'MATRIX_MATCH' },
    });
    expect(matEval.isEvaluated).toBe(true);
    expect(matEval.record?.isCorrect).toBe(false);
    expect(matEval.record?.isWrong).toBe(true);
    expect(matEval.record?.awardedMarks).toBe(-1);
  });

  it('REG-07: QuestionStateMachine canonicalizes nested objects via RFC 8785 and preserves isMarkedForReview', () => {
    const machine = new QuestionStateMachine({} as DeliveryPostgresAdapter);
    const out1 = machine.reduceEvent('SUBJECTIVE_TEXT_ENTRY', {
      text: 'ok',
      meta: { b: 2, a: 1 },
    });
    const out2 = machine.reduceEvent('SUBJECTIVE_TEXT_ENTRY', {
      meta: { a: 1, b: 2 },
      text: 'ok',
    });
    expect(out1.payloadFingerprint).toBe(out2.payloadFingerprint);

    const marked = machine.reduceEvent('MARK_FOR_REVIEW', {}, null);
    const answeredAfterMark = machine.reduceEvent(
      'QUESTION_RESPONSE_RECORDED',
      { selectedOptionId: 'opt_b' },
      {
        stateId: 'st_1',
        examSessionId: 's_1',
        tenantId: 't_1',
        canonicalQuestionId: 'q_1',
        currentStateVersion: 1,
        selectedOptionId: marked.selectedOptionId,
        responsePayload: marked.responsePayload,
        payloadFingerprint: marked.payloadFingerprint,
        lastServerSequence: 1,
        lastClientEventId: 'e1',
        isAnswered: false,
        updatedAt: new Date().toISOString(),
      }
    );
    expect(answeredAfterMark.responsePayload?.isMarkedForReview).toBe(true);
    expect(answeredAfterMark.selectedOptionId).toBe('opt_b');
  });

  it('REG-08: CanonicalPlayerAdapter reads normalizedContent/rawContent AST and applies custom markingScheme + per-section slicing', () => {
    const paper = CanonicalPlayerAdapter.adaptProjectionToPresentationPaper(
      {
        packageId: 'pkg_player_1',
        schemaVersion: '1.0',
        totalQuestions: 2,
        targetScope: 'LIVE_STUDENT_SESSION',
        projectionTier: 'TIER_3_STUDENT_LIVE',
        questions: [
          {
            canonicalQuestionId: 'q_c1',
            questionIndex: 0,
            familyRole: 'PRIMARY',
            synthesizedQuestionType: 'SINGLE_CHOICE',
            representations: [
              {
                representationIndex: 0,
                languageScript: 'LATIN',
                sourcePhysicalInstanceId: 'inst_c1',
                sourceQuestionNumber: '1',
                stemAST: [{ nodeType: 'TEXT', rawContent: 'Raw Stem 1', normalizedContent: 'Norm Stem 1' }],
                options: [
                  { optionId: 'o1', optionIndex: 0, contentAST: [{ rawContent: 'Alpha', normalizedContent: 'Norm Alpha' }] },
                ],
                tables: [],
                diagrams: [],
                mathBlocks: [],
              },
            ],
          },
          {
            canonicalQuestionId: 'q_c2',
            questionIndex: 1,
            familyRole: 'PRIMARY',
            synthesizedQuestionType: 'SINGLE_CHOICE',
            representations: [],
          },
        ],
      },
      { markingScheme: { marksPerCorrect: 4, negativeMarks: 1 } }
    );

    expect(paper.questions[0].questionText).toBe('Norm Stem 1');
    expect(paper.questions[0].options[0]).toBe('Norm Alpha');
    expect(paper.questions[0].marks).toBe(4);
    expect(paper.questions[0].negativeMarks).toBe(1);

    const multiSecPaper = {
      ...paper,
      sections: [
        { id: 's1', name: 'Sec 1', questionCount: 1, maxMarks: 4, startIndex: 0, endIndex: 0 },
        { id: 's2', name: 'Sec 2', questionCount: 1, maxMarks: 4, startIndex: 1, endIndex: 1 },
      ],
    };
    const summary = CanonicalPlayerAdapter.projectEvaluationRunToCandidateResult(
      {
        evaluationRunId: 'er_1',
        examSessionId: 's_1',
        tenantId: 't_1',
        packageId: 'pkg_player_1',
        packageIntegritySeal: 'seal_1',
        scoringPolicyVersion: 'sp_1',
        answerKeyVersion: 'ak_1',
        evaluationContractTuple: {},
        runIteration: 1,
        supersedesRunId: null,
        totalRawScore: 3,
        totalNormalizedScore: null,
        questionsAttempted: 2,
        questionsCorrect: 1,
        questionsIncorrect: 1,
        questionsUnanswered: 0,
        evaluationSignature: 'sig',
        evaluatedAt: new Date().toISOString(),
      },
      [
        {
          questionScoreId: 'qs1',
          evaluationRunId: 'er_1',
          tenantId: 't_1',
          canonicalQuestionId: 'q_c1',
          candidateResponseRaw: { selectedOptionId: 'o1' },
          resolvedCorrectKey: {},
          isCorrect: true,
          isPartiallyCorrect: false,
          marksAwarded: 4,
          penaltyDeducted: 0,
          netScore: 4,
          disposition: 'STANDARD_EVALUATION',
          createdAt: new Date().toISOString(),
        },
        {
          questionScoreId: 'qs2',
          evaluationRunId: 'er_1',
          tenantId: 't_1',
          canonicalQuestionId: 'q_c2',
          candidateResponseRaw: { selectedOptionId: 'o2' },
          resolvedCorrectKey: {},
          isCorrect: false,
          isPartiallyCorrect: false,
          marksAwarded: 0,
          penaltyDeducted: 1,
          netScore: -1,
          disposition: 'STANDARD_EVALUATION',
          createdAt: new Date().toISOString(),
        },
      ],
      multiSecPaper
    );
    expect(summary.sectionResults.s1.score).toBe(4);
    expect(summary.sectionResults.s2.score).toBe(-1);
  });

  it('REG-09: SessionOrchestrator heartbeat() expires session using existing client lock without opening a nested transaction', async () => {
    let transactionCount = 0;
    const mockAdapter: Partial<DeliveryPostgresAdapter> = {
      withTransaction: async (_tenantId, fn) => {
        transactionCount += 1;
        if (transactionCount > 1) {
          throw new Error('SELF_DEADLOCK_NESTED_TRANSACTION');
        }
        const expiredStarted = new Date(Date.now() - 120_000).toISOString();
        const fakeClient = {
          query: async (sql: string) => {
            if (sql.includes('SELECT * FROM public.exam_sessions')) {
              return {
                rows: [
                  {
                    exam_session_id: 'sess_hb',
                    tenant_id: 't_hb',
                    candidate_id: 'c_hb',
                    package_id: 'pkg_hb',
                    package_integrity_seal: 'seal_hb',
                    session_configuration: {},
                    session_state: 'ACTIVE',
                    state_version: 2,
                    current_lease_id: 'lease_1',
                    lease_heartbeat_at: new Date(),
                    scheduled_start_at: new Date(expiredStarted),
                    actual_started_at: new Date(expiredStarted),
                    duration_seconds: 60,
                    accumulated_pause_seconds: 0,
                    pause_count: 0,
                    submitted_at: null,
                    expired_at: null,
                    terminated_at: null,
                    created_at: new Date(expiredStarted),
                    updated_at: new Date(),
                  },
                ],
              };
            }
            return { rows: [] };
          },
        } as any;
        try {
          return await fn(fakeClient);
        } finally {
          transactionCount -= 1;
        }
      },
    };

    const orchestrator = new SessionOrchestrator(mockAdapter as DeliveryPostgresAdapter);
    const hb = await orchestrator.heartbeat({
      sessionId: 'sess_hb',
      tenantId: 't_hb',
      leaseId: 'lease_1',
    });
    expect(hb.sessionState).toBe('EXPIRED');
    expect(hb.remainingSeconds).toBe(0);
  });

  it('REG-10: CandidateDeliveryApi pauses freeze timer & credit pause seconds toward deadline; ProjectionGateway Tier 4 blocks non-terminal sessions', async () => {
    const sessions = new Map<string, ExamSessionRecord>();
    const sessionStore: IAuthorizerSessionStore & { saveExamSession: (s: ExamSessionRecord) => Promise<void> } = {
      getExamSession: async (id, tid) => {
        const s = sessions.get(`${tid}:${id}`);
        return s ? { ...s } : null;
      },
      saveExamSession: async (s) => {
        sessions.set(`${s.tenantId}:${s.examSessionId}`, { ...s });
      },
    };
    const packageStore: IAuthorizerPackageStore = {
      getPackageStatus: async (packageId) => ({
        packageId,
        packageIntegritySeal: 'seal_reg',
        validationStatus: 'PUBLISHED',
      }),
    };
    const authorizer = new CandidateSessionAuthorizer(sessionStore, packageStore, {
      signingSecret: 'reg_test_secret_32_bytes_exactly_1',
    });
    const fakeReconstructor: any = {
      reconstructPackageForTenant: async (pkgId: string) => ({
        packageId: pkgId,
        packageIntegritySeal: 'seal_reg',
        validationReport: { validationStatus: 'PACKAGE_VALIDATED', discrepancyCount: 0 },
        quarantinedRelationships: [],
        canonicalQuestions: [
          {
            canonicalQuestionId: 'q_1',
            logicalFamilyId: 'fam_1',
            synthesizedQuestionType: 'SINGLE_CHOICE',
            representations: [{ languageScript: 'LATIN', stemAST: ['Q1'], options: [{ optionId: 'o1', contentAST: ['A'] }] }],
            sourceDiscrepancies: [],
          },
        ],
        authoritativeAnswers: {},
      }),
      reconstructPackageForServiceRole: async () => ({} as any),
    };
    const projectionGateway = new CanonicalProjectionGateway(fakeReconstructor, authorizer);
    const backend: ICandidateDeliveryBackend = {
      sessionStore,
      packageStore,
      authorizer,
      projectionGateway,
    };
    const api = new CandidateDeliveryApi(backend, { signingSecret: 'reg_api_secret_32_bytes_exactly1' });

    const auth = { candidateId: 'cand_1', tenantId: 'ten_1' };
    const pastStart = new Date(Date.now() - 40_000).toISOString();
    sessions.set('ten_1:sess_pause_dl', {
      examSessionId: 'sess_pause_dl',
      tenantId: 'ten_1',
      candidateId: 'cand_1',
      packageId: 'pkg_1',
      packageIntegritySeal: 'seal_reg',
      sessionConfiguration: { pausedAtMs: Date.now() - 35_000 },
      sessionState: 'PAUSED',
      stateVersion: 2,
      currentLeaseId: 'lease_p',
      leaseHeartbeatAt: new Date().toISOString(),
      scheduledStartAt: pastStart,
      actualStartedAt: pastStart,
      durationSeconds: 10,
      accumulatedPauseSeconds: 0,
      pauseCount: 1,
      submittedAt: null,
      expiredAt: null,
      terminatedAt: null,
      createdAt: pastStart,
      updatedAt: new Date().toISOString(),
    });

    // Live projection strictly rejects PAUSED sessions; resuming credits the 35s pause so ~5s remain
    await expect(
      api.getLiveExamProjection({ examSessionId: 'sess_pause_dl' }, auth)
    ).rejects.toThrow(/SESSION_NOT_ACTIVE/);

    // Tier 4 Post-Exam Projection rejects non-terminal PAUSED session even with valid signed token
    const tok = authorizer.issueCandidateToken({ candidateId: 'cand_1', tenantId: 'ten_1' });
    await expect(
      projectionGateway.getTier4PostExamProjection('pkg_1', {
        tenantId: 'ten_1',
        examSessionId: 'sess_pause_dl',
        candidateId: 'cand_1',
        sessionToken: tok,
      })
    ).rejects.toThrow(/SESSION_NOT_TERMINAL|AUTHORIZER_REQUIRED_IN_PRODUCTION/);

    // Resuming + fetching live projection + submitting with pause credit succeeds without DEADLINE_EXCEEDED
    const resumed = await api.resumeSession({ examSessionId: 'sess_pause_dl', deviceLeaseId: 'lease_p' }, auth);
    expect(resumed.remainingSeconds).toBeGreaterThanOrEqual(4);
    const activeProj = await api.getLiveExamProjection({ examSessionId: 'sess_pause_dl' }, auth);
    expect(activeProj.timeRemainingSeconds).toBeGreaterThanOrEqual(4);
    const submitted = await api.submitAttempt({ examSessionId: 'sess_pause_dl', deviceLeaseId: 'lease_p' }, auth);
    expect(submitted.sessionState).toBe('SUBMITTED');

    // Tier 4 Post-Exam Projection succeeds once session is terminal SUBMITTED
    const postExam = await projectionGateway.getTier4PostExamProjection('pkg_1', {
      tenantId: 'ten_1',
      examSessionId: 'sess_pause_dl',
      candidateId: 'cand_1',
      sessionToken: tok,
    });
    expect(postExam.projectionTier).toBe('TIER_4_POST_EXAM');
  });

  it('REG-11: DocxSourceAdapter preserves prose <w:t> alongside <m:oMath>, and PdfSourceValidator detects mid-file /JavaScript', async () => {
    const zip = new JSZip();
    zip.file(
      'word/document.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
                  xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">
        <w:body>
          <w:p>
            <w:r><w:t>Evaluate the integral </w:t></w:r>
            <m:oMath><m:r><m:t>x^2</m:t></m:r></m:oMath>
            <w:r><w:t> over [0, 1].</w:t></w:r>
          </w:p>
        </w:body>
      </w:document>`
    );
    const docxBytes = await zip.generateAsync({ type: 'uint8array' });
    const docxIr = await new DocxSourceAdapter().extractDocumentIR(docxBytes);
    const textEls = docxIr.pages[0].elements.map((e) => e.rawContent || '').join(' ');
    expect(textEls).toContain('Evaluate the integral');
    expect(textEls).toContain('over [0, 1]');

    const pad = '%PDF-1.7\n' + ' '.repeat(60_000) + '\n1 0 obj\n<< /JavaScript (app.alert(1)) >>\nendobj\n%%EOF';
    const report = PdfSourceValidator.validate(new TextEncoder().encode(pad));
    expect(report.valid).toBe(false);
    expect(report.securityViolations.some((v) => v.includes('JavaScript'))).toBe(true);
  });
});
