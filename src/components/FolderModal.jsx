import { useEffect, useState } from 'react';
import { FolderPlus, Globe, Loader2, Lock, Users, X } from 'lucide-react';
import { validateFolderName } from '../utils/format';

export default function FolderModal({
  isOpen,
  mode = 'create', // 'create' | 'rename' | 'share'
  initialFolder = null,
  allUsers = [],
  initialMembers = [],
  currentUserId,
  onSave,
  onClose,
}) {
  const [name, setName] = useState('');
  const [isShared, setIsShared] = useState(true);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(initialFolder?.name || '');
    setIsShared(initialFolder ? Boolean(initialFolder.is_shared) : true);
    setSelectedMemberIds(initialMembers.map((m) => m.user_id));
    setError('');
  }, [isOpen, initialFolder, initialMembers]);

  if (!isOpen) return null;

  const toggleMember = (userId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode !== 'share') {
      const check = validateFolderName(name);
      if (!check.valid) {
        setError(check.error);
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        is_shared: isShared,
        memberIds: selectedMemberIds,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save folder.');
    } finally {
      setSaving(false);
    }
  };

  const titles = {
    create: 'Create New Folder',
    rename: 'Rename Folder',
    share: `Folder Access: ${initialFolder?.name || ''}`,
  };

  const otherUsers = allUsers.filter((u) => u.id !== currentUserId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-blue-700 text-white">
          <div className="flex items-center gap-2.5">
            <FolderPlus className="h-5 w-5" />
            <h2 className="text-base sm:text-lg font-semibold truncate">{titles[mode]}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {mode !== 'share' && (
            <div>
              <label
                htmlFor="folder-name-input"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Folder Name
              </label>
              <input
                id="folder-name-input"
                type="text"
                autoFocus
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Meeting Minutes, Announcements, Projects"
                className="w-full min-h-[46px] rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
              />
            </div>
          )}

          {mode !== 'rename' && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700">
                Folder Visibility &amp; Sharing
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsShared(true)}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all min-h-[56px] ${
                    isShared
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Globe
                    className={`h-5 w-5 mt-0.5 shrink-0 ${
                      isShared ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">All Members</div>
                    <div className="text-xs text-slate-500">Shared with all Mandram members</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setIsShared(false)}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all min-h-[56px] ${
                    !isShared
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <Lock
                    className={`h-5 w-5 mt-0.5 shrink-0 ${
                      !isShared ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Restricted</div>
                    <div className="text-xs text-slate-500">Only selected members &amp; Admins</div>
                  </div>
                </button>
              </div>

              {!isShared && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <Users className="h-4 w-4 text-blue-600" />
                    Authorized Members
                  </div>
                  {otherUsers.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No other registered members found yet.
                    </p>
                  ) : (
                    <div className="max-h-40 overflow-y-auto space-y-1.5">
                      {otherUsers.map((u) => {
                        const checked = selectedMemberIds.includes(u.id);
                        return (
                          <label
                            key={u.id}
                            className="flex items-center gap-3 rounded-lg bg-white border border-slate-200 px-3 py-2.5 cursor-pointer hover:bg-blue-50/40"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMember(u.id)}
                              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium text-slate-800 truncate">
                                {u.username}
                              </div>
                              <div className="text-xs text-slate-500 truncate">{u.email}</div>
                            </div>
                            <span className="text-[11px] font-medium uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {u.role}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'create' ? 'Save Folder' : mode === 'rename' ? 'Update Name' : 'Save Access'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
