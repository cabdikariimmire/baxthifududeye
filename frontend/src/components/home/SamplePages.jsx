import React from 'react';

// Illustrative A4 pages drawn in HTML. All names on them are placeholders.
const SamplePages = ({ copy }) => {
  const { showcase, mock } = copy;
  const pages = [
    <div className="ra-lp-cover" key="cover">
      <b>{showcase.university}</b>
      <span>{showcase.college}</span>
      <strong>{showcase.topic}</strong>
      <span>{showcase.by}</span>
      <b>{showcase.author}</b>
      <span>{showcase.year}</span>
    </div>,
    <div className="ra-lp-text" key="text">
      <b>{mock.heading}</b>
      {mock.paragraphs.map((p, i) => <p key={p}>{p}{i === mock.paragraphs.length - 1 && <sup>(1)</sup>}</p>)}
      <small>(1) {mock.footnote}</small>
    </div>,
    <div className="ra-lp-toc" key="toc">
      <b>{showcase.names[2]}</b>
      <ul>
        {mock.outline.map((item, i) => <li key={item}><span>{item}</span><i /><span>{i * 3 + 1}</span></li>)}
      </ul>
    </div>
  ];

  return (
    <section className="ra-lp-section">
      <div className="ra-lp-container">
        <div className="ra-lp-heading">
          <h2>{showcase.title}</h2>
          <p>{showcase.body}</p>
        </div>
        <div className="ra-lp-sheets" tabIndex={0} role="region" aria-label={showcase.title}>
          {pages.map((page, i) => (
            <figure key={page.key}>
              <div className="ra-lp-sheet">{page}</div>
              <figcaption>{showcase.names[i]}</figcaption>
            </figure>
          ))}
        </div>
        <p className="ra-lp-note">{showcase.note}</p>
      </div>
    </section>
  );
};

export default SamplePages;
