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
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              Crystal People (Lite) · Employee Portal
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              {session.name}{' '}
              <span className="text-sm font-normal text-slate-500">
                ({session.department})
              </span>
            </h1>
          </div>
          <LogoutButton />
        </header>

        <EmployeeDashboard />
      </div>
    </main>
  );
}
