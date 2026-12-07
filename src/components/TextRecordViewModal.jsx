import { Calendar, Clock, Edit3, FileText, Trash2, User, X } from 'lucide-react';
import { formatDateTime } from '../utils/format';

export default function TextRecordViewModal({
  record,
  folderName = '',
  canEdit = true,
  onEdit,
  onDelete,
  onClose,
}) {
  if (!record) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-2xl h-[90dvh] sm:h-auto sm:max-h-[90vh] rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-blue-700 text-white shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold break-words">{record.title}</h2>
              {folderName && (
                <p className="text-xs text-blue-100 mt-0.5 truncate">Folder: {folderName}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white transition-colors shrink-0"
            aria-label="Close viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Metadata Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-blue-600 shrink-0" />
            <span>
              Created by <strong className="text-slate-800">{record.created_by_name}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
            <span>Created: {formatDateTime(record.created_at)}</span>
          </div>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-slate-400 shrink-0" />
            <span>
              Last modified by <strong className="text-slate-800">{record.updated_by_name}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Modified: {formatDateTime(record.updated_at)}</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {record.content ? (
            <div className="whitespace-pre-wrap break-words text-base text-slate-800 leading-relaxed font-normal">
              {record.content}
            </div>
          ) : (
            <p className="text-sm italic text-slate-400">No text content in this record.</p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 bg-slate-50 border-t border-slate-200 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>

          {canEdit && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(record);
                }}
                className="flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-sm font-medium flex items-center justify-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(record);
                }}
                className="flex-1 sm:flex-none min-h-[46px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Edit3 className="h-4 w-4" />
                Edit
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
