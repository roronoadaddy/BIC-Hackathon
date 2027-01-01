"use client";

import { saveSettings } from "../../lib/supabase/settings";
import { authenticatedFetch } from "../../lib/supabase/client";
import { useState } from "react";
import DoctorBadge from "../../components/ui/doctor-badge";
import ProfileDetails from "./profile-details";
import { Avatar, Button, Heading, Input, card } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { WEEKDAYS } from "../../constants/workspace";
import { fieldValue, formSubmit } from "../../lib/forms";
import { initialsOf } from "../../lib/utils";

export default function ProfileForm({ viewer }) {
  const {
    me,
    myDoctor,
    reload,
    schedule,
    accepting,
    saveProfile,
    saveDoctorProfile,
    setAccepting,
    toggleWeekday,
    setError,
  } = usePortal();
  const isDoctor = viewer === "doctor";
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  async function save(change) {
    if (saving || uploadingPhoto) return;
    setSaving(true);
    try { await change(); }
    finally { setSaving(false); }
  }
  const [photoNotice, setPhotoNotice] = useState("");
  const storedProfilePhoto = isDoctor ? myDoctor?.avatarUrl : me?.photo;

  async function chooseProfilePhoto(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || uploadingPhoto) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose an image file.");
      input.value = "";
      return;
    }
    const maxSize = isDoctor ? 5 * 1024 * 1024 : 2 * 1024 * 1024;
    if (file.size > maxSize) {
      setError(`Choose a profile image smaller than ${isDoctor ? "5" : "2"} MB.`);
      input.value = "";
      return;
    }

    if (isDoctor) {
      setUploadingPhoto(true);
      setPhotoNotice("");
      try {
        const formData = new FormData();
        formData.set("photo", file);
        const response = await authenticatedFetch("/api/doctor/avatar", {
          method: "POST",
          body: formData,
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.error || "The profile photo could not be saved.");
        }

        await reload();
        setError("");
        setPhotoNotice(result.message || "Profile photo updated and now public.");
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "The profile photo could not be saved. Please try again.",
        );
      } finally {
        setUploadingPhoto(false);
        input.value = "";
      }
      return;
    }

    setUploadingPhoto(true);
    setPhotoNotice("");
    try {
      // Keep the private thumbnail small and strip image metadata before storage.
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      try {
        const scale = Math.min(1, 192 / Math.max(bitmap.width, bitmap.height));
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      } finally {
        bitmap.close();
      }
      const photo = canvas.toDataURL("image/webp", 0.85);
      await saveSettings(me.id, { photo });
      await reload();
      setError("");
      setPhotoNotice("Private profile photo saved.");
    } catch {
      setError("Could not save your profile photo.");
    } finally {
      setUploadingPhoto(false);
      input.value = "";
    }
  }

  return (
    <>
      <Heading title="Profile">
        {isDoctor
          ? "Your public professional details and appointment availability."
          : "Your profile picture, display name and city."}
      </Heading>
      <section className={`${card} mb-4 flex flex-wrap items-center gap-4 p-5`}>
        <Avatar
          initials={initialsOf(me?.full_name)}
          size={56}
          src={storedProfilePhoto || undefined}
        />
        <div className="min-w-0 flex-1">
          <p className="font-extrabold">
            {isDoctor ? (
              <>
                {me?.full_name ?? "Doctor"}{" "}
                <DoctorBadge approved={myDoctor?.approved} />
              </>
            ) : (
              "Profile picture"
            )}
          </p>
          <p className="mt-1 text-sm text-muted">
            {isDoctor
              ? "PNG, JPG or WebP, up to 5 MB. Saved to your public doctor profile."
              : "PNG, JPG or WebP, up to 2 MB. Private to your account."}
          </p>
          <label className={`mt-3 inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-white px-4 py-2 text-sm font-extrabold hover:bg-paper ${uploadingPhoto ? "cursor-wait opacity-60" : "cursor-pointer"}`}>
            {uploadingPhoto ? "Uploading..." : "Choose image"}
            <input
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={saving || uploadingPhoto}
              onChange={chooseProfilePhoto}
              type="file"
            />
          </label>
          {photoNotice && <p className="mt-2 text-sm font-semibold text-muted" role="status">{photoNotice}</p>}
        </div>
      </section>
      {isDoctor && (
        <p className="mb-4 rounded-xl bg-mist p-4 text-sm font-semibold">
          Directory status: {myDoctor?.approved ? "Approved and public" : "Awaiting admin approval"}.
          Changes to your professional details need approval before they appear publicly.
        </p>
      )}
      {me?.id && <ProfileDetails key={me.id} userId={me.id} />}
      <div className="max-w-2xl">
        <form
          className={`${card} grid gap-4 p-5`}
          onSubmit={formSubmit((data) => {
            const name = fieldValue(data, "name");
            if (!name) {
              setError("Enter a name.");
              return;
            }

            if (isDoctor) {
              const years = Number(fieldValue(data, "years"));
              if (!Number.isSafeInteger(years) || years < 0) {
                setError("Enter a valid number of years of experience.");
                return;
              }

              save(() => saveDoctorProfile({
                full_name: name,
                city: fieldValue(data, "city"),
                specialty: fieldValue(data, "specialty"),
                place: fieldValue(data, "place"),
                years,
                keywords: fieldValue(data, "keywords"),
              }));
              return;
            }

            save(() => saveProfile({
              full_name: name,
              city: fieldValue(data, "city") || null,
            }));
          })}
        >
          <Input label="Display name" name="name" value={me?.full_name ?? ""} />
          {isDoctor ? (
            <>
              <Input
                label="City or municipality"
                name="city"
                required={false}
                value={me?.city ?? ""}
              />
              <Input
                label="Specialty"
                name="specialty"
                placeholder="For example, General Physician"
                value={myDoctor?.specialty === "Not provided" ? "" : myDoctor?.specialty ?? ""}
              />
              <Input
                label="Workplace or practice location"
                name="place"
                placeholder="Clinic or hospital and city"
                value={myDoctor?.place === "Not provided" ? "" : myDoctor?.place ?? ""}
              />
              <Input
                label="Years of experience"
                min={0}
                name="years"
                step={1}
                type="number"
                value={myDoctor?.years ?? 0}
              />
              <Input
                label="Search terms"
                name="keywords"
                placeholder="Specialties or services patients can search"
                required={false}
                value={myDoctor?.keywords ?? ""}
              />
            </>
          ) : (
            <Input label="City or municipality" name="city" value={me?.city ?? ""} />
          )}
          {isDoctor && (
            <>
              <label className="flex min-h-12 items-center gap-3 font-bold">
                <input
                  checked={accepting}
                  disabled={saving || uploadingPhoto}
                  onChange={(event) => save(() => setAccepting(event.target.checked))}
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
                        disabled={saving || uploadingPhoto}
                        onChange={(event) => save(() => toggleWeekday(weekday, event.target.checked))}
                        type="checkbox"
                      />
                      {day}
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          <Button type="submit" disabled={saving || uploadingPhoto}>{saving ? "Saving…" : "Save profile"}</Button>
        </form>
      </div>
    </>
  );
}
