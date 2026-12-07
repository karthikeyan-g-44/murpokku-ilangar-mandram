import { Shield, User, Users } from 'lucide-react';
import { formatShortDate } from '../utils/format';

export default function AdminUsersView({ users, currentUserId, onToggleRole }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-600" />
          Member &amp; Role Management
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage registered members and Admin privileges across MURPOKKU ILANGAR MANDRAM.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {users.map((u) => {
          const isSelf = u.id === currentUserId;
          const isUserAdmin = u.role === 'admin';
          return (
            <div
              key={u.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 ${
                    isUserAdmin ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {isUserAdmin ? <Shield className="h-5 w-5" /> : <User className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 truncate">{u.username}</span>
                    {isSelf && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        You
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{u.email}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Joined {formatShortDate(u.created_at)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span
                  className={`text-xs font-semibold uppercase px-2.5 py-1 rounded-full ${
                    isUserAdmin
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {u.role}
                </span>
                {!isSelf && (
                  <button
                    type="button"
                    onClick={() => onToggleRole(u)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    {isUserAdmin ? 'Make Member' : 'Make Admin'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
