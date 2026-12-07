import { Database, FolderLock, KeyRound, Terminal } from 'lucide-react';

export default function SetupGuide() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-blue-100 shadow-xl overflow-hidden">
        <div className="bg-blue-700 px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <Database className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                MURPOKKU ILANGAR MANDRAM
              </h1>
              <p className="text-blue-100 text-sm">Supabase Connection Setup Required</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5 text-slate-700">
          <p className="text-sm sm:text-base leading-relaxed">
            Your React &amp; Tailwind CSS frontend is ready! To enable multi-user authentication,
            cloud PostgreSQL storage, Row Level Security, and real-time sync, connect your
            Supabase project:
          </p>

          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <Terminal className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div className="text-sm space-y-1">
                <p className="font-semibold text-slate-900">
                  1. Run the SQL Schema in Supabase
                </p>
                <p className="text-slate-600">
                  Open your Supabase Dashboard &rarr; <strong>SQL Editor</strong> and run the
                  contents of <code className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">supabase/schema.sql</code>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <KeyRound className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div className="text-sm space-y-1">
                <p className="font-semibold text-slate-900">
                  2. Add Your Public Keys to <code className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">.env</code>
                </p>
                <p className="text-slate-600">
                  Copy <code className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">.env.example</code> to{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">.env</code> and set{' '}
                  <code className="px-1 py-0.5 rounded bg-slate-200 text-slate-800">VITE_SUPABASE_URL</code> and{' '}
                  <code className="px-1 py-0.5 rounded bg-slate-200 text-slate-800">VITE_SUPABASE_ANON_KEY</code>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <FolderLock className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div className="text-sm space-y-1">
                <p className="font-semibold text-slate-900">
                  3. Restart the Dev Server
                </p>
                <p className="text-slate-600">
                  Run <code className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">npm run dev</code> and
                  register your first account (the first user automatically becomes Admin).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
