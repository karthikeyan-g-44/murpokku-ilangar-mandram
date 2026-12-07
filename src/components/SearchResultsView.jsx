import { FileText, Folder, Search, Eye, ArrowRight } from 'lucide-react';
import { formatDateTime, formatShortDate, truncateText } from '../utils/format';

export default function SearchResultsView({
  query,
  matchingFolders,
  matchingRecords,
  folderMap,
  onOpenFolder,
  onViewRecord,
  onClearSearch,
}) {
  const trimmed = query.trim();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Search className="h-5 w-5 text-blue-600" />
            Search Results for &ldquo;{trimmed}&rdquo;
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Found {matchingFolders.length} folder(s) and {matchingRecords.length} text record(s)
          </p>
        </div>
        <button
          type="button"
          onClick={onClearSearch}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          Clear Search
        </button>
      </div>

      {matchingFolders.length === 0 && matchingRecords.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Search className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No matching results</h3>
          <p className="text-sm text-slate-500 mt-1">
            Try searching with a different folder name, title, or keyword.
          </p>
        </div>
      ) : (
        <>
          {matchingFolders.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Matching Folders ({matchingFolders.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {matchingFolders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => onOpenFolder(folder.id)}
                    className="w-full text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-400 hover:shadow-md transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
                        <Folder className="h-6 w-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{folder.name}</div>
                        <div className="text-xs text-slate-500">
                          Created {formatShortDate(folder.created_at)}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 text-blue-600 shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {matchingRecords.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Matching Text Records ({matchingRecords.length})
              </h3>
              <div className="space-y-3">
                {matchingRecords.map((rec) => {
                  const parentFolder = folderMap.get(rec.folder_id);
                  return (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 hover:border-blue-300 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                            <h4 className="font-semibold text-slate-900 break-words">
                              {rec.title}
                            </h4>
                            {parentFolder && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                                <Folder className="h-3 w-3" />
                                {parentFolder.name}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 break-words">
                            {truncateText(rec.content, 180) || '(Empty content)'}
                          </p>
                          <p className="text-xs text-slate-400">
                            Updated {formatDateTime(rec.updated_at)} by {rec.updated_by_name}
                          </p>
                        </div>

                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onViewRecord(rec)}
                            className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium flex items-center gap-1.5"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </button>
                          {parentFolder && (
                            <button
                              type="button"
                              onClick={() => onOpenFolder(parentFolder.id)}
                              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
                            >
                              Open Folder
                            </button>
                          )}
                        </div>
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
