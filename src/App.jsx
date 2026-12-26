import { useCallback, useEffect, useRef, useState } from 'react';
import BrainCanvas from './components/BrainCanvas.jsx';
import Header from './components/Header.jsx';
import RegionPanel from './components/RegionPanel.jsx';
import StudyGuide from './components/StudyGuide.jsx';
import Toolbar from './components/Toolbar.jsx';
import { QUIZ_QUESTIONS, REGIONS, TEXT } from './data/brain.js';

const INITIAL_CONTROLS = Object.freeze({
  reveal: false,
  xray: false,
  exploded: false,
  pulses: false,
  labels: false,
  sound: false,
});

function useTone(enabled) {
  const contextRef = useRef(null);

  useEffect(() => () => {
    if (contextRef.current && contextRef.current.state !== 'closed') {
      contextRef.current.close();
    }
  }, []);

  return useCallback((frequency = 500, force = false) => {
    if (!enabled && !force) return;
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;

    try {
      contextRef.current ??= new AudioContext();
      const context = contextRef.current;
      if (context.state === 'suspended') context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.linearRampToValueAtTime(0.025, context.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.14);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.16);
    } catch {
      // Sound is optional; unsupported audio must not block anatomy exploration.
    }
  }, [enabled]);
}

export default function App() {
  const [language, setLanguage] = useState('ar');
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [style, setStyle] = useState('tissue');
  const [controls, setControls] = useState(INITIAL_CONTROLS);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [resetVersion, setResetVersion] = useState(0);
  const [tour, setTour] = useState({ active: false, paused: false, index: 0 });
  const [quiz, setQuiz] = useState({ active: false, index: 0, score: 0, answered: false, answeredCorrect: false, finished: false });
  const text = TEXT[language];
  const playTone = useTone(controls.sound);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = text.dir;
    document.title = `${text.title} | Brain Atlas`;
  }, [language, text]);

  useEffect(() => {
    if (!tour.active || tour.paused) return undefined;
    setSelectedId(REGIONS[tour.index].id);
    const timer = window.setTimeout(() => {
      setTour((current) => ({
        ...current,
        index: (current.index + 1) % REGIONS.length,
      }));
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [tour.active, tour.index, tour.paused]);

  const toggleLanguage = () => {
    setLanguage((current) => current === 'ar' ? 'fr' : 'ar');
    playTone(580);
  };

  const selectRegion = useCallback((id) => {
    const region = REGIONS.find((item) => item.id === id);
    if (!region) return;

    if (quiz.active && !quiz.answered && !quiz.finished) {
      const question = QUIZ_QUESTIONS[quiz.index];
      setQuiz((current) => ({
        ...current,
        score: current.score + Number(id === question.regionId),
        answered: true,
        answeredCorrect: id === question.regionId,
      }));
      setSelectedId(question.regionId);
      playTone(id === question.regionId ? 660 : 240);
      return;
    }

    if (quiz.active) return;
    if (region.deep) setControls((current) => ({ ...current, reveal: true }));
    setSelectedId(id);
    setActiveTab('overview');
    playTone(520);
  }, [playTone, quiz]);

  const toggleControl = (key) => {
    if (key === 'sound' && !controls.sound) playTone(500, true);
    setControls((current) => ({ ...current, [key]: !current[key] }));
  };

  const startTour = () => {
    setQuiz((current) => ({ ...current, active: false }));
    setTour({ active: true, paused: false, index: 0 });
  };

  const stepTour = (direction) => {
    setTour((current) => ({
      ...current,
      index: (current.index + direction + REGIONS.length) % REGIONS.length,
    }));
  };

  const startQuiz = () => {
    setTour((current) => ({ ...current, active: false }));
    setSelectedId(null);
    setQuiz({ active: true, index: 0, score: 0, answered: false, answeredCorrect: false, finished: false });
  };

  const advanceQuiz = () => {
    if (quiz.finished) {
      startQuiz();
      return;
    }
    if (quiz.index === QUIZ_QUESTIONS.length - 1) {
      setQuiz((current) => ({ ...current, finished: true }));
      return;
    }
    setQuiz((current) => ({
      ...current,
      index: current.index + 1,
      answered: false,
      answeredCorrect: false,
    }));
    setSelectedId(null);
  };

  const reset = () => {
    setControls(INITIAL_CONTROLS);
    setSelectedId(null);
    setHoveredId(null);
    setTour({ active: false, index: 0 });
    setQuiz({ active: false, index: 0, score: 0, answered: false, answeredCorrect: false, finished: false });
    setResetVersion((current) => current + 1);
  };

  const currentQuestion = QUIZ_QUESTIONS[quiz.index];
  const quizAnswerName = quiz.answered
    ? REGIONS.find((region) => region.id === currentQuestion.regionId)?.[language].name
    : '';

  return (
    <div className="app-shell">
      <Header text={text} language={language} onToggleLanguage={toggleLanguage} />
      <Toolbar
        text={text}
        style={style}
        controls={controls}
        onStyleChange={setStyle}
        onToggle={toggleControl}
        onStartTour={startTour}
        onStartQuiz={startQuiz}
        onReset={reset}
      />

      <main className="workspace">
        <div className="viewer-column">
          <BrainCanvas
            language={language}
            selectedId={selectedId}
            hoveredId={hoveredId}
            controls={controls}
            style={style}
            resetVersion={resetVersion}
            onSelect={selectRegion}
            onHover={setHoveredId}
            loading={loading}
            progress={progress}
            error={error}
            setLoading={(isLoading, value) => {
              setLoading(isLoading);
              if (value !== undefined) setProgress(value);
            }}
            setError={setError}
          />

          <nav className="region-nav" aria-label={text.regionHint}>
            {REGIONS.map((region) => (
              <button
                className={`region-chip ${selectedId === region.id ? 'is-selected' : ''}`}
                key={region.id}
                type="button"
                aria-pressed={selectedId === region.id}
                onClick={() => selectRegion(region.id)}
              >
                <span style={{ '--region-color': region.color }} aria-hidden="true" />
                {region[language].short}
              </button>
            ))}
          </nav>

          {tour.active && (
            <section className="activity-card" aria-live="polite">
              <span>{text.tour} · {tour.index + 1}/{REGIONS.length}</span>
              <strong>{REGIONS[tour.index][language].name}</strong>
              <button type="button" onClick={() => stepTour(-1)}>{text.tourPrevious}</button>
              <button type="button" onClick={() => setTour((current) => ({ ...current, paused: !current.paused }))}>
                {tour.paused ? text.tourResume : text.tourPause}
              </button>
              <button type="button" onClick={() => stepTour(1)}>{text.tourNext}</button>
              <button type="button" onClick={() => setTour((current) => ({ ...current, active: false }))}>
                {text.close}
              </button>
            </section>
          )}

          {quiz.active && (
            <section className="activity-card quiz-card" aria-live="polite">
              {quiz.finished ? (
                <>
                  <span>{text.quizTitle} · {text.quizScore}</span>
                  <strong>{quiz.score} / {QUIZ_QUESTIONS.length}</strong>
                  <button type="button" onClick={advanceQuiz}>{text.quizRestart}</button>
                </>
              ) : (
                <>
                  <span>{text.quizTitle} · {quiz.index + 1}/{QUIZ_QUESTIONS.length}</span>
                  <strong>{currentQuestion[language]}</strong>
                  {quiz.answered ? (
                    <p className={quiz.answeredCorrect ? 'quiz-feedback correct' : 'quiz-feedback'}>
                      {quiz.answeredCorrect ? text.quizCorrect : text.quizWrong}: {quizAnswerName}
                    </p>
                  ) : (
                    <p className="quiz-feedback">{text.regionHint}</p>
                  )}
                  {quiz.answered && (
                    <button type="button" onClick={advanceQuiz}>
                      {quiz.index === QUIZ_QUESTIONS.length - 1 ? text.quizFinish : text.quizNext}
                    </button>
                  )}
                </>
              )}
            </section>
          )}
        </div>

        <RegionPanel
          text={text}
          language={language}
          selectedId={selectedId}
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          onSelect={selectRegion}
        />
      </main>

      <StudyGuide text={text} language={language} />
      <footer className="app-footer">
        <span>{text.modelCredit}</span>
        <span>{text.modelLimit}</span>
      </footer>
    </div>
  );
}
