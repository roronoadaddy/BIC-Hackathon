"use client";

import { useRouter } from "next/navigation";
import Icon from "../../components/ui/icon";
import { Button, Heading, Input, card } from "../../components/ui/primitives";
import { useDemo } from "../../components/providers/demo-store";
import { createClient } from "../../lib/supabase/client";
import { DEMO_WEEKDAYS } from "../../constants/demo-data";
import { fieldValue, formSubmit } from "../../lib/forms";

export default function ProfileForm({ viewer }) {
  const router = useRouter();
  const {
    patient,
    setPatient,
    patientCity,
    setPatientCity,
    doctorName,
    setDoctorName,
    appointments,
    setAppointments,
    available,
    setAvailable,
    schedule,
    setSchedule,
    setNotice,
    setError,
    simulateOffline,
    goOfflineToggle,
  } = useDemo();
  const isDoctor = viewer === "doctor";

  async function logOut() {
    // Demo auth is optional: without Supabase credentials this still returns to the landing page.
    try {
      await createClient().auth.signOut();
    } catch {
      // Supabase is not configured in this environment.
    }
    router.push("/");
  }

  return (
    <>
      <Heading title={isDoctor ? "Profile" : "Settings"}>
        Manage your demo profile and session.
      </Heading>
      <div className="grid gap-4 lg:grid-cols-2">
        <form
          className={`${card} grid gap-4 p-5`}
          onSubmit={formSubmit((data) => {
            const name = fieldValue(data, "name");
            if (!name) {
              setError("Enter a name.");
              return;
            }
            if (isDoctor) {
              setDoctorName(name);
            } else {
              setAppointments((items) =>
                items.map((item) =>
                  item.patient === patient ? { ...item, patient: name } : item,
                ),
              );
              setPatient(name);
              setPatientCity(fieldValue(data, "city") || "City not set");
            }
            setNotice("Profile saved for this session.");
          })}
        >
          <Input
            label="Display name"
            name="name"
            value={isDoctor ? doctorName : patient}
          />
          {!isDoctor && (
            <Input label="City or municipality" name="city" value={patientCity} />
          )}
          {isDoctor && (
            <>
              <label className="flex min-h-12 items-center gap-3 font-bold">
                <input
                  checked={available}
                  onChange={(event) => setAvailable(event.target.checked)}
                  type="checkbox"
                />
                Accepting new appointments
              </label>
              <fieldset>
                <legend className="mb-1 font-bold">Typical availability</legend>
                <div className="flex flex-wrap gap-x-3">
                  {DEMO_WEEKDAYS.map((day) => (
                    <label className="flex min-h-11 items-center gap-2" key={day}>
                      <input
                        checked={schedule.includes(day)}
                        onChange={(event) =>
                          setSchedule((items) =>
                            event.target.checked
                              ? [...items, day]
                              : items.filter((value) => value !== day),
                          )
                        }
                        type="checkbox"
                      />
                      {day}
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          <Button type="submit">Save profile</Button>
        </form>

        <section className={`${card} grid content-start justify-items-start gap-3 p-5`}>
          <h2 className="text-lg font-extrabold">Demo session</h2>
          <p className="text-muted">
            Edits stay in this tab until you reload. No account or health information is
            stored on a server.
          </p>
          <Button
            kind="outline"
            onClick={() =>
              router.push(isDoctor ? "/patient/dashboard" : "/doctor/dashboard")
            }
          >
            Switch to {isDoctor ? "patient" : "doctor"} demo
          </Button>
          <Button kind="outline" onClick={goOfflineToggle}>
            {simulateOffline ? "End offline simulation" : "Simulate offline"}
          </Button>
          <Button kind="outline" onClick={logOut}>
            <Icon name="logout" size={17} /> Log out
          </Button>
        </section>
      </div>
    </>
  );
}
