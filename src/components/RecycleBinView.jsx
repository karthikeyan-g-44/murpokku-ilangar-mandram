import { FileText, Folder, RotateCcw, Trash2 } from 'lucide-react';
import { formatDateTime } from '../utils/format';

export default function RecycleBinView({
  deletedFolders,
  deletedRecords,
  folderMap,
  isAdmin,
  currentUserId,
  onRestoreFolder,
  onPermanentDeleteFolder,
  onRestoreRecord,
  onPermanentDeleteRecord,
}) {
  const isEmpty = deletedFolders.length === 0 && deletedRecords.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
          <Trash2 className="h-5 w-5 text-blue-600" />
          Recycle Bin
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Recover accidentally deleted folders and text records, or permanently remove them.
        </p>
      </div>

      {isEmpty ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Trash2 className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">Recycle Bin is empty</h3>
          <p className="text-sm text-slate-500 mt-1">
            Deleted folders and text records will appear here so you can restore them anytime.
          </p>
        </div>
      ) : (
        <>
          {deletedFolders.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Deleted Folders ({deletedFolders.length})
              </h3>
              <div className="space-y-3">
                {deletedFolders.map((folder) => {
                  const canPermDelete = isAdmin || folder.created_by === currentUserId;
                  return (
                    <div
                      key={folder.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500 shrink-0">
                          <Folder className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{folder.name}</div>
                          <div className="text-xs text-slate-500">
                            Deleted {formatDateTime(folder.deleted_at)}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRestoreFolder(folder)}
                          className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium flex items-center justify-center gap-1.5"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Restore
                        </button>
                        {canPermDelete && (
                          <button
                            type="button"
                            onClick={() => onPermanentDeleteFolder(folder)}
                            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-medium flex items-center justify-center gap-1.5"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete Forever
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {deletedRecords.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Deleted Text Records ({deletedRecords.length})
              </h3>
              <div className="space-y-3">
                {deletedRecords.map((rec) => {
                  const parentFolder = folderMap.get(rec.folder_id);
                  const canPermDelete = isAdmin || rec.created_by === currentUserId;
                  return (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500 shrink-0">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 break-words">
                            {rec.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            Folder: {parentFolder?.name || 'Unknown'} &bull; Deleted{' '}
                            {formatDateTime(rec.deleted_at)}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRestoreRecord(rec)}
                          className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium flex items-center justify-center gap-1.5"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Restore
                        </button>
                        {canPermDelete && (
                          <button
                            type="button"
                            onClick={() => onPermanentDeleteRecord(rec)}
                            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-medium flex items-center justify-center gap-1.5"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete Forever
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
