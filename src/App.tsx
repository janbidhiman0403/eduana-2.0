import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { getGuestTotalPoints } from './api/guestStore';
import { AdminConsole } from './components/AdminConsole';
import { AppShell } from './components/AppShell';
import { AuthModal } from './components/AuthModal';
import { FlashcardsView } from './components/FlashcardsView';
import { GamesWorkspace } from './components/GamesWorkspace';
import { HomeWorkspace } from './components/HomeWorkspace';
import { LecturesView } from './components/LecturesView';
import { NotesWorkspace } from './components/NotesWorkspace';
import { ProfileModal } from './components/ProfileModal';
import { QuizEngine } from './components/QuizEngine';
import { ReportAnalysisView } from './components/ReportAnalysisView';
import type {
  AppView,
  LearnerProfile,
  LearningBand,
  LevelItem,
  SubjectItem,
  TopicItem,
  User,
} from './types';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<LearnerProfile | null>(null);
  const [totalPoints, setTotalPoints] = useState(0);

  const [learningBands, setLearningBands] = useState<LearningBand[]>([]);
  const [levels, setLevels] = useState<LevelItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [topics, setTopics] = useState<TopicItem[]>([]);

  const [activeBandId, setActiveBandId] = useState('');
  const [pendingLectureId, setPendingLectureId] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);

  const loadTaxonomy = useCallback(async () => {
    const data = await api.get<{
      learningBands: LearningBand[];
      levels: LevelItem[];
      subjects: SubjectItem[];
      topics: TopicItem[];
    }>('/api/learning-bands');
    setLearningBands(data.learningBands);
    setLevels(data.levels);
    setSubjects(data.subjects);
    setTopics(data.topics);
  }, []);

  useEffect(() => {
    Promise.all([
      api.get<{
        user: User | null;
        profile: LearnerProfile | null;
        totalPoints: number;
      }>('/api/me'),
      loadTaxonomy(),
    ])
      .then(([me]) => {
        setUser(me.user);
        setProfile(me.profile);
        setTotalPoints(me.user ? me.totalPoints : getGuestTotalPoints());
        if (me.profile?.learningBandId) {
          setActiveBandId(me.profile.learningBandId);
        }
      })
      .catch(() => {
        setTotalPoints(getGuestTotalPoints());
      })
      .finally(() => setBootstrapped(true));
  }, [loadTaxonomy]);

  async function handleSignOut() {
    await api.post('/api/auth/logout');
    setUser(null);
    setProfile(null);
    setTotalPoints(getGuestTotalPoints());
    setActiveView('home');
  }

  function handleNavigate(view: AppView) {
    if (view === 'admin' && user?.role !== 'admin') {
      setActiveView('home');
      return;
    }
    setActiveView(view);
  }

  function handleOpenLecture(resourceId: string) {
    setPendingLectureId(resourceId);
    setActiveView('lectures');
  }

  return (
    <AppShell
      activeView={activeView}
      onNavigate={handleNavigate}
      user={user}
      totalPoints={totalPoints}
      learningBands={learningBands}
      activeBandId={activeBandId}
      onSelectBand={setActiveBandId}
      onOpenAuth={() => setAuthModalOpen(true)}
      onOpenProfile={() => setProfileModalOpen(true)}
      onSignOut={handleSignOut}
    >
      {!bootstrapped ? (
        <div className="space-y-6">
          <div className="h-32 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          <div className="h-64 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        </div>
      ) : (
        <>
          {activeView === 'home' && (
            <HomeWorkspace
              user={user}
              totalPoints={totalPoints}
              learningBands={learningBands}
              levels={levels}
              subjects={subjects}
              activeBandId={activeBandId}
              onSelectBand={setActiveBandId}
              onNavigate={handleNavigate}
              onOpenLecture={handleOpenLecture}
              onPointsChanged={setTotalPoints}
            />
          )}

          {activeView === 'lectures' && (
            <LecturesView
              learningBands={learningBands}
              subjects={subjects}
              user={user}
              activeBandId={activeBandId}
              initialLectureId={pendingLectureId}
              onClearInitialLecture={() => setPendingLectureId(null)}
              onPointsChanged={setTotalPoints}
            />
          )}

          {activeView === 'flashcards' && (
            <FlashcardsView
              learningBands={learningBands}
              activeBandId={activeBandId}
              user={user}
              onPointsChanged={setTotalPoints}
            />
          )}

          {activeView === 'quizzes' && (
            <QuizEngine
              learningBands={learningBands}
              user={user}
              initialBandId={activeBandId}
              onPointsChanged={setTotalPoints}
            />
          )}

          {activeView === 'games' && (
            <GamesWorkspace
              learningBands={learningBands}
              activeBandId={activeBandId}
              user={user}
              onPointsChanged={setTotalPoints}
            />
          )}

          {activeView === 'reports' && (
            <ReportAnalysisView
              user={user}
              onGoToLectures={() => setActiveView('lectures')}
              onGoToQuizzes={() => setActiveView('quizzes')}
              onGoToGames={() => setActiveView('games')}
            />
          )}

          {activeView === 'notes' && (
            <NotesWorkspace user={user} onPointsChanged={setTotalPoints} />
          )}

          {activeView === 'admin' && user?.role === 'admin' && (
            <AdminConsole
              learningBands={learningBands}
              levels={levels}
              subjects={subjects}
              topics={topics}
              onTaxonomyUpdated={loadTaxonomy}
            />
          )}
        </>
      )}

      <AuthModal
        open={authModalOpen}
        learningBands={learningBands}
        levels={levels}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(payload) => {
          setUser(payload.user);
          setProfile(payload.profile);
          setTotalPoints(payload.totalPoints);
          if (payload.profile?.learningBandId) {
            setActiveBandId(payload.profile.learningBandId);
          }
          if (payload.user.role === 'admin') {
            setActiveView('admin');
          }
        }}
      />

      {user && (
        <ProfileModal
          open={profileModalOpen}
          user={user}
          profile={profile}
          learningBands={learningBands}
          levels={levels}
          onClose={() => setProfileModalOpen(false)}
          onUpdated={(payload) => {
            setUser(payload.user);
            setProfile(payload.profile);
            setTotalPoints(payload.totalPoints);
            if (payload.profile.learningBandId) {
              setActiveBandId(payload.profile.learningBandId);
            }
          }}
        />
      )}
    </AppShell>
  );
}
