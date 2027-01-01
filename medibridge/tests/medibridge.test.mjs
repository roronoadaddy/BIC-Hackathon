import assert from "node:assert/strict";
import test from "node:test";
import { readForm, readJson, sameOrigin } from "../lib/request.js";
import { filterDoctors } from "../lib/doctor-search.js";
import { detectRouteAction } from "../lib/ai/dr-setu-knowledge.js";
import { minimumUrgency } from "../lib/ai/recovery-safety.js";
import { documentFilesError, matchesDocumentSignature, MAX_DOCUMENT_BYTES } from "../lib/ai/document-upload.js";
import { dayOffset, nepalMinutes, nepalParts } from "../lib/utils.js";

test("form origins include the browser host and port even on loopback", () => {
  const valid = { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" };
  const check = (headers) => sameOrigin(new Request("http://localhost:3000/api", { headers }));
  assert.ok(check(valid));
  assert.ok(!check({ host: valid.host }));
  assert.ok(!check({ ...valid, origin: "http://127.0.0.1:3001" }));
  assert.ok(!check({ ...valid, origin: "https://127.0.0.1:3000" }));
  assert.ok(!check({ ...valid, "sec-fetch-site": "cross-site" }));
});

function post(body, headers) {
  return new Request("https://example.invalid/api", { method: "POST", body, headers });
}

test("JSON byte limit works without a content length", async () => {
  const json = { "content-type": "application/json; charset=utf-8" };
  const body = JSON.stringify({ note: "नेपाली" });
  const size = new TextEncoder().encode(body).length;
  assert.deepEqual(await readJson(post(body, json), size), { note: "नेपाली" });
  await assert.rejects(readJson(post(body, json), size - 1), { status: 413 });
  await assert.rejects(readJson(post("{", json), size), { status: 400 });
  await assert.rejects(readJson(post(body), size), { status: 415 });
});

test("multipart files survive bounded parsing", async () => {
  const form = new FormData();
  form.set("file", new File(["%PDF-demo"], "demo.pdf", { type: "application/pdf" }));
  const parsed = await readForm(post(form), 1024);
  assert.equal(await parsed.get("file").text(), "%PDF-demo");
  await assert.rejects(readForm(post(form), 50), { status: 413 });
});

test("combined uploads use the total size and validate signatures", () => {
  const file = { name: "scan.png", type: "image/png", size: MAX_DOCUMENT_BYTES / 2 + 1, arrayBuffer() {} };
  assert.equal(documentFilesError([file], "report"), "");
  assert.ok(documentFilesError([file, file], "both"));
  assert.equal(matchesDocumentSignature(new Uint8Array([1, 2, 3]), "image/png"), false);
});

test("directory and patient search both match city, name and specialty labels", () => {
  const doctors = [
    { full_name: "Dr Example", specialty: "Cardiologist", city: "Kathmandu" },
    { name: "Test Doctor", specialty: "Dermatologist", city: "Pokhara" },
  ];
  for (const text of ["  kathMANDU ", "hypertension", "Dr  Example"]) {
    assert.deepEqual(filterDoctors(doctors, text), [doctors[0]]);
  }
  assert.deepEqual(filterDoctors(doctors, "test doctor"), [doctors[1]]);
  assert.deepEqual(filterDoctors(doctors, "unknown"), []);
});

test("specific chat routes take precedence over generic help", () => {
  assert.equal(detectRouteAction("How do I find a doctor?"), "doctor");
  assert.equal(detectRouteAction("How do I book an appointment?"), "booking");
  assert.equal(detectRouteAction("emergency workspace"), "emergencyWorkspace");
  assert.equal(detectRouteAction("health history"), "history");
  assert.equal(detectRouteAction("create an account"), "register");
});

test("the existing emergency guard recognizes contractions and follow-up answers", () => {
  assert.equal(minimumUrgency({ notes: "I can’t breathe" }), "emergency");
  assert.equal(minimumUrgency({}, ["yes"], ["Chest pain?"]), "emergency");
});

test("Nepal dates and appointment times roll over independently of browser timezone", () => {
  const before = "2027-01-01T18:14:00Z";
  const after = "2027-01-01T18:15:00Z";
  assert.equal(nepalMinutes(after), 0);
  assert.equal(dayOffset(nepalParts(before), after), 1);
});
