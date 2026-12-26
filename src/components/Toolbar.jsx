const TOGGLES = [
  ['reveal', 'reveal'],
  ['xray', 'xray'],
  ['exploded', 'explode'],
  ['pulses', 'pulses'],
  ['labels', 'labels'],
];

export default function Toolbar({
  text,
  style,
  controls,
  onStyleChange,
  onToggle,
  onStartTour,
  onStartQuiz,
  onReset,
}) {
  return (
    <nav className="toolbar" aria-label={text.controlsLabel}>
      <button
        className={`button ${style === 'tissue' ? 'is-selected' : ''}`}
        type="button"
        aria-pressed={style === 'tissue'}
        onClick={() => onStyleChange(style === 'tissue' ? 'atlas' : 'tissue')}
      >
        {style === 'tissue' ? text.styleRealistic : text.styleAtlas}
      </button>
      {TOGGLES.map(([key, label]) => (
        <button
          className={`button ${controls[key] ? 'is-selected' : ''}`}
          key={key}
          type="button"
          aria-pressed={controls[key]}
          onClick={() => onToggle(key)}
        >
          {text[label]}
        </button>
      ))}
      <span className="toolbar-divider" aria-hidden="true" />
      <button
        className={`button ${controls.sound ? 'is-selected' : ''}`}
        type="button"
        aria-pressed={controls.sound}
        onClick={() => onToggle('sound')}
      >
        {text.sound}
      </button>
      <button className="button" type="button" onClick={onStartTour}>{text.tour}</button>
      <button className="button" type="button" onClick={onStartQuiz}>{text.quiz}</button>
      <button className="button button-quiet" type="button" onClick={onReset}>{text.reset}</button>
    </nav>
  );
}
