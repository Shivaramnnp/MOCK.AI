import React, { useState, useEffect } from 'react';
import { GateDaPreparationStore } from '../../services/gateDa/gateDaPreparationStore';
import { GateDaPrepDashboard } from './GateDaPrepDashboard';
import { GateDaSubjectView } from './GateDaSubjectView';
import { GateDaTopicDetailScreen } from './GateDaTopicDetailScreen';
import { GateDaMistakeNotebook } from './GateDaMistakeNotebook';
import { GateDaRevisionHub } from './GateDaRevisionHub';
import { GateDaAnalyticsView } from './GateDaAnalyticsView';
import { ExamPaper } from '../../types';

export type GateDaSubView =
  | 'overview'
  | 'subject'
  | 'topic'
  | 'mistakes'
  | 'revision'
  | 'analytics';

interface GateDaPrepContainerProps {
  initialSubjectId?: string;
  initialTopicId?: string;
  userId?: string;
  onStartTest: (paper: ExamPaper) => void;
  onExit?: () => void;
}

export const GateDaPrepContainer: React.FC<GateDaPrepContainerProps> = ({
  initialSubjectId,
  initialTopicId,
  userId,
  onStartTest,
  onExit,
}) => {
  const store = GateDaPreparationStore.getInstance();
  const [tick, setTick] = useState(0);

  // Sub-view routing
  const [subView, setSubView] = useState<GateDaSubView>(() => {
    if (initialTopicId) return 'topic';
    if (initialSubjectId) return 'subject';
    return 'overview';
  });

  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(initialSubjectId || null);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(initialTopicId || null);

  // Sync store user and reactive updates
  useEffect(() => {
    store.setUserId(userId);
    const unsubscribe = store.subscribe(() => {
      setTick((t) => t + 1);
    });
    return unsubscribe;
  }, [store, userId]);

  const handleSelectSubject = (subjectId: string) => {
    setActiveSubjectId(subjectId);
    setSubView('subject');
  };

  const handleSelectTopic = (topicId: string) => {
    setActiveTopicId(topicId);
    setSubView('topic');
  };

  const handleBackToOverview = () => {
    setSubView('overview');
  };

  const handleBackToSubject = () => {
    if (activeSubjectId) {
      setSubView('subject');
    } else {
      setSubView('overview');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="gate-da-prep-container">
      {/* Subview Rendering */}
      {subView === 'overview' && (
        <GateDaPrepDashboard
          onSelectSubject={handleSelectSubject}
          onSelectTopic={handleSelectTopic}
          onOpenMistakes={() => setSubView('mistakes')}
          onOpenRevision={() => setSubView('revision')}
          onOpenAnalytics={() => setSubView('analytics')}
          userId={userId}
          refreshTick={tick}
        />
      )}

      {subView === 'subject' && activeSubjectId && (
        <GateDaSubjectView
          subjectId={activeSubjectId}
          onBack={handleBackToOverview}
          onSelectTopic={handleSelectTopic}
          userId={userId}
          refreshTick={tick}
        />
      )}

      {subView === 'topic' && activeTopicId && (
        <GateDaTopicDetailScreen
          topicId={activeTopicId}
          onBack={handleBackToSubject}
          onStartTest={onStartTest}
          userId={userId}
          refreshTick={tick}
        />
      )}

      {subView === 'mistakes' && (
        <GateDaMistakeNotebook
          onBack={handleBackToOverview}
          onOpenTopic={handleSelectTopic}
          userId={userId}
          refreshTick={tick}
        />
      )}

      {subView === 'revision' && (
        <GateDaRevisionHub
          onBack={handleBackToOverview}
          onOpenTopic={handleSelectTopic}
          onOpenMistakes={() => setSubView('mistakes')}
          userId={userId}
          refreshTick={tick}
        />
      )}

      {subView === 'analytics' && (
        <GateDaAnalyticsView onBack={handleBackToOverview} userId={userId} refreshTick={tick} />
      )}
    </div>
  );
};
