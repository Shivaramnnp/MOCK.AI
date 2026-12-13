# GATE DA Phase 3 — Question Ingestion Report

**Subject:** Official GATE 2026 DA Examination Ingestion  
**Destination Paper File:** `web/src/data/exams/gate-2026-da.json`  
**Ingestion Schema:** `ExamPaper` & `CompetitiveQuestion`  
**Execution Timestamp:** 2026-11-21  

---

## 1. Paper Overview & Structural Metadata

```json
{
  "id": "gate-2026-da",
  "examId": "gate",
  "examName": "GATE",
  "editionYear": 2026,
  "title": "GATE 2026 — Data Science and Artificial Intelligence (DA)",
  "subTitle": "Official IIT Guwahati Question Paper (Single Session)",
  "date": "2026-02-07",
  "shift": "Single Session",
  "tier": "Single Stage",
  "paperType": "CBE_OBJECTIVE",
  "paperCode": "DA",
  "discipline": "Data Science and Artificial Intelligence",
  "language": "English",
  "durationMinutes": 180,
  "totalMarks": 100,
  "totalQuestions": 65,
  "isComplete": true
}
```

---

## 2. Question Breakdown by Type, Section & Marks

The 65 ingested questions conform strictly to the official GATE examination structure:

| Question Range | Section | Question Type | Mark per Correct | Negative Mark | Subtotal Marks |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Q1 – Q5** | General Aptitude (GA) | MCQ | 1.0 | 0.33 | 5.0 |
| **Q6 – Q10** | General Aptitude (GA) | MCQ | 2.0 | 0.66 | 10.0 |
| **Q11 – Q22** | DA Core | MCQ | 1.0 | 0.33 | 12.0 |
| **Q23 – Q28** | DA Core | MSQ | 1.0 | 0.00 | 6.0 |
| **Q29 – Q35** | DA Core | NAT | 1.0 | 0.00 | 7.0 |
| **Q36 – Q46** | DA Core | MCQ | 2.0 | 0.66 | 22.0 |
| **Q47 – Q54** | DA Core | MSQ | 2.0 | 0.00 | 16.0 |
| **Q55 – Q65** | DA Core | NAT | 2.0 | 0.00 | 22.0 |
| **Total** | **65 Questions** | **28 MCQ, 14 MSQ, 18 NAT, 5 MCQ (GA)** | — | — | **100.0 Marks** |

### Question Type Totals:
- **Multiple Choice Questions (MCQ):** 33 questions (5 GA 1m, 5 GA 2m, 12 DA 1m, 11 DA 2m).
- **Multiple Select Questions (MSQ):** 14 questions (6 DA 1m, 8 DA 2m).
- **Numerical Answer Type (NAT):** 18 questions (7 DA 1m, 11 DA 2m).
- **Marks To All (MTA):** 0 questions.

---

## 3. Schema Fidelity & Field Integrity

Every single question object in `gate-2026-da.json` was validated against `CompetitiveQuestion` invariants:
1. **Identifiers:** Canonical ID format `gate-2026-da-q1` through `gate-2026-da-q65`.
2. **Stems & Text:** Full text extracted from `DA_2026_QP.pdf` without truncation.
3. **Content Blocks:** Rich structured blocks containing `type: "text"`, and `type: "image"` with verified `url` for diagram questions.
4. **Options:** Exactly 4 options for all 33 MCQs and 14 MSQs. NAT questions carry empty options array `[]`.
5. **Answer Format:**
   - MCQs: `correctAnswer` (e.g. `"B"`), `correctAnswerIndex` (0–3), `answerRange: null`.
   - MSQs: `correctAnswer` (e.g. `"A;B;C"`), `correctAnswerSet` (`["A", "B", "C"]`), `correctAnswerIndices` (`[0, 1, 2]`), `correctAnswerIndex: -1`.
   - NATs: `correctAnswer` (e.g. `"8.90 to 9.10"`), `answerRange: { min: 8.90, max: 9.10 }`, `correctAnswerIndex: -1`.
6. **Marking & Penalties:**
   - 1-mark MCQ: `marks: 1.0`, `negativeMarks: 0.33`.
   - 2-mark MCQ: `marks: 2.0`, `negativeMarks: 0.66`.
   - MSQ & NAT: `negativeMarks: 0.00` strictly enforced.
7. **Official Explanations:** Every question includes a concise, mathematically grounded explanation referencing the organizing institute's answer key and underlying concept.
