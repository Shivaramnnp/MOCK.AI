# Mock.AI — Future Examination Ingestion Guide

This guide explains how to onboard any new examination into Mock.AI's universal taxonomy infrastructure **without writing examination-specific taxonomy code or altering database schemas**.

---

## 1. Zero-Code Exam Onboarding Workflow

```mermaid
flowchart TD
    A["1. Define Syllabus JSON in web/src/data/topics/"] --> B["2. Register in COMPETITIVE_EXAMS_CATALOG"]
    B --> C["3. Universal Paper Ingestion Engine"]
    C --> D["4. Automatic Concept & Alias Resolution"]
    D --> E{"Known Concepts?"}
    E -->|Yes| F["Assign Canonical Topic ID (RULE_BASED)"]
    E -->|Novel/Unmapped| G["Flag PENDING_REVIEW & Generate ProposedTopicCandidate"]
    G --> H["Staff Topic Review Queue"]
    H --> I["Approved into Canonical Registry"]
    F --> J["Eligible for Practice (with appropriate trust level)"]
    I --> J
```

---

## 2. Step-by-Step Onboarding Instructions

### Step 1: Define Exam Syllabus Projection
Add the new exam syllabus hierarchy to `web/src/data/topics/exam-taxonomies.json`.
```json
{
  "examId": "new-exam-code",
  "examName": "Full Official Name of New Exam",
  "syllabusAuthority": "Official Organizing Commission",
  "subjects": [
    {
      "id": "subject_slug",
      "name": "Subject Display Name",
      "sectionAliases": ["section 1", "part a", "official title"],
      "topics": [
        {
          "id": "new_exam_t01_topic_slug",
          "name": "Official Topic Name",
          "canonicalConceptId": "concept_existing_or_new",
          "keywords": ["key technical phrases", "formula tokens"],
          "aliases": ["common synonym", "short abbreviation"]
        }
      ]
    }
  ]
}
```

### Step 2: Register in Exam Catalog
Add the exam metadata, duration, marking scheme, and pattern to `web/src/data/exams/catalog.ts` in `COMPETITIVE_EXAMS_CATALOG`.

### Step 3: Run Universal Paper Ingestion
Execute the universal classifier:
```bash
python3 scripts/classify_topics.py --exam-type new-exam-code --apply
```
Or via the TypeScript engine:
```typescript
import { classifyExamPaper } from './services/taxonomy/universalPaperClassifier';
const result = classifyExamPaper(incomingPaper);
```

### Step 4: Review Any Novel Proposed Topics
If the paper introduces brand-new concepts not yet in the master canonical concepts repository:
1. The engine automatically outputs `ProposedTopicCandidate` items.
2. In the Staff Portal under **Topic Review Queue** (`#staff#topic-review`), staff review the candidate concepts with sample stems and trigger phrases.
3. Once approved, the mapping becomes permanent with an immutable audit log.

---

## 3. Strict Prohibitions for Future Ingestion
- **NEVER** hardcode exam conditionals (e.g. `if (exam === 'new-exam')`) in core services.
- **NEVER** use array indices or transient sequence counters as topic identifiers.
- **NEVER** silently promote AI-generated candidate topics to `STAFF_VERIFIED` status without human review.
- **NEVER** mutate existing question content or strip mathematical equations/diagram references.
