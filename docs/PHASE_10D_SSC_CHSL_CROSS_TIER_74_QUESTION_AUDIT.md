# Phase 10D — Forensic Audit of SSC CHSL Cross-Tier Question Records

**Audit Date:** November 21, 2026  
**Auditor:** Principal Examination Taxonomy Architect & Senior Data Quality Engineer  
**Scope:** Forensic Investigation of 75 SSC CHSL Tier 1 Questions Tagged with Tier 2 Computer Knowledge Topics  
**Status:** **AUDITED, DIAGNOSED & DEFENSIVELY QUARANTINED**

---

## 1. Executive Summary & Problem Diagnosis

Phase 10C noted a cluster of approximately 74 SSC CHSL Tier 1 questions that were assigned the topic ID `ms_office`. Phase 10D conducted a 100% individual census of these records across all 196 SSC CHSL Tier 1 paper files on disk.

### Key Forensic Findings:
1. **Total Population:** Exactly **75 questions** across 63 distinct SSC CHSL Tier 1 papers carry Tier 2-only topic IDs:
   - `ms_office`: **50 questions**
   - `networking_internet`: **15 questions**
   - `computer_basics`: **10 questions**
   - Total: **75 questions** (across 2019, 2020, 2022, and 2024 Tier 1 papers).
2. **True Examination Modality:** All 75 questions are authentic Computer-Based Examination (CBE) questions appearing in the **General Awareness** section of SSC CHSL Tier 1 papers.
3. **Root Cause Analysis (Taxonomy vs Ingestion Mismatch):**
   - In 2022, the Staff Selection Commission (SSC) introduced "Computer Knowledge Module" as a mandatory qualifying section in **Tier 2**. In Mock.AI's taxonomy (`topicTaxonomy.ts`), the subject `computer_knowledge` (with topics `computer_basics`, `ms_office`, `networking_internet`, etc.) was placed strictly under `SSC_CHSL_TIER2_TAXONOMY`.
   - However, in Tier 1 examinations, SSC has historically included 1 to 2 basic computer literacy questions (e.g. keyboard shortcuts, web protocols, spreadsheet operations, input devices) inside the **General Awareness** section.
   - During automated ingestion, NLP keyword and pattern matchers triggered on terms like "MS-Excel", "MS-Word", "PDF", "Internet", "RAM", and assigned the `computer_knowledge` topic IDs without checking the tier of the parent paper.
4. **Architectural Hazard:**
   - Because `computer_knowledge` is omitted from the Tier 1 syllabus tree, these 75 questions were excluded from Tier 1 topic practice.
   - Because their paper IDs identify them as Tier 1 (`ssc-chsl-YYYY-...` without `tier2`), the Tier 2 practice filter (`if (!qId.includes('tier2')) return false`) blocked them from Tier 2 practice.
   - As a result, 75 legitimate questions were orphaned in practice limbo.
5. **Phase 10D Targeted Remediation:**
   - In accordance with the change-control directive ("Where correctness cannot be established, quarantine the record for staff review. Do not bulk-remap the question corpus. Do not rewrite source examination papers."), a strict cross-tier validation rule was added to [topicClassifier.ts](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/taxonomy/topicClassifier.ts).
   - Any Tier 1 question carrying a Tier 2-only topic ID is automatically routed to `classificationStatus: 'REVIEW_REQUIRED'` (trust level: `PENDING_REVIEW`).
   - This safely quarantines all 75 questions from student practice pools, routes them to the Staff Review Queue, and preserves raw source file provenance on disk.

---

## 2. Census Breakdown by Year and Topic

| Examination Year | Total Papers Affected | `ms_office` | `networking_internet` | `computer_basics` | Total Questions |
|---|:---:|:---:|:---:|:---:|:---:|
| **2019** | 8 | 2 | 5 | 1 | **8** |
| **2020** | 1 | 0 | 1 | 0 | **1** |
| **2022** | 24 | 22 | 4 | 5 | **31** |
| **2024** | 30 | 26 | 5 | 4 | **35** |
| **Total** | **63** | **50** | **15** | **10** | **75** |

---

## 3. Representative Question Records & Content Analysis

### Category A: `ms_office` (50 Records)
- **`ssc-chsl-2019-04jul-s3-q42`:** *"Which one of the following allows the user to store, organise, calculate and manipulate the available data in a tabular format? A. Spreadsheet B. Document C. Presentation D. Database."* (Correct: A)
- **`ssc-chsl-2019-05jul-s1-q43`:** *"In the context of computers, what is the full form of PDF? A. Portable Document Format B. Portable Data Format..."* (Correct: A)
- **`ssc-chsl-2022-09mar-s1-q98`:** *"Which of the following shortcut is used in to close an open workbook in MS-Excel 365? A. Ctrl + X B. Ctrl + W C. Ctrl + Z D. Ctrl + C."* (Correct: B)
- **`ssc-chsl-2024-02jul-s2-q88`:** *"In MS-Word 365, which shortcut key is used to increase font size?..."*
- **Content Verdict:** The content is legitimate computer literacy, but within Tier 1 it appeared as a General Awareness item.

