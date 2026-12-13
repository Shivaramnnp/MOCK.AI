/**
 * MOCK.AI — Manual Question Classification Service & Canonical Taxonomy Validator
 *
 * Reuses the existing canonical examination taxonomy (`topicTaxonomy.ts` & `catalog.ts`)
 * without duplicating taxonomy data. Provides:
 * - Dependent hierarchical options (Examination -> Discipline/Tier -> Subject -> Topic -> Subtopic)
 * - Strict canonical validation of examination, subject, topic, and subtopic relationships
 * - Classification eligibility evaluation (UNCLASSIFIED, missing topic, missing/invalid canonical ID)
 */

import {
  COMPETITIVE_EXAMS_CATALOG,
  ECET_BRANCHES,
  GATE_DISCIPLINES,
  SSC_CHSL_TIERS,
} from '../../data/exams/catalog';
import {
  CompetitiveQuestion,
  ExamPaper,
  QuestionTopicMetadata,
} from '../../types';
import {
  ExamTaxonomy,
  SubjectTaxonomy,
  TopicDefinition,
  SubtopicDefinition,
  getExamTaxonomy,
  findSubjectTaxonomy,
  getAllRegisteredTaxonomies,
} from './topicTaxonomy';
import {
  getQuestionTopicMetadata,
  UNCATEGORIZED_TOPIC_ID,
} from './topicClassifier';
import { TopicClassificationStore } from './topicClassificationStore';
import {
  ClassificationTrustLevel,
  getClassificationTrustLevel,
} from '../practice/topicPracticeService';

export interface ClassificationDisciplineOption {
  id: string;
  name: string;
  taxonomyId: string;
}

export interface ClassificationExamOption {
  id: string;
  name: string;
  disciplines: ClassificationDisciplineOption[];
}

export interface ManualClassificationSelection {
  examId: string;
  disciplineOrTierId?: string | null;
  taxonomyId?: string | null;
  subjectId: string;
  topicId: string;
  subtopicId?: string | null;
}

export interface ValidatedManualClassification {
  valid: true;
  examId: string;
  examName: string;
  disciplineOrTierId: string | null;
  taxonomyId: string;
  subject: SubjectTaxonomy;
  topic: TopicDefinition;
  subtopic: SubtopicDefinition | null;
}

export interface InvalidManualClassification {
  valid: false;
  error: string;
}

export type ManualClassificationValidationResult =
  | ValidatedManualClassification
  | InvalidManualClassification;

export interface QuestionClassificationEvaluation {
  metadata: QuestionTopicMetadata;
  trustLevel: ClassificationTrustLevel;
  examId: string;
  disciplineOrTierId: string | null;
  taxonomyId: string;
  resolvedSubject: SubjectTaxonomy | null;
  resolvedTopic: TopicDefinition | null;
  resolvedSubtopic: SubtopicDefinition | null;
  isUnclassified: boolean;
  isMissingTopicMapping: boolean;
  isMissingCanonicalTopicId: boolean;
  isInvalidOrUnresolved: boolean;
  isStrictlyUnclassified: boolean;
  needsClassification: boolean;
  hasStaffClassification: boolean;
  displayCurrentClassification: string;
  displayStatusLabel: string;
}

function getGateDisciplineOptions(): ClassificationDisciplineOption[] {
  return [
    ...GATE_DISCIPLINES.map((d) => ({
      id: d.code,
      name: `${d.name} (${d.code.toUpperCase()})`,
      taxonomyId: d.examId,
    })),
    {
      id: 'all',
      name: 'All GATE Disciplines (Combined)',
      taxonomyId: 'gate',
    },
  ];
}

function getEcetBranchOptions(baseExamId: 'ap-ecet' | 'tg-ecet'): ClassificationDisciplineOption[] {
  return [
    ...ECET_BRANCHES.map((b) => ({
      id: b.code,
      name: `${b.name} (${b.label})`,
      taxonomyId: `${baseExamId}-${b.code}`,
    })),
    {
      id: 'all',
      name: 'All Branches (MPC + Core)',
      taxonomyId: baseExamId,
    },
  ];
}

