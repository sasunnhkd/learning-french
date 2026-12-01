import assert from "node:assert/strict";
import test from "node:test";
import { emptyJourney, hasCurrentReviewFeedback, readJourney, reviewQueue, reviewStatus, submitMission } from "../src/journeyProgress.js";

const time = new Date(2026, 10, 27, 14).getTime();
const stored = value => ({ getItem: () => JSON.stringify(value) });

test("reads valid partial progress and discards incompatible or malformed storage", () => {
  assert.deepEqual(readJourney(stored({ version: 999 })), emptyJourney());
  assert.deepEqual(readJourney({ getItem: () => "broken" }), emptyJourney());
  assert.deepEqual(readJourney({ getItem() { throw Error("storage blocked"); } }), emptyJourney());

  const state = emptyJourney();
  state.triggers = [{ phrase: 0, form: 0, submittedAt: time }, { phrase: 1 }];
  state.triggerIndex = 1;
  state.mission = [{ ...submitMission({ pending: 1 }, time), revising: true, pending: 0 }];
  state.reviews.cause = { pending: 2 };
  const restored = readJourney(stored(state));
  assert.equal(restored.triggerIndex, 1);
  assert.equal(restored.triggers[1].phrase, 1);
  assert.equal(restored.mission[0].first, 1);
  assert.equal(restored.mission[0].pending, 0);
  assert.equal(restored.mission[0].revising, true);
  assert.equal(restored.reviews.cause.pending, 2);
});

test("reformulation preserves the initial answer and submission time", () => {
  const first = submitMission({ pending: 1 }, time);
  assert.strictEqual(submitMission(first), first);
  const revised = submitMission({ ...first, revising: true, pending: 0 }, time + 100);
  assert.equal(revised.first, 1);
  assert.equal(revised.latest, 0);
  assert.equal(revised.submittedAt, time);
  assert.equal(revised.revising, false);
});

test("first answers target distinct review topics with independent completion", () => {
  const state = emptyJourney();
  state.triggers = [
    { phrase: 0, form: 0, submittedAt: time },
    { phrase: 0, form: 0, submittedAt: time },
  ];
  state.mission = [submitMission({ pending: 2 }, time)];
  state.reviews = { cause: { answer: 2, attemptedAt: time + 1 } };
  const [cause, hypothesis] = reviewQueue(state);
  assert.equal(cause.id, "cause");
  assert.equal(cause.completed, true);
  assert.equal(hypothesis.id, "hypothesis");
  assert.equal(hypothesis.completed, false);
  assert.equal(reviewStatus(hypothesis, time), "À revoir demain");
  assert.equal(reviewStatus(hypothesis, hypothesis.dueAt), "À revoir maintenant");

  state.reviews.hypothesis = { answer: 1, attemptedAt: time + 1 };
  assert.equal(reviewQueue(state)[1].completed, false);
  assert.deepEqual(reviewQueue(emptyJourney()), []);
});

test("a new error reopens an already reviewed rule for a fresh attempt", () => {
  const state = emptyJourney();
  state.triggers = [{ phrase: 0, form: 1, submittedAt: time }];
  const attempt = { answer: 1, attemptedAt: time + 1, showFeedback: true };
  state.reviews.concession = attempt;
  assert.equal(hasCurrentReviewFeedback(attempt, reviewQueue(state)[0]), true);

  state.mission = [submitMission({ pending: 0 }, time + 2), submitMission({ pending: 1 }, time + 3)];
  const [topic] = reviewQueue(state);
  assert.equal(topic.id, "concession");
  assert.equal(topic.completed, false);
  assert.equal(hasCurrentReviewFeedback(attempt, topic), false);
});
