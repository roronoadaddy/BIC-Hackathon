"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createClient } from "../../lib/supabase/client";
import { visitRequest } from "../../lib/visit";
import {
  dayOffset,
  formatDay,
  initialsOf,
  nepalMinutes,
  todayParts,
} from "../../lib/utils";
import {
  AVATAR_TONES,
  DOCTOR_AVATAR_BUCKET,
  SLOTS,
} from "../../constants/workspace";

const PortalContext = createContext(null);

export function usePortal() {
  const value = useContext(PortalContext);
  if (!value) throw new Error("usePortal must be used inside PortalProvider");
  return value;
}

// The database refuses things in words a patient can act on (see
// public.validate_booking and the appointment policies); the rest is mapped here.
function messageFor(error) {
  if (!error) return "Something went wrong. Please try again.";
  if (error.code === "23505") return "That time was just taken. Please pick another slot.";
  if (error.code === "23514") return error.message;
  if (error.code === "42501") return "That is not allowed on this appointment.";
  if (error.code === "23503") return "That record no longer exists.";
  if (error.code === "PGRST301" || /jwt/i.test(error.message ?? "")) {
    return "Your session has expired. Please log in again.";
  }

  return error.message || "Something went wrong. Please try again.";
}

function timeLabel(minutes) {
  const slot = SLOTS.find((item) => item.hours * 60 + item.minutes === minutes);
  if (slot) return slot.label;

  const hours = Math.floor(minutes / 60);
  const rest = String(minutes % 60).padStart(2, "0");
  const suffix = hours < 12 ? "AM" : "PM";

  return `${hours % 12 || 12}:${rest} ${suffix}`;
}

