import React, { useEffect, useRef } from "react";
import { lessonActivities, missionTurns, reviewTopics, triggers } from "./journeyContent.js";
import { hasCurrentReviewFeedback, reviewQueue, reviewStatus, submitMission, triggerIsCorrect } from "./journeyProgress.js";
import "./journey.css";

const base = "/parcours";
const stages = { reperer: "Repérer", mission: "Mission", bilan: "Bilan", revoir: "Réviser" };
const chapterNames = {
  "subjonctif-present": "Le subjonctif présent",
  "opposition-concession": "Opposition et concession",
  "cause-consequence": "Cause et conséquence",
  conditionnel: "Le conditionnel",
  hypothese: "L’hypothèse",
};

export function validJourneyRoute(route) {
  const [, prefix, stage, rule, extra] = route.split("/");
  return prefix === "parcours" && !extra && Object.hasOwn(stages, stage)
    && (!rule || stage === "revoir" && Object.hasOwn(reviewTopics, rule));
}

function LessonLink({ id, from, children }) {
  const href = `#/lecon/${id}?retour=${encodeURIComponent(from)}`;
  return <a href={href}>{children ?? chapterNames[id]}</a>;
}

export function JourneyEntry({ chapterId, state, recap = false }) {
  const chapterStage = chapterId && lessonActivities[chapterId];
  if (chapterId && !chapterStage) return null;

  const queue = reviewQueue(state).filter(item => !item.completed);
  const due = queue.filter(item => item.dueAt <= Date.now());
  const missionDone = state.mission[missionTurns.length - 1]?.first != null;
  const triggerDone = Boolean(state.triggers[triggers.length - 1]?.submittedAt);
  const triggerStarted = state.triggers.some(entry => entry.phrase != null || entry.form != null);
  const missionStarted = state.mission.some(entry => entry.first != null || entry.pending != null);
  const stage = chapterStage ?? (missionDone ? "bilan" : missionStarted || triggerDone ? "mission" : "reperer");
  const started = stage === "mission" ? missionStarted : triggerStarted;
  const label = stage === "bilan" ? "Voir mon bilan" : stage === "mission"
    ? (started ? "Reprendre la mission" : "Faire la mission")
    : (started ? "Reprendre le repérage" : "Repérer les déclencheurs");

  return (
    <aside className="journey-entry" aria-label="Parcours B2">
      <div className="journey-kicker">{recap ? "Mettre la règle en pratique" : "Parcours B2"}</div>
      <h2>Un délai trop court</h2>
      <p>Repère ce qui détermine le mode du verbe, puis négocie un délai avec une cliente.</p>
      <div className="journey-actions">
        <a className="journey-primary" href={`#${base}/${stage}`}>{label} →</a>
        {!chapterId && stage === "reperer" && <a href={`#${base}/mission`}>Aller à la mission</a>}
        {!chapterId && queue.length > 0 && (
          <a href={`#${base}/revoir`}>
            {due.length > 0 ? `Réviser · ${due.length} à revoir` : "Voir mes révisions"}
          </a>
        )}
      </div>
    </aside>
  );
}

function Header({ label, title, children }) {
  return (
    <header className="journey-heading">
      <p className="journey-kicker">{label}</p>
      <h1 tabIndex={-1}>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  );
}

