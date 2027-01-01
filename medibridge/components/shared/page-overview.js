export default function PageOverview({ eyebrow = "MediBridge", title, description }) {
  return (
    <article className="page-card">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="page-description">{description}</p>
    </article>
  );
}
