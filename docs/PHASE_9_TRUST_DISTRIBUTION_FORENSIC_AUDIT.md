# MOCK.AI — PHASE 9: TRUST DISTRIBUTION FORENSIC AUDIT
## Workstream A: The 58-vs-7 Verified Question Discrepancy & Two-Factor Trust Integrity

- **Date:** November 20, 2026
- **Status:** FULLY RECONCILED & FORENSICALLY RESOLVED
- **Auditor:** Lead Forensic Data Auditor, Principal Architect & Security Lead
- **Corpus Audited:** All 313 Examination Papers / 27,871 Unique Questions

---

## 1. Executive Summary & Root Cause

Independent review of the Phase 8 report identified a critical trust-integrity concern:
- Phase 7 reported **7 officially verified questions**, **51 legacy rule-based questions demoted to provisional**, **3,719 high-confidence GATE provisional questions**, and **18,700 SSC CHSL provisional questions** (Total: 22,477 practice-eligible).
- Phase 8 reported **58 verified questions**, **22,419 provisional questions**, and **22,477 practice-eligible questions**.

This audit conducted an exhaustive record-by-record forensic scan across every single question in all 313 examination files to establish ground truth.

### Key Findings:
1. **Zero Database Escalation Occurred:** No underlying data record was promoted to official verification. The physical JSON files on disk and backend records remain byte-for-byte identical to their Phase 7 states.
2. **The Root Cause is a Reporting Conflation in Phase 8:**
   - In `web/src/data/exams/gate-2025-da.json`, exactly 58 questions have the literal string value `classificationStatus: "VERIFIED"`.
   - However, **only 7 of these questions** possess `classificationSource: "OFFICIAL"`.
   - The remaining **51 questions** possess `classificationSource: "RULE_BASED"`.
   - In Phase 8, Deliverable 7's author aggregated the raw string `classificationStatus == "VERIFIED"` across GATE without applying the secondary trust gate factor (`classificationSource`). Consequently, they reported 58 under "Verified" and subtracted 51 from the provisional count ($22,470 - 51 = 22,419$).
3. **The Two-Factor Trust Gate Remains Intact:**
   - At runtime, both Web (`topicPracticeService.ts`) and Android (`TopicMetadata.kt`) enforce the strict two-factor rule:
     ```typescript
     if (status === 'VERIFIED') {
       if (source === 'STAFF' || source === 'OFFICIAL') {
         return 'STAFF_VERIFIED';
       }
       return 'RULE_BASED_PROVISIONAL'; // Anti-escalation demotion
     }
     ```
   - In Verified-Only practice mode, **strictly 7 questions** are accessible.
   - The 51 legacy questions evaluate strictly to **`RULE_BASED_PROVISIONAL`** and are **never served in Verified-Only mode**.

---

## 2. Exhaustive Corpus Scan: Raw On-Disk Tuples

A complete scan of all 313 JSON files (27,871 questions) produced the following immutable ground-truth tuple distribution:

```mermaid
flowchart TD
    Total[Global Corpus: 27,871 Questions] --> Raw[On-Disk Status & Source Tuples]
    Raw --> T1["('VERIFIED', 'OFFICIAL'): 7 Questions"]
    Raw --> T2["('VERIFIED', 'RULE_BASED'): 18,751 Questions (51 GATE + 18,700 CHSL)"]
    Raw --> T3["('PROVISIONAL_RULE', 'RULE_BASED'): 3,719 Questions (GATE)"]
    Raw --> T4["('REVIEW_REQUIRED', 'RULE_BASED'): 5,386 Questions (3,776 GATE + 1,610 CHSL)"]
    Raw --> T5["('PENDING_REVIEW', 'RULE_BASED'): 7 Questions (GATE 2025 DA DEF-01)"]
    Raw --> T6["('UNCLASSIFIED', 'RULE_BASED'): 1 Question (gate-2023-ce-1-q26)"]
    
    T1 --> RuntimeVerified["Runtime STAFF_VERIFIED: 7 Questions"]
    T2 --> RuntimeProvisional["Runtime RULE_BASED_PROVISIONAL: 22,470 Questions"]
    T3 --> RuntimeProvisional
    T4 --> RuntimeQuarantine["Runtime QUARANTINED: 5,394 Questions"]
    T5 --> RuntimeQuarantine
    T6 --> RuntimeQuarantine
```