function getSscChslTierOptions(): ClassificationDisciplineOption[] {
  return [
    ...SSC_CHSL_TIERS.map((t) => ({
      id: t.tierId === 'ssc-chsl-tier1' ? 'tier1' : 'tier2',
      name: t.name,
      taxonomyId: t.tierId,
    })),
    {
      id: 'all',
      name: 'All Tiers (Combined Syllabus)',
      taxonomyId: 'ssc-chsl',
    },
  ];
}

/**
 * Dynamically build available Examination options from the canonical catalog & taxonomy registry.
 */
export function getClassificationExaminations(): ClassificationExamOption[] {
  const seen = new Set<string>();
  const options: ClassificationExamOption[] = [];

  for (const exam of COMPETITIVE_EXAMS_CATALOG) {
    const baseId = exam.id.toLowerCase();
    if (seen.has(baseId)) continue;

    if (baseId === 'gate') {
      seen.add(baseId);
      options.push({
        id: 'gate',
        name: exam.name,
        disciplines: getGateDisciplineOptions(),
      });
      continue;
    }

    if (baseId === 'ssc-chsl') {
      seen.add(baseId);
      options.push({
        id: 'ssc-chsl',
        name: exam.name,
        disciplines: getSscChslTierOptions(),
      });
      continue;
    }

    if (baseId === 'ap-ecet' || baseId === 'tg-ecet') {
      seen.add(baseId);
      options.push({
        id: baseId,
        name: exam.name,
        disciplines: getEcetBranchOptions(baseId),
      });
      continue;
    }

    const tax = getExamTaxonomy(baseId);
    const hasTopics = Boolean(
      tax && tax.subjects.some((s) => s.id !== 'technical_core' && s.topics && s.topics.length > 0)
    );
    if (hasTopics) {
      seen.add(baseId);
      options.push({
        id: baseId,
        name: exam.name,
        disciplines: [],
      });
    }
  }

  const ecetAliasIds = new Set([
    'ts-ecet',
    'ecet',
    'ap-eamcet',
    'ts-eapcet',
    'tg-eamcet',
    'ts-eamcet',
    'eapcet',
    'eamcet',
  ]);
  for (const tax of getAllRegisteredTaxonomies()) {
    const id = tax.examId.toLowerCase();
    if (
      id.startsWith('gate-') ||
      id.startsWith('ssc-chsl-') ||
      id.startsWith('ap-ecet-') ||
      id.startsWith('tg-ecet-') ||
      ecetAliasIds.has(id) ||
      seen.has(id)
    ) {
      continue;
    }
    const hasTopics = tax.subjects.some((s) => s.id !== 'technical_core' && s.topics && s.topics.length > 0);
    if (hasTopics) {
      seen.add(id);
      options.push({
        id,
        name: tax.examName,
        disciplines: [],
      });
    }
  }

  return options;
}

/**
 * Normalize an arbitrary examId or paper context into base examId + disciplineOrTierId + effective taxonomyId.
 */
