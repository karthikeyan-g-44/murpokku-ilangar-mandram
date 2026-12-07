import { Clock, Edit3, Eye, FileText, Folder } from 'lucide-react';
import { formatDateTime, truncateText } from '../utils/format';

export default function RecentlyUpdatedView({
  records,
  folderMap,
  onViewRecord,
  onEditRecord,
  onOpenFolder,
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
          <Clock className="h-5 w-5 text-blue-600" />
          Recently Updated Records
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Latest text updates across your accessible folders
        </p>
      </div>

      {records.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No records yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Open any folder and add new text information to see recent activity here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const folder = folderMap.get(rec.folder_id);
            return (
              <div
                key={rec.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 hover:border-blue-300 transition-all shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                      <h3 className="font-semibold text-slate-900 break-words">{rec.title}</h3>
                      {folder && (
                        <button
                          type="button"
                          onClick={() => onOpenFolder(folder.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 hover:bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700 transition-colors"
                        >
                          <Folder className="h-3 w-3" />
                          {folder.name}
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 break-words">
                      {truncateText(rec.content, 160) || '(Empty content)'}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                      <span>
                        Modified: <strong className="text-slate-700">{formatDateTime(rec.updated_at)}</strong>
                      </span>
                      <span>
                        By: <strong className="text-slate-700">{rec.updated_by_name}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewRecord(rec)}
                      className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium flex items-center justify-center gap-1.5"
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditRecord(rec)}
                      className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center justify-center gap-1.5"
                    >
                      <Edit3 className="h-4 w-4" />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