function isoDate([year, month, day]) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export default function PortalProvider({ today, children }) {
  // loading -> ready | signed-out | error. Every screen renders inside this, so
  // the three states are handled once, here.
  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [meId, setMeId] = useState(null);
  const [rows, setRows] = useState({
    profiles: [],
    doctors: [],
    availability: [],
    appointments: [],
    checks: [],
    emergencyRequests: [],
  });
  const [online, setOnline] = useState(true);
  const [simulateOffline, setSimulateOffline] = useState(false);

  const load = useCallback(async (includePhoto = false) => {
    const supabase = createClient();
    const { data: session } = await supabase.auth.getSession();

    if (!session?.session) {
      setStatus("signed-out");
      return;
    }

    const [
      profiles,
      doctors,
      availability,
      appointments,
      checks,
      emergencyRequests,
      doctorPatients,
      settings,
    ] = await Promise.all([
      supabase.from("profiles").select("id, full_name, role, city, created_at"),
      supabase
        .from("doctors")
        .select("id, specialty, place, years, keywords, accepting, approved, qualifications, bio, avatar_path"),
      supabase.from("doctor_availability").select("doctor_id, weekday"),
      supabase.from("appointments").select("id, patient_id, doctor_id, starts_at, status, appointment_intakes(patient_name, urgency, main_problem)"),
      supabase.from("check_ins").select("id, patient_id, recorded_on, pain, temperature, notes")
        .order("created_at"),
      supabase
        .from("emergency_requests")
        .select("id, location, stage, created_at, updated_at")
        .order("created_at", { ascending: false }),
      supabase.rpc("doctor_patient_names"),
      includePhoto
        ? supabase.from("account_settings").select("photo").eq("user_id", session.session.user.id).maybeSingle()
        : { data: null },
    ]);

    const failure = [
      profiles,
      doctors,
      availability,
      appointments,
      checks,
      emergencyRequests,
      doctorPatients,
      settings,
    ].find((result) => result.error);

    if (failure) {
      setLoadError(messageFor(failure.error));
      setStatus("error");
      return;
    }

    setMeId(session.session.user.id);
    const careTeamProfiles = (doctorPatients.data ?? []).map(({ id, full_name }) => ({
      id,
      full_name,
      role: "patient",
      city: null,
      created_at: null,
    }));
    setRows(previous => ({
      photo: includePhoto ? settings.data?.photo : previous.photo,
      profiles: [...(profiles.data ?? []), ...careTeamProfiles],
      doctors: (doctors.data ?? []).map((doctor) => ({
        ...doctor,
        avatarUrl: doctor.avatar_path
          ? supabase.storage
              .from(DOCTOR_AVATAR_BUCKET)
              .getPublicUrl(doctor.avatar_path).data.publicUrl
          : null,
      })),
      availability: availability.data ?? [],
      appointments: appointments.data ?? [],
      checks: checks.data ?? [],
      emergencyRequests: emergencyRequests.data ?? [],
    }));
    setLoadError("");
    setStatus("ready");
  }, []);

  // The first read happens after paint, so the workspace always shows its
  // loading state instead of HTML that differs between server and client.
  useEffect(() => {
    (async () => {
      await load(true);
    })();
    const { data: { subscription } } = createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setMeId(null);
        setStatus("signed-out");
      }
    });
    return () => subscription.unsubscribe();
  }, [load]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(""), 3800);
    return () => window.clearTimeout(id);
  }, [notice]);

  const value = useMemo(() => {
    const profilesById = new Map(rows.profiles.map((profile) => [profile.id, profile]));
    const me = meId ? (profilesById.get(meId) ?? null) : null;
    const isDoctor = me?.role === "doctor";

    const weekdaysByDoctor = new Map();
    for (const row of rows.availability) {
      const days = weekdaysByDoctor.get(row.doctor_id) ?? [];
      weekdaysByDoctor.set(row.doctor_id, [...days, row.weekday].sort((a, b) => a - b));
    }

    const allDoctors = rows.doctors
      .map((doctor, index) => {
        const profile = profilesById.get(doctor.id);

        return {
          ...doctor,
          approved: profile?.role === "doctor" && doctor.approved === true,
          name: profile?.full_name ?? "Doctor",
          city: profile?.city ?? "",
          initials: initialsOf(profile?.full_name),
          tone: AVATAR_TONES[index % AVATAR_TONES.length],
          weekdays: weekdaysByDoctor.get(doctor.id) ?? [],
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    const doctors = allDoctors.filter(
      (doctor) => profilesById.get(doctor.id)?.role === "doctor",
    );
    const doctorsById = new Map(allDoctors.map((doctor) => [doctor.id, doctor]));

    // RLS has already narrowed these to the rows this account may see, so no
    // screen has to filter by patient or doctor itself.
    const appointments = rows.appointments
      .map((row) => {
        const doctor = doctorsById.get(row.doctor_id);
        const patient = profilesById.get(row.patient_id);

        return {
          ...row,
          // PostgREST sends "...T03:15:00+00:00"; normalise so a slot can be
          // compared with the exact string startsAt() produces.
          starts_at: new Date(row.starts_at).toISOString(),
          day: dayOffset(today, row.starts_at),
          time: timeLabel(nepalMinutes(row.starts_at)),
          doctorName: doctor?.name ?? "Doctor",
          doctorApproved: doctor?.approved === true,
          doctorSpecialty: doctor?.specialty ?? "",
          doctorPlace: doctor?.place ?? "",
          doctorInitials: doctor?.initials ?? "",
          doctorAvatar: doctor?.avatarUrl ?? null,
          doctorTone: doctor?.tone ?? "bg-mist",
          patientName: row.appointment_intakes?.patient_name || patient?.full_name || "Patient",
          patientInitials: initialsOf(row.appointment_intakes?.patient_name || patient?.full_name),
        };
      })
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

    const checks = rows.checks
      .map((row) => ({ ...row, day: dayOffset(today, row.recorded_on) }))
      .sort((a, b) => a.recorded_on.localeCompare(b.recorded_on));

    const emergencyRequests = [...rows.emergencyRequests].sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );

    const patients = rows.profiles.filter(
      (profile) => profile.id !== meId && profile.role === "patient",
    );

    const myDoctor = isDoctor ? (doctorsById.get(meId) ?? null) : null;
    const onlineNow = online && !simulateOffline;

    function requireOnline() {
      if (onlineNow) return true;
      setError("You’re offline. Reconnect to try that again.");
      return false;
    }

    async function refresh() {
      await load(true);
    }

    // Every write goes through here: a failure becomes the banner message rather
    // than an exception nobody sees.
    async function attempt(run) {
      try {
        const result = await run();
        if (result?.error) {
          setError(messageFor(result.error));
          return false;
        }

        return true;
      } catch (thrown) {
        setError(messageFor(thrown instanceof Error ? { message: thrown.message } : null));
        return false;
      }
    }

    async function addAppointment(submission) {
      if (!requireOnline()) return null;
      const { id } = await visitRequest("", submission);
      setError("");
      setNotice("Booking request sent to the doctor.");
      // The booking already succeeded even if the subsequent refresh fails.
      await load().catch(() => setError("Booking saved. Reload to see your appointments."));
      return id;
    }

    async function updateAppointment(id, nextStatus) {
      if (!requireOnline()) return false;
      const supabase = createClient();
      let changed = 0;

      const ok = await attempt(async () => {
        const result = await supabase
          .from("appointments")
          .update({ status: nextStatus })
          .eq("id", id)
          .select("id");
        changed = result.data?.length ?? 0;

        return result;
      });

      if (!ok) return false;

      // Nothing matched: the row is gone, or the database refused the change.
      if (!changed) {
        setError("That request can no longer be changed. Reload to see its current status.");
        return false;
      }

      setError("");
      setNotice(`Appointment ${nextStatus.toLowerCase()}.`);
      await load();

      return true;
    }

    async function addCheckIn({ pain, temperature, notes, language, details }) {
      if (!requireOnline() || me?.role !== "patient") return null;
      const supabase = createClient();
      let created;
      const ok = await attempt(async () => {
        const result = await supabase.from("check_ins").insert({
          patient_id: meId,
          recorded_on: isoDate(todayParts()),
          pain,
          temperature,
          notes,
          ai_review: { status: "pending", language, details },
        }).select("id").single();
        created = result.data?.id;
        return result;
      });

      if (!ok || !created) return null;

      setError("");
      setNotice("Check-in saved.");
      await load();

      return created;
    }

    async function deleteCheckIn(id) {
      if (!requireOnline()) return false;
      const supabase = createClient();
      let deleted = 0;

      const ok = await attempt(async () => {
        const result = await supabase
          .from("check_ins")
          .delete()
          .eq("id", id)
          .select("id");
        deleted = result.data?.length ?? 0;

        return result;
      });

      if (!ok) return false;
      if (!deleted) {
        setError("That check-in is no longer available. Reload to see your current check-ins.");
        return false;
      }

      setError("");
      setNotice("Check-in deleted.");
      await load();

      return true;
    }

    async function createEmergencyRequest(location) {
      if (me?.role !== "patient") {
        setError("Only patients can create an emergency request.");
        return false;
      }
      if (!requireOnline()) return false;

      const cleanLocation = typeof location === "string" ? location.trim() : "";
      if (!cleanLocation) {
        setError("Enter a pickup location.");
        return false;
      }

      const supabase = createClient();
      let created = false;
      const ok = await attempt(async () => {
        const result = await supabase
          .from("emergency_requests")
          .insert({ patient_id: meId, location: cleanLocation })
          .select("id")
          .single();
        created = Boolean(result.data?.id);

        return result;
      });

      if (!ok) return false;
      if (!created) {
        setError("The emergency request was not saved. Please try again.");
        return false;
      }

      setError("");
      setNotice("Emergency request saved.");
      await load();

      return true;
    }

    async function advanceEmergencyRequest(id, currentStage) {
      if (me?.role !== "emergency") {
        setError("Only emergency staff can advance requests.");
        return false;
      }
      if (!Number.isInteger(currentStage) || currentStage < 0 || currentStage >= 3) {
        setError("This request cannot advance to another stage.");
        return false;
      }
      if (!requireOnline()) return false;

      const supabase = createClient();
      let changed = 0;
      const ok = await attempt(async () => {
        const result = await supabase
          .from("emergency_requests")
          .update({ stage: currentStage + 1 })
          .eq("id", id)
          .eq("stage", currentStage)
          .select("id");
        changed = result.data?.length ?? 0;

        return result;
      });

      if (!ok) return false;
      if (!changed) {
        setError("That request changed or is no longer available. Reload the queue and try again.");
        return false;
      }

      setError("");
      setNotice("Emergency request advanced.");
      await load();

      return true;
    }

    async function approveDoctor(id, approved) {
      if (me?.role !== "admin") {
        setError("Only admins can change doctor approval.");
        return false;
      }
      if (typeof approved !== "boolean") {
        setError("Choose a valid approval state.");
        return false;
      }
      if (!requireOnline()) return false;

      const supabase = createClient();
      let changed = 0;
      const ok = await attempt(async () => {
        const result = await supabase.rpc("set_doctor_approval", {
          doctor_id: id,
          is_approved: approved,
        });
        changed = result.data === true ? 1 : 0;

        return result;
      });

      if (!ok) return false;
      if (!changed) {
        setError("That doctor is no longer available. Reload the list and try again.");
        return false;
      }

      setError("");
      setNotice(approved ? "Doctor approved." : "Doctor approval removed.");
      await load();

      return true;
    }

    async function setUserRole(userId, nextRole) {
      if (me?.role !== "admin") {
        setError("Only admins can change user roles.");
        return false;
      }
      if (nextRole === "doctor") {
        setError("Create or link doctor accounts from Admin → Doctors.");
        return false;
      }
      if (!["patient", "admin", "emergency"].includes(nextRole)) {
        setError("Choose a valid user role.");
        return false;
      }
      if (!requireOnline()) return false;

      const supabase = createClient();
      let changed = false;
      const ok = await attempt(async () => {
        const result = await supabase.rpc("set_user_role", {
          target_user_id: userId,
          new_role: nextRole,
        });
        changed = result.data === true;

        return result;
      });

      if (!ok) return false;
      if (!changed) {
        setError("That user is no longer available. Reload the list and try again.");
        return false;
      }

      setError("");
      setNotice("User role updated.");
      await load();

      return true;
    }

    async function saveProfile({ full_name, city }) {
      if (!requireOnline()) return false;
      const supabase = createClient();
      const ok = await attempt(() =>
        supabase
          .from("profiles")
          .update(city === undefined ? { full_name } : { full_name, city })
          .eq("id", meId),
      );

      if (!ok) return false;

      setError("");
      setNotice("Profile saved.");
      await load();

      return true;
    }

    async function saveDoctorProfile({
      full_name,
      city,
      specialty,
      place,
      years,
      keywords,
    }) {
      if (me?.role !== "doctor") {
        setError("Only doctors can edit a professional profile.");
        return false;
      }
      if (!Number.isSafeInteger(years) || years < 0) {
        setError("Enter a valid number of years of experience.");
        return false;
      }
      if (!requireOnline()) return false;

      const supabase = createClient();
      let saved = false;
      const ok = await attempt(async () => {
        const result = await supabase.rpc("save_doctor_profile", {
          profile_name: full_name,
          profile_city: city,
          doctor_specialty: specialty,
          doctor_place: place,
          doctor_years: years,
          doctor_keywords: keywords,
        });
        saved = result.data === true;

        return result;
      });

      if (!ok) return false;
      if (!saved) {
        setError("The doctor profile could not be saved. Reload and try again.");
        return false;
      }

      setError("");
      setNotice("Profile saved. Admin approval is required before it appears publicly.");
      await load();

      return true;
    }

    async function setAccepting(accepting) {
      if (!requireOnline()) return false;
      const supabase = createClient();
      let changed = false;
      const ok = await attempt(async () => {
        const result = await supabase.rpc("set_doctor_accepting", {
          is_accepting: accepting,
        });
        changed = result.data === true;

        return result;
      });

      if (!ok) return false;
      if (!changed) {
        setError("The doctor profile is unavailable. Reload and try again.");
        return false;
      }

      setError("");
      setNotice(accepting ? "You are accepting new appointments." : "New appointments are paused.");
      await load();

      return true;
    }

    async function toggleWeekday(weekday, on) {
      if (!requireOnline()) return false;
      const supabase = createClient();
      const ok = await attempt(() =>
        on
          ? supabase.from("doctor_availability").insert({ doctor_id: meId, weekday })
          : supabase
              .from("doctor_availability")
              .delete()
              .eq("doctor_id", meId)
              .eq("weekday", weekday),
      );

      if (!ok) return false;

      setError("");
      setNotice("Availability saved.");
      await load();

      return true;
    }

    async function signOut() {
      // The portal only renders with credentials present, so this does not need
      // to survive a missing configuration.
      return await createClient().auth.signOut();
    }

    return {
      status,
      loadError,
      reload: refresh,
      error,
      setError,
      notice,
      setNotice,
      today,
      role: me?.role ?? "patient",
      isDoctor,
      me: me && { ...me, photo: rows.photo },
      profiles: rows.profiles,
      myDoctor,
      doctors,
      emergencyRequests,
      doctorById: (id) => doctorsById.get(id) ?? null,
      appointments,
      checks,
      patients,
      schedule: myDoctor?.weekdays ?? [],
      accepting: myDoctor?.accepting ?? false,
      dayLabel: (offset, options) => formatDay(today, offset, options),
      weekdayOf: (offset) => formatDay(today, offset, { weekday: "long" }),
      onlineNow,
      simulateOffline,
      goOfflineToggle() {
        setSimulateOffline((was) => !was);
        setError("");
      },
      requireOnline,
      addAppointment,
      updateAppointment,
      addCheckIn,
      deleteCheckIn,
      createEmergencyRequest,
      advanceEmergencyRequest,
      approveDoctor,
      setUserRole,
      saveProfile,
      saveDoctorProfile,
      setAccepting,
      toggleWeekday,
      signOut,
    };
  }, [
    rows,
    meId,
    today,
    status,
    loadError,
    error,
    notice,
    online,
    simulateOffline,
    load,
  ]);

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
