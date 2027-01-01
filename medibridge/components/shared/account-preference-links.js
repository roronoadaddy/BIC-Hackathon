import Link from "next/link";
import Icon from "../ui/icon";

export default function AccountPreferenceLinks({ profileHref, settingsHref, personalizationHref, helpHref, onNavigate }) {
  return (
    <nav aria-label="Account preferences">
      {[
        { href: profileHref, label: "Profile", icon: "user" },
        { href: settingsHref, label: "Settings", icon: "settings" },
        { href: personalizationHref, label: "Personalization", icon: "spark" },
        { href: helpHref, label: "Help & support", icon: "help" },
      ].filter((item) => item.href).map((item) => (
        <Link aria-label={item.label} className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold hover:bg-paper" href={item.href} key={item.href} onClick={onNavigate}>
          <Icon name={item.icon} size={18} />{item.label}
        </Link>
      ))}
    </nav>
  );
}
