import { useRef } from 'react';
import { TEXT } from '../data/brain.js';
import { useBrainScene } from '../scene/useBrainScene.js';

export default function BrainCanvas({
  language,
  selectedId,
  hoveredId,
  controls,
  style,
  resetVersion,
  onSelect,
  onHover,
  loading,
  progress,
  error,
  setLoading,
  setError,
}) {
  const canvasRef = useRef(null);
  const text = TEXT[language];
  useBrainScene(
    canvasRef,
    { ...controls, language, selectedId, hoveredId, style, resetVersion },
    onSelect,
    onHover,
    setLoading,
    setError,
  );

  return (
    <section className="viewer-card" aria-label={text.title}>
      <div className="viewer-hint">{text.regionHint}</div>
      <div className="brain-canvas" ref={canvasRef} />
      {loading && (
        <div className="loading-overlay" role="status" aria-live="polite">
          <span className="loading-spinner" aria-hidden="true" />
          <strong>{text.loading}</strong>
          <span>{text.loadingDetail}</span>
          <progress max="100" value={progress} />
        </div>
      )}
      {!loading && error && (
        <div className="error-overlay" role="alert">
          <strong>{text.loadingError}</strong>
          <span>{error}</span>
          <a href="https://github.com/organui/brain-3d">
            {text.archiveSource}
          </a>
        </div>
      )}
      <span className="viewer-instruction">
        {language === 'ar' ? 'اسحب للتدوير • عجلة الفأرة للتقريب' : 'Glisser pour tourner • Molette pour zoomer'}
      </span>
    </section>
  );
}
