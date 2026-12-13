/**
 * CLI tool to ingest local AP/TG ECET and AP/TG EAPCET PDF or DOCX papers
 * and official Answer Keys via UADUE into Mock.AI's paper catalog (`web/src/data/exams/`).
 *
 * Usage:
 *   ./web/node_modules/.bin/jiti scripts/ingest_ecet_eapcet_uadue.ts \
 *     --exam ap-ecet --branch cse --year 2025 --shift "Shift 1" \
 *     --paper /path/to/ap_ecet_2025_cse.pdf \
 *     [--key /path/to/ap_ecet_2025_cse_key.pdf] \
 *     [--out web/src/data/exams/ap-ecet-2025-cse-shift-1.json]
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { ingestEcetEapcetPaperViaUadue } from '../web/src/services/uadue/ingestion/ecetEapcetPaperIngestor';

interface CliArgs {
  exam?: string;
  branch?: string;
  year?: number;
  shift?: string;
  date?: string;
  paper?: string;
  key?: string;
  title?: string;
  paperId?: string;
  out?: string;
}

function parseCliArgs(argv: string[]): CliArgs {
  const parsed: CliArgs = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (!arg.startsWith('--') || next === undefined) continue;
    const flag = arg.slice(2);
    switch (flag) {
      case 'exam':
        parsed.exam = next;
        i++;
        break;
      case 'branch':
        parsed.branch = next;
        i++;
        break;
      case 'year':
        parsed.year = parseInt(next, 10);
        i++;
        break;
      case 'shift':
        parsed.shift = next;
        i++;
        break;
      case 'date':
        parsed.date = next;
        i++;
        break;
      case 'paper':
        parsed.paper = next;
        i++;
        break;
      case 'key':
        parsed.key = next;
        i++;
        break;
      case 'title':
        parsed.title = next;
        i++;
        break;
      case 'paperId':
        parsed.paperId = next;
        i++;
        break;
      case 'out':
        parsed.out = next;
        i++;
        break;
      default:
        break;
    }
  }
  return parsed;
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (!args.exam || !args.paper) {
    console.error(
      'Usage: ./web/node_modules/.bin/jiti scripts/ingest_ecet_eapcet_uadue.ts --exam <ap-ecet|tg-ecet|ap-eapcet|tg-eapcet> --paper <pdf|docx> [--branch cse|ece|eee|mech|civil] [--key <pdf|json|csv|txt>] [--year 2025] [--shift "Shift 1"] [--out <jsonPath>]'
    );
    process.exit(1);
  }

  const paperPath = path.resolve(process.cwd(), args.paper);
  const paperBytes = new Uint8Array(fs.readFileSync(paperPath));

  let keyInput: { bytes?: Uint8Array; text?: string; fileName?: string } | undefined;
  if (args.key) {
    const keyPath = path.resolve(process.cwd(), args.key);
    const keyBytes = new Uint8Array(fs.readFileSync(keyPath));
    keyInput = { bytes: keyBytes, fileName: path.basename(keyPath) };
  }

  const result = await ingestEcetEapcetPaperViaUadue({
    examId: args.exam,
    branch: args.branch,
    editionYear: args.year,
    shift: args.shift,
    date: args.date,
    title: args.title,
    paperId: args.paperId,
    questionPaper: {
      bytes: paperBytes,
      fileName: path.basename(paperPath),
    },
    answerKey: keyInput,
  });

  const defaultOutPath = path.resolve(
    process.cwd(),
    'web/src/data/exams',
    `${result.paper.id}.json`
  );
  const outPath = args.out ? path.resolve(process.cwd(), args.out) : defaultOutPath;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(result.paper, null, 2) + '\n', 'utf-8');

  console.log('UADUE ECET / EAPCET Ingestion Complete:');
  console.log(`  Paper ID       : ${result.paper.id}`);
  console.log(`  Exam / Branch  : ${result.paper.examName} (${result.paper.paperCode})`);
  console.log(`  Source Format  : ${result.audit.sourceFormat} (${result.audit.totalPages} pages)`);
  console.log(`  Source SHA-256 : ${result.audit.sourceSha256}`);
  console.log(`  Questions      : ${result.audit.totalParsed} (Complete: ${result.paper.isComplete})`);
  console.log(`  Answer Key     : ${result.audit.answerKeyStatus} (${result.audit.resolvedAnswersCount} resolved, ${result.audit.unresolvedAnswersCount} unresolved)`);
  console.log(`  UADUE Invariants: ${result.audit.certifiedCount} certified, ${result.audit.reviewRequiredCount} review required`);
  console.log(`  Sections       : ${JSON.stringify(result.audit.sectionCounts)}`);
  console.log(`  Saved JSON     : ${outPath}`);
}

main().catch((err) => {
  console.error('[UADUE Ingestor Error]', err);
  process.exit(1);
});
