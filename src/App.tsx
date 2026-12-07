import { APP_NAME, RELEASE_STATUS } from './appInfo';

export default function App() {
  return (
    <main className="shell">
      <header><p className="eyebrow">TELARYN / DAILY PUZZLES</p><h1>{APP_NAME}</h1></header>
      <section aria-labelledby="status-heading" className="panel">
        <h2 id="status-heading">{RELEASE_STATUS}</h2>
        <p>A daily quotation, a scrambled alphabet, and a little deductive reasoning.</p>
        <p>The puzzle engine is under development. No playable puzzle is available yet.</p>
      </section>
      <footer>Cryptoquote · Development preview</footer>
    </main>
  );
}