export function normalizeExamAndDiscipline(
  rawExamId?: string | null,
  rawDisciplineOrTierId?: string | null,
  paper?: Pick<ExamPaper, 'id' | 'examId' | 'paperCode' | 'tier'> | null
): {
  examId: string;
  disciplineOrTierId: string | null;
  taxonomyId: string;
} {
  const normRaw = (rawExamId || paper?.examId || '').trim().toLowerCase();
  const normDisc = (rawDisciplineOrTierId || '').trim().toLowerCase();

  // Handle explicit 'gate-da', 'gate-ae', etc. passed as examId
  if (normRaw === 'gate' || normRaw.startsWith('gate-')) {
    let disc: string | null = null;
    if (normDisc) {
      disc = normDisc;
    } else if (normRaw.startsWith('gate-')) {
      disc = normRaw.replace(/^gate-/, '');
    } else if (paper?.paperCode) {
      disc = paper.paperCode.split('-')[0].trim().toLowerCase();
    } else if (paper?.id) {
      const m = paper.id.toLowerCase().match(/^gate-\d{4}-([a-z]{2})(?:-.*)?$/);
      if (m) disc = m[1];
    }

    if (disc && disc !== 'all') {
      return {
        examId: 'gate',
        disciplineOrTierId: disc,
        taxonomyId: `gate-${disc}`,
      };
    }
    return {
      examId: 'gate',
      disciplineOrTierId: disc === 'all' ? 'all' : null,
      taxonomyId: 'gate',
    };
  }

  // Handle 'ssc-chsl', 'ssc-chsl-tier1', 'ssc-chsl-tier2', 'ssc-cgl', 'ssc-cgl-tier1', 'ssc-cgl-tier2'
  if (
    normRaw === 'ssc-chsl' ||
    normRaw.startsWith('ssc-chsl-') ||
    normRaw === 'ssc-cgl' ||
    normRaw.startsWith('ssc-cgl-')
  ) {
    const baseExam = normRaw.startsWith('ssc-cgl') ? 'ssc-cgl' : 'ssc-chsl';
    let tier: string | null = null;
    if (normDisc) {
      tier = normDisc;
    } else if (normRaw.includes('tier1') || normRaw.includes('tier-1')) {
      tier = 'tier1';
    } else if (normRaw.includes('tier2') || normRaw.includes('tier-2')) {
      tier = 'tier2';
    } else if (paper?.id?.toLowerCase().includes('tier2') || paper?.tier?.toLowerCase().includes('2')) {
      tier = 'tier2';
    } else if (paper?.id?.toLowerCase().includes('ssc-chsl') || paper?.id?.toLowerCase().includes('ssc-cgl')) {
      tier = 'tier1';
    }

    if (tier === 'tier1') {
      return { examId: baseExam, disciplineOrTierId: 'tier1', taxonomyId: `${baseExam}-tier1` };
    }
    if (tier === 'tier2') {
      return { examId: baseExam, disciplineOrTierId: 'tier2', taxonomyId: `${baseExam}-tier2` };
    }
    return {
      examId: baseExam,
      disciplineOrTierId: tier === 'all' ? 'all' : null,
      taxonomyId: baseExam,
    };
  }

  // Handle 'ap-ecet', 'tg-ecet', 'ts-ecet' and branch tracks
  const ecetMatch = normRaw.match(/^(ap-ecet|tg-ecet|ts-ecet)(?:-([a-z]+))?$/);
  if (ecetMatch || normRaw === 'ecet') {
    const baseExam: 'ap-ecet' | 'tg-ecet' =
      ecetMatch && (ecetMatch[1] === 'tg-ecet' || ecetMatch[1] === 'ts-ecet') ? 'tg-ecet' : 'ap-ecet';
    let branch: string | null = normDisc || (ecetMatch?.[2] ?? null);
    if (!branch && paper?.paperCode) {
      const code = paper.paperCode.split('-')[0].trim().toLowerCase();
      if (ECET_BRANCHES.some((b) => b.code === code)) branch = code;
    }
    if (branch && branch !== 'all' && ECET_BRANCHES.some((b) => b.code === branch)) {
      return { examId: baseExam, disciplineOrTierId: branch, taxonomyId: `${baseExam}-${branch}` };
    }
    return {
      examId: baseExam,
      disciplineOrTierId: branch === 'all' ? 'all' : null,
      taxonomyId: baseExam,
    };
  }

  // Handle 'rrb-ntpc' and CBT stage IDs
  if (normRaw === 'rrb-ntpc' || normRaw.startsWith('rrb-ntpc-') || normRaw.startsWith('ntpc-')) {
    let stage: string | null = normDisc || null;
    if (!stage) {
      if (normRaw.includes('grad-cbt1')) stage = 'grad-cbt1';
      else if (normRaw.includes('grad-cbt2')) stage = 'grad-cbt2';
      else if (normRaw.includes('ug-cbt1')) stage = 'ug-cbt1';
      else if (normRaw.includes('ug-cbt2')) stage = 'ug-cbt2';
    }
    if (stage && ['grad-cbt1', 'grad-cbt2', 'ug-cbt1', 'ug-cbt2'].includes(stage)) {
      return {
        examId: 'rrb-ntpc',
        disciplineOrTierId: stage,
        taxonomyId: `rrb-ntpc-${stage}`,
      };
    }
    return {
      examId: 'rrb-ntpc',
      disciplineOrTierId: stage === 'all' ? 'all' : null,
      taxonomyId: 'rrb-ntpc',
    };
  }

  return {
    examId: normRaw || 'gate',
    disciplineOrTierId: normDisc || null,
    taxonomyId: normRaw || 'gate',
  };
}

