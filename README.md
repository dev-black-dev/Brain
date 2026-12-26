# Brain Anatomy Atlas

A small Arabic/French anatomy atlas built with React, Vite, and Three.js. It is an educational visualization, not a medical or diagnostic tool.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Stop the
development server with Ctrl+C.

## Checks and production build

```sh
npm test
npm run build
npm run preview
```

## Deploy to Netlify

Import this GitHub repository in Netlify. The build settings are in
`netlify.toml` (`npm run build`, publish directory `dist`); no environment
variables are required. The 3D model is fetched from its pinned public URL at
runtime, so visitors need internet access to see it.

## Explore

- Select a region with the structure chips or by clicking the model.
- Drag to orbit; use the mouse wheel or a two-finger gesture to zoom.
- Use **Révéler / كشف داخلي** to hide the left outer lobes. This is a visibility aid, not a cut plane or scan.
- Transparency, separated structures, labels, schematic region-relationship guides, a guided tour, and a short identification quiz are optional. The animated lines are not anatomical tracts.
- The study guide includes learning objectives, a short glossary, references, model provenance, and limitations.

## Academic sources

Region summaries cite the relevant source in the information panel. The main references are:

- Betts et al., *Anatomy and Physiology 2e*, section 13.2, OpenStax: [The Central Nervous System](https://openstax.org/books/anatomy-and-physiology-2e/pages/13-2-the-central-nervous-system).
- National Institute of Neurological Disorders and Stroke: [Brain Basics: Know Your Brain](https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-know-your-brain).
- StatPearls, NCBI Bookshelf: [Neuroanatomy, Hippocampus](https://www.ncbi.nlm.nih.gov/books/NBK482171/).
- StatPearls, NCBI Bookshelf: [Neuroanatomy, Ventricular System](https://www.ncbi.nlm.nih.gov/books/NBK532932/).

Functional descriptions are intentionally brief: brain functions depend on connected networks, and a named lobe should not be read as a single-purpose “center.” The atlas does not depict individual anatomy, histological boundaries, cortical activity, neural tracts, or fluid dynamics.

## Model provenance and license

The runtime GLB is the pinned [OrganUI brain model](https://github.com/organui/brain-3d/tree/e2f8c172716d8f4e8db6080b7d23f38fabe3add8), derived from BodyParts3D 4.0 and grouped into 19 selectable structures. Its upstream [attribution and modification notice](https://github.com/organui/brain-3d/blob/e2f8c172716d8f4e8db6080b7d23f38fabe3add8/public/models/ATTRIBUTION.md) documents the transformations. BodyParts3D is credited to the Database Center for Life Science and its model is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The source is not an MRI or a patient-specific reconstruction; DBCLS does not endorse this viewer.

## Project layout

```text
src/
  components/  React interface pieces
  data/        bilingual anatomy content, references, and study guide
  scene/       Three.js scene hook and source-mesh mapping
  App.jsx      application state and interaction coordination
  main.jsx     React entry point
```
