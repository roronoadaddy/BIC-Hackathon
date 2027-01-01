"use client";

import { useRouter } from "next/navigation";
import Icon from "../../components/ui/icon";
import { Button, Heading, Input, card } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { WEEKDAYS } from "../../constants/workspace";
import { fieldValue, formSubmit } from "../../lib/forms";

export default function ProfileForm({ viewer }) {
  const router = useRouter();
  const {
    me,
    schedule,
    accepting,
    saveProfile,
    setAccepting,
    toggleWeekday,
    setError,
    simulateOffline,
    goOfflineToggle,
    signOut,
  } = usePortal();
  const isDoctor = viewer === "doctor";

  async function logOut() {
    await signOut();
    router.push("/");
  }

  return (
    <>
      <Heading title={isDoctor ? "Profile" : "Settings"}>
        {isDoctor
          ? "Your name in the directory and the days you accept appointments."
          : "Your name and city, as they appear across MediBridge."}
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
              saveProfile({ full_name: name });
              return;
            }

            saveProfile({
              full_name: name,
              city: fieldValue(data, "city") || "City not set",
            });
          })}
        >
          <Input label="Display name" name="name" value={me?.full_name ?? ""} />
          {!isDoctor && (
            <Input label="City or municipality" name="city" value={me?.city ?? ""} />
          )}
          {isDoctor && (
            <>
              <label className="flex min-h-12 items-center gap-3 font-bold">
                <input
                  checked={accepting}
                  onChange={(event) => setAccepting(event.target.checked)}
                  type="checkbox"
                />
                Accepting new appointments
              </label>
              <fieldset>
                <legend className="mb-1 font-bold">Typical availability</legend>
                <div className="flex flex-wrap gap-x-3">
                  {WEEKDAYS.map((day, weekday) => (
                    <label className="flex min-h-11 items-center gap-2" key={day}>
                      <input
                        checked={schedule.includes(weekday)}
                        onChange={(event) => toggleWeekday(weekday, event.target.checked)}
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
          <h2 className="text-lg font-extrabold">Session</h2>
          <p className="text-muted">Your details are saved to your account.</p>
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