export function getDisciplinesForExamination(examId: string): ClassificationDisciplineOption[] {
  const norm = (examId || '').trim().toLowerCase();
  if (norm === 'gate') return getGateDisciplineOptions();
  if (norm === 'ssc-chsl') return getSscChslTierOptions();
  if (norm === 'ap-ecet' || norm === 'tg-ecet') return getEcetBranchOptions(norm);
  return [];
}

/**
 * Resolve effective taxonomy ID only if discipline/tier belongs to the selected examination.
 */
export function resolveEffectiveTaxonomyId(
  examId: string,
  disciplineOrTierId?: string | null
): string | null {
  const normExam = (examId || '').trim().toLowerCase();
  if (!normExam) return null;

  const disciplines = getDisciplinesForExamination(normExam);
  if (disciplines.length > 0) {
    if (!disciplineOrTierId || disciplineOrTierId === 'all') {
      return normExam;
    }
    const normDisc = disciplineOrTierId.trim().toLowerCase();
    const matched = disciplines.find(
      (d) => d.id.toLowerCase() === normDisc || d.taxonomyId.toLowerCase() === normDisc
    );
    return matched ? matched.taxonomyId : null;
  }

  if (disciplineOrTierId && disciplineOrTierId.trim() !== '') {
    // Exams without disciplines/tiers must not accept another exam's discipline
    return null;
  }

  return normExam;
}

export function getSubjectsForTaxonomy(taxonomyId: string): SubjectTaxonomy[] {
  const tax: ExamTaxonomy | null = getExamTaxonomy(taxonomyId);
  if (!tax || !Array.isArray(tax.subjects)) return [];
  const realSubjects = tax.subjects.filter((s) => s.id !== 'technical_core' && s.topics.length > 0);
  return realSubjects.length > 0 ? realSubjects : tax.subjects.filter((s) => s.topics.length > 0);
}

export function getTopicsForSubject(taxonomyId: string, subjectId: string): TopicDefinition[] {
  if (!subjectId) return [];
  const subjects = getSubjectsForTaxonomy(taxonomyId);
  const subj = subjects.find((s) => s.id === subjectId);
  return subj ? subj.topics : [];
}

export function getSubtopicsForTopic(
  taxonomyId: string,
  subjectId: string,
  topicId: string
): SubtopicDefinition[] {
  if (!subjectId || !topicId) return [];
  const topics = getTopicsForSubject(taxonomyId, subjectId);
  const topic = topics.find((t) => t.id === topicId);
  return topic?.subtopics || [];
}

/**
 * Strict validation against the canonical taxonomy hierarchy before saving.
 */
