import { Link, Outlet } from 'react-router';

export function AppLayout() {
  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4">
          <Link
            to="/"
            className="rounded-sm font-serif text-3xl text-primary focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Mini Trader
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Outlet />
      </main>
    </>
  );
}