function Options({ legend, choices, selected, onSelect, disabled = false }) {
  return (
    <fieldset className="journey-options" disabled={disabled}>
      <legend>{legend}</legend>
      {choices.map((text, index) => (
        <label key={text}>
          <input type="radio" name="journey-answer" checked={selected === index}
            onChange={() => onSelect(index)} />
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  );
}

function TriggerActivity({ state, update, go }) {
  const index = state.triggerIndex;
  const item = triggers[index];
  const entry = state.triggers[index] ?? {};
  const answered = Boolean(entry.submittedAt);
  const correct = answered && triggerIsCorrect(item, entry);
  const feedback = useRef(null);

  function patch(values) {
    update(previous => {
      const entries = [...previous.triggers];
      entries[index] = { ...entries[index], ...values };
      return { ...previous, triggers: entries };
    });
  }

  function advance() {
    if (index + 1 === triggers.length) {
      go(`${base}/mission`);
      return;
    }
    update(previous => ({ ...previous, triggerIndex: index + 1 }));
  }

  useEffect(() => {
    if (answered) feedback.current?.focus();
  }, [answered]);

  return (
    <>
      <Header label={`Repérer · Phrase ${index + 1} sur ${triggers.length}`}
        title={index === 0 ? "Quel groupe de mots décide du mode ?" : "Même situation, un autre lien"}>
        Choisis le déclencheur dans la phrase, puis la forme du verbe « être ».
      </Header>
      <section className="journey-card">
        <div className="journey-sentence" role="group" aria-label="Déclencheur dans la phrase">
          {item.phrases.slice(0, 2).map((phrase, option) => (
            <button key={phrase} type="button" className="journey-token" disabled={answered}
              aria-pressed={entry.phrase === option} onClick={() => patch({ phrase: option })}>{phrase}</button>
          ))}{" "}
          <span className="journey-gap">{item.forms[entry.form] ?? "…"}</span>{" "}
          <button type="button" className="journey-token" disabled={answered}
            aria-pressed={entry.phrase === 2} onClick={() => patch({ phrase: 2 })}>{item.phrases[2]}</button>, {item.ending}
        </div>
        <Options legend="Forme du verbe" choices={item.forms} selected={entry.form}
          onSelect={form => patch({ form })} disabled={answered} />
      </section>
      {answered ? (
        <>
          <div className="journey-feedback" data-correct={correct} tabIndex={-1} ref={feedback}>
            <strong>{correct ? "Le déclencheur et la forme sont justes." : "Voici le lien qui décide du mode."}</strong>
            <p>{item.explanation}</p>
            <p>Ton choix : « {item.phrases[entry.phrase]} » et « {item.forms[entry.form]} ».</p>
          </div>
          <div className="journey-actions">
            <button className="journey-primary" onClick={advance}>
              {index === 0 ? "Essayer le contraste" : "Passer à la mission"} →
            </button>
            <LessonLink id={reviewTopics[item.rule].lesson} from={`${base}/reperer`}>Revoir la leçon</LessonLink>
          </div>
        </>
      ) : (
        <div className="journey-actions">
          <button className="journey-primary" disabled={entry.phrase == null || entry.form == null}
            onClick={() => patch({ submittedAt: Date.now() })}>Vérifier mon raisonnement →</button>
        </div>
      )}
    </>
  );
}

function Mission({ state, update, go }) {
  const index = state.missionIndex;
  const turn = missionTurns[index];
  const entry = state.mission[index] ?? {};
  const previous = state.mission[index - 1];
  const prompt = previous
    ? missionTurns[index - 1].options[previous.latest].reply
    : "Nous avons besoin du dossier complet vendredi. Pouvez-vous confirmer ce délai ?";
  const response = entry.revising ? null : turn.options[entry.latest];
  const feedback = useRef(null);

  function change(transform) {
    update(current => {
      const mission = [...current.mission];
      mission[index] = transform(mission[index] ?? {});
      return { ...current, mission };
    });
  }

  function advance() {
    if (index + 1 === missionTurns.length) {
      go(`${base}/bilan`);
      return;
    }
    update(current => ({ ...current, missionIndex: index + 1 }));
  }

  useEffect(() => {
    if (response) feedback.current?.focus();
    else if (entry.revising) feedback.current?.querySelector("input")?.focus();
  }, [response, entry.revising]);

  return (
    <>
      <Header label={`Mission · Échange ${index + 1} sur ${missionTurns.length}`} title={turn.title}>
        Propose une première version vendredi et le dossier complet lundi.
      </Header>
      <section className="journey-card">
        <strong>Camille · Ta cliente</strong>
        <p className="journey-sentence">« {prompt} »</p>
      </section>
      {response ? (
        <>
          <p><strong>Ta réponse{entry.latest !== entry.first ? " reformulée" : ""}</strong><br />{response.text}</p>
          <div className="journey-feedback" ref={feedback} tabIndex={-1}>
            <strong>Camille répond</strong>
            <p className="journey-sentence">« {response.reply} »</p>
          </div>
          <div className="journey-actions">
            <button className="journey-primary" onClick={advance}>
              {index === missionTurns.length - 1 ? "Voir le bilan" : "Poursuivre la négociation"} →
            </button>
            <button onClick={() => change(current => ({ ...current, revising: true }))}>Reformuler</button>
          </div>
        </>
      ) : (
        <>
          <div ref={feedback}>
            <Options legend={turn.goal} choices={turn.options.map(option => option.text)}
              selected={entry.pending} onSelect={pending => change(current => ({ ...current, pending }))} />
          </div>
          <details><summary>Un indice</summary><p>{turn.hint}</p></details>
          <div className="journey-actions">
            <button className="journey-primary" disabled={entry.pending == null}
              onClick={() => change(current => submitMission(current))}>Envoyer la réponse →</button>
            {entry.revising && <button onClick={() => change(current => ({ ...current, revising: false, pending: null }))}>Garder la réponse précédente</button>}
          </div>
        </>
      )}
    </>
  );
}

function JourneyRecap({ state }) {
  const attempted = state.triggers.filter(entry => entry.submittedAt);
  const answers = state.mission.filter(entry => entry.first != null);
  const correct = attempted.filter((entry, index) => triggerIsCorrect(triggers[index], entry)).length;
  const complete = answers.length === missionTurns.length;
  const options = answers.map((entry, index) => missionTurns[index].options[entry.first]);
  const grammar = options.filter(option => option.grammar).length;
  const suitable = options.filter(option => option.suitable).length;

  return (
    <>
      <Header label="Bilan du parcours" title="Un délai trop court" />
      <div className="journey-recap-grid">
        <section className="journey-card">
          <h2>Repérage</h2>
          <p>{attempted.length ? `${correct}/${attempted.length} au premier essai · ${attempted.length}/2 phrases faites` : "Activité non commencée."}</p>
          {attempted.map((entry, index) => {
            const item = triggers[index];
            return (
              <p key={item.rule}>
                {triggerIsCorrect(item, entry) ? "Réussi" : "À revoir"} ·{" "}
                <LessonLink id={reviewTopics[item.rule].lesson} from={`${base}/bilan`}>{item.phrases[0]}</LessonLink>
              </p>
            );
          })}
          {attempted.length < triggers.length && <a href={`#${base}/reperer`}>Reprendre le repérage →</a>}
        </section>
        <section className="journey-card">
          <h2>Mission</h2>
          <p>{complete ? "Mission terminée." : `${answers.length}/3 échanges envoyés.`}</p>
          {complete ? <p>Au premier envoi : {grammar}/3 pour la grammaire et {suitable}/3 réponses adaptées à la négociation.</p>
            : <a href={`#${base}/mission`}>Reprendre la mission →</a>}
        </section>
      </div>
      {complete && (
        <section className="journey-card">
          <h2>Tes choix expliqués</h2>
          {answers.map((entry, index) => {
            const turn = missionTurns[index];
            const first = turn.options[entry.first];
            const latest = turn.options[entry.latest];
            return (
              <article key={turn.title}>
                <h3>{turn.focus}</h3>
                <p><strong>Premier envoi :</strong> {first.text}</p>
                <p>{first.explanation}</p>
                {first !== latest && <p><strong>Reformulation :</strong> {latest.text} {latest.explanation}</p>}
              </article>
            );
          })}
        </section>
      )}
      <ReviewList state={state} />
    </>
  );
}

function ReviewList({ state }) {
  const queue = reviewQueue(state);
  return (
    <section className="journey-card">
      <h2>À revoir</h2>
      {queue.length === 0 && <p>Termine le repérage ou la mission pour recevoir une proposition de révision.</p>}
      {queue.map(item => (
        <div className="journey-review-row" key={item.id}>
          <div><strong>{reviewTopics[item.id].title}</strong><p>{reviewStatus(item)}</p></div>
          <a href={`#${base}/revoir/${item.id}`}>{item.completed ? "Réessayer" : "Réviser"} →</a>
        </div>
      ))}
    </section>
  );
}

function Review({ id, state, update }) {
  const topic = reviewTopics[id];
  const entry = state.reviews[id] ?? {};
  const item = reviewQueue(state).find(review => review.id === id);
  const submitted = hasCurrentReviewFeedback(entry, item);
  const selected = submitted ? entry.answer : entry.pending ?? null;
  const feedback = useRef(null);

  useEffect(() => {
    if (submitted) feedback.current?.focus();
  }, [submitted]);

  function patch(values) {
    update(previous => ({
      ...previous,
      reviews: { ...previous.reviews, [id]: { ...previous.reviews[id], ...values } },
    }));
  }

  return (
    <>
      <Header label="Révision · Une nouvelle phrase" title={topic.title} />
      <section className="journey-card">
        <p className="journey-sentence">{topic.prompt}</p>
        <Options legend="Ta réponse" choices={topic.options} selected={selected}
          onSelect={pending => patch({ pending })} disabled={submitted} />
      </section>
      {submitted && (
        <div className="journey-feedback" data-correct={selected === topic.answer} tabIndex={-1} ref={feedback}>
          <strong>{selected === topic.answer ? "Bonne réponse." : "Voici la formulation à retenir."}</strong>
          <p>{topic.explanation}</p>
        </div>
      )}
      <div className="journey-actions">
        {submitted ? <>
          <a className="journey-primary" href={`#${base}/revoir`}>Mes révisions →</a>
          <button onClick={() => patch({ showFeedback: false, pending: null })}>Réessayer</button>
        </> : <button className="journey-primary" disabled={selected === null} onClick={() => patch({
          answer: selected, attemptedAt: Date.now(), pending: null, showFeedback: true,
        })}>Vérifier →</button>}
        <LessonLink id={topic.lesson} from={`${base}/revoir/${id}`}>Relire la leçon</LessonLink>
      </div>
    </>
  );
}

export default function Journey({ stage, rule, state, update, go }) {
  const area = useRef(null);
  useEffect(() => {
    const heading = area.current?.querySelector("h1");
    heading?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [stage, rule, state.triggerIndex, state.missionIndex]);

  return (
    <div className="journey" ref={area}>
      <nav aria-label="Étapes du parcours" className="journey-nav">
        <a href="#/">← Sommaire</a>
        {Object.entries(stages).map(([id, label]) => (
          <a key={id} href={`#${base}/${id}`} aria-current={stage === id ? "step" : undefined}>{label}</a>
        ))}
      </nav>
      {stage === "reperer" && <TriggerActivity state={state} update={update} go={go} />}
      {stage === "mission" && <Mission state={state} update={update} go={go} />}
      {stage === "bilan" && <JourneyRecap state={state} />}
      {stage === "revoir" && (rule
        ? <Review id={rule} state={state} update={update} />
        : <><Header label="Parcours B2" title="Mes révisions" /><ReviewList state={state} /></>)}
    </div>
  );
}
