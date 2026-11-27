import assert from "node:assert/strict";
import test from "node:test";
import { SaveQueue, type SaveDeps } from "./saveQueue.ts";

type P = { v: string };
type A = { name: string };
type S = { revision: string };

function harness(over: Partial<SaveDeps<P, A, S>> = {}) {
  const calls = { project: [] as Array<[P, string]>, answers: [] as Array<[A, string]>, loaded: [] as Array<[S, boolean]>, conflicts: 0, errors: [] as string[] };
  let rev = 0;
  const deps: SaveDeps<P, A, S> = {
    saveProject: async (p, r) => { calls.project.push([p, r]); return `r${++rev}`; },
    saveAnswers: async (a, r) => { calls.answers.push([a, r]); return `r${++rev}`; },
    load: async () => ({ revision: `r${rev}` }),
    onLoaded: (s, keepLocal) => { calls.loaded.push([s, keepLocal]); },
    onConflict: async () => { calls.conflicts++; },
    onError: (m) => { calls.errors.push(m); },
    ...over
  };
  return { queue: new SaveQueue(deps, "r0"), calls };
}

test("edits coalesce into one save with the latest value and the current revision", async () => {
  const { queue, calls } = harness();
  queue.setProject({ v: "a" });
  queue.setProject({ v: "b" });
  await queue.flush();
  assert.deepEqual(calls.project, [[{ v: "b" }, "r0"]]);
  assert.equal(queue.revision, "r1");
  assert.deepEqual(calls.loaded.map(([, k]) => k), [false]);
});

test("project and answers are saved in order, chaining the revision", async () => {
  const { queue, calls } = harness();
  queue.setProject({ v: "a" });
  queue.setAnswers({ name: "x" });
  await queue.flush();
  assert.deepEqual(calls.answers, [[{ name: "x" }, "r1"]]);
});

test("a 409 drops pending edits so they cannot overwrite the reloaded state", async () => {
  let fail = true;
  const { queue, calls } = harness({ saveProject: async () => { if (fail) { fail = false; throw Object.assign(new Error("conflict"), { status: 409 }); } return "r9"; } });
  queue.setProject({ v: "stale" });
  await queue.flush();
  assert.equal(calls.conflicts, 1);
  await queue.flush();
  assert.equal(fail, false);
  assert.equal(queue.hasPending, false);
});

test("a non-conflict error keeps the edits and resends them next time", async () => {
  let fail = true;
  const sent: P[] = [];
  const { queue, calls } = harness({ saveProject: async (p) => { sent.push(p); if (fail) { fail = false; throw new Error("disco cheio"); } return "r1"; } });
  queue.setProject({ v: "a" });
  await queue.flush();
  assert.match(calls.errors[0] ?? "", /disco cheio/);
  assert.equal(queue.hasPending, true);
  await queue.flush();
  assert.deepEqual(sent, [{ v: "a" }, { v: "a" }]);
  assert.equal(queue.hasPending, false);
});

test("an edit made while a save is in flight is kept locally and saved next", async () => {
  let release: () => void = () => {};
  let entered: () => void = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  const inFlight = new Promise<void>((r) => { entered = r; });
  const { queue, calls } = harness({ saveProject: async (p, r) => { calls.project.push([p, r]); if (p.v === "a") { entered(); await gate; } return `after-${p.v}`; } });
  queue.setProject({ v: "a" });
  const first = queue.flush();
  await inFlight; // the first save is now really in flight
  queue.setProject({ v: "b" });
  release();
  await first;
  assert.equal(calls.loaded.at(-1)?.[1], true);
  await queue.flush();
  assert.deepEqual(calls.project.map(([p]) => p.v), ["a", "b"]);
});
