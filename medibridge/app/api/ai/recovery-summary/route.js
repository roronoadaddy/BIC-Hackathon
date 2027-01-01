import { readJson, RequestError, sameOrigin } from "../../../../lib/request";
import { createAdminClient } from "../../../../lib/supabase/admin";
import { createClient, hasPatientRole } from "../../../../lib/supabase/server";
import { recoveryReview } from "../../../../lib/ai/recovery";
import { levels, minimumUrgency } from "../../../../lib/ai/recovery-safety";
import { localReview } from "../../../../lib/ai/recovery-guidance";

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function isText(value, limit) {
  return typeof value === "string" && value.length <= limit;
}

// Read the original complaint, measurements and questions from the owner's row.
// The browser supplies only the id and, on the second request, up to three answers.
function readInput(row, answers) {
  const { notes, pain, temperature, ai_review: state } = row;
  const details = state?.details;
  if (!isText(notes, 1000) || !notes.trim() || ![0, 2, 5, 7, 10].includes(pain) ||
      (temperature != null && !(Number.isFinite(temperature) && temperature >= 30 && temperature <= 45)) ||
      !["en", "ne", "roman"].includes(state?.language) ||
      !isText(details?.duration, 120) || !isText(details.existingConditions, 500) ||
      !isText(details.currentMedicines, 500) ||
      (details.age != null && !(Number.isInteger(details.age) && details.age >= 0 && details.age <= 130))) {
    return null;
  }

  const input = {
    notes, pain, temperature, language: state.language,
    duration: details.duration, age: details.age,
    existingConditions: details.existingConditions, currentMedicines: details.currentMedicines,
  };
  if (state.status === "pending" && answers === undefined) return input;
  if (state.status !== "follow_up" || !levels.includes(state.urgency) ||
      !Array.isArray(state.questions) || !Array.isArray(answers) ||
      answers.length < 1 || answers.length > 3 || answers.length !== state.questions.length ||
      !state.questions.every((question) => isText(question, 240)) ||
      !answers.every((answer) => isText(answer, 500))) return null;

  input.previousUrgency = state.urgency;
  input.followUp = state.questions.map((question, i) => ({ question, answer: answers[i].trim() }));
  return input;
}

export async function POST(request) {
  if (!sameOrigin(request)) {
    return json({ error: "Submit from MediBridge." }, 403);
  }
  try {
    const supabase = createClient(request);
    const { data: auth, error } = await supabase.auth.getUser();
    if (error || !auth?.user) return json({ error: "Please sign in again." }, 401);
    const userId = auth.user.id;
    if (!await hasPatientRole(supabase, userId)) return json({ error: "Patient access required." }, 403);
    const body = await readJson(request, 16000);
    if (typeof body?.checkInId !== "string" ||
        !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(body.checkInId)) {
      return json({ error: "Invalid check-in." }, 400);
    }

    const { data: row, error: readError } = await supabase.from("check_ins")
      .select("id, created_at, pain, temperature, notes, ai_review")
      .eq("patient_id", userId).eq("id", body.checkInId).maybeSingle();
    if (readError || !row) return json({ error: "Check-in unavailable." }, 404);
    const input = readInput(row, body.answers);
    if (!input) return json({ error: "Invalid or already completed check-in." }, 400);

    const floor = minimumUrgency(input, body.answers, row.ai_review.questions);
    let review;
    if (floor === "emergency") {
      review = localReview(input.language, floor, input.pain);
    } else {
      const { data: history, error: historyError } = await supabase.from("check_ins")
        .select("recorded_on, pain, temperature, notes")
        .eq("patient_id", userId)
        .lt("created_at", row.created_at)
        .order("recorded_on", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5);
      review = await recoveryReview(input, historyError ? [] : history ?? [], floor);
    }

    const stored = { ...review, details: row.ai_review.details, followUp: input.followUp };
    // Only this server write can attach generated output. The verified owner,
    // original creation time and phase must still match the RLS-scoped read.
    const { data: updated, error: writeError } = await createAdminClient().from("check_ins")
      .update({ ai_review: stored })
      .eq("patient_id", userId).eq("id", row.id).eq("created_at", row.created_at)
      .eq("ai_review->>status", row.ai_review.status)
      .select("id").maybeSingle();
    if (writeError || !updated) {
      if (review.status === "review") return json({ review, saved: false });
      return json({ error: "Could not save the follow-up questions." }, 409);
    }
    return json({ review, saved: true });
  } catch (error) {
    if (error instanceof RequestError) return json({ error: error.message }, error.status);
    return json({ error: "Recovery review unavailable." }, 503);
  }
}
