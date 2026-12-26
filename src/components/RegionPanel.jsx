import { getReference, REGIONS } from '../data/brain.js';

function CitationList({ region, text }) {
  return (
    <section className="citation-section">
      <h3>{text.references}</h3>
      <ol className="citation-list">
        {region.references.map((id) => {
          const reference = getReference(id);
          return (
            <li key={id}>
              <a href={reference.url} target="_blank" rel="noreferrer">
                {reference.author}. <cite>{reference.title}</cite>. {reference.publisher}.
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function RegionPanel({
  text,
  language,
  selectedId,
  activeTab,
  onChangeTab,
  onSelect,
}) {
  const region = REGIONS.find((item) => item.id === selectedId);
  if (!region) {
    return (
      <aside className="region-panel empty-panel">
        <p>{text.noSelection}</p>
        <CitationList region={{ references: ['openstax', 'ninds'] }} text={text} />
      </aside>
    );
  }

  const content = region[language];
  const tabs = [
    ['overview', text.tabOverview],
    ['functions', text.tabFunctions],
    ['notes', text.tabNotes],
  ];

  return (
    <aside className="region-panel" style={{ '--region-color': region.color }}>
      <div className="region-heading">
        <span className="region-dot" aria-hidden="true" />
        <div>
          <p className="region-kicker">{region.depth === 'deep' ? text.depthDeep : region.depth === 'cortex' ? text.depthCortex : text.depthPosterior}</p>
          <h2>{content.name}</h2>
          <p className="latin-name">{region.latin}</p>
        </div>
      </div>

      <div className="tab-list" role="tablist" aria-label={text.references}>
        {tabs.map(([id, label]) => (
          <button
            aria-selected={activeTab === id}
            className={`tab-button ${activeTab === id ? 'is-active' : ''}`}
            aria-controls="region-tab-content"
            id={`tab-${id}`}
            key={id}
            role="tab"
            type="button"
            onClick={() => onChangeTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="tab-content" id="region-tab-content" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        {activeTab === 'overview' && (
          <>
            <h3>{text.position}</h3>
            <p>{content.position}</p>
            <h3>{text.tabOverview}</h3>
            <p>{content.overview}</p>
          </>
        )}
        {activeTab === 'functions' && (
          <ul className="function-list">
            {content.functions.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
        {activeTab === 'notes' && (
          <>
            <h3>{text.noteLabel}</h3>
            <p>{content.note}</p>
            <CitationList region={region} text={text} />
          </>
        )}
      </div>

      {activeTab !== 'notes' && <CitationList region={region} text={text} />}

      <section className="connection-section">
        <h3>{text.connections}</h3>
        <div className="connection-list">
          {region.connections.map((id) => {
            const connectedRegion = REGIONS.find((item) => item.id === id);
            return (
              <button
                className="connection-chip"
                key={id}
                type="button"
                onClick={() => onSelect(id)}
              >
                {connectedRegion[language].short}
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
