import Link from "next/link";
import Icon from "../ui/icon";

export default function AccountPreferenceLinks({ profileHref, personalizationHref, helpHref, onNavigate }) {
  return (
    <nav aria-label="Account preferences">
      {[
        { href: profileHref, label: "Profile & settings", icon: "user" },
        { href: personalizationHref, label: "Personalization", icon: "spark" },
        { href: helpHref, label: "Help & support", icon: "help" },
      ].filter((item) => item.href).map((item) => (
        <Link aria-label={item.label} className="flex min-h-11 items-center gap-3 rounded-lg px-2 font-bold transition-colors hover:bg-paper" href={item.href} key={item.href} onClick={onNavigate}>
          <Icon name={item.icon} size={18} />{item.label}
        </Link>
      ))}
    </nav>
  );
}
