export default function AuthLayout({ children }) {
  return (
    <div className="min-h-dvh bg-paper px-4 py-8">
      <main className="mx-auto max-w-xl rounded-xl border border-line bg-white p-5 outline-none sm:p-8">
        {children}
      </main>
    </div>
  );
}
