/// <reference types="vitest" />
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

function classroomDevPlugin(): Plugin {
  const dir = typeof __dirname !== 'undefined' ? __dirname : (import.meta.dirname || process.cwd());
  const localDbFile = path.resolve(dir, '.classroom.local.json');

  const loadDb = (): { classes: any[]; assignments: any[] } => {
    try {
      if (fs.existsSync(localDbFile)) {
        return JSON.parse(fs.readFileSync(localDbFile, 'utf-8'));
      }
    } catch {}
    return { classes: [], assignments: [] };
  };

  const saveDb = (db: { classes: any[]; assignments: any[] }) => {
    try {
      fs.writeFileSync(localDbFile, JSON.stringify(db, null, 2), 'utf-8');
    } catch {}
  };

  // Serialize file DB reads/mutations to eliminate async parseBody read-modify-write races
  let writeQueue: Promise<void> = Promise.resolve();
  const withDbLock = (fn: () => void) => {
    writeQueue = writeQueue
      .then(() => {
        fn();
      })
      .catch(() => {});
  };

  return {
    name: 'classroom-dev-server',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/classroom')) {
          return next();
        }

        const parseBody = (cb: (body: any) => void) => {
          let data = '';
          req.on('data', (chunk) => (data += chunk));
          req.on('end', () => {
            try {
              cb(data ? JSON.parse(data) : {});
            } catch {
              cb({});
            }
          });
        };

        const json = (data: any, status = 200) => {
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = status;
          res.end(JSON.stringify(data));
        };

        const urlPath = req.url.split('?')[0];

        if (req.method === 'GET' && urlPath === '/api/classroom/classes') {
          return withDbLock(() => {
            const db = loadDb();
            json(db.classes);
          });
        }

        if (req.method === 'POST' && urlPath === '/api/classroom/classes') {
          return parseBody((newClass) => {
            withDbLock(() => {
              const db = loadDb();
              if (newClass && (newClass.classId || newClass.id || newClass.joinCode)) {
                const id = newClass.classId || newClass.id;
                const idx = db.classes.findIndex(
                  (c) =>
                    (id && (c.classId || c.id) === id) ||
                    (newClass.joinCode &&
                      c.joinCode?.trim().toUpperCase() === newClass.joinCode?.trim().toUpperCase())
                );
                if (idx >= 0) {
                  const existing = db.classes[idx];
                  const mergedStudentIds = Array.from(
                    new Set([...(existing.studentIds || []), ...(newClass.studentIds || [])])
                  );
                  const mergedStudentNames = {
                    ...(existing.studentNames || {}),
                    ...(newClass.studentNames || {}),
                  };
                  db.classes[idx] = {
                    ...existing,
                    ...newClass,
                    studentIds: mergedStudentIds,
                    studentNames: mergedStudentNames,
                  };
                } else {
                  db.classes.unshift(newClass);
                }
                saveDb(db);
              }
              json({ success: true, classes: db.classes });
            });
          });
        }

        if (req.method === 'POST' && urlPath === '/api/classroom/join') {
          return parseBody(({ joinCode, studentId, studentName }) => {
            withDbLock(() => {
              const db = loadDb();
              const clean = (joinCode || '').trim().toUpperCase();
              const target = db.classes.find(
                (c) => c.joinCode && c.joinCode.trim().toUpperCase() === clean
              );
              if (!target) {
                return json({
                  success: false,
                  message: 'Class not found. Please verify the code with your instructor.',
                });
              }
              if (target.teacherId === studentId) {
                return json({
                  success: false,
                  message: 'You are the instructor of this class.',
                });
              }
              if (!target.studentIds) target.studentIds = [];
              if (!target.studentNames) target.studentNames = {};
              if (!target.studentIds.includes(studentId)) {
                target.studentIds.push(studentId);
                target.studentNames[studentId] = studentName || `Scholar ${studentId.slice(-4)}`;
                saveDb(db);
              }
              json({
                success: true,
                message: `Successfully enrolled in ${target.name}!`,
                class: target,
              });
            });
          });
        }

        if (req.method === 'POST' && urlPath === '/api/classroom/delete-class') {
          return parseBody(({ classId }) => {
            withDbLock(() => {
              const db = loadDb();
              db.classes = db.classes.filter((c) => (c.classId || c.id) !== classId);
              db.assignments = db.assignments.filter((a) => a.classId !== classId);
              saveDb(db);
              json({ success: true });
            });
          });
        }

        if (req.method === 'POST' && urlPath === '/api/classroom/leave') {
          return parseBody(({ classId, studentId }) => {
            withDbLock(() => {
              const db = loadDb();
              const target = db.classes.find((c) => (c.classId || c.id) === classId);
              if (target) {
                if (target.studentIds) {
                  target.studentIds = target.studentIds.filter((id: string) => id !== studentId);
                }
                if (target.studentNames && target.studentNames[studentId]) {
                  delete target.studentNames[studentId];
                }
                saveDb(db);
              }
              json({ success: true });
            });
          });
        }

        if (req.method === 'GET' && urlPath === '/api/classroom/assignments') {
          return withDbLock(() => {
            const db = loadDb();
            json(db.assignments);
          });
        }

        if (req.method === 'POST' && urlPath === '/api/classroom/assignments') {
          return parseBody((newAsg) => {
            withDbLock(() => {
              const db = loadDb();
              if (newAsg && (newAsg.assignmentId || newAsg.id)) {
                const id = newAsg.assignmentId || newAsg.id;
                const idx = db.assignments.findIndex((a) => (a.assignmentId || a.id) === id);
                if (idx >= 0) db.assignments[idx] = newAsg;
                else db.assignments.unshift(newAsg);
                saveDb(db);
              }
              json({ success: true, assignments: db.assignments });
            });
          });
        }

        if (req.method === 'POST' && urlPath === '/api/classroom/delete-assignment') {
          return parseBody(({ assignmentId }) => {
            withDbLock(() => {
              const db = loadDb();
              db.assignments = db.assignments.filter((a) => (a.assignmentId || a.id) !== assignmentId);
              saveDb(db);
              json({ success: true });
            });
          });
        }

        if (req.method === 'POST' && urlPath === '/api/classroom/submit') {
          return parseBody(({ assignmentId, studentId, score, total, studentName }) => {
            withDbLock(() => {
              const db = loadDb();
              const asg = db.assignments.find((a) => (a.assignmentId || a.id) === assignmentId);
              if (asg) {
                if (!asg.studentSubmissions) asg.studentSubmissions = {};
                asg.studentSubmissions[studentId] = {
                  status: 'SUBMITTED',
                  score,
                  total,
                  scorePercent: total > 0 ? Math.round((score * 100) / total) : 0,
                  submittedAt: Date.now(),
                  studentName,
                };
                saveDb(db);
              }
              json({ success: true, assignment: asg });
            });
          });
        }

        next();
      });
    },
  };
}