export function validateManualClassificationSelection(
  input: ManualClassificationSelection
): ManualClassificationValidationResult {
  const rawExamId = (input.examId || '').trim().toLowerCase();
  if (!rawExamId) {
    return { valid: false, error: 'Please select an examination.' };
  }

  // Allow base examId or composite taxonomyId if consistent
  let baseExamId = rawExamId;
  let disciplineOrTierId = input.disciplineOrTierId ? input.disciplineOrTierId.trim().toLowerCase() : null;

  if (rawExamId.startsWith('gate-') && !disciplineOrTierId) {
    baseExamId = 'gate';
    disciplineOrTierId = rawExamId.replace(/^gate-/, '');
  } else if (rawExamId === 'ssc-chsl-tier1' && !disciplineOrTierId) {
    baseExamId = 'ssc-chsl';
    disciplineOrTierId = 'tier1';
  } else if (rawExamId === 'ssc-chsl-tier2' && !disciplineOrTierId) {
    baseExamId = 'ssc-chsl';
    disciplineOrTierId = 'tier2';
  }

  const effectiveTaxonomyId =
    input.taxonomyId && input.taxonomyId.trim()
      ? input.taxonomyId.trim().toLowerCase()
      : resolveEffectiveTaxonomyId(baseExamId, disciplineOrTierId);

  if (!effectiveTaxonomyId) {
    return {
      valid: false,
      error: 'Selected discipline or tier does not belong to the chosen examination.',
    };
  }

  // Verify consistency if both taxonomyId and disciplineOrTierId were supplied
  const expectedTaxonomyId = resolveEffectiveTaxonomyId(baseExamId, disciplineOrTierId);
  if (!expectedTaxonomyId || effectiveTaxonomyId !== expectedTaxonomyId) {
    return {
      valid: false,
      error: 'Selected taxonomy does not match the selected examination and discipline/tier.',
    };
  }

  const examTaxonomy = getExamTaxonomy(effectiveTaxonomyId);
  if (!examTaxonomy) {
    return { valid: false, error: `Unknown examination taxonomy: ${effectiveTaxonomyId}` };
  }

  const subjects = getSubjectsForTaxonomy(effectiveTaxonomyId);
  const subject = subjects.find((s) => s.id === input.subjectId);
  if (!subject) {
    return {
      valid: false,
      error: 'Selected subject does not belong to the chosen examination.',
    };
  }

  const cleanTopicId = (input.topicId || '').trim();
  if (
    !cleanTopicId ||
    cleanTopicId.toLowerCase() === UNCATEGORIZED_TOPIC_ID ||
    cleanTopicId.toLowerCase() === 'unclassified'
  ) {
    return { valid: false, error: 'Please select a valid canonical syllabus topic.' };
  }

  const topic = subject.topics.find((t) => t.id === cleanTopicId);
  if (!topic) {
    return {
      valid: false,
      error: `Topic "${cleanTopicId}" does not belong to subject "${subject.name}" in ${examTaxonomy.examName}.`,
    };
  }

  let subtopic: SubtopicDefinition | null = null;
  const cleanSubtopicId = (input.subtopicId || '').trim();
  if (cleanSubtopicId) {
    if (!topic.subtopics || topic.subtopics.length === 0) {
      return {
        valid: false,
        error: `Topic "${topic.name}" does not support subtopics; subtopic "${cleanSubtopicId}" is invalid.`,
      };
    }
    subtopic = topic.subtopics.find((st) => st.id === cleanSubtopicId) || null;
    if (!subtopic) {
      return {
        valid: false,
        error: `Subtopic "${cleanSubtopicId}" does not belong to topic "${topic.name}".`,
      };
    }
  }

  return {
    valid: true,
    examId: baseExamId,
    examName: examTaxonomy.examName,
    disciplineOrTierId: disciplineOrTierId || null,
    taxonomyId: effectiveTaxonomyId,
    subject,
    topic,
    subtopic,
  };
}

/**
 * Resolve a question's current metadata quickly (respecting persisted staff overrides first).
 */
export function resolveCurrentQuestionClassificationMetadata(
  question: CompetitiveQuestion,
  paperExamId?: string
): QuestionTopicMetadata {
  if (question.id) {
    const override = TopicClassificationStore.getOverride(question.id);
    if (override) {
      return override;
    }
  }

  const normalized = normalizeExamAndDiscipline(paperExamId || question.examId, null, {
    id: question.id || '',
    examId: paperExamId || question.examId || '',
    paperCode: question.paperCode,
    tier: question.tier,
  });

  if (
    question.topicMetadata &&
    typeof question.topicMetadata === 'object' &&
    'classificationStatus' in question.topicMetadata &&
    normalized.taxonomyId !== 'gate-da'
  ) {
    return question.topicMetadata;
  }

  return getQuestionTopicMetadata(
    question,
    normalized.taxonomyId,
    question.sectionName || question.sectionId
  );
}

