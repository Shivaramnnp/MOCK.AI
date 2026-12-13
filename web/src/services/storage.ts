import {
  TestHistory,
  UserProfile,
  StudyStreak,
  DailyTask,
  DailyInsight,
  ClassModel,
  AssignmentModel,
  PublishedExam,
  UserRole,
  Question,
} from '../types';

const STORAGE_KEYS = {
  TESTS: 'mockai_tests',
  PROFILE: 'mockai_profile',
  STREAK: 'mockai_streak',
  TASKS: 'mockai_tasks',
  INSIGHT: 'mockai_insight',
  CLASSES: 'mockai_classes',
  ASSIGNMENTS: 'mockai_assignments',
  MARKETPLACE: 'mockai_marketplace',
  SETTINGS: 'mockai_settings',
};

function safeSetItem(key: string, value: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`[StorageService] Failed to persist ${key}:`, err);
  }
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export type ExamFocusGoal = 'all' | 'gate-da' | 'ssc-chsl' | 'gate';

export interface AppSettings {
  theme: 'dark' | 'light';
  timerSeconds: number;
  shuffleQuestions: boolean;
  questionsPerTest: number;
  geminiApiKey: string;
  groqApiKey: string;
  examFocus?: ExamFocusGoal;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  timerSeconds: 60, // default seconds per question
  shuffleQuestions: false,
  questionsPerTest: 0, // 0 = all
  geminiApiKey:
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GEMINI_API_KEY) || '',
  groqApiKey:
    (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GROQ_API_KEY) || '',
  examFocus: 'all',
};

