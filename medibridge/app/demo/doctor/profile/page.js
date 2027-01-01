"use client";

import { useState } from "react";
import ProfileDetails from "../../../../features/profile/profile-details";
import DemoShell from "../../../../components/demo/demo-shell";
import Icon from "../../../../components/ui/icon";
import DoctorBadge from "../../../../components/ui/doctor-badge";
import { Avatar, Button, Heading, card } from "../../../../components/ui/primitives";

export default function DoctorDemoProfilePage() {
  const [name, setName] = useState("Dr. P. Shrestha");
  const [photo, setPhoto] = useState("");

  function choosePhoto(event) {
    const file = event.target.files?.[0];
    if (!file?.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  }

  return (
    <DemoShell accountName={name} section="doctor">
      <Heading title="Profile">Edit the fictional demo profile shown in this workspace.</Heading>
      <section className={`${card} grid gap-5 p-5 sm:p-6 md:grid-cols-[240px_1fr]`}>
        <div className="grid place-items-center rounded-2xl bg-paper p-5">
          <Avatar initials={name.replace(/^Dr\. /, "").split(" ").map((part) => part[0]).join("").slice(0, 2)} src={photo || undefined} size={56} />
          <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 font-bold hover:bg-mist">
            <Icon name="upload" size={17} /> Choose photo
            <input accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={choosePhoto} type="file" />
          </label>
        </div>
        <div className="grid content-start gap-4">
          <p className="font-extrabold">{name} <DoctorBadge approved demo /></p>
          <label className="grid gap-2 font-bold">
            Display name
            <input className="min-h-12 rounded-xl border border-line bg-white px-3" value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <div className="grid gap-1 rounded-xl bg-paper p-4 text-sm">
            <span className="font-extrabold">Demo account</span>
            <span className="text-muted">Fictional profile · No settings or account data are changed.</span>
          </div>
          <Button className="w-fit" onClick={() => setName(name.trim() || "Dr. P. Shrestha")} type="button">Apply</Button>
        </div>
      </section>
      <ProfileDetails demo />
    </DemoShell>
  );
}
