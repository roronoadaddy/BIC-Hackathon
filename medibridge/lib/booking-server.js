import "server-only";
import { isDeepStrictEqual } from "node:util";
import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import { higherUrgency, levels, minimumUrgency } from "./ai/recovery-safety";
import { validAnswers, visitSubmission, visitUrgency } from "./visit";

// Model labels and common directory spellings. Match whole specialties only.
const general = "General physician";
const specialties = new Map([
  [general, ["general physician", "general medicine", "general practitioner", "family medicine", "gp"]],
  ["Dermatologist", ["dermatologist", "dermatology"]],
  ["Cardiologist", ["cardiologist", "cardiology"]],
  ["Pulmonologist", ["pulmonologist", "pulmonology", "respiratory medicine"]],
  ["Gastroenterologist", ["gastroenterologist", "gastroenterology"]],
  ["Orthopedist", ["orthopedist", "orthopaedist", "orthopedics", "orthopaedics", "orthopedic surgeon", "orthopaedic surgeon"]],
  ["Urologist", ["urologist", "urology"]],
  ["Neurologist", ["neurologist", "neurology"]],
]);

function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

function failure(status, error, code = "error") {
  return json({ error, code }, status);
}

function emergency() {
  return failure(422, "Get emergency care immediately. Call 102 now. Do not wait for an appointment.", "emergency");
}

function conflict() {
  return failure(409, "The time or the information to share has changed. Refresh and review it again.", "conflict");
}

function uuid(value) {
  return typeof value === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value);
}

function contextFor(patient) {
  const c = patient.latest;
  const review = c?.review;
  const details = review?.details;
  const finished = review?.status === "review" && levels.includes(review.urgency);
  const prior = finished ? review.urgency : "unspecified";
  const duration = typeof details?.duration === "string" ? details.duration.slice(0, 120) : "";
  const currentMedicines = typeof details?.currentMedicines === "string" ? details.currentMedicines.slice(0, 500) : "";
  const minimum = minimumUrgency({
    notes: c?.notes, pain: c?.pain, temperature: c?.temperature, duration, currentMedicines,
    existingConditions: typeof details?.existingConditions === "string" ? details.existingConditions : "",
  });
  const urgency = minimum === "monitor" ? prior : higherUrgency(prior, minimum);
  return {
    patientName: patient.name ?? "", duration, currentMedicines, urgency,
    checkIn: c ? { recordedAt: c.created_at, notes: c.notes, pain: c.pain, temperature: c.temperature } : null,
    aiSummary: finished && review.source === "gemini" && typeof review.summary === "string"
      ? review.summary.slice(0, 650) : null,
  };
}

// Directory selection never uses generated prose, names or a browser-supplied specialty.
async function options(admin, patient, context, target) {
  const direct = target.doctorId;
  const review = patient.latest?.review;
  const routing = review?.routing;
  const requested = direct ? null : routing?.label;
  if (!direct && (patient.latest?.id !== target.checkInId || review?.status !== "review" ||
      !["model", "uncertain"].includes(routing?.status) || !specialties.has(requested) ||
      !levels.includes(review.urgency))) return null;

  async function readSlots(label) {
    const { data, error } = await admin.rpc("open_visit_slots", {
      specialties: specialties.get(label) ?? null,
      chosen_doctor: direct ?? null,
      today_only: context.urgency === "today",
    });
    if (error || !Array.isArray(data)) throw new Error("Availability unavailable");
    return data;
  }

  let doctors = await readSlots(requested);
  const fallback = !direct && requested !== general && !doctors.length;
  if (fallback) doctors = await readSlots(general);
  return { requested, fallback, doctors };
}

export async function handleVisit(request, action) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return failure(403, "Use the MediBridge page.");
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 64000) return failure(400, "Invalid request.");
  try {
    const client = createClient(request);
    const { data: auth, error } = await client.auth.getUser();
    if (error || !auth?.user) return failure(401, "Sign in again to continue.");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return failure(400, "Invalid request.");
    if (action === "details") {
      if (!uuid(body.appointmentId)) return failure(400, "Invalid appointment.");
      const { data, error: detailError } = await client.rpc("doctor_visit_details", { visit_id: body.appointmentId });
      if (detailError) throw new Error("Details unavailable");
      return data?.appointment_id ? json({ intake: data }) : failure(404, "No shared information available.");
    }

    const { data: patient, error: contextError } = await client.rpc("booking_context");
    if (contextError) throw new Error("Check-in unavailable");
    if (!patient) return failure(403, "Sign in as a patient to book.");
    const context = contextFor(patient);
    if (context.urgency === "emergency") return emergency();

    if (action === "recommend") {
      const review = patient.latest?.review;
      const route = review?.routing;
      if (review?.status !== "review" || !levels.includes(context.urgency) ||
          !["model", "uncertain"].includes(route?.status) || !specialties.has(route.label)) {
        return failure(404, "No completed specialty recommendation for your latest check-in.");
      }
      return json({ specialty: route.label, urgency: context.urgency });
    }

    // A recovery referral is bound to this patient's latest saved check-in.
    // A direct directory booking is bound to one chosen doctor.
    const { target } = body;
    if (!target || !(uuid(target.doctorId) && target.checkInId === undefined ||
        uuid(target.checkInId) && target.doctorId === undefined)) return failure(400, "Select a doctor or a check-in.");
    if (action === "book") {
      if (body.consent !== true || !validAnswers(body.shared) || !uuid(body.doctorId) ||
          typeof body.startsAt !== "string" || !Number.isFinite(Date.parse(body.startsAt))) {
        return failure(400, "Check the time, answers and consent.");
      }
      if (visitUrgency(context.urgency, body.shared) === "emergency") return emergency();
      if (!isDeepStrictEqual(body.shared, visitSubmission(context, body.shared))) return conflict();
      context.urgency = body.shared.urgency;
    }

    // Service credentials are used only for occupancy across patients and
    // one atomic reservation after verifying role, consent and the shared data.
    const admin = createAdminClient();
    const available = await options(admin, patient, context, target);
    if (!available) return failure(409, "This check-in has no current recommendation. Review your latest check-in.");
    if (action === "options") return json({ ...available, context });
    const doctor = available.doctors.find((d) => d.id === body.doctorId);
    if (!doctor || doctor.name !== body.doctorName || !doctor.slots.includes(body.startsAt)) return conflict();
    const { data, error: insertError } = await admin.rpc("submit_visit", {
      patient: auth.user.id, provider: doctor.id, slot_time: body.startsAt,
      shared: body.shared, consent: true,
    });
    if (["23505", "23514", "23503"].includes(insertError?.code)) return conflict();
    if (insertError || !data) throw new Error("Reservation failed");
    return json({ id: data }, 201);
  } catch {
    // Provider errors can include patient data or full database rows.
    return failure(503, action === "book"
      ? "We could not confirm the booking. Check your appointments before retrying."
      : "Unable to load this information. Please try again.");
  }
}