const SEED_TESTS: TestHistory[] = [
  {
    id: 'seed-physics-01',
    title: 'Kinematics & Newtonian Mechanics',
    category: 'Physics',
    createdAt: Date.now() - 86400000 * 2,
    lastTakenAt: null,
    bestScore: null,
    bestScorePercent: null,
    bestTotal: 5,
    wrongCount: 0,
    questions: [
      {
        questionText: 'An object is thrown vertically upwards with initial velocity $v_0$. What is the maximum height $H$ reached in terms of gravitational acceleration $g$?',
        options: [
          '$H = \\frac{v_0^2}{2g}$',
          '$H = \\frac{v_0}{g}$',
          '$H = \\frac{2v_0^2}{g}$',
          '$H = \\frac{v_0^2}{g}$',
        ],
        correctAnswerIndex: 0,
        topic: 'Kinematics',
        explanation: 'Using the third equation of motion $v^2 = u^2 - 2gH$, at peak height $v = 0$, giving $0 = v_0^2 - 2gH \\implies H = \\frac{v_0^2}{2g}$.',
        verificationStatus: 'VERIFIED',
        trustScore: 0.98,
      },
      {
        questionText: 'A particle moves in a circle of radius $r$ at constant speed $v$. What is the magnitude of its centripetal acceleration?',
        options: [
          '$a_c = \\frac{v^2}{r}$',
          '$a_c = \\frac{v}{r^2}$',
          '$a_c = v \\cdot r$',
          '$a_c = \\frac{r}{v^2}$',
        ],
        correctAnswerIndex: 0,
        topic: 'Circular Motion',
        explanation: 'Centripetal acceleration is directed radially inward and its magnitude is $a_c = \\frac{v^2}{r} = \\omega^2 r$.',
        verificationStatus: 'VERIFIED',
        trustScore: 0.99,
      },
      {
        questionText: 'If kinetic energy of a body becomes 4 times its initial value, how does its momentum $p$ change?',
        options: [
          'Momentum doubles ($2p$)',
          'Momentum quadruples ($4p$)',
          'Momentum stays constant',
          'Momentum increases by $\\sqrt{2}$ times',
        ],
        correctAnswerIndex: 0,
        topic: 'Work, Energy & Power',
        explanation: 'Since $KE = \\frac{p^2}{2m}$, $p = \\sqrt{2m \\cdot KE}$. If $KE$ is quadrupled, $p$ increases by $\\sqrt{4} = 2$ times.',
        verificationStatus: 'VERIFIED',
        trustScore: 0.97,
      },
      {
        questionText: 'What is the work done by a conservative force along a closed path?',
        options: [
          'Zero',
          'Always positive',
          'Depends on path length',
          'Infinite',
        ],
        correctAnswerIndex: 0,
        topic: 'Work, Energy & Power',
        explanation: 'By definition of conservative forces (like gravity or electrostatic forces), the work done around any closed loop is identically zero: $\\oint \\vec{F} \\cdot d\\vec{r} = 0$.',
        verificationStatus: 'VERIFIED',
        trustScore: 1.0,
      },
      {
        questionText: 'Two bodies of mass $m$ and $4m$ have equal kinetic energy. What is the ratio of their de Broglie wavelengths $\\lambda_1 : \\lambda_2$?',
        options: [
          '$2 : 1$',
          '$1 : 2$',
          '$4 : 1$',
          '$1 : 4$',
        ],
        correctAnswerIndex: 0,
        topic: 'Dual Nature of Matter',
        explanation: 'Since $\\lambda = \\frac{h}{p} = \\frac{h}{\\sqrt{2mE}}$. With equal $E$, $\\lambda \\propto \\frac{1}{\\sqrt{m}}$. Therefore $\\frac{\\lambda_1}{\\lambda_2} = \\sqrt{\\frac{4m}{m}} = 2:1$.',
        verificationStatus: 'VERIFIED',
        trustScore: 0.96,
      },
    ],
  },
  {
    id: 'seed-cs-01',
    title: 'Data Structures & Algorithms Mastery',
    category: 'Computer Science',
    createdAt: Date.now() - 86400000 * 3,
    lastTakenAt: null,
    bestScore: null,
    bestScorePercent: null,
    bestTotal: 4,
    questions: [
      {
        questionText: 'What is the worst-case time complexity of QuickSort when the pivot is chosen as the first element on a sorted array?',
        options: [
          '$O(n^2)$',
          '$O(n \\log n)$',
          '$O(n)$',
          '$O(\\log n)$',
        ],
        correctAnswerIndex: 0,
        topic: 'Sorting Algorithms',
        explanation: 'When the array is already sorted and the first element is selected as the pivot, partitions become maximally unbalanced ($1$ and $n-1$), degrading performance to $O(n^2)$.',
        verificationStatus: 'VERIFIED',
        trustScore: 0.99,
      },
      {
        questionText: 'Which data structure is primarily used for implementing Breadth-First Search (BFS) in a graph?',
        options: [
          'Queue (FIFO)',
          'Stack (LIFO)',
          'Priority Queue',
          'Binary Search Tree',
        ],
        correctAnswerIndex: 0,
        topic: 'Graph Traversal',
        explanation: 'BFS explores vertices level by level, requiring a First-In-First-Out (FIFO) queue.',
        verificationStatus: 'VERIFIED',
        trustScore: 1.0,
      },
      {
        questionText: 'In a min-heap with $n$ elements, what is the time complexity to extract the minimum element?',
        options: [
          '$O(\\log n)$',
          '$O(1)$',
          '$O(n)$',
          '$O(n \\log n)$',
        ],
        correctAnswerIndex: 0,
        topic: 'Heaps',
        explanation: 'Finding min is $O(1)$, but extracting it requires replacing the root with the last leaf and calling sift-down/heapify, which takes $O(\\log n)$.',
        verificationStatus: 'VERIFIED',
        trustScore: 0.98,
      },
      {
        questionText: 'Which problem cannot be solved using Dijkstra’s algorithm?',
        options: [
          'Graphs with negative edge weights',
          'Directed acyclic graphs',
          'Unweighted graphs',
          'Graphs with non-negative cycles',
        ],
        correctAnswerIndex: 0,
        topic: 'Shortest Path',
        explanation: 'Dijkstra greedy logic assumes visiting a node means its shortest path is permanently found. Negative edges violate this invariant; Bellman-Ford must be used instead.',
        verificationStatus: 'VERIFIED',
        trustScore: 0.99,
      },
    ],
  },
];