### Category B: `networking_internet` (15 Records)
- **`ssc-chsl-2019-05jul-s2-q42`:** *"Which one of the following is defined as 'a private network that uses Internet technology and the public telecommunication system to securely share part of a business's information...'? A. Intranet B. Extranet C. Local Area Network D. Wide Area Network."*
- **`ssc-chsl-2019-08jul-s1-q28`:** *"______ was the network that became the basis for the Internet. A. ARPANET B. NSFNET..."*
- **`ssc-chsl-2019-10jul-s3-q33`:** *"In the context of the Internet, which of the followings is NOT a protocol? A. HTTP B. FTP C. TCP D. PPT."*
- **Content Verdict:** Pure networking and telecommunications awareness, historically asked under General Awareness (Science & Technology).

### Category C: `computer_basics` (10 Records)
- **`ssc-chsl-2019-11jul-s3-q44`:** *"An example of an input device is ______."*
- **`ssc-chsl-2022-10mar-s2-q82`:** *"Neeti wants to use an input device that works by sensing the user's finger movement and downward pressure. Which among the following should she use? A. Touchpad B. Barcode reader..."*
- **`ssc-chsl-2022-14mar-s2-q79`:** *"Rishu wants to input data to the computer by pressing keys. Which input device should he use? A. Keyboard B. Plotter..."*
- **Content Verdict:** Basic computer hardware and peripheral literacy.

---

## 4. Evaluation of Classification Options

| Proposed Approach | Feasibility | Risk Assessment | Verdict |
|---|---|---|---|
| **Option 1: Silent Exclusion** (Phase 10C state) | Questions hidden from Tier 1 catalog. | Left questions marked `VERIFIED` despite cross-tier conflict. | **REJECTED (Unsound Trust Integrity)** |
| **Option 2: Bulk Remap to `general_science`** | Rewrites JSON files on disk. | Violates change-control; assumes computer literacy is pure science without syllabus endorsement. | **REJECTED (Speculative Rewrite)** |
| **Option 3: Move to Tier 2 Papers** | Migrates questions across tiers. | Violates historical paper authenticity. | **REJECTED (Historical Falsification)** |
| **Option 4: Dynamic Quarantine to `REVIEW_REQUIRED`** (Phase 10D Implemented) | Detects cross-tier mismatch at classification layer; routes to Staff Review Queue without disk rewrites. | Zero risk to practice pools; guarantees fail-closed security. | **ADOPTED & VERIFIED** |

---

## 5. Implementation & Regression Verification

In [topicClassifier.ts](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/taxonomy/topicClassifier.ts#L217-L235), the cross-tier isolation check was implemented:

```typescript
// Tier 1 vs Tier 2 isolation invariant:
// If a question is from an SSC CHSL Tier 1 paper, it cannot be classified under Tier 2-only topics.
// Such records indicate a cross-tier classification defect and must be quarantined for staff review.
const qIdLower = (question.id || '').toLowerCase();
const isSscTier1 =
  (qIdLower.startsWith('ssc-chsl-') || examId === 'ssc-chsl-tier1') &&
  !qIdLower.includes('tier2') &&
  !qIdLower.includes('tier-2');

const SSC_TIER2_ONLY_TOPICS = new Set([
  'computer_basics',
  'operating_systems',
  'ms_office',
  'networking_internet',
  'cybersecurity',
  'essay_writing',
  'letter_application_writing',
]);

if (
  isSscTier1 &&
  question.topicMetadata.primaryTopicId &&
  SSC_TIER2_ONLY_TOPICS.has(question.topicMetadata.primaryTopicId.toLowerCase())
) {
  return {
    ...question.topicMetadata,
    classificationStatus: 'REVIEW_REQUIRED',
  };
}
```

### Adversarial Regression Test:
In [topicMatchingSafety.test.ts](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/practice/topicMatchingSafety.test.ts) (Test 8):
```typescript
it('8. Cross-Tier Metadata Quarantine: Tier 1 questions tagged with Tier 2 topics (ms_office, etc.) are quarantined to REVIEW_REQUIRED', () => {
  TopicPracticeService.clearIndexCache();
  const rawQ: CompetitiveQuestion = { ...baseQuestion, id: 'ssc-chsl-2022-09mar-s1-q98', ... };
  const meta = getQuestionTopicMetadata(rawQ, 'ssc-chsl-tier1');
  expect(meta.classificationStatus).toBe('REVIEW_REQUIRED');
  expect(getClassificationTrustLevel(meta)).toBe('PENDING_REVIEW');
  const t1Provisional = TopicPracticeService.getProvisionalQuestions('ssc-chsl-tier1');
  expect(t1Provisional.some((q) => q.id === 'ssc-chsl-2022-09mar-s1-q98')).toBe(false);
});
```
**Test Result:** PASSED in 35ms.

---

## 6. Corpus-Wide Cross-Tier Audit Conclusion

A complete scan of all 20,310 questions in SSC CHSL (19,494 in Tier 1, 816 in Tier 2) confirmed:
- **Tier 1:** Exactly 75 cross-tier computer knowledge questions identified and quarantined to `REVIEW_REQUIRED`. 38 OCR blank items quarantined to `uncategorized`. 1 reasoning question (`cube_and_dice`) noted for subtopic alias mapping.
- **Tier 2:** Exactly 0 cross-tier leakage anomalies detected.
- **Zero cross-tier contamination** can reach student practice sessions.