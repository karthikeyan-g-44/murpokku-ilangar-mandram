import { useEffect, useState } from 'react';
import { AlertTriangle, Eraser, FileText, Loader2, RefreshCw, Save, X } from 'lucide-react';
import { validateRecordInput, formatDateTime } from '../utils/format';

export default function TextRecordEditorModal({
  isOpen,
  mode = 'create', // 'create' | 'edit'
  folderName = '',
  initialRecord = null,
  onSave,
  onClose,
  onClearNotice,
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [expectedVersion, setExpectedVersion] = useState(1);
  const [error, setError] = useState('');
  const [conflictRecord, setConflictRecord] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialRecord?.title || '');
    setContent(initialRecord?.content || '');
    setExpectedVersion(initialRecord?.version ?? 1);
    setError('');
    setConflictRecord(null);
  }, [isOpen, initialRecord]);

  if (!isOpen) return null;

  // Clear ONLY clears the current unsaved input fields, never deletes saved records.
  const handleClear = () => {
    setTitle('');
    setContent('');
    setError('');
    onClearNotice?.();
  };

  const handleSubmit = async (e, forceOverwrite = false) => {
    e?.preventDefault();
    setError('');

    const check = validateRecordInput(title, content);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      const result = await onSave({
        title: check.title,
        content: check.content,
        expectedVersion: forceOverwrite ? conflictRecord?.version ?? expectedVersion : expectedVersion,
        forceOverwrite,
      });

      if (result?.conflict) {
        setConflictRecord(result.latestRecord);
        setError(
          `Another member (${result.latestRecord.updated_by_name}) updated this record while you were editing.`
        );
        return;
      }

      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save text record.');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadLatest = () => {
    if (!conflictRecord) return;
    setTitle(conflictRecord.title);
    setContent(conflictRecord.content);
    setExpectedVersion(conflictRecord.version);
    setConflictRecord(null);
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[90vh] rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-blue-700 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-5 w-5 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold truncate">
                {mode === 'create' ? 'Add New Information' : 'Edit Information'}
              </h2>
              {folderName && (
                <p className="text-xs text-blue-100 truncate">Folder: {folderName}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Close editor"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={(e) => handleSubmit(e, false)} className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium">{error}</p>
                {conflictRecord && (
                  <div className="mt-2.5 space-y-2 rounded-lg bg-white border border-red-200 p-3 text-xs text-slate-700">
                    <p className="font-semibold text-slate-900">
                      Latest Saved Version (v{conflictRecord.version}) by{' '}
                      {conflictRecord.updated_by_name} at{' '}
                      {formatDateTime(conflictRecord.updated_at)}
                    </p>
                    <p className="font-medium text-slate-800">Title: {conflictRecord.title}</p>
                    <p className="whitespace-pre-wrap max-h-24 overflow-y-auto text-slate-600">
                      {conflictRecord.content || '(Empty content)'}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleLoadLatest}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 flex items-center gap-1.5"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Load Latest Version
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSubmit(null, true)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-700"
                      >
                        Overwrite with My Changes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="record-title-input"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Text Title
            </label>
            <input
              id="record-title-input"
              type="text"
              autoFocus
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a clear title for this information..."
              className="w-full min-h-[48px] rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none"
            />
          </div>

          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="record-content-input"
                className="block text-sm font-medium text-slate-700"
              >
                Text Content
              </label>
              <span className="text-xs text-slate-400">{content.length.toLocaleString()} chars</span>
            </div>
            <textarea
              id="record-content-input"
              rows={10}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write or paste your text information here..."
              className="w-full flex-1 min-h-[220px] rounded-xl border border-slate-300 px-4 py-3 text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none resize-y leading-relaxed"
            />
          </div>

          {/* Action Buttons: Save, Clear, Cancel */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-slate-100 shrink-0">
            <button
              type="button"
              onClick={handleClear}
              disabled={saving}
              title="Clears only the current unsaved input fields"
              className="min-h-[46px] px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 active:bg-amber-200 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <Eraser className="h-4 w-4" />
              Clear Unsaved Input
            </button>

            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 disabled:bg-blue-400 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