const SEED_PROFILE: UserProfile = {
  uid: 'user-default-1',
  fullName: 'Shivaram Patel',
  email: 'shivaram@mock.ai',
  role: 'LEARNER',
  createdAt: Date.now() - 86400000 * 10,
};

const SEED_TASKS: DailyTask[] = [
  {
    id: 'task-1',
    title: 'Solve 10 Practice MCQs',
    description: 'Target Kinematics and Mechanics questions',
    targetCount: 10,
    completedCount: 0,
    isDone: false,
    type: 'PRACTICE',
  },
  {
    id: 'task-2',
    title: 'Complete a Diagnostic Mock Test',
    description: 'Take a test to establish your performance baseline',
    targetCount: 1,
    completedCount: 0,
    isDone: false,
    type: 'REVISION',
  },
  {
    id: 'task-3',
    title: 'Keep Study Streak Alive',
    description: 'Complete at least one mock test or practice set today',
    targetCount: 1,
    completedCount: 0,
    isDone: false,
    type: 'STREAK',
  },
];

const SEED_INSIGHT: DailyInsight = {
  title: 'Welcome to Mock.AI 🎯',
  summary: 'Complete your first mock test or competitive exam to unlock data-driven performance analytics, real-time accuracy trends, and weak topic tracking.',
  focusArea: 'Diagnostic Baseline',
  dateStr: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
};

const SEED_MARKETPLACE: PublishedExam[] = [
  {
    id: 'pub-jee-01',
    title: 'NEET / JEE Advanced Physics Challenger',
    subject: 'Physics',
    description: '25 challenging questions curated from top national engineering entrance exams with deep conceptual step-by-step explanations.',
    creatorId: 'creator-dr-raman',
    creatorName: 'Dr. Raman Academy',
    price: 0,
    rating: 4.9,
    totalSales: 342,
    publishedAt: Date.now() - 86400000 * 5,
    questions: SEED_TESTS[0].questions,
  },
  {
    id: 'pub-gate-cs',
    title: 'GATE CS & IT: Data Structures & Algorithms Core',
    subject: 'Computer Science',
    description: 'Comprehensive algorithmic concepts testing trees, graphs, dynamic programming, and complexity bounds.',
    creatorId: 'creator-algo-pro',
    creatorName: 'Prof. Ananya Roy',
    price: 0,
    rating: 4.8,
    totalSales: 512,
    publishedAt: Date.now() - 86400000 * 7,
    questions: SEED_TESTS[1].questions,
  },
  {
    id: 'pub-upsc-hist',
    title: 'UPSC Civil Services: Modern Indian History & Polity',
    subject: 'History',
    description: 'Standard syllabus questions covering Indian freedom struggle, constitutional milestones, and judicial review doctrines.',
    creatorId: 'creator-ias-prep',
    creatorName: 'Heritage IAS Mentors',
    price: 0,
    rating: 4.7,
    totalSales: 189,
    publishedAt: Date.now() - 86400000 * 3,
    questions: [
      {
        questionText: 'Under which article of the Indian Constitution is the doctrine of Judicial Review implicitly derived?',
        options: ['Article 13', 'Article 19', 'Article 21', 'Article 32'],
        correctAnswerIndex: 0,
        topic: 'Indian Polity',
        explanation: 'Article 13(2) states that the State shall not make any law which takes away or abridges the rights conferred by Part III, forming the bedrock of judicial review.',
        verificationStatus: 'VERIFIED',
      },
      {
        questionText: 'Who founded the Satyashodhak Samaj in 1873 in Maharashtra?',
        options: ['Jyotirao Phule', 'Dr. B.R. Ambedkar', 'Gopal Hari Deshmukh', 'Bal Gangadhar Tilak'],
        correctAnswerIndex: 0,
        topic: 'Modern History',
        explanation: 'Jyotirao Phule founded Satyashodhak Samaj to liberate the Shudra and Ati-Shudra communities from religious and social oppression.',
        verificationStatus: 'VERIFIED',
      },
    ],
  },
];

