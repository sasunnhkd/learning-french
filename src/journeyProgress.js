import { missionTurns, reviewTopics, triggers } from "./journeyContent.js";

export const JOURNEY_STORAGE = "grammaire.journey";
// Bump when changing the order or meaning of stored content choices.
const VERSION = 1;

export function emptyJourney() {
  return {
    version: VERSION,
    triggerIndex: 0,
    missionIndex: 0,
    triggers: [],
    mission: [],
    reviews: {},
  };
}

const choice = (value, options) => Number.isInteger(value) && value >= 0 && value < options.length ? value : null;
const date = (value) => Number.isFinite(value) && value > 0 ? value : null;

export function readJourney(storage) {
  try {
    const saved = JSON.parse((storage ?? window.localStorage).getItem(JOURNEY_STORAGE));
    const state = emptyJourney();
    if (saved?.version !== VERSION) return state;

    for (const [index, item] of triggers.entries()) {
      const entry = saved.triggers?.[index];
      const phrase = choice(entry?.phrase, item.phrases);
      const form = choice(entry?.form, item.forms);
      const submittedAt = phrase !== null && form !== null ? date(entry?.submittedAt) : null;
      state.triggers.push({ phrase, form, submittedAt });
      if (!submittedAt) break;
    }
    for (const [index, turn] of missionTurns.entries()) {
      const entry = saved.mission?.[index];
      const first = choice(entry?.first, turn.options);
      const latest = choice(entry?.latest, turn.options) ?? first;
      state.mission.push({
        first, latest,
        pending: choice(entry?.pending, turn.options),
        revising: first !== null && entry?.revising === true,
        submittedAt: first !== null ? date(entry?.submittedAt) : null,
      });
      if (first === null) break;
    }
    state.triggerIndex = choice(saved.triggerIndex, state.triggers) ?? 0;
    state.missionIndex = choice(saved.missionIndex, state.mission) ?? 0;
    for (const [id, topic] of Object.entries(reviewTopics)) {
      const entry = saved.reviews?.[id];
      const answer = choice(entry?.answer, topic.options);
      const attemptedAt = date(entry?.attemptedAt);
      const pending = choice(entry?.pending, topic.options);
      if (entry) state.reviews[id] = {
        answer, attemptedAt, pending,
        showFeedback: answer !== null && attemptedAt !== null && entry.showFeedback === true,
      };
    }
    return state;
  } catch {
    return emptyJourney();
  }
}

export function triggerIsCorrect(item, entry) {
  return entry.phrase === 0 && entry.form === item.answer;
}

export function submitMission(entry, now = Date.now()) {
  if (entry.pending == null || (entry.first != null && !entry.revising)) return entry;
  return {
    first: entry.first ?? entry.pending,
    latest: entry.pending,
    submittedAt: entry.submittedAt ?? now,
    pending: null,
    revising: false,
  };
}

export function reviewQueue(state) {
  const topics = new Map();
  const add = (id, submittedAt) => {
    topics.set(id, Math.max(topics.get(id) ?? 0, submittedAt));
  };
  state.triggers.forEach((entry, index) => {
    if (entry.submittedAt && !triggerIsCorrect(triggers[index], entry)) {
      add(triggers[index].rule, entry.submittedAt);
    }
  });
  state.mission.forEach((entry, index) => {
    if (entry.first == null) return;
    const option = missionTurns[index].options[entry.first];
    if (!option.grammar) add(index === 1 ? "concession" : "hypothesis", entry.submittedAt);
    if (!option.suitable) add(index === 1 ? "concession" : "request", entry.submittedAt);
  });
  const finalTurn = state.mission[missionTurns.length - 1];
  const finalTrigger = state.triggers[triggers.length - 1];
  if (!topics.size && (finalTurn?.submittedAt || finalTrigger?.submittedAt)) {
    add("concession", Math.max(finalTurn?.submittedAt ?? 0, finalTrigger?.submittedAt ?? 0));
  }

  return [...topics].map(([id, submittedAt]) => {
    const attempt = state.reviews[id];
    const completed = attempt?.attemptedAt >= submittedAt && attempt.answer === reviewTopics[id].answer;
    const nextDay = new Date(submittedAt);
    nextDay.setHours(0, 0, 0, 0);
    return { id, submittedAt, completed: Boolean(completed), dueAt: nextDay.setDate(nextDay.getDate() + 1) };
  });
}

export function hasCurrentReviewFeedback(entry, item) {
  return entry.showFeedback === true && entry.attemptedAt >= (item?.submittedAt ?? 0);
}

export function reviewStatus(item, now = Date.now()) {
  if (item.completed) return "Révisé";
  return item.dueAt <= now ? "À revoir maintenant" : "À revoir demain";
}