### Complete On-Disk Tuple Inventory

| Classification Status | Classification Source | GATE Papers | SSC CHSL Papers | Total Questions | Evaluated Runtime Trust Level |
|---|---|---:|---:|---:|---|
| `VERIFIED` | `OFFICIAL` | 7 | 0 | **7** | `STAFF_VERIFIED` (Eligible in Verified-Only) |
| `VERIFIED` | `RULE_BASED` | 51 | 18,700 | **18,751** | `RULE_BASED_PROVISIONAL` (Demoted) |
| `PROVISIONAL_RULE` | `RULE_BASED` | 3,719 | 0 | **3,719** | `RULE_BASED_PROVISIONAL` (High Confidence) |
| `REVIEW_REQUIRED` | `RULE_BASED` | 3,776 | 1,610 | **5,386** | `REVIEW_REQUIRED` (Quarantined) |
| `PENDING_REVIEW` | `RULE_BASED` | 7 | 0 | **7** | `REVIEW_REQUIRED` (Quarantined) |
| `UNCLASSIFIED` | `RULE_BASED` | 1 | 0 | **1** | `UNCLASSIFIED` (Quarantined) |
| **TOTAL** | | **7,561** | **20,310** | **27,871** | |

---

## 3. Dissecting the Phase 8 Conflation

Why did Phase 8 report 58 verified questions?

1. **The Inconsistent Aggregation:**
   - In SSC CHSL, there are 18,700 questions with `status: "VERIFIED"` and `source: "RULE_BASED"`. Phase 8 correctly treated these as provisional (reporting 18,700 provisional).
   - In GATE, there are 51 questions with `status: "VERIFIED"` and `source: "RULE_BASED"`, plus 7 questions with `status: "VERIFIED"` and `source: "OFFICIAL"`.
   - Instead of applying the same source check to GATE, Phase 8 grouped all 58 questions with the string `"VERIFIED"` together under `GATE Verified = 58*`.
2. **The Subtraction from Provisional:**
   - Because Phase 8 assigned 58 to Verified, it reported GATE Provisional as 3,719 (the `PROVISIONAL_RULE` count alone).
   - Global Provisional was reported as $3,719 + 18,700 = 22,419$.
   - Global Verified was reported as $58$.
   - Sum: $58 + 22,419 = 22,477$ (the exact practice pool).
3. **The Distortion:**
   - This arithmetic made it appear as though 51 legacy rule-based questions had been promoted to official verification, violating the non-negotiable two-factor trust rule.
   - In truth, **neither the database nor the runtime practice service ever permitted those 51 questions into the Verified-Only pool**.

---

## 4. Reconciled Runtime Trust Distribution

The definitive runtime trust metrics across Mock.AI are established as follows:

| Trust Category | GATE Questions | SSC CHSL Questions | Total Corpus | Practice Session Access |
|---|---:|---:|---:|---|
| **`STAFF_VERIFIED`** | **7** | **0** | **7** | Accessible in **Verified-Only** AND **Provisional** modes |
| **`RULE_BASED_PROVISIONAL`** | **3,770** | **18,700** | **22,470** | Accessible in **Provisional** mode ONLY (Amber Badge) |
| **`QUARANTINED`** | **3,784** | **1,610** | **5,394** | **100% INACCESSIBLE** to student practice |
| **TOTALS** | **7,561** | **20,310** | **27,871** | |

### Mathematical Balances:
- **Verified-Only Pool:** $7$
- **Provisional Practice Pool:** $22,470$
- **Combined Practice Pool:** $7 + 22,470 = 22,477$
- **Quarantined Pool:** $3,784 + 1,610 = 5,394$
- **Total Corpus Balance:** $22,477 + 5,394 = 27,871$ (Exact $0.00\%$ drift)

---

## 5. Certification Verdict

Workstream A conclusively proves that:
1. No unapproved trust promotions occurred.
2. The authoritative Verified-Only question count across Mock.AI is **strictly 7 questions**.
3. The 51 legacy rule-based questions are securely demoted to **`RULE_BASED_PROVISIONAL`** and cannot be accessed in Verified-Only mode.

**Verdict:** **RECONCILED, VERIFIED & TWO-FACTOR TRUST GATE INTEGRITY RESTORED.**