class StorageService {
  private activeUserId: string | null = null;

  setActiveUserId(userId?: string | null): void {
    this.activeUserId = userId && userId !== 'guest' && userId !== 'user-default-1' ? userId : null;
  }

  private resolveActiveUid(): string | null {
    if (this.activeUserId) return this.activeUserId;
    if (typeof localStorage === 'undefined') return null;
    try {
      const rawSession = localStorage.getItem('mockai_auth_session');
      if (rawSession) {
        const parsed = JSON.parse(rawSession);
        if (parsed?.uid && parsed.uid !== 'guest' && parsed.uid !== 'user-default-1') {
          return String(parsed.uid);
        }
      }
      const rawProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile);
        if (parsed?.uid && parsed.uid !== 'guest' && parsed.uid !== 'user-default-1') {
          return String(parsed.uid);
        }
      }
    } catch {
      // ignore malformed storage
    }
    return null;
  }

  private scopedKey(baseKey: string): string {
    if (baseKey === STORAGE_KEYS.PROFILE) return baseKey;
    const uid = this.resolveActiveUid();
    return uid ? `${baseKey}_${uid}` : baseKey;
  }

  // --- Tests ---
  getTestsForUser(userId?: string): TestHistory[] {
    const currentUid = this.resolveActiveUid();
    if (!userId || userId === 'guest' || userId === 'user-default-1' || userId === currentUid) {
      return this.getTests();
    }
    try {
      const scoped = localStorage.getItem(`${STORAGE_KEYS.TESTS}_${userId}`);
      if (scoped) {
        return JSON.parse(scoped) as TestHistory[];
      }
      if (!currentUid) {
        return this.getTests();
      }
      return [];
    } catch {
      return [];
    }
  }

  getTests(): TestHistory[] {
    const raw = localStorage.getItem(this.scopedKey(STORAGE_KEYS.TESTS));
    if (!raw) {
      const cloned: TestHistory[] = JSON.parse(JSON.stringify(SEED_TESTS));
      this.saveTests(cloned);
      return cloned;
    }
    try {
      const tests = JSON.parse(raw) as TestHistory[];
      // Auto-migrate legacy cached seed-physics-01 if it contains fake mock data
      let modified = false;
      for (const t of tests) {
        if (t.id === 'seed-physics-01' && t.lastTimeSpentSeconds === 145 && t.bestScore === 4) {
          t.lastTakenAt = null;
          t.bestScore = null;
          t.bestScorePercent = null;
          t.wrongCount = 0;
          delete t.lastTimeSpentSeconds;
          modified = true;
        }
      }
      if (modified) {
        this.saveTests(tests);
      }
      return tests;
    } catch {
      const cloned: TestHistory[] = JSON.parse(JSON.stringify(SEED_TESTS));
      return cloned;
    }
  }

  saveTests(tests: TestHistory[]): void {
    safeSetItem(this.scopedKey(STORAGE_KEYS.TESTS), JSON.stringify(tests));
  }

  getTestById(id: string): TestHistory | undefined {
    return this.getTests().find((t) => t.id === id);
  }

  saveTest(test: TestHistory): void {
    const tests = this.getTests();
    const index = tests.findIndex((t) => t.id === test.id);
    if (index >= 0) {
      tests[index] = test;
    } else {
      tests.unshift(test);
    }
    this.saveTests(tests);
  }

  deleteTest(id: string): void {
    const tests = this.getTests().filter((t) => t.id !== id);
    this.saveTests(tests);
  }

  updateTestScore(
    id: string,
    score: number,
    total: number,
    wrongCount: number,
    timeSpentSeconds: number,
    userAnswers?: Record<number, number>
  ): void {
    const tests = this.getTests();
    const target = tests.find((t) => t.id === id);
    if (target) {
      target.lastTakenAt = Date.now();
      const percent = total > 0 ? Math.round((score * 100) / total) : 0;
      if (target.bestScore === undefined || target.bestScore === null || score > target.bestScore) {
        target.bestScore = score;
        target.bestScorePercent = percent;
        target.bestTotal = total;
      }
      target.wrongCount = wrongCount;
      target.lastTimeSpentSeconds = timeSpentSeconds;
      if (userAnswers) {
        target.userAnswers = userAnswers;
      }
      this.saveTests(tests);
    }
    this.recordStreakActivity();
  }

  // --- Profile ---
  getProfile(): UserProfile {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (!raw) {
      const cloned: UserProfile = JSON.parse(JSON.stringify(SEED_PROFILE));
      this.saveProfile(cloned);
      return cloned;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return JSON.parse(JSON.stringify(SEED_PROFILE));
    }
  }

  saveProfile(profile: UserProfile): void {
    this.setActiveUserId(profile?.uid);
    safeSetItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  }

  clearProfile(): void {
    this.activeUserId = null;
    localStorage.removeItem(STORAGE_KEYS.PROFILE);
  }

  setRole(role: UserRole): void {
    const profile = this.getProfile();
    profile.role = role;
    this.saveProfile(profile);
  }

  // --- Streak ---
  getStreak(): StudyStreak {
    const key = this.scopedKey(STORAGE_KEYS.STREAK);
    const raw = localStorage.getItem(key);
    if (!raw) {
      const initial: StudyStreak = {
        currentStreak: 0,
        bestStreak: 0,
        lastStudyDate: '',
      };
      safeSetItem(key, JSON.stringify(initial));
      return initial;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return { currentStreak: 0, bestStreak: 0, lastStudyDate: '' };
    }
  }

  recordStreakActivity(): StudyStreak {
    const key = this.scopedKey(STORAGE_KEYS.STREAK);
    const streak = this.getStreak();
    const today = getLocalDateKey();
    if (streak.lastStudyDate === today) {
      return streak; // already counted today
    }

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = getLocalDateKey(yesterdayDate);
    if (streak.lastStudyDate === yesterday) {
      streak.currentStreak += 1;
    } else {
      streak.currentStreak = 1;
    }
    if (streak.currentStreak > streak.bestStreak) {
      streak.bestStreak = streak.currentStreak;
    }
    streak.lastStudyDate = today;
    safeSetItem(key, JSON.stringify(streak));
    return streak;
  }

  // --- Daily Tasks ---
  getDailyTasks(): DailyTask[] {
    const key = this.scopedKey(STORAGE_KEYS.TASKS);
    const raw = localStorage.getItem(key);
    if (!raw) {
      const cloned: DailyTask[] = JSON.parse(JSON.stringify(SEED_TASKS));
      safeSetItem(key, JSON.stringify(cloned));
      return cloned;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return JSON.parse(JSON.stringify(SEED_TASKS));
    }
  }

  toggleTask(id: string): DailyTask[] {
    const key = this.scopedKey(STORAGE_KEYS.TASKS);
    const tasks = this.getDailyTasks();
    const task = tasks.find((t) => t.id === id);
    if (task) {
      task.isDone = !task.isDone;
      task.completedCount = task.isDone ? task.targetCount : 0;
      safeSetItem(key, JSON.stringify(tasks));
    }
    return tasks;
  }

  // --- Daily Insight ---
  getDailyInsight(): DailyInsight {
    const key = this.scopedKey(STORAGE_KEYS.INSIGHT);
    const raw = localStorage.getItem(key);
    if (!raw) {
      const cloned: DailyInsight = JSON.parse(JSON.stringify(SEED_INSIGHT));
      safeSetItem(key, JSON.stringify(cloned));
      return cloned;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return JSON.parse(JSON.stringify(SEED_INSIGHT));
    }
  }

  // --- Settings ---
  getSettings(): AppSettings {
    const key = this.scopedKey(STORAGE_KEYS.SETTINGS);
    const raw = localStorage.getItem(key);
    if (!raw) {
      safeSetItem(key, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  saveSettings(settings: AppSettings): void {
    safeSetItem(this.scopedKey(STORAGE_KEYS.SETTINGS), JSON.stringify(settings));
    if (typeof document !== 'undefined') {
      if (settings.theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }

  // --- Classroom & Assignments ---
  getClasses(): ClassModel[] {
    const key = this.scopedKey(STORAGE_KEYS.CLASSES);
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    try {
      const parsed: ClassModel[] = JSON.parse(raw);
      // Strip any hardcoded dummy demo seed classes
      const filtered = parsed.filter(
        (c) => c.classId !== 'class-phy-101' && c.teacherId !== 'user-default-1'
      );
      if (filtered.length !== parsed.length) {
        safeSetItem(key, JSON.stringify(filtered));
      }
      return filtered;
    } catch {
      return [];
    }
  }

  saveClasses(classes: ClassModel[]): void {
    if (typeof localStorage === 'undefined') return;
    safeSetItem(this.scopedKey(STORAGE_KEYS.CLASSES), JSON.stringify(classes));
  }

  createClass(name: string, teacherId: string, teacherName: string): ClassModel {
    const classes = this.getClasses();
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Unambiguous chars (no 0/O/1/I)
    let code: string;
    do {
      code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    } while (classes.some((c) => c.joinCode === code));

    const newClass: ClassModel = {
      classId: `class-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      teacherId,
      teacherName: teacherName.trim(),
      joinCode: code,
      studentIds: [],
      studentNames: {},
      createdAt: Date.now(),
    };
    classes.unshift(newClass);
    safeSetItem(this.scopedKey(STORAGE_KEYS.CLASSES), JSON.stringify(classes));
    return newClass;
  }

  joinClass(joinCode: string, studentId: string, studentName: string): { success: boolean; message: string } {
    if (!joinCode || !joinCode.trim()) {
      return { success: false, message: 'Please provide a valid 6-character join code.' };
    }
    const cleanCode = joinCode.trim().toUpperCase();
    const classes = this.getClasses();
    const target = classes.find((c) => c.joinCode && c.joinCode.trim().toUpperCase() === cleanCode);
    if (!target) {
      return { success: false, message: 'Class not found. Please verify the code with your instructor.' };
    }
    if (target.teacherId === studentId) {
      return { success: false, message: 'You are the instructor of this class.' };
    }
    if (!target.studentIds) target.studentIds = [];
    if (!target.studentNames) target.studentNames = {};

    if (target.studentIds.includes(studentId)) {
      return { success: true, message: 'You are already enrolled in this class.' };
    }
    target.studentIds.push(studentId);
    target.studentNames[studentId] = studentName;
    safeSetItem(this.scopedKey(STORAGE_KEYS.CLASSES), JSON.stringify(classes));
    return { success: true, message: `Successfully enrolled in ${target.name}!` };
  }

  deleteClass(classId: string): void {
    const classes = this.getClasses().filter((c) => c.classId !== classId);
    safeSetItem(this.scopedKey(STORAGE_KEYS.CLASSES), JSON.stringify(classes));

    // Cascade: remove assignments associated with deleted class
    const assignments = this.getAssignments().filter((a) => a.classId !== classId);
    safeSetItem(this.scopedKey(STORAGE_KEYS.ASSIGNMENTS), JSON.stringify(assignments));
  }

  leaveClass(classId: string, studentId: string): { success: boolean; message: string } {
    const classes = this.getClasses();
    const target = classes.find((c) => c.classId === classId);
    if (!target) {
      return { success: false, message: 'Classroom not found.' };
    }
    if (target.studentIds) {
      target.studentIds = target.studentIds.filter((id) => id !== studentId);
    }
    if (target.studentNames && target.studentNames[studentId]) {
      delete target.studentNames[studentId];
    }
    safeSetItem(this.scopedKey(STORAGE_KEYS.CLASSES), JSON.stringify(classes));
    return { success: true, message: `Left ${target.name}.` };
  }

  getAssignments(): AssignmentModel[] {
    const key = this.scopedKey(STORAGE_KEYS.ASSIGNMENTS);
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    try {
      const parsed: AssignmentModel[] = JSON.parse(raw);
      // Strip any hardcoded dummy demo seed assignments
      const filtered = parsed.filter(
        (a) =>
          a.assignmentId !== 'asg-01' &&
          a.classId !== 'class-phy-101' &&
          a.assignedBy !== 'user-default-1'
      );
      if (filtered.length !== parsed.length) {
        safeSetItem(key, JSON.stringify(filtered));
      }
      return filtered;
    } catch {
      return [];
    }
  }

  saveAssignments(assignments: AssignmentModel[]): void {
    if (typeof localStorage === 'undefined') return;
    safeSetItem(this.scopedKey(STORAGE_KEYS.ASSIGNMENTS), JSON.stringify(assignments));
  }

  createAssignment(
    classId: string,
    testTitle: string,
    questions: Question[],
    dueDate: number | null,
    teacherId: string,
    teacherName: string
  ): AssignmentModel {
    const assignments = this.getAssignments();
    const classes = this.getClasses();
    const targetClass = classes.find((c) => c.classId === classId);
    const newAsg: AssignmentModel = {
      assignmentId: `asg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      classId,
      className: targetClass ? targetClass.name : 'General Class',
      testTitle,
      assignedBy: teacherId,
      assignedByName: teacherName,
      dueDate,
      assignedAt: Date.now(),
      questions,
      studentSubmissions: {},
    };
    assignments.unshift(newAsg);
    safeSetItem(this.scopedKey(STORAGE_KEYS.ASSIGNMENTS), JSON.stringify(assignments));
    return newAsg;
  }

  deleteAssignment(assignmentId: string): void {
    const assignments = this.getAssignments().filter((a) => a.assignmentId !== assignmentId);
    safeSetItem(this.scopedKey(STORAGE_KEYS.ASSIGNMENTS), JSON.stringify(assignments));
  }

  submitAssignment(
    assignmentId: string,
    studentId: string,
    score: number,
    total: number,
    studentName?: string
  ): void {
    const assignments = this.getAssignments();
    const asg = assignments.find((a) => a.assignmentId === assignmentId);
    if (asg) {
      if (!asg.studentSubmissions) {
        asg.studentSubmissions = {};
      }
      asg.studentSubmissions[studentId] = {
        status: 'SUBMITTED',
        score,
        total,
        scorePercent: total > 0 ? Math.round((score * 100) / total) : 0,
        submittedAt: Date.now(),
        studentName,
      };
      safeSetItem(this.scopedKey(STORAGE_KEYS.ASSIGNMENTS), JSON.stringify(assignments));
    }
  }

  // --- Marketplace ---
  getMarketplaceExams(): PublishedExam[] {
    const key = this.scopedKey(STORAGE_KEYS.MARKETPLACE);
    const raw = localStorage.getItem(key);
    if (!raw) {
      safeSetItem(key, JSON.stringify(SEED_MARKETPLACE));
      return SEED_MARKETPLACE;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return SEED_MARKETPLACE;
    }
  }

  publishExam(exam: PublishedExam): void {
    const exams = this.getMarketplaceExams();
    exams.unshift(exam);
    safeSetItem(this.scopedKey(STORAGE_KEYS.MARKETPLACE), JSON.stringify(exams));
  }

  resetAppData(): void {
    if (typeof localStorage === 'undefined') return;
    // Clear only content data for current user, strictly preserving PROFILE and auth session tokens
    Object.values(STORAGE_KEYS).forEach((key) => {
      if (key === STORAGE_KEYS.PROFILE) return;
      localStorage.removeItem(this.scopedKey(key));
    });
  }
}

export const storage = new StorageService();
