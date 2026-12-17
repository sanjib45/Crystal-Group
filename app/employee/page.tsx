import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { LogoutButton } from '@/components/LogoutButton';
import { EmployeeDashboard } from '@/components/EmployeeDashboard';

export const instant = false;

export default async function EmployeePage() {
  const session = await getSession();
  if (!session || session.role !== 'employee') {
    redirect('/login');
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/85 px-4 py-3 sm:px-6 sm:py-4 shadow-sm backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-sky-700 text-white shadow-xs">
              <svg
                className="h-4 w-4 sm:h-5 sm:w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2L4 7v10l8 5 8-5V7l-8-5z" />
                <path d="M12 22V12" />
                <path d="M20 7l-8 5-8-5" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-sky-700">
                Crystal People · Team Pulse &amp; Performance · Employee
              </p>
              <h1 className="truncate text-base sm:text-xl font-bold tracking-tight text-slate-900">
                {session.name}{' '}
                <span className="hidden sm:inline text-sm font-normal text-slate-500">
                  ({session.department})
                </span>
              </h1>
            </div>
          </div>
          <div className="shrink-0">
            <LogoutButton />
          </div>
        </header>

        <EmployeeDashboard />
      </div>
    </main>
  );
}
