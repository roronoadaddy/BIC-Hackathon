import Icon from "../../../components/ui/icon";
import DoctorBadge from "../../../components/ui/doctor-badge";
import DemoShell from "../../../components/demo/demo-shell";
import { Avatar, Badge, Tile, card, link } from "../../../components/ui/primitives";

export const metadata = {
  title: "Doctor demo",
  description: "A static fictional doctor account for the MediBridge demo.",
};

export default function DoctorDemoPage() {
  const stats = [
    ["Confirmed visits", "3", "calendar"],
    ["Pending requests", "2", "clock"],
    ["Flagged patients", "1", "pulse"],
  ];

  return (
    <DemoShell accountName="Dr. P. Shrestha" section="doctor">
      <div className="mb-6">
        <h1 className="text-[30px] font-extrabold tracking-[-.045em] sm:text-[36px]">
          Namaste, Dr. P. Shrestha <DoctorBadge approved demo />
        </h1>
        <p className="mt-1 text-muted">
          Review appointment requests and see which fictional patients may need follow-up.
        </p>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {stats.map(([label, count, icon]) => (
          <section className={`${card} p-5 transition-all hover:-translate-y-0.5 hover:border-[#5ba6bf]`} key={label}>
            <Tile icon={icon} />
            <p className="mt-3 font-bold text-muted">{label}</p>
            <p className="text-3xl font-extrabold">{count}</p>
          </section>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">Appointments</h2>
            <span className={`${link} text-muted`}>View all <Icon name="arrow" size={16} /></span>
          </div>
          <div className="grid gap-3">
            {[
              ["Anisha Rai", "Confirmed", "Monday, Jan 4", "9:00 AM"],
              ["Suman Gurung", "Pending", "Wednesday, Jan 6", "10:30 AM"],
            ].map(([name, status, date, time]) => (
              <article className={`${card} p-5 transition-all hover:border-[#5ba6bf] hover:bg-paper`} key={name}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar initials={name.split(" ").map((part) => part[0]).join("")} />
                    <div>
                      <p className="font-extrabold">{name}</p>
                      <p className="mt-0.5 text-muted">Fictional patient</p>
                    </div>
                  </div>
                  <Badge tone={status === "Confirmed" ? "mint" : "blue"}>
                    {status === "Confirmed" && <Icon name="check" size={12} />}
                    {status}
                  </Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 font-semibold">
                  <span className="flex items-center gap-2"><Icon name="calendar" size={16} />{date}</span>
                  <span className="flex items-center gap-2"><Icon name="clock" size={16} />{time}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section>
          <h2 className="flex min-h-11 items-center text-lg font-extrabold">Flagged check-ins</h2>
          <div className={`${card} grid gap-3 p-5 transition-all hover:border-[#5ba6bf] hover:bg-paper`}>
            <Badge tone="blue">Follow-up suggested</Badge>
            <strong>Anisha Rai</strong>
            <p className="text-muted">
              One or more check-ins reported pain of 7/10 or higher or a temperature of at least 38 °C.
            </p>
            <span className="inline-flex min-h-12 items-center justify-center rounded-xl border border-line bg-white px-4 py-2 text-sm font-extrabold text-muted">
              Demo patient details
            </span>
          </div>
        </section>
      </div>
    </DemoShell>
  );
}
