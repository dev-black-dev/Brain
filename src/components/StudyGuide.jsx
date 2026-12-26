import { GLOSSARY, LEARNING_OBJECTIVES, REFERENCES } from '../data/brain.js';

export default function StudyGuide({ text, language }) {
  return (
    <details className="study-guide">
      <summary>{text.learning}</summary>
      <div className="study-guide-content">
        <section>
          <h2>{text.objectives}</h2>
          <ol>
            {LEARNING_OBJECTIVES[language].map((objective) => <li key={objective}>{objective}</li>)}
          </ol>
        </section>
        <section>
          <h2>{text.glossary}</h2>
          <dl className="glossary-list">
            {GLOSSARY[language].map(([term, definition]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{definition}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2>{text.references}</h2>
          <ol className="full-reference-list">
            {REFERENCES.map((reference) => (
              <li key={reference.id}>
                <a href={reference.url} target="_blank" rel="noreferrer">
                  {reference.author}. <cite>{reference.title}</cite>. {reference.publisher}.
                </a>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2>{text.provenance}</h2>
          <p>{text.attribution}</p>
          <p>{text.modelLimit}</p>
          <div className="source-links">
            <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noreferrer">
              {text.source}
            </a>
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              {text.license}
            </a>
            <a
              href="https://github.com/organui/brain-3d/blob/e2f8c172716d8f4e8db6080b7d23f38fabe3add8/public/models/ATTRIBUTION.md"
              target="_blank"
              rel="noreferrer"
            >
              {text.archiveSource}
            </a>
          </div>
        </section>
      </div>
    </details>
  );
}
