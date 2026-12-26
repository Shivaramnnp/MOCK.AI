import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  PAPER_MANIFEST,
  PAPER_MANIFEST_MAP,
  getPaperMetadata,
  getPaperMetadataForExam,
  ensurePaperLoaded,
  ensurePapersForExamLoaded,
} from '../data/exams/catalog';
import { getQuestionTopicMetadata } from './taxonomy/topicClassifier';
import { staffService } from './staffService';
import { supabaseService } from './supabase';
import { TopicPracticeCloudSync } from './practice/topicPracticeCloudSync';

describe('Performance Optimizations Regression Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    staffService.clearAuthCache();
  });

  it('exposes complete lightweight paper metadata without question payloads', () => {
    expect(PAPER_MANIFEST.length).toBeGreaterThanOrEqual(460);
    const sample = PAPER_MANIFEST[0];
    expect(sample.id).toBeTruthy();
    expect(sample.fileName.endsWith('.json')).toBe(true);
    expect((sample as any).questions).toBeUndefined();
    expect(getPaperMetadata(sample.id)).toEqual(PAPER_MANIFEST_MAP[sample.id]);
    expect(getPaperMetadataForExam('ssc-chsl').length).toBeGreaterThan(150);
    expect(getPaperMetadataForExam('gate-da').length).toBeGreaterThanOrEqual(3);
  });

  it('loads individual papers and exam batches cleanly via async loaders', async () => {
    const paper = await ensurePaperLoaded('ssc-chsl-2025-13nov-s2');
    expect(paper?.id).toBe('ssc-chsl-2025-13nov-s2');
    expect(paper?.questions.length).toBeGreaterThan(0);

    const gateDaPapers = await ensurePapersForExamLoaded('gate-da');
    expect(gateDaPapers.length).toBeGreaterThanOrEqual(3);
    expect(gateDaPapers.every((p) => p.id.startsWith('gate-'))).toBe(true);
  });

  it('caches base topic classification results per question object', () => {
    const q = {
      id: 'perf-cache-test-q1',
      questionText: 'Calculate the probability of drawing two red balls from an urn.',
      sectionId: 'quant',
      sectionName: 'Quantitative Aptitude',
    };
    const first = getQuestionTopicMetadata(q, 'ssc-chsl', 'Quantitative Aptitude');
    const second = getQuestionTopicMetadata(q, 'ssc-chsl', 'Quantitative Aptitude');
    expect(second).toBe(first);
  });

  it('caches negative staff auth checks and deduplicates concurrent in-flight requests', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { isStaff: false, role: null, permissions: [] }, error: null });
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({ rpc } as any);

    const [a, b] = await Promise.all([
      staffService.getStaffAuthStatus('student-uid-1'),
      staffService.getStaffAuthStatus('student-uid-1'),
    ]);
    expect(a.isStaff).toBe(false);
    expect(b.isStaff).toBe(false);
    expect(rpc).toHaveBeenCalledTimes(1);

    const c = await staffService.getStaffAuthStatus('student-uid-1');
    expect(c.isStaff).toBe(false);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('builds staff testing summaries for all manifest papers quickly', async () => {
    const coldStart = performance.now();
    const summaries = await staffService.getStaffTestingSummaries();
    const coldElapsed = performance.now() - coldStart;
    expect(summaries.length).toBe(PAPER_MANIFEST.length);
    // Even with all 467 papers pre-seeded in Vitest, cold scan finishes cleanly
    expect(coldElapsed).toBeLessThan(5000);

    // Subsequent call leverages WeakMap classification cache and O(N+M) Map indexing
    const warmStart = performance.now();
    const summariesWarm = await staffService.getStaffTestingSummaries();
    const warmElapsed = performance.now() - warmStart;
    expect(summariesWarm.length).toBe(PAPER_MANIFEST.length);
    expect(warmElapsed).toBeLessThan(250);
  });

  it('deduplicates concurrent classification hydration RPC calls and applies TTL', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: [], error: null });
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({ rpc } as any);

    await Promise.all([
      TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote('perf-ttl-exam'),
      TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote('perf-ttl-exam'),
    ]);
    expect(rpc).toHaveBeenCalledTimes(1);

    // Subsequent call within TTL reuses cached state without extra RPC
    await TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote('perf-ttl-exam');
    expect(rpc).toHaveBeenCalledTimes(1);

    // Force bypasses TTL cleanly
    await TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote('perf-ttl-exam', { force: true });
    expect(rpc).toHaveBeenCalledTimes(2);
  });
});
