import Link from "next/link";
import Image from "next/image";

export default function RoleLayout({ role, navigation, children }) {
  return (
    <div className="role-shell">
      <aside className="role-sidebar">
        <Link className="brand" href="/">
          <Image src="/logo.svg" alt="" width={34} height={34} />
          MediBridge
        </Link>
        <nav aria-label={`${role} navigation`}>
          {navigation.map((item) => (
            <Link href={item.href} key={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="role-content">{children}</main>
    </div>
  );
}
