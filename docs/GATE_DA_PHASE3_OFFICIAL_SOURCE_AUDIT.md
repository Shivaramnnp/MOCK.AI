# GATE DA Phase 3 — Official Source Discovery & Cryptographic Provenance Audit

**Audit Role:** Principal Examination Data Architect & Question Ingestion Engineer  
**Examination Discipline:** GATE Data Science and Artificial Intelligence (DA)  
**Organizing Institute:** Indian Institute of Technology Guwahati (IIT Guwahati)  
**Examination Date:** February 2026  
**Ingestion Timestamp:** 2026-11-21  

---

## 1. Official Source Provenance

Authentic primary source documents were retrieved directly from the official GATE 2026 organizing institute portal (`https://gate2026.iitg.ac.in`).

| Artifact | Official Remote URL | Local Staging Path | File Size | SHA-256 Checksum |
| :--- | :--- | :--- | :--- | :--- |
| **Master Question Paper** | `https://gate2026.iitg.ac.in/doc/download/2026/QPs/DA.pdf` | `scripts/ingestion_sources/gate_2026_da/DA_2026_QP.pdf` | 2,116,753 bytes | `4adb2f713433ec93748ff96bc04891dc10d877e8e4fb5fe7797e36ba87f298f3` |
| **Official Final Answer Key** | `https://gate2026.iitg.ac.in/doc/download/2026/Keys/DA_Keys.pdf` | `scripts/ingestion_sources/gate_2026_da/DA_2026_Keys.pdf` | 516,882 bytes | `f94cf2caf46e84cd06cc1591f375403b04466f8fa71e64ca87b49804d1e8dceb` |

---

## 2. Document Structure Verification

### Question Paper (`DA_2026_QP.pdf`)
- **Page Count:** 39 pages.
- **Section Headers:**
  - Section 1: General Aptitude (GA), Questions 1 to 10 (15 Marks).
  - Section 2: Data Science and Artificial Intelligence (DA), Questions 11 to 65 (85 Marks).
- **Question Layout:** Standard single-column layout with official IIT Guwahati footer and page numbering.
- **Total Questions Discovered:** Exactly 65 questions (Q.1 through Q.65).

### Final Answer Key (`DA_2026_Keys.pdf`)
- **Page Count:** 2 pages.
- **Table Structure:** Tabular grid with columns `[Q.No, Session, Q.Type, Section, Key/Range, Marks]`.
- **Extraction Result:** 65 parsed rows corresponding to Q1–Q65.
- **MTA (Marks to All) Count:** Exactly 0. Every single question has an unambiguous verified key or numerical range.

---

## 3. High-Fidelity Diagram Extraction

Five questions in `DA_2026_QP.pdf` contained embedded vector/raster visual diagrams essential for problem comprehension. These were isolated, rendered at 300 DPI, cropped with padding, and deployed to public assets:

| Question | Asset Description | Source Page | Target Path | Resolution / Size | SHA-256 Checksum |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Q3** | Puzzle pieces & composite figures (P, Q, R, S) | Page 2 | `/exam-assets/gate/2026/da/q3_diag.png` | 470 × 472 px (71.9 KB) | `8f1e3c79a94da7c6...` |
| **Q10** | Circle geometry with inscribed triangle | Page 7 | `/exam-assets/gate/2026/da/q10_diag.png` | 595 × 640 px (103.0 KB) | `3b1c8a14d59f3298...` |
| **Q30** | Two-player turn-taking Minimax game tree | Page 20 | `/exam-assets/gate/2026/da/q30_diag.png` | 942 × 412 px (90.1 KB) | `e2a7f53995cb4d12...` |
| **Q41** | B+ Tree node split and insertion state | Page 26 | `/exam-assets/gate/2026/da/q41_diag.png` | 1216 × 392 px (59.3 KB) | `91ac774f2856f709...` |
| **Q43** | Concept hierarchies lattice for data cuboids | Page 28 | `/exam-assets/gate/2026/da/q43_diag.png` | 663 × 285 px (40.9 KB) | `f044d7120a89d2c4...` |

---

## 4. Integrity Sign-Off

- All source files are verified genuine, unaltered, and cryptographically pinned.
- Diagram extraction was performed without downsampling, lossy compression, or OCR manipulation.
- Local dev server serves all five diagram assets with HTTP 200 OK.