/**
 * Resolve matching Subject / Topic / Subtopic objects in the canonical taxonomy.
 */
export function resolveCanonicalTaxonomyPath(
  taxonomyId: string,
  meta: QuestionTopicMetadata
): {
  subject: SubjectTaxonomy | null;
  topic: TopicDefinition | null;
  subtopic: SubtopicDefinition | null;
} {
  const subjects = getSubjectsForTaxonomy(taxonomyId);
  const storedSubjId = (meta as any).subjectId as string | undefined;
  const pId = (meta.primaryTopicId || '').trim();
  const sId = (meta.subtopicId || '').trim();

  if (!pId || pId === UNCATEGORIZED_TOPIC_ID) {
    const fallbackSubj = storedSubjId ? subjects.find((s) => s.id === storedSubjId) || null : null;
    return { subject: fallbackSubj, topic: null, subtopic: null };
  }

  const orderedSubjects = storedSubjId
    ? [...subjects].sort((a, b) => (a.id === storedSubjId ? -1 : b.id === storedSubjId ? 1 : 0))
    : subjects;

  for (const subj of orderedSubjects) {
    const topic = subj.topics.find((t) => t.id === pId);
    if (topic) {
      const subtopic = sId && topic.subtopics ? topic.subtopics.find((st) => st.id === sId) || null : null;
      return { subject: subj, topic, subtopic };
    }
  }

  return { subject: null, topic: null, subtopic: null };
}

/**
 * Evaluate classification eligibility and display details for a question in Staff Portal.
 */
export function evaluateQuestionClassificationEligibility(
  question: CompetitiveQuestion,
  paper?: Pick<ExamPaper, 'id' | 'examId' | 'paperCode' | 'tier'> | null,
  explicitExamId?: string
): QuestionClassificationEvaluation {
  const metadata = resolveCurrentQuestionClassificationMetadata(question, explicitExamId || paper?.examId);
  const overrideExamId = (metadata as any).examId as string | undefined;
  const overrideDisciplineId = (metadata as any).disciplineId as string | undefined;
  const overrideTaxonomyId = (metadata as any).taxonomyId as string | undefined;

  const ctx = overrideTaxonomyId
    ? {
        examId: overrideExamId || paper?.examId || question.examId,
        disciplineOrTierId: overrideDisciplineId || null,
        taxonomyId: overrideTaxonomyId,
      }
    : normalizeExamAndDiscipline(
        overrideExamId || explicitExamId || paper?.examId || question.examId,
        overrideDisciplineId || null,
        paper || {
          id: question.id || '',
          examId: explicitExamId || question.examId || '',
          paperCode: question.paperCode,
          tier: question.tier,
        }
      );

  const trustLevel = getClassificationTrustLevel(metadata);
  const { subject, topic, subtopic } = resolveCanonicalTaxonomyPath(ctx.taxonomyId, metadata);

  const status = metadata.classificationStatus;
  const isUnclassified = status === 'UNCLASSIFIED' || status === 'UNCATEGORIZED';
  const isMissingTopicMapping =
    !metadata.primaryTopicId ||
    metadata.primaryTopicId === UNCATEGORIZED_TOPIC_ID ||
    !metadata.primaryTopicName;
  const isStrictlyUnclassified = isUnclassified || isMissingTopicMapping;
  const isMissingCanonicalTopicId =
    !metadata.primaryTopicId ||
    metadata.primaryTopicId === UNCATEGORIZED_TOPIC_ID ||
    !topic;
  const isInvalidOrUnresolved =
    Boolean(metadata.primaryTopicId && metadata.primaryTopicId !== UNCATEGORIZED_TOPIC_ID) && !topic;

  const needsClassification =
    isStrictlyUnclassified ||
    isMissingCanonicalTopicId ||
    isInvalidOrUnresolved;

  const hasStaffClassification =
    status === 'STAFF_CLASSIFIED' ||
    metadata.classificationSource === 'MANUAL_STAFF' ||
    (status === 'VERIFIED' && metadata.classificationSource === 'STAFF');

  let displayCurrentClassification = 'Unclassified';
  if (!isStrictlyUnclassified && (topic || metadata.primaryTopicName)) {
    const parts: string[] = [];
    if (subject?.name) parts.push(subject.name);
    parts.push(topic?.name || metadata.primaryTopicName || '');
    if (subtopic?.name || metadata.subtopicName) {
      parts.push(subtopic?.name || metadata.subtopicName || '');
    }
    displayCurrentClassification = parts.filter(Boolean).join(' → ');
    if (isInvalidOrUnresolved && metadata.primaryTopicId) {
      displayCurrentClassification += ` (Unresolved: ${metadata.primaryTopicId})`;
    }
  }

  let displayStatusLabel = 'Needs Classification';
  if (!needsClassification) {
    if (status === 'STAFF_CLASSIFIED') {
      displayStatusLabel = 'Staff Classified';
    } else if (status === 'VERIFIED' && trustLevel === 'STAFF_VERIFIED') {
      displayStatusLabel = 'Staff Verified';
    } else if (status === 'PROVISIONAL_RULE' || trustLevel === 'RULE_BASED_PROVISIONAL') {
      displayStatusLabel = 'Provisional (Rule-Based)';
    } else {
      displayStatusLabel = status;
    }
  }

  return {
    metadata,
    trustLevel,
    examId: ctx.examId,
    disciplineOrTierId: ctx.disciplineOrTierId,
    taxonomyId: ctx.taxonomyId,
    resolvedSubject: subject,
    resolvedTopic: topic,
    resolvedSubtopic: subtopic,
    isUnclassified,
    isMissingTopicMapping,
    isMissingCanonicalTopicId,
    isInvalidOrUnresolved,
    isStrictlyUnclassified,
    needsClassification,
    hasStaffClassification,
    displayCurrentClassification,
    displayStatusLabel,
  };
}

