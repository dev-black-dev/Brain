export default function Header({ text, language, onToggleLanguage }) {
  return (
    <header className="app-header">
      <a className="brand" href="/" aria-label={text.title}>
        <span className="brand-mark" aria-hidden="true">B</span>
        <span>
          <strong>{text.title}</strong>
          <small>{text.subtitle}</small>
        </span>
      </a>
      <button
        className="button button-quiet language-button"
        type="button"
        onClick={onToggleLanguage}
        aria-label={language === 'ar' ? 'Switch to French' : 'Passer en arabe'}
      >
        {text.locale}
      </button>
    </header>
  );
}
