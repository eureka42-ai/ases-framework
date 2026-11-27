import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInterview } from "./interview.js";

const answers = { name: "Clínica", applicationType: "web" as const, expectedScale: "small" as const, sensitiveData: false };

test("runInterview accepts an answers object", async () => {
  const root = await mkdtemp(join(tmpdir(), "ases-interview-"));
  await runInterview({ root, answers, dryRun: false });
  await stat(join(root, ".ases", "SPEC.md"));
  assert.equal(JSON.parse(await readFile(join(root, ".ases", "interview.json"), "utf8")).answers.name, "Clínica");
});

test("answers object can be combined with resume to update", async () => {
  const root = await mkdtemp(join(tmpdir(), "ases-interview-"));
  await runInterview({ root, answers, dryRun: false });
  await runInterview({ root, answers: { ...answers, name: "Clínica Nova" }, resume: true, dryRun: false });
  assert.equal(JSON.parse(await readFile(join(root, ".ases", "interview.json"), "utf8")).answers.name, "Clínica Nova");
});

test("answers object and answersPath together are rejected", async () => {
  const root = await mkdtemp(join(tmpdir(), "ases-interview-"));
  await assert.rejects(runInterview({ root, answers, answersPath: "x.json", dryRun: true }));
});