const PAPER_PREFIXES = [
  'ssc-chsl-',
  'ssc-cgl-',
  'rrb-ntpc-',
  'gate-',
  'ap-ecet-',
  'tg-ecet-',
  'ap-eapcet-',
  'tg-eapcet-',
];

function paperDataPlugin(): Plugin {
  const dir = typeof __dirname !== 'undefined' ? __dirname : (import.meta.dirname || process.cwd());
  const examsDir = path.resolve(dir, 'src/data/exams');
  const MANIFEST_ID = 'virtual:paper-manifest';
  const RESOLVED_MANIFEST_ID = `\0${MANIFEST_ID}`;
  const SEED_ID = 'virtual:paper-seed';
  const RESOLVED_SEED_ID = `\0${SEED_ID}`;
  const isVitest = Boolean(process.env.VITEST || process.env.NODE_ENV === 'test');

  let cachedFiles: string[] | null = null;
  let cachedManifestCode: string | null = null;

  const listPaperFiles = (): string[] => {
    if (cachedFiles) return cachedFiles;
    if (!fs.existsSync(examsDir)) return [];
    cachedFiles = fs
      .readdirSync(examsDir)
      .filter((fn) => fn.endsWith('.json') && PAPER_PREFIXES.some((p) => fn.startsWith(p)))
      .sort();
    return cachedFiles;
  };

  const countUnclassifiedFast = (questions: any[]): number => {
    let count = 0;
    for (const q of questions) {
      if (!q || typeof q !== 'object') continue;
      const stem =
        (typeof q.questionText === 'string' && q.questionText.trim()) ||
        (typeof q.stem === 'string' && q.stem.trim()) ||
        (typeof q.prompt === 'string' && q.prompt.trim()) ||
        (typeof q.diagramOcrText === 'string' && (q.diagramUrl || (Array.isArray(q.diagramUrls) && q.diagramUrls.length > 0))
          ? q.diagramOcrText.trim()
          : '');
      if (!stem) {
        count++;
        continue;
      }
      const tm = q.topicMetadata;
      if (tm && typeof tm === 'object') {
        const status = tm.classificationStatus;
        if (
          status === 'UNCLASSIFIED' ||
          status === 'UNCATEGORIZED' ||
          !tm.primaryTopicId ||
          tm.primaryTopicId === 'uncategorized'
        ) {
          count++;
        }
      }
    }
    return count;
  };

  const buildManifestCode = (): string => {
    if (cachedManifestCode) return cachedManifestCode;
    const files = listPaperFiles();
    const manifest: any[] = [];
    for (const fileName of files) {
      try {
        const raw = fs.readFileSync(path.join(examsDir, fileName), 'utf-8');
        const paper = JSON.parse(raw);
        if (!paper || !paper.id) continue;
        const questions = Array.isArray(paper.questions) ? paper.questions : [];
        manifest.push({
          id: paper.id,
          fileName,
          examId: paper.examId,
          examName: paper.examName || paper.examId,
          editionYear: paper.editionYear,
          title: paper.title || paper.examName || paper.id,
          subTitle: paper.subTitle || '',
          date: paper.date || '',
          shift: paper.shift || '',
          tier: paper.tier || 'Tier 1',
          paperType: paper.paperType,
          paperCode: paper.paperCode,
          discipline: paper.discipline,
          language: paper.language || 'English',
          durationMinutes: paper.durationMinutes ?? 60,
          totalMarks: paper.totalMarks ?? 0,
          totalQuestions: questions.length || paper.totalQuestions || 0,
          isComplete: paper.isComplete,
          markingScheme: paper.markingScheme || {
            marksPerCorrect: 1,
            negativeMarks: 0,
            unansweredMarks: 0,
          },
          sections: Array.isArray(paper.sections) ? paper.sections : [],
          answerKeyStatus: paper.answerKeyStatus,
          isScored: paper.isScored,
          publicationStatus: paper.publicationStatus,
          testingMode: paper.testingMode,
          isUntimed: paper.isUntimed,
          unclassifiedCount: countUnclassifiedFast(questions),
        });
      } catch {
        // Skip unreadable paper files safely
      }
    }
    cachedManifestCode = `export const PAPER_MANIFEST = ${JSON.stringify(manifest)};`;
    return cachedManifestCode;
  };

  const isPaperFile = (filePath: string): boolean => {
    if (!filePath.endsWith('.json')) return false;
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(examsDir + path.sep)) return false;
    const base = path.basename(resolved);
    return PAPER_PREFIXES.some((p) => base.startsWith(p));
  };

  const invalidateManifest = (server?: {
    moduleGraph: { getModuleById(id: string): any; invalidateModule(mod: any): void };
    ws: { send(payload: { type: 'full-reload' }): void };
  }) => {
    if (!cachedFiles && !cachedManifestCode) return;
    cachedFiles = null;
    cachedManifestCode = null;
    if (!server) return;
    for (const id of [RESOLVED_MANIFEST_ID, RESOLVED_SEED_ID]) {
      const mod = server.moduleGraph.getModuleById(id);
      if (mod) server.moduleGraph.invalidateModule(mod);
    }
    server.ws.send({ type: 'full-reload' });
  };

  return {
    name: 'mock-ai-paper-data',
    resolveId(id) {
      if (id === MANIFEST_ID) return RESOLVED_MANIFEST_ID;
      if (id === SEED_ID) return RESOLVED_SEED_ID;
      return null;
    },
    load(id) {
      if (id === RESOLVED_MANIFEST_ID) {
        return buildManifestCode();
      }
      if (id === RESOLVED_SEED_ID) {
        if (!isVitest) {
          return 'export const EAGER_TEST_PAPERS = [];';
        }
        const files = listPaperFiles();
        const imports = files
          .map((fn, i) => `import _p${i} from ${JSON.stringify(path.join(examsDir, fn).replace(/\\/g, '/'))};`)
          .join('\n');
        const refs = files.map((_, i) => `_p${i}`).join(', ');
        return `${imports}\nexport const EAGER_TEST_PAPERS = [${refs}];`;
      }
      return null;
    },
    configureServer(server) {
      server.watcher.add(examsDir);
      const onFileEvent = (filePath: string) => {
        if (isPaperFile(filePath)) {
          invalidateManifest(server);
        }
      };
      server.watcher.on('add', onFileEvent);
      server.watcher.on('unlink', onFileEvent);
      server.watcher.on('change', onFileEvent);
    },
    handleHotUpdate(ctx) {
      if (isPaperFile(ctx.file)) {
        invalidateManifest(ctx.server);
        return [];
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), classroomDevPlugin(), paperDataPlugin()],
  test: {
    environment: 'jsdom',
    testTimeout: 20000,
    fileParallelism: false,
  },
  server: {
    port: 3000,
    host: process.env.VITE_DEV_HOST || '127.0.0.1',
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('katex')) return 'katex';
            if (id.includes('@supabase/')) return 'supabase';
            if (id.includes('lucide-react')) return 'icons';
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/scheduler/')
            ) {
              return 'react-vendor';
            }
            return undefined;
          }
        },
      },
    },
  },
});