/**
 * Derive clean initial selector values for the Manual Classification panel.
 */
export function resolveInitialClassificationSelection(
  paper: Pick<ExamPaper, 'id' | 'examId' | 'paperCode' | 'tier'> | null | undefined,
  question: CompetitiveQuestion,
  evaluation: QuestionClassificationEvaluation
): {
  examId: string;
  disciplineOrTierId: string;
  subjectId: string;
  topicId: string;
  subtopicId: string;
} {
  const ctx = normalizeExamAndDiscipline(
    evaluation.examId || paper?.examId || question.examId,
    evaluation.disciplineOrTierId,
    paper || {
      id: question.id || '',
      examId: question.examId || '',
      paperCode: question.paperCode,
      tier: question.tier,
    }
  );

  const taxonomy = getExamTaxonomy(ctx.taxonomyId);
  const subjects = getSubjectsForTaxonomy(ctx.taxonomyId);

  let initialSubjectId = evaluation.resolvedSubject?.id || '';
  if (!initialSubjectId && taxonomy) {
    const matchedSectionSubj = findSubjectTaxonomy(
      taxonomy,
      question.sectionName || question.sectionId || ''
    );
    if (matchedSectionSubj && subjects.some((s) => s.id === matchedSectionSubj.id)) {
      initialSubjectId = matchedSectionSubj.id;
    }
  }

  const initialTopicId =
    evaluation.resolvedTopic && (!initialSubjectId || getTopicsForSubject(ctx.taxonomyId, initialSubjectId).some((t) => t.id === evaluation.resolvedTopic!.id))
      ? evaluation.resolvedTopic.id
      : '';

  const initialSubtopicId =
    initialTopicId && evaluation.resolvedSubtopic
      ? evaluation.resolvedSubtopic.id
      : '';

  return {
    examId: ctx.examId,
    disciplineOrTierId: ctx.disciplineOrTierId || '',
    subjectId: initialSubjectId,
    topicId: initialTopicId,
    subtopicId: initialSubtopicId,
  };
}
