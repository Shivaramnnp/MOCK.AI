import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Sparkles, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { SourceSelectorModal } from './components/SourceSelectorModal';
import { CameraModal } from './components/CameraModal';
import { VoiceModal } from './components/VoiceModal';
import { TopicModal, UrlModal, YouTubeModal, JsonModal } from './components/InputModals';

// Screens (Eager core auth/home + Lazy secondary screens for smaller startup bundle)
import { HomeScreen } from './screens/HomeScreen';
import { AuthScreen } from './screens/AuthScreen';
import { ForgotPasswordScreen } from './screens/ForgotPasswordScreen';
const ProcessingScreen = lazy(() => import('./screens/ProcessingScreen').then((m) => ({ default: m.ProcessingScreen })));
const EditorScreen = lazy(() => import('./screens/EditorScreen').then((m) => ({ default: m.EditorScreen })));
const TestPlayerScreen = lazy(() => import('./screens/TestPlayerScreen').then((m) => ({ default: m.TestPlayerScreen })));
const ResultsScreen = lazy(() => import('./screens/ResultsScreen').then((m) => ({ default: m.ResultsScreen })));
const ReviewScreen = lazy(() => import('./screens/ReviewScreen').then((m) => ({ default: m.ReviewScreen })));
const AnalyticsScreen = lazy(() => import('./screens/AnalyticsScreen').then((m) => ({ default: m.AnalyticsScreen })));
const ClassroomScreen = lazy(() => import('./screens/ClassroomScreen').then((m) => ({ default: m.ClassroomScreen })));
const MarketplaceScreen = lazy(() => import('./screens/MarketplaceScreen').then((m) => ({ default: m.MarketplaceScreen })));
const ProfileScreen = lazy(() => import('./screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen })));
const SettingsScreen = lazy(() => import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const ExploreScreen = lazy(() => import('./screens/ExploreScreen').then((m) => ({ default: m.ExploreScreen })));
const ExamDetailScreen = lazy(() => import('./screens/ExamDetailScreen').then((m) => ({ default: m.ExamDetailScreen })));
const TopicPracticeScreen = lazy(() => import('./screens/TopicPracticeScreen').then((m) => ({ default: m.TopicPracticeScreen })));
const CompetitiveExamPlayerScreen = lazy(() => import('./screens/CompetitiveExamPlayerScreen').then((m) => ({ default: m.CompetitiveExamPlayerScreen })));
const CompetitiveExamResultsScreen = lazy(() => import('./screens/CompetitiveExamResultsScreen').then((m) => ({ default: m.CompetitiveExamResultsScreen })));
const CommunityScreen = lazy(() => import('./screens/CommunityScreen').then((m) => ({ default: m.CommunityScreen })));
const StaffDashboardScreen = lazy(() => import('./screens/StaffDashboardScreen').then((m) => ({ default: m.StaffDashboardScreen })));
const SuperAdminDashboardScreen = lazy(() => import('./screens/SuperAdminDashboardScreen').then((m) => ({ default: m.SuperAdminDashboardScreen })));
const SourceReviewScreen = lazy(() => import('./screens/SourceReviewScreen').then((m) => ({ default: m.SourceReviewScreen })));
const GateDaPrepContainer = lazy(() => import('./screens/gateDa/GateDaPrepContainer').then((m) => ({ default: m.GateDaPrepContainer })));
import { SourcePairingModal } from './components/SourcePairingModal';
import { PairingIngestionReport } from './services/ingestion/pairing/types';
import { toLegacyQuestion } from './services/ingestion/questionMigrator';
import { UniversalMockService } from './services/ingestion/universal/universalMockService';
import { generateMockPaperFromQuestions } from './services/ingestion/universal/universalMockGenerator';
import { GateDaPracticeBridge } from './services/gateDa/gateDaPracticeBridge';
import { AdProvider } from './lib/ads/AdContext';

// Services & Types
import { storage } from './services/storage';
import { aiService } from './services/aiService';
import { supabaseService } from './services/supabase';
import { staffService } from './services/staffService';
import { ExamService } from './services/examService';
import { ExamSessionService } from './services/examSessionService';
import { TimerAccommodationMode } from './services/exam/sectionalTimerPolicy';
import { TopicPracticeCloudSync } from './services/practice/topicPracticeCloudSync';
import { TopicPracticeService } from './services/practice/topicPracticeService';
import { TopicClassificationStore } from './services/taxonomy/topicClassificationStore';
import { getAllRegisteredTaxonomies } from './services/taxonomy/topicTaxonomy';
import { clearDynamicPracticePapers } from './data/exams/catalog';
import { ClassroomService } from './services/classroomService';
const getIngestionService = async () =>
  (await import('./services/ingestion/ingestionService')).ingestionService;
import { isIngestionError } from './types/ingestionErrors';
import { CandidateApiClient } from './services/uadue/delivery/candidateApiClient';
import { HttpCandidateDeliveryAdapter } from './services/uadue/delivery/httpCandidateDeliveryAdapter';
import {
  AppRoute,
  TestHistory,
  Question,
  TestSessionState,
  InputSourceType,
  UserRole,
  UserProfile,
  PublishedExam,
  ExamPaper,
  ExamTestSession,
  CommunityPostType,
} from './types';

function parseAppHash(rawHash: string): { route: AppRoute | null; subRoute?: string; paperId?: string } {
  if (!rawHash) return { route: null };
  const clean = rawHash.replace(/^#+/, '');
  let paperIdFromQuery: string | undefined;
  const qMatch = clean.match(/[?&]paperId=([a-zA-Z0-9_-]+)/i);
  if (qMatch) paperIdFromQuery = qMatch[1];

  const pathPart = clean.split('?')[0];
  const parts = pathPart.split(/[#/]/).filter(Boolean);
  const rawRoot = parts[0]?.toLowerCase() || '';
  const root = (rawRoot === 'super-admin' ? 'super_admin' : rawRoot) as AppRoute;

  const validHashRoutes: AppRoute[] = [
    'home',
    'explore',
    'explore_exam',
    'topic_practice',
    'exam_player',
    'exam_results',
    'community',
    'staff',
    'super_admin',
    'marketplace',
    'classroom',
    'analytics',
    'profile',
    'settings',
    'gate_da_prep',
  ];

  if (root && validHashRoutes.includes(root)) {
    const subRoute = parts[1];
    const paperId = parts[2] || paperIdFromQuery;
    return { route: root, subRoute, paperId };
  }
  return { route: null };
}

export const App: React.FC = () => {
  // Navigation & Screen State
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('home');
  const [navigationStack, setNavigationStack] = useState<AppRoute[]>(['home']);
  const [staffInitialPaperId, setStaffInitialPaperId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseAppHash(window.location.hash);
      return parsed.paperId || null;
    }
    return null;
  });

  // Toast Notification State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  // Data State
  const [tests, setTests] = useState<TestHistory[]>([]);
  const [profile, setProfile] = useState(storage.getProfile());
  const [streak, setStreak] = useState(storage.getStreak());
  const [dailyTasks, setDailyTasks] = useState(storage.getDailyTasks());
  const [dailyInsight, setDailyInsight] = useState(storage.getDailyInsight());
  const [classes, setClasses] = useState(storage.getClasses());
  const [assignments, setAssignments] = useState(storage.getAssignments());
  const [marketplaceExams, setMarketplaceExams] = useState(storage.getMarketplaceExams());
  const [settings, setSettings] = useState(storage.getSettings());

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isStaff, setIsStaff] = useState<boolean>(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(false);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);
  const [isPasswordRecoveryMode, setIsPasswordRecoveryMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return (
        window.location.hash.includes('reset-password') ||
        window.location.hash.includes('type=recovery') ||
        window.location.search.includes('type=recovery')
      );
    }
    return false;
  });

  // Active Session / Working State
  const [activeTest, setActiveTest] = useState<TestHistory | null>(null);
  const [activeSession, setActiveSession] = useState<TestSessionState | null>(null);
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | undefined>(undefined);
  const [editorInitialData, setEditorInitialData] = useState<{
    id?: string;
    title: string;
    category: string;
    questions: Question[];
    existingTest?: TestHistory | null;
  }>({
    title: 'New Mock Test',
    category: 'General',
    questions: [],
    existingTest: null,
  });

  // Processing Screen State
  const [processingStatus, setProcessingStatus] = useState('Ingesting content...');
  const [processingError, setProcessingError] = useState<string | null>(null);

  // Modals Visibility State
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [isYouTubeModalOpen, setIsYouTubeModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isSourcePairingModalOpen, setIsSourcePairingModalOpen] = useState(false);
  const [pairingReport, setPairingReport] = useState<PairingIngestionReport | null>(null);

  // Competitive Exams State
  const [selectedExamId, setSelectedExamId] = useState<string>('ssc-chsl');
  const [activeExamPaper, setActiveExamPaper] = useState<ExamPaper | null>(null);
  const [activeExamSession, setActiveExamSession] = useState<ExamTestSession | null>(null);
  const [activeTimerMode, setActiveTimerMode] = useState<TimerAccommodationMode>('standard');
  const [userActiveSessions, setUserActiveSessions] = useState<ExamTestSession[]>([]);
  const [topicPracticeInitialState, setTopicPracticeInitialState] = useState<{
    examId?: string;
    subjectId?: string;
    topicId?: string;
  } | null>(null);

  // Authoritative Delivery Gateway & Feature Gate (Phase 3.6O)
  const isAuthoritativeDeliveryEnabled = import.meta.env.VITE_ENABLE_AUTHORITATIVE_DELIVERY === 'true';

  const deliveryApiClient = useMemo(() => {
    if (!activeExamPaper) return undefined;
    const isAuth = Boolean(
      (activeExamPaper as any).isPresentationOnly ||
      (activeExamPaper as any).deliveryMode === 'AUTHORITATIVE'
    );
    if (!isAuth) return undefined;
    if (!isAuthoritativeDeliveryEnabled) return undefined;

    const deliveryApiUrl =
      import.meta.env.VITE_UADUE_DELIVERY_API_URL ||
      (import.meta.env.VITE_SUPABASE_STAGING_URL
        ? `${import.meta.env.VITE_SUPABASE_STAGING_URL}/functions/v1/candidate-delivery`
        : '/api/uadue/delivery');

    const adapter = new HttpCandidateDeliveryAdapter({
      baseUrl: deliveryApiUrl,
      getAuthToken: async () => {
        return await supabaseService.getAccessToken();
      },
    });

    return new CandidateApiClient({
      api: adapter,
      tenantId: (profile as any).tenantId || 'mockai-staging',
      candidateId: profile.uid,
    });
  }, [activeExamPaper, isAuthoritativeDeliveryEnabled, profile.uid, (profile as any).tenantId]);

  // Community State & Prefilled Context
  const [communityInitialContext, setCommunityInitialContext] = useState<{
    type?: CommunityPostType;
    postId?: string;
    examId?: string;
    editionYear?: number;
    paperId?: string;
    paperTitle?: string;
    questionId?: string;
    questionNumber?: number;
    tier?: string;
    shift?: string;
    currentRoute?: string;
    sessionId?: string;
  } | undefined>(undefined);

  const refreshUserActiveSessions = useCallback(async (uid?: string) => {
    const targetUid = uid || profile.uid;
    if (!targetUid) return;
    try {
      const sessions = await ExamSessionService.getActiveSessionsForUser(targetUid);
      setUserActiveSessions(sessions);
    } catch (e) {
      console.warn('Failed to load active sessions:', e);
    }
  }, [profile.uid]);

  const refreshClassrooms = useCallback(async (userProfile: UserProfile = profile) => {
    try {
      const cls = await ClassroomService.getClasses(userProfile);
      setClasses(cls);
      const asg = await ClassroomService.getAssignments(userProfile);
      setAssignments(asg);
    } catch (e) {
      console.warn('Could not refresh classrooms:', e);
    }
  }, [profile]);

  useEffect(() => {
    if (currentRoute === 'classroom') {
      ClassroomService.syncLocalToRemote().catch(() => {});
      refreshClassrooms();
    }
  }, [currentRoute, refreshClassrooms]);

  // Initialize storage state, theme, and authentication session on mount
  useEffect(() => {
    setTests(storage.getTests());
    const initialSettings = storage.getSettings();
    setSettings(initialSettings);
    if (initialSettings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Sync initial hash route if valid
    const initialParsed = parseAppHash(window.location.hash);
    if (initialParsed.route) {
      setCurrentRoute(initialParsed.route);
      setNavigationStack(['home', initialParsed.route]);
      if (initialParsed.paperId) {
        setStaffInitialPaperId(initialParsed.paperId);
      }
    }

    const handleHashChange = () => {
      const parsed = parseAppHash(window.location.hash);
      if (parsed.route) {
        const nextRoute = parsed.route;
        setCurrentRoute((prev) => (prev === nextRoute ? prev : nextRoute));
        const nextPaperId = parsed.paperId || null;
        setStaffInitialPaperId((prev) => (prev === nextPaperId ? prev : nextPaperId));
      }
    };

    window.addEventListener('hashchange', handleHashChange);

    async function checkAuthSession() {
      try {
        const { user, isAuthenticated: authed } = await supabaseService.getInitialSession();
        // Hydrate authoritative staff-verified & rejected classifications on boot
        TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote()
          .then((res) => {
            if (res.applied > 0) TopicPracticeService.clearIndexCache();
          })
          .catch(() => {});

        if (authed && user) {
          setProfile(user);
          setIsAuthenticated(true);
          refreshUserActiveSessions(user.uid);
          TopicPracticeCloudSync.flushPendingCloudSync(user.uid).catch(() => {});
          staffService.getStaffAuthStatus(user.uid).then((res) => {
            setIsStaff(res.isStaff);
            setIsSuperAdmin(Boolean(res.isStaff && res.role === 'SUPER_ADMIN'));
            TopicClassificationStore.setActiveStaffUser(res.isStaff ? user.uid : null);
          });
        } else {
          setIsAuthenticated(false);
          setIsStaff(false);
          setIsSuperAdmin(false);
          TopicClassificationStore.clearSensitiveSessionState();
          refreshUserActiveSessions('guest');
        }
      } catch (err) {
        console.warn('Authentication check failed:', err);
        setIsAuthenticated(false);
        setIsStaff(false);
        setIsSuperAdmin(false);
      } finally {
        setIsAuthLoading(false);
      }
    }

    checkAuthSession();

    // Subscribe to auth state changes (OAuth redirects, session refreshes, account switching, sign-out)
    const unsubscribeAuth = supabaseService.onAuthStateChange((user, event) => {
      // Skip INITIAL_SESSION because checkAuthSession() already handles initial boot hydration
      if (event === 'INITIAL_SESSION') {
        return;
      }
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecoveryMode(true);
      }
      if (event === 'SIGNED_OUT' || !user) {
        TopicPracticeCloudSync.abortActiveFlushes();
        TopicClassificationStore.clearSensitiveSessionState();
        clearDynamicPracticePapers();
        TopicPracticeService.clearIndexCache();
        storage.setActiveUserId(null);
        staffService.clearAuthCache();
        setIsAuthenticated(false);
        setIsStaff(false);
        setIsSuperAdmin(false);
        refreshUserActiveSessions('guest');
        return;
      }

      TopicPracticeCloudSync.abortActiveFlushes();
      TopicClassificationStore.clearSensitiveSessionState();
      clearDynamicPracticePapers();
      storage.setActiveUserId(user.uid);
      setProfile(user);
      setIsAuthenticated(true);
      setTests(storage.getTests());
      setStreak(storage.getStreak());
      setDailyTasks(storage.getDailyTasks());
      setSettings(storage.getSettings());
      refreshUserActiveSessions(user.uid);
      TopicPracticeCloudSync.flushPendingCloudSync(user.uid).catch(() => {});
      TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote()
        .then((res) => {
          if (res.applied > 0) TopicPracticeService.clearIndexCache();
        })
        .catch(() => {});
      staffService.getStaffAuthStatus(user.uid).then((res) => {
        setIsStaff(res.isStaff);
        setIsSuperAdmin(Boolean(res.isStaff && res.role === 'SUPER_ADMIN'));
        TopicClassificationStore.setActiveStaffUser(res.isStaff ? user.uid : null);
      });
      // Only strip URL tokens if NOT currently in password recovery mode
      if (
        typeof window !== 'undefined' &&
        !window.location.hash.includes('reset-password') &&
        !window.location.hash.includes('type=recovery') &&
        !window.location.search.includes('type=recovery') &&
        (window.location.hash.includes('access_token=') || window.location.search.includes('code='))
      ) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    });

    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      if (unsubscribeAuth) unsubscribeAuth();
    };
  }, []);

  // Flush offline Topic Practice queue & re-hydrate classifications automatically on network reconnect
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      if (isAuthenticated && profile.uid) {
        TopicPracticeCloudSync.flushPendingCloudSync(profile.uid, { forceRetry: true }).catch(() => {});
      }
      TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote(undefined, { force: true })
        .then((res) => {
          if (res.applied > 0) TopicPracticeService.clearIndexCache();
        })
        .catch(() => {});
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [isAuthenticated, profile.uid]);

  // Refresh active sessions on subsequent route transitions back to 'home' (skip redundant initial mount call)
  const hasMountedHomeRef = React.useRef(false);
  useEffect(() => {
    if (!hasMountedHomeRef.current) {
      hasMountedHomeRef.current = true;
      return;
    }
    if (currentRoute === 'home') {
      refreshUserActiveSessions();
    }
  }, [currentRoute, refreshUserActiveSessions]);

  const handleResumeExamSession = async (sess: ExamTestSession) => {
    const activeUid = isAuthenticated ? profile.uid : 'guest';
    let paper = ExamService.getPaperById(sess.paperId, activeUid);
    if (!paper) {
      const fetched = await ExamService.getPaperByIdAsync(sess.paperId, activeUid);
      if (fetched) paper = fetched;
    }

    if (paper) {
      const resumed = await ExamSessionService.resumeSession(sess.sessionId, activeUid);
      if (resumed && resumed.status === 'EXPIRED') {
        await refreshUserActiveSessions(activeUid);
        showToast('This timed exam session has expired and can no longer be resumed.', 'info');
        return;
      }
      setActiveExamPaper(paper);
      setActiveExamSession(resumed || sess);
      navigateTo('exam_player');
    } else {
      showToast('Could not load exam paper for this session.', 'error');
    }
  };

  const handleDiscardExamSession = async (sessionId: string) => {
    const activeUid = isAuthenticated ? profile.uid : 'guest';
    await ExamSessionService.discardSession(sessionId, activeUid);
    await refreshUserActiveSessions(activeUid);
    showToast('Test attempt discarded.', 'info');
  };

  const navigateTo = (route: AppRoute) => {
    setNavigationStack((prev) => [...prev, route]);
    setCurrentRoute(route);

    const validHashRoutes: AppRoute[] = [
      'home',
      'explore',
      'community',
      'staff',
      'super_admin',
      'marketplace',
      'classroom',
      'analytics',
      'profile',
      'settings',
      'gate_da_prep',
    ];
    if (validHashRoutes.includes(route)) {
      const curHash = typeof window !== 'undefined' ? window.location.hash.replace(/^#+/, '').toLowerCase() : '';
      // Preserve explicit deep-link sub-hashes like staff#paper-testing
      if (!(route === 'staff' && curHash.startsWith('staff#'))) {
        window.location.hash = route;
      }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (route: AppRoute) => {
    if (route !== 'community') {
      setCommunityInitialContext(undefined);
    }
    navigateTo(route);
  };

  const handleReportQuestion = (context: {
    examId: string;
    editionYear?: number;
    paperId: string;
    paperTitle?: string;
    questionId: string;
    questionNumber: number;
    tier?: string;
    shift?: string;
  }) => {
    setCommunityInitialContext({
      type: 'QUESTION_REPORT',
      ...context,
      currentRoute: 'exam_results',
    });
    navigateTo('community');
  };

  const handleNavigateToQuestion = async (examId: string, paperId: string, _questionNumber?: number) => {
    const activeUid = isAuthenticated ? profile.uid : 'guest';
    let paper = ExamService.getPaperById(paperId, activeUid);
    if (!paper) {
      paper = (await ExamService.getPaperByIdAsync(paperId, activeUid)) || undefined;
    }
    if (paper) {
      setActiveExamPaper(paper);
      setActiveExamSession(null);
      navigateTo('exam_player');
    } else {
      setSelectedExamId(examId);
      navigateTo('explore_exam');
    }
  };

  const handleNavigateToPaper = async (paperId: string) => {
    const activeUid = isAuthenticated ? profile.uid : 'guest';
    let paper = ExamService.getPaperById(paperId, activeUid);
    if (!paper) {
      paper = (await ExamService.getPaperByIdAsync(paperId, activeUid)) || undefined;
    }
    if (paper) {
      setActiveExamPaper(paper);
      setActiveExamSession(null);
      navigateTo('exam_player');
    } else {
      navigateTo('explore');
    }
  };

  const handleStaffNavigateToPaper = useCallback((paperId: string | null) => {
    setStaffInitialPaperId(paperId);
    if (typeof window !== 'undefined') {
      if (paperId) {
        if (!window.location.hash.includes(paperId)) {
          window.location.hash = `staff#paper-testing#${paperId}`;
        }
      } else {
        window.location.hash = 'staff#paper-testing';
      }
    }
    setCurrentRoute((prev) => {
      if (prev === 'staff') return prev;
      setNavigationStack((stack) => (stack[stack.length - 1] === 'staff' ? stack : [...stack, 'staff']));
      return 'staff';
    });
  }, []);

  const handleStaffNavigateToQuestion = useCallback((_examId: string, paperId: string, _questionNumber?: number) => {
    handleStaffNavigateToPaper(paperId);
  }, [handleStaffNavigateToPaper]);

  const navigateBack = () => {
    let target: AppRoute = 'home';
    let nextStack: AppRoute[] = ['home'];

    if (navigationStack.length > 1) {
      nextStack = navigationStack.slice(0, navigationStack.length - 1);
      // Never pop back into transient processing loader
      while (nextStack.length > 1 && nextStack[nextStack.length - 1] === 'processing') {
        nextStack = nextStack.slice(0, nextStack.length - 1);
      }
      target = nextStack[nextStack.length - 1] || 'home';
    }

    setNavigationStack(nextStack);
    setCurrentRoute(target);

    const validHashRoutes: AppRoute[] = [
      'home',
      'explore',
      'community',
      'staff',
      'super_admin',
      'marketplace',
      'classroom',
      'analytics',
      'profile',
      'settings',
      'gate_da_prep',
    ];
    if (validHashRoutes.includes(target)) {
      window.location.hash = target;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Handlers for Creation Sources ---

  const handleSelectSource = (type: InputSourceType, payload?: any) => {
    if (type === 'Topic') {
      setIsTopicModalOpen(true);
    } else if (type === 'WebUrl') {
      setIsUrlModalOpen(true);
    } else if (type === 'YouTube') {
      setIsYouTubeModalOpen(true);
    } else if (type === 'Json') {
      setIsJsonModalOpen(true);
    } else if (type === 'Camera') {
      setIsCameraModalOpen(true);
    } else if (type === 'Audio') {
      setIsVoiceModalOpen(true);
    } else if (type === 'Manual') {
      setEditorInitialData({
        title: 'Manual Mock Test',
        category: 'Custom',
        questions: [
          {
            id: 'q-1',
            questionText: '',
            options: ['', '', '', ''],
            correctAnswerIndex: 0,
            topic: 'General',
            explanation: '',
          },
        ],
        existingTest: null,
      });
      navigateTo('editor');
    } else if (type === 'PDF') {
      if (payload?.file) {
        startProcessingPdf(payload.file, payload.name);
      } else if (payload?.base64) {
        startProcessingFile(payload.base64, 'application/pdf', payload.name);
      }
    } else if (type === 'Image') {
      if (payload?.base64) {
        startProcessingFile(payload.base64, payload.file?.type || 'image/jpeg', payload.name);
      }
    } else if (type === 'Docx') {
      if (payload?.file) {
        startProcessingDocx(payload.file, payload.name);
      }
    }
  };

  const startProcessingPdf = async (file: File, fileName: string) => {
    setProcessingStatus(`Analyzing, extracting layout and questions from ${fileName}...`);
    setProcessingError(null);
    navigateTo('processing');

    try {
      const res = await (await getIngestionService()).ingest('PDF', {
        file,
        fileName,
        byteSize: file.size,
        userId: profile?.uid,
      });

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle || fileName.replace(/\.[^/.]+$/, '') || 'Extracted Test',
        category: 'PDF Study',
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to extract questions from PDF.';
      setProcessingError(msg);
    }
  };

  const startProcessingPairedExam = async (data: {
    questionPaperFile?: File;
    answerKeyFile?: File;
    continueWithoutAnswerKey: boolean;
    exam: string;
    year: number;
    paperCode: string;
  }) => {
    setIsSourcePairingModalOpen(false);
    setProcessingStatus('Analyzing, extracting layout and deterministically matching sources...');
    setProcessingError(null);
    navigateTo('processing');

    try {
      const { report, ingestionResult } = await (await getIngestionService()).ingestPairedSources(
        {
          questionPaper: data.questionPaperFile
            ? {
                file: data.questionPaperFile,
                fileName: data.questionPaperFile.name,
              }
            : undefined,
          answerKey: data.continueWithoutAnswerKey
            ? undefined
            : data.answerKeyFile
            ? {
                file: data.answerKeyFile,
                fileName: data.answerKeyFile.name,
              }
            : undefined,
        },
        {
          examHint: data.exam,
          yearHint: data.year,
          paperCodeHint: data.paperCode,
          userId: profile?.uid,
          onProgress: (p) => setProcessingStatus(`${p.message} (${p.percent}%)`),
        }
      );

      setPairingReport(report);

      if (report.warnings && report.warnings.length > 0) {
        showToast(report.warnings[0], 'info');
      }

      // If review required or answer key was omitted, open forensic review screen
      if (report.reviewRequiredCount > 0 || data.continueWithoutAnswerKey || !data.answerKeyFile) {
        navigateTo('source_review');
      } else {
        setEditorInitialData({
          title: report.questionPaperSummary?.fileName.replace(/\.[^/.]+$/, '') || 'Extracted Paired Exam',
          category: 'Competitive Exam',
          questions: ingestionResult.legacyQuestions,
          existingTest: null,
        });
        navigateTo('editor');
      }
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to process paired sources.';
      setProcessingError(msg);
    }
  };

  const handleLaunchMockFromReport = (report: PairingIngestionReport) => {
    const paper = generateMockPaperFromQuestions(
      report.canonicalQuestions,
      report.questionPaperSummary?.detectedIdentity || {
        exam: 'Custom',
        confidence: 0.8,
      },
      {
        paperTitle: report.questionPaperSummary?.fileName.replace(/\.[^/.]+$/, '') || 'Custom Practice Mock',
      }
    );
    setActiveExamPaper(paper);
    setActiveExamSession(null);
    setIsSourcePairingModalOpen(false);
    navigateTo('exam_player');
  };

  const startProcessingFile = async (base64: string, mimeType: string, fileName: string) => {
    const isPdf = mimeType.includes('pdf') || fileName.toLowerCase().endsWith('.pdf');
    setProcessingStatus(`Analyzing and extracting questions from ${fileName}...`);
    setProcessingError(null);
    navigateTo('processing');

    try {
      const res = await (await getIngestionService()).ingest(isPdf ? 'PDF' : 'Image', {
        base64Data: base64,
        mimeType,
        fileName,
        userId: profile?.uid,
      });

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle || fileName.replace(/\.[^/.]+$/, '') || 'Extracted Test',
        category: isPdf ? 'PDF Study' : 'Document',
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to extract questions from file.';
      setProcessingError(msg);
    }
  };

  const startProcessingDocx = async (file: File, fileName: string) => {
    setProcessingStatus(`Parsing Word/PPT document: ${fileName}...`);
    setProcessingError(null);
    navigateTo('processing');

    try {
      const buffer = await file.arrayBuffer();
      const res = await (await getIngestionService()).ingest('Docx', {
        arrayBuffer: buffer,
        fileName,
        fileType: file.type,
      });

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle || fileName.replace(/\.[^/.]+$/, '') || 'Document Mock Exam',
        category: 'Document Study',
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to extract questions from document.';
      setProcessingError(msg);
    }
  };

  const handleTopicSubmit = async (topic: string, difficulty: string, count: number) => {
    setProcessingStatus(`Generating ${count} ${difficulty} questions on "${topic}"...`);
    setProcessingError(null);
    navigateTo('processing');

    try {
      const res = await (await getIngestionService()).ingest(
        'Topic',
        { topic, difficulty, count },
        { requestedCount: count, difficulty: difficulty as any }
      );

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle,
        category: topic,
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to generate questions from topic.';
      setProcessingError(msg);
    }
  };

  const handleUrlSubmit = async (url: string) => {
    setProcessingStatus(`Fetching and extracting content from ${url}...`);
    setProcessingError(null);
    navigateTo('processing');

    try {
      const res = await (await getIngestionService()).ingest('WebUrl', { url });

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle,
        category: 'Web Research',
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to process webpage URL.';
      setProcessingError(msg);
    }
  };

  const handleYouTubeSubmit = async (url: string) => {
    setProcessingStatus('Fetching verified YouTube video transcript & generating questions...');
    setProcessingError(null);
    navigateTo('processing');

    try {
      const res = await (await getIngestionService()).ingest('YouTube', { url });

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle,
        category: 'Video Lecture',
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to process YouTube link.';
      setProcessingError(msg);
    }
  };

  const handleCameraCapture = async (
    payload: { pages: Array<{ base64Data: string; pageNumber: number }> } | string
  ) => {
    const pageCount = typeof payload === 'object' && payload.pages ? payload.pages.length : 1;
    setProcessingStatus(
      `Scanning ${pageCount} document ${pageCount === 1 ? 'page' : 'pages'} with AI Vision...`
    );
    setProcessingError(null);
    navigateTo('processing');

    try {
      const cameraInput = typeof payload === 'string' ? { base64Data: payload } : payload;
      const res = await (await getIngestionService()).ingest('Camera', cameraInput);

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle,
        category: 'Physical Exam',
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to scan image.';
      setProcessingError(msg);
    }
  };

  const handleVoiceSubmit = async (
    payload: string | { liveVoice?: any; audioFile?: any }
  ) => {
    const isAudioFile = typeof payload === 'object' && payload.audioFile;
    setProcessingStatus(
      isAudioFile
        ? 'Transcribing audio recording and structuring semantic chunks...'
        : 'Transforming confirmed voice dictation into structured questions...'
    );
    setProcessingError(null);
    navigateTo('processing');

    try {
      const audioInput = typeof payload === 'string' ? { transcript: payload } : payload;
      const res = await (await getIngestionService()).ingest('Audio', audioInput);

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle,
        category: 'Audio Notes',
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Failed to generate questions from voice.';
      setProcessingError(msg);
    }
  };

  const handleJsonSubmit = async (jsonText: string) => {
    try {
      const res = await (await getIngestionService()).ingest('Json', { jsonText });

      if (res.warnings && res.warnings.length > 0) {
        showToast(res.warnings[0], 'info');
      }

      setEditorInitialData({
        title: res.sourceTitle,
        category: 'Imported',
        questions: res.legacyQuestions,
        existingTest: null,
      });
      navigateTo('editor');
    } catch (err: any) {
      const msg = isIngestionError(err) ? err.userMessage : err.message || 'Invalid JSON structure provided.';
      showToast(msg, 'error');
    }
  };

  // --- Handlers for Test Execution & Results ---

  const handleStartTest = (test: TestHistory) => {
    setActiveAssignmentId(undefined);
    setActiveTest(test);
    navigateTo('test_player');
  };

  const handleSaveFromEditor = (test: TestHistory, andStart = false) => {
    storage.saveTest(test);
    setTests(storage.getTests());
    showToast(`Test "${test.title}" saved to library.`);
    if (andStart) {
      handleStartTest(test);
    } else {
      navigateTo('home');
    }
  };

  const handleFinishExam = (session: TestSessionState) => {
    setActiveSession(session);

    // Calculate score
    let correct = 0;
    let wrong = 0;
    session.questions.forEach((q, i) => {
      const ans = session.userAnswers[i];
      if (ans !== undefined) {
        if (ans === q.correctAnswerIndex) correct++;
        else wrong++;
      }
    });

    // Record score in storage
    storage.updateTestScore(
      session.testId,
      correct,
      session.questions.length,
      wrong,
      session.elapsedSeconds,
      session.userAnswers
    );
    setTests(storage.getTests());
    setStreak(storage.getStreak());

    // If this was an assignment, submit score to classroom
    if (session.assignmentId) {
      ClassroomService.submitAssignment(
        session.assignmentId,
        profile.uid,
        correct,
        session.questions.length,
        profile.fullName
      ).catch(() => {});
      setAssignments(storage.getAssignments());
      showToast(`Assignment completed! Scored ${correct}/${session.questions.length}`);
    }

    navigateTo('results');
  };

  const handleToggleTask = (taskId: string) => {
    const updated = storage.toggleTask(taskId);
    setDailyTasks([...updated]);
  };

  const handleRoleChange = (newRole: UserRole) => {
    storage.setRole(newRole);
    setProfile(storage.getProfile());
    showToast(`Switched active mode to ${newRole}.`, 'info');
  };

  const handleToggleTheme = () => {
    const newTheme: 'dark' | 'light' = settings.theme === 'dark' ? 'light' : 'dark';
    const updated: typeof settings = { ...settings, theme: newTheme };
    storage.saveSettings(updated);
    setSettings(updated);
  };

  const handleResetDemoData = () => {
    storage.resetAppData();
    setTests(storage.getTests());
    setProfile(storage.getProfile());
    setStreak(storage.getStreak());
    setDailyTasks(storage.getDailyTasks());
    setDailyInsight(storage.getDailyInsight());
    setClasses(storage.getClasses());
    setAssignments(storage.getAssignments());
    setMarketplaceExams(storage.getMarketplaceExams());
    setSettings(storage.getSettings());
    navigateTo('home');
    showToast('Mock tests and study data reset successfully.');
  };

  const handleAuthSuccess = (authUser: UserProfile) => {
    storage.saveProfile(authUser);
    storage.setActiveUserId(authUser.uid);
    setProfile(authUser);
    setIsAuthenticated(true);
    staffService.getStaffAuthStatus(authUser.uid).then((res) => {
      setIsStaff(res.isStaff);
      setIsSuperAdmin(Boolean(res.isStaff && res.role === 'SUPER_ADMIN'));
      TopicClassificationStore.setActiveStaffUser(res.isStaff ? authUser.uid : null);
    });
    setTests(storage.getTests());
    setStreak(storage.getStreak());
    setDailyTasks(storage.getDailyTasks());
    setDailyInsight(storage.getDailyInsight());
    setClasses(storage.getClasses());
    setAssignments(storage.getAssignments());
    setMarketplaceExams(storage.getMarketplaceExams());
    setSettings(storage.getSettings());
    setCurrentRoute('home');
    showToast(`Welcome, ${authUser.fullName || 'Scholar'}!`);
  };

  const handleSignOut = async () => {
    TopicPracticeCloudSync.abortActiveFlushes();
    TopicClassificationStore.clearSensitiveSessionState(profile.uid);
    clearDynamicPracticePapers();
    TopicPracticeService.clearIndexCache();
    try {
      await supabaseService.signOut();
    } catch (err) {
      console.warn('Sign out warning:', err);
    }
    setIsAuthenticated(false);
    setIsStaff(false);
    setIsSuperAdmin(false);
    staffService.clearAuthCache();
    setCurrentRoute('home');
    showToast('Signed out successfully.', 'info');
  };

  // Auth Loading Screen
  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface dark:bg-darkSurface text-surface-text dark:text-darkSurface-text">
        <div className="relative flex items-center justify-center mb-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-primary to-brand-variant flex items-center justify-center text-white shadow-xl shadow-brand-primary/25 animate-pulse">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
        </div>
        <div className="flex items-center gap-2.5 text-surface-muted dark:text-darkSurface-muted font-medium text-sm">
          <div className="w-4 h-4 border-2 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
          <span>Initializing MOCK.AI...</span>
        </div>
      </div>
    );
  }

  // ── 1. Password Recovery Screen (Priority: User clicked reset password link in email) ──
  if (isPasswordRecoveryMode) {
    return (
      <ForgotPasswordScreen
        forcedMode="update"
        onBackToLogin={() => {
          setIsPasswordRecoveryMode(false);
          setIsAuthenticated(false);
          if (typeof window !== 'undefined') {
            window.location.hash = '';
            window.history.replaceState(null, '', window.location.pathname);
          }
        }}
        onPasswordResetSuccess={async () => {
          setIsPasswordRecoveryMode(false);
          if (typeof window !== 'undefined') {
            window.location.hash = '';
            window.history.replaceState(null, '', window.location.pathname);
          }
          // Re-check if we have an active session after password update
          try {
            const { user, isAuthenticated: authed } = await supabaseService.getInitialSession();
            if (authed && user) {
              setProfile(user);
              setIsAuthenticated(true);
            } else {
              setIsAuthenticated(false);
            }
          } catch {
            setIsAuthenticated(false);
          }
        }}
      />
    );
  }

  // ── 2. Authentication Gate Screen ──────────────────────────────────
  if (!isAuthenticated) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  // Determine if top navbar should be visible (hidden during active test for zero distraction)
  const isTakingExam = currentRoute === 'test_player' || currentRoute === 'exam_player';

  return (
    <AdProvider currentRoute={currentRoute} user={profile}>
      <div className="min-h-screen flex flex-col bg-surface dark:bg-darkSurface text-surface-text dark:text-darkSurface-text transition-colors selection:bg-brand-primary selection:text-white">
        {/* ── Top Responsive Navbar ──────────────────────────────────────── */}
      {!isTakingExam && (
        <Navbar
          currentRoute={currentRoute}
          onNavigate={handleNavClick}
          streakCount={streak.currentStreak}
          userRole={profile.role}
          onRoleChange={handleRoleChange}
          isDark={settings.theme === 'dark'}
          onToggleTheme={handleToggleTheme}
          onOpenCreateModal={() => setIsSourceModalOpen(true)}
          userName={profile.fullName}
          onSignOut={handleSignOut}
          isStaff={isStaff}
          isSuperAdmin={isSuperAdmin}
          user={isAuthenticated ? profile : null}
          onNavigateToCommunityPost={(postId) => {
            setCommunityInitialContext({ postId });
            navigateTo('community');
          }}
        />
      )}

      {/* ── Main Screen Viewport ───────────────────────────────────────── */}
      <main className="flex-1">
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-surface-muted dark:text-darkSurface-muted">Loading module...</div>}>
        {currentRoute === 'home' && (
          <HomeScreen
            tests={tests}
            profile={profile}
            streakCount={streak.currentStreak}
            dailyTasks={dailyTasks}
            dailyInsight={dailyInsight}
            activeSessions={userActiveSessions}
            onResumeSession={handleResumeExamSession}
            onDiscardSession={handleDiscardExamSession}
            onToggleTask={handleToggleTask}
            onOpenCreateModal={() => setIsSourceModalOpen(true)}
            onStartTest={(test) => handleStartTest(test)}
            onEditTest={(test) => {
              setEditorInitialData({
                id: test.id,
                title: test.title,
                category: test.category,
                questions: test.questions,
                existingTest: test,
              });
              navigateTo('editor');
            }}
            onDeleteTest={(id) => {
              storage.deleteTest(id);
              setTests(storage.getTests());
              showToast('Test deleted from library.', 'info');
            }}
            onTopicPractice={(examId) => {
              const targetExam = examId || (settings.examFocus === 'ssc-chsl' ? 'ssc-chsl' : 'gate');
              setTopicPracticeInitialState({ examId: targetExam });
              navigateTo('topic_practice');
            }}
            onGateDaPrep={() => navigateTo('gate_da_prep')}
            onBrowseExams={() => navigateTo('explore')}
            onSelectExam={(examId) => {
              setSelectedExamId(examId);
              navigateTo('explore_exam');
            }}
            examFocus={settings.examFocus || 'all'}
            onChangeExamFocus={(goal) => {
              const updated = { ...settings, examFocus: goal };
              storage.saveSettings(updated);
              setSettings(updated);
            }}
          />
        )}

        {currentRoute === 'explore' && (
          <ExploreScreen
            onSelectExam={(examId) => {
              setSelectedExamId(examId);
              navigateTo('explore_exam');
            }}
            onTopicPractice={(examId) => {
              setSelectedExamId(examId);
              setTopicPracticeInitialState({ examId });
              navigateTo('topic_practice');
            }}
            examFocus={settings.examFocus || 'all'}
            onOpenGateDaPrep={() => navigateTo('gate_da_prep')}
            onResetFocus={() => {
              const updated = { ...settings, examFocus: 'all' as const };
              storage.saveSettings(updated);
              setSettings(updated);
            }}
          />
        )}

        {currentRoute === 'explore_exam' && (
          <ExamDetailScreen
            examId={selectedExamId}
            userId={isAuthenticated ? profile.uid : 'guest'}
            onBack={() => navigateTo('explore')}
            isStaff={isStaff}
            onStaffTestPaper={handleStaffNavigateToPaper}
            onTopicPractice={(examId) => {
              setSelectedExamId(examId);
              setTopicPracticeInitialState({ examId });
              navigateTo('topic_practice');
            }}
            onStartPaper={(paper, options) => {
              const isAuth = Boolean(
                (paper as any).isPresentationOnly ||
                (paper as any).deliveryMode === 'AUTHORITATIVE'
              );
              if (isAuth && !isAuthoritativeDeliveryEnabled) {
                showToast(
                  'Authoritative Delivery Locked: Production release is not authorized. Candidate player remains locked.',
                  'error'
                );
                return;
              }
              setActiveTimerMode(options?.timerMode || 'standard');
              setActiveExamPaper(paper);
              setActiveExamSession(null);
              navigateTo('exam_player');
            }}
          />
        )}

        {currentRoute === 'topic_practice' && (
          <TopicPracticeScreen
            initialExamId={topicPracticeInitialState?.examId || selectedExamId || 'gate'}
            initialSubjectId={topicPracticeInitialState?.subjectId}
            initialTopicId={topicPracticeInitialState?.topicId}
            userId={profile.uid}
            onBack={() => navigateTo('home')}
            onNavigateToFullLength={(examId) => {
              setSelectedExamId(examId);
              navigateTo('explore_exam');
            }}
            onStartTest={(paper) => {
              setActiveTimerMode('standard');
              setActiveExamPaper(paper);
              setActiveExamSession(null);
              navigateTo('exam_player');
            }}
          />
        )}

        {currentRoute === 'gate_da_prep' && (
          <GateDaPrepContainer
            userId={profile.uid}
            onStartTest={(paper) => {
              setActiveTimerMode('standard');
              setActiveExamPaper(paper);
              setActiveExamSession(null);
              navigateTo('exam_player');
            }}
            onExit={() => navigateTo('home')}
          />
        )}

        {currentRoute === 'exam_player' && activeExamPaper && (
          <CompetitiveExamPlayerScreen
            paper={activeExamPaper}
            initialSession={activeExamSession}
            timerMode={activeTimerMode}
            userId={profile.uid}
            user={profile}
            deliveryApiClient={deliveryApiClient}
            onExit={() => {
              refreshUserActiveSessions();
              const isGateDaPaper =
                activeExamPaper.examId === 'gate-da' ||
                activeExamPaper.id.startsWith('mock_gate_da_') ||
                activeExamPaper.id.startsWith('practice_gate_da_') ||
                /^gate-\d{4}-da/i.test(activeExamPaper.id);
              if (isGateDaPaper) {
                navigateTo('gate_da_prep');
              } else if (activeExamPaper.isTopicPractice) {
                navigateTo('topic_practice');
              } else {
                navigateTo('home');
              }
            }}
            onSubmit={(completedSession) => {
              setActiveExamSession(completedSession);
              refreshUserActiveSessions();
              if (
                activeExamPaper.examId === 'gate-da' ||
                activeExamPaper.id.startsWith('mock_gate_da_') ||
                activeExamPaper.id.startsWith('practice_gate_da_')
              ) {
                GateDaPracticeBridge.processCompletedSession(completedSession, activeExamPaper);
              }
              navigateTo('exam_results');
            }}
          />
        )}

        {currentRoute === 'exam_results' && activeExamSession && activeExamPaper && (
          <CompetitiveExamResultsScreen
            session={activeExamSession}
            paper={activeExamPaper}
            onRetake={() => {
              setActiveExamSession(null);
              navigateTo('exam_player');
            }}
            onExplore={() => {
              refreshUserActiveSessions();
              const isGateDaPaper =
                activeExamPaper.examId === 'gate-da' ||
                activeExamPaper.id.startsWith('mock_gate_da_') ||
                activeExamPaper.id.startsWith('practice_gate_da_');
              if (isGateDaPaper) {
                navigateTo('gate_da_prep');
              } else if (activeExamPaper.isTopicPractice) {
                navigateTo('topic_practice');
              } else {
                navigateTo('explore');
              }
            }}
            onPracticeTopic={(topicId: string, topicName?: string) => {
              setTopicPracticeInitialState({
                examId: activeExamPaper.examId,
                topicId,
              });
              navigateTo('topic_practice');
            }}
            onReportQuestion={handleReportQuestion}
            onAttachAnswerKey={async (akInput) => {
              const res = await UniversalMockService.attachLateAnswerKey(activeExamPaper.id, akInput);
              setActiveExamPaper(res.paper);
              const recalculated = ExamService.calculateExamResult(activeExamSession, res.paper);
              activeExamSession.result = recalculated;
              setActiveExamSession({ ...activeExamSession });
            }}
          />
        )}

        {((currentRoute === 'exam_player' && !activeExamPaper) ||
          (currentRoute === 'exam_results' && (!activeExamSession || !activeExamPaper)) ||
          (currentRoute === 'test_player' && !activeTest) ||
          (currentRoute === 'results' && !activeSession) ||
          (currentRoute === 'review' && !activeSession) ||
          (currentRoute === 'source_review' && !pairingReport)) && (
          <div className="max-w-lg mx-auto my-12 p-6 sm:p-8 rounded-2xl bg-white dark:bg-darkSurface border border-surface-border dark:border-darkSurface-border shadow-card text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Session Expired or Unavailable</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This page lost its in-memory session after a reload or direct navigation. Return to Home or Explore to start or resume a test.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold hover:bg-brand-primary/90 transition-colors"
              >
                Go Home
              </button>
              <button
                type="button"
                onClick={() => navigateTo('explore')}
                className="px-4 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Explore Exams
              </button>
            </div>
          </div>
        )}

        {currentRoute === 'processing' && (
          <ProcessingScreen
            statusMessage={processingStatus}
            error={processingError}
            onCancel={navigateBack}
          />
        )}

        {currentRoute === 'source_review' && pairingReport && (
          <SourceReviewScreen
            report={pairingReport}
            onBack={() => navigateTo('home')}
            onTakeMockTest={() => handleLaunchMockFromReport(pairingReport)}
            onConfirmImport={() => {
              setEditorInitialData({
                title: pairingReport.questionPaperSummary?.fileName.replace(/\.[^/.]+$/, '') || 'Extracted Paired Exam',
                category: 'Competitive Exam',
                questions: pairingReport.canonicalQuestions.map((q) => toLegacyQuestion(q)),
                existingTest: null,
              });
              navigateTo('editor');
            }}
          />
        )}

        {currentRoute === 'editor' && (
          <EditorScreen
            initialTestId={editorInitialData.id}
            initialTitle={editorInitialData.title}
            initialCategory={editorInitialData.category}
            initialQuestions={editorInitialData.questions}
            existingTest={editorInitialData.existingTest}
            onBack={navigateBack}
            onSave={handleSaveFromEditor}
            onAiFixAll={(qs) => aiService.fixQuestions(qs)}
          />
        )}

        {currentRoute === 'test_player' && activeTest && (
          <TestPlayerScreen
            testId={activeTest.id}
            assignmentId={activeAssignmentId}
            title={activeTest.title}
            category={activeTest.category}
            questions={activeTest.questions}
            timerDurationSeconds={Math.max(activeTest.questions.length * (settings.timerSeconds || 60), 300)}
            onExit={navigateBack}
            onSubmit={handleFinishExam}
          />
        )}

        {currentRoute === 'results' && activeSession && (
          <ResultsScreen
            session={activeSession}
            onReview={() => navigateTo('review')}
            onRetake={() => {
              if (activeTest) handleStartTest(activeTest);
            }}
            onHome={() => navigateTo('home')}
          />
        )}

        {currentRoute === 'review' && activeSession && (
          <ReviewScreen session={activeSession} onBack={navigateBack} />
        )}

        {currentRoute === 'analytics' && (
          <AnalyticsScreen
            tests={tests}
            streakCount={streak.currentStreak}
            userId={isAuthenticated ? profile.uid : 'guest'}
            onPracticeTopic={(topic) => {
              const norm = topic.toLowerCase().replace(/[^a-z0-9]/g, '');
              for (const tax of getAllRegisteredTaxonomies()) {
                for (const subj of tax.subjects) {
                  const matchedTopic = subj.topics.find(
                    (t) =>
                      t.id.toLowerCase().replace(/[^a-z0-9]/g, '') === norm ||
                      t.name.toLowerCase().replace(/[^a-z0-9]/g, '') === norm
                  );
                  if (matchedTopic) {
                    setSelectedExamId(tax.examId);
                    setTopicPracticeInitialState({
                      examId: tax.examId,
                      subjectId: subj.id,
                      topicId: matchedTopic.id,
                    });
                    navigateTo('topic_practice');
                    return;
                  }
                  if (
                    subj.id.toLowerCase().replace(/[^a-z0-9]/g, '') === norm ||
                    subj.name.toLowerCase().replace(/[^a-z0-9]/g, '') === norm
                  ) {
                    setSelectedExamId(tax.examId);
                    setTopicPracticeInitialState({
                      examId: tax.examId,
                      subjectId: subj.id,
                    });
                    navigateTo('topic_practice');
                    return;
                  }
                }
              }
              handleTopicSubmit(topic, 'MEDIUM', 5);
            }}
            onNavigateExplore={() => navigateTo('explore')}
            onReviewTest={async (testId, isCompetitive, paperId) => {
              if (isCompetitive && paperId) {
                const activeUid = isAuthenticated ? profile.uid : 'guest';
                let paper = ExamService.getPaperById(paperId, activeUid);
                if (!paper) {
                  paper = (await ExamService.getPaperByIdAsync(paperId, activeUid)) || undefined;
                }
                const session =
                  ExamSessionService.getLocalSessions(activeUid).find(
                    (s) => s.sessionId === testId
                  ) ||
                  ExamService.getAttemptHistory(paperId, activeUid).find(
                    (s) => s.sessionId === testId
                  );
                if (paper && session) {
                  setActiveExamPaper(paper);
                  setActiveExamSession(session);
                  navigateTo('exam_results');
                  return;
                }
              }
              const target = tests.find((t) => t.id === testId);
              if (target) {
                setActiveTest(target);
                setActiveSession({
                  testId: target.id,
                  title: target.title,
                  category: target.category,
                  questions: target.questions,
                  currentIndex: 0,
                  userAnswers: target.userAnswers || {},
                  bookmarkedIndices: [],
                  isSubmitted: true,
                  timeRemainingSeconds: 0,
                  elapsedSeconds: target.lastTimeSpentSeconds || 0,
                  timerDurationSeconds: Math.max(target.questions.length * (settings.timerSeconds || 60), 300),
                });
                navigateTo('results');
              }
            }}
          />
        )}

        {currentRoute === 'community' && (
          <CommunityScreen
            user={isAuthenticated ? profile : null}
            initialContext={communityInitialContext}
            onNavigate={navigateTo}
            onNavigateToQuestion={handleNavigateToQuestion}
            onNavigateToPaper={handleNavigateToPaper}
          />
        )}

        {currentRoute === 'staff' && (
          <StaffDashboardScreen
            user={isAuthenticated ? profile : null}
            initialPaperId={staffInitialPaperId || undefined}
            onNavigate={navigateTo}
            onNavigateToQuestion={handleStaffNavigateToQuestion}
            onNavigateToPaper={handleStaffNavigateToPaper}
          />
        )}

        {currentRoute === 'super_admin' && (
          <SuperAdminDashboardScreen
            user={isAuthenticated ? profile : null}
            onNavigate={navigateTo}
            onOpenPaperInTestingCentre={handleStaffNavigateToPaper}
          />
        )}

        {currentRoute === 'classroom' && (
          <ClassroomScreen
            profile={profile}
            classes={classes}
            assignments={assignments}
            tests={tests}
            onCreateClass={async (name) => {
              await ClassroomService.createClass(name, profile.uid, profile.fullName);
              await refreshClassrooms();
              showToast(`Class "${name}" created successfully.`);
            }}
            onJoinClass={async (code) => {
              const res = await ClassroomService.joinClass(code, profile.uid, profile.fullName);
              showToast(res.message, res.success ? 'success' : 'error');
              await refreshClassrooms();
              return res;
            }}
            onCreateAssignment={async (classId, testId, dueDate) => {
              const targetTest = tests.find((t) => t.id === testId);
              if (targetTest) {
                await ClassroomService.createAssignment(
                  classId,
                  targetTest.title,
                  targetTest.questions,
                  dueDate,
                  profile.uid,
                  profile.fullName
                );
                await refreshClassrooms();
                showToast(`Exam assigned to class successfully!`);
              }
            }}
            onTakeAssignment={(asg) => {
              const mockTest: TestHistory = {
                id: asg.assignmentId,
                title: asg.testTitle,
                category: asg.className,
                questions: asg.questions,
                createdAt: asg.assignedAt,
                lastTakenAt: null,
                bestScore: null,
                bestScorePercent: null,
                bestTotal: asg.questions.length,
              };
              setActiveAssignmentId(asg.assignmentId);
              setActiveTest(mockTest);
              navigateTo('test_player');
            }}
            onDeleteClass={async (classId) => {
              await ClassroomService.deleteClass(classId);
              await refreshClassrooms();
              showToast('Classroom and its assignments removed.');
            }}
            onLeaveClass={async (classId) => {
              const res = await ClassroomService.leaveClass(classId, profile.uid);
              showToast(res.message, res.success ? 'info' : 'error');
              await refreshClassrooms();
            }}
            onDeleteAssignment={async (assignmentId) => {
              await ClassroomService.deleteAssignment(assignmentId);
              await refreshClassrooms();
              showToast('Assignment removed.');
            }}
          />
        )}

        {currentRoute === 'marketplace' && (
          <MarketplaceScreen
            exams={marketplaceExams}
            myTests={tests}
            profile={profile}
            onPublishExam={(newExam) => {
              storage.publishExam(newExam);
              setMarketplaceExams(storage.getMarketplaceExams());
              showToast(`"${newExam.title}" published to community marketplace!`);
            }}
            onTakeExam={(exam) => {
              const mockTest: TestHistory = {
                id: `copy-${exam.id}`,
                title: exam.title,
                category: exam.subject,
                questions: exam.questions,
                createdAt: Date.now(),
                lastTakenAt: null,
                bestScore: null,
                bestScorePercent: null,
                bestTotal: exam.questions.length,
              };
              storage.saveTest(mockTest);
              setTests(storage.getTests());
              handleStartTest(mockTest);
            }}
          />
        )}

        {currentRoute === 'profile' && (
          <ProfileScreen
            profile={profile}
            tests={tests}
            streakCount={streak.currentStreak}
            onRoleChange={handleRoleChange}
            onNavigateSettings={() => navigateTo('settings')}
            onSignOut={handleSignOut}
          />
        )}

        {currentRoute === 'settings' && (
          <SettingsScreen
            settings={settings}
            onUpdateSettings={(updated) => {
              storage.saveSettings(updated);
              setSettings(updated);
              showToast('Settings saved successfully.');
            }}
            tests={tests}
            onBack={navigateBack}
            onResetData={handleResetDemoData}
          />
        )}
        </Suspense>
      </main>

      {/* ── Adaptive Mobile Bottom Navigation ─────────────────────────── */}
      {!isTakingExam && (
        <BottomNav
          currentRoute={currentRoute}
          onNavigate={handleNavClick}
          isStaff={isStaff}
        />
      )}

      {/* ── Elegant Floating Toast Notification ───────────────────────── */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-darkSurface-elev2 text-white border border-darkSurface-border shadow-2xl animate-in slide-in-from-bottom-5 fade-in duration-200">
          {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-brand-green shrink-0" />}
          {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-brand-red shrink-0" />}
          {toast.type === 'info' && <Info className="w-5 h-5 text-brand-primary shrink-0" />}
          <span className="text-xs sm:text-sm font-semibold pr-2">{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="p-1 rounded-lg text-surface-muted hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── Ingestion & Action Modals ─────────────────────────────────── */}
      <SourceSelectorModal
        isOpen={isSourceModalOpen}
        onClose={() => setIsSourceModalOpen(false)}
        onSelectSource={handleSelectSource}
        onOpenPairingModal={() => setIsSourcePairingModalOpen(true)}
      />

      <SourcePairingModal
        isOpen={isSourcePairingModalOpen}
        onClose={() => setIsSourcePairingModalOpen(false)}
        onSubmit={startProcessingPairedExam}
        report={pairingReport}
        onTakeMockTest={handleLaunchMockFromReport}
        onOpenReview={() => {
          setIsSourcePairingModalOpen(false);
          navigateTo('source_review');
        }}
      />

      <CameraModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCapture={handleCameraCapture}
      />

      <VoiceModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onSubmitText={handleVoiceSubmit}
      />

      <TopicModal
        isOpen={isTopicModalOpen}
        onClose={() => setIsTopicModalOpen(false)}
        onSubmit={handleTopicSubmit}
        onOpenAiSettings={() => navigateTo('settings')}
      />

      <UrlModal
        isOpen={isUrlModalOpen}
        onClose={() => setIsUrlModalOpen(false)}
        onSubmit={handleUrlSubmit}
      />

      <YouTubeModal
        isOpen={isYouTubeModalOpen}
        onClose={() => setIsYouTubeModalOpen(false)}
        onSubmit={handleYouTubeSubmit}
      />

      <JsonModal
        isOpen={isJsonModalOpen}
        onClose={() => setIsJsonModalOpen(false)}
        onSubmit={handleJsonSubmit}
      />
    </div>
    </AdProvider>
  );
};
