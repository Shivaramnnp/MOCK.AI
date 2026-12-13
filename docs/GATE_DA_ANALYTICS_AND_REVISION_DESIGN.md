# MOCK.AI — GATE DA PREPARATION SYSTEM: ANALYTICS & REVISION DESIGN

**Author:** Assessment Engine Lead & Learning Analytics Architect  
**Scope:** Quantitative Analytics, Readiness Scoring, Spaced Revision, Mistake Remediation  
**Date:** November 2026  

---

## 1. Readiness Scoring Algorithm

To provide candidate confidence without false optimism, the preparation system aggregates metrics across four objective dimensions:

```mermaid
pie title Candidate Readiness Score Composition
    "Syllabus Coverage (40%)" : 40
    "Practice Accuracy (30%)" : 30
    "Timed Mock Test Mastery (20%)" : 20
    "Mistake Elimination (10%)" : 10
```

### 1.1 The Mathematical Model
$$\text{Readiness Index} = 0.40 \cdot C_{\text{syllabus}} + 0.30 \cdot A_{\text{practice}} + 0.20 \cdot M_{\text{mock}} + 0.10 \cdot R_{\text{mistakes}}$$

Where:
- **$C_{\text{syllabus}}$ (Syllabus Coverage):**
  $$C_{\text{syllabus}} = \frac{\text{Topics with Status} \in \{\text{STUDIED, PRACTICED, TEST\_COMPLETED, MASTERED}\}}{196} \times 100$$
- **$A_{\text{practice}}$ (Practice Accuracy):**
  $$A_{\text{practice}} = \frac{\sum \text{Correct Practice Attempts}}{\sum \text{Total Practice Attempts}} \times 100$$
- **$M_{\text{mock}}$ (Timed Mock Test Performance):**
  $$M_{\text{mock}} = \frac{\text{Topics with Status} = \text{MASTERED}}{90 \text{ (Populated Topics)}} \times 100$$
- **$R_{\text{mistakes}}$ (Mistake Resolution Ratio):**
  $$R_{\text{mistakes}} = \begin{cases} 100 & \text{if Total Mistakes} = 0 \\ \frac{\text{Resolved Mistakes}}{\text{Total Mistakes}} \times 100 & \text{otherwise} \end{cases}$$

---

## 2. Subject-by-Subject Diagnostics

The analytics engine breaks down readiness across each of the 8 official syllabus sections:

| Subject ID | Section | Canonical Topics | Populated Topics | Progress Indicator |
| :--- | :---: | :---: | :---: | :--- |
| `probability_and_statistics` | Sec 1 | 42 | 19 | Studied / Practiced / Tested / Mastered % |
| `linear_algebra` | Sec 2 | 21 | 9 | Studied / Practiced / Tested / Mastered % |
| `calculus_and_optimization` | Sec 3 | 8 | 4 | Studied / Practiced / Tested / Mastered % |
| `programming_data_structures_and_algorithms` | Sec 4 | 17 | 10 | Studied / Practiced / Tested / Mastered % |
| `database_management_and_warehousing` | Sec 5 | 18 | 9 | Studied / Practiced / Tested / Mastered % |
| `machine_learning` | Sec 6 | 27 | 16 | Studied / Practiced / Tested / Mastered % |
| `artificial_intelligence` | Sec 7 | 13 | 7 | Studied / Practiced / Tested / Mastered % |
| `general_aptitude` | Sec 8 | 50 | 16 | Studied / Practiced / Tested / Mastered % |
| **Complete GATE DA Corpus** | **All 8** | **196** | **90** | **Aggregated Preparation Score** |

---

## 3. Spaced Revision & Recommendation Engine

Preparation must never stall. When a candidate opens the platform, `GateDaPreparationStore.getRecommendedNextTopic` dynamically calculates the optimal next study action using prioritized rules:

```mermaid
flowchart TD
    Start["Candidate Visits Platform"] --> CheckRevision{"Are there topics with\nNEEDS_REVISION status?"}
    CheckRevision -- Yes --> RecommendRevision["Recommend Weak Topic\n(Immediate Spaced Revision)"]
    CheckRevision -- No --> CheckUnstarted{"Are there populated topics with\nNOT_STARTED status?"}
    CheckUnstarted -- Yes --> RecommendUnstarted["Recommend Next Unstarted Populated Topic\n(Continue Syllabus Coverage)"]
    CheckUnstarted -- No --> RecommendFirst["Recommend Oldest Practiced Topic\n(Periodic Reinforcement)"]
```

---

## 4. The Mistake Elimination Lifecycle

Conceptual mistakes are the primary driver of negative marks in competitive exams like GATE. Mock.AI implements a structured 5-stage mistake remediation pipeline:

```mermaid
sequenceDiagram
    participant Candidate
    participant Player as Exam Player
    participant Bridge as Practice Bridge
    participant Store as Preparation Store
    participant Notebook as Mistake Notebook

    Candidate->>Player: Attempts Practice or Timed Mock Test
    Player->>Bridge: Submits Session (userAnswers)
    Bridge->>Bridge: Compares userAnswers with Answer Keys
    Note over Bridge: Identifies wrong questions (e.g. gate-2024-da-q5)
    Bridge->>Store: addMistake(questionId, topicId, subjectId)
    Store->>Notebook: Appends Unresolved Entry
    Candidate->>Notebook: Opens Mistake Notebook
    Candidate->>Notebook: Documents Misunderstood Concept & Solution Fix
    Candidate->>Notebook: Re-attempts Question or Practice Session
    Candidate->>Notebook: Clicks 'Mark as Resolved'
    Notebook->>Store: resolveMistake(id, true)
    Store->>Candidate: Updates Readiness Score (+10% component)
```

By turning every mistake into an active, documented learning event, the candidate builds immunity against repeating common traps on exam day.
