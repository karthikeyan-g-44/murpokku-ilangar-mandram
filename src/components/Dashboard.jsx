import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Radio,
  Search,
  Share2,
  Shield,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatShortDate, truncateText } from '../utils/format';
import ConfirmModal from './ConfirmModal';
import FolderModal from './FolderModal';
import TextRecordEditorModal from './TextRecordEditorModal';
import TextRecordViewModal from './TextRecordViewModal';
import SearchResultsView from './SearchResultsView';
import RecentlyUpdatedView from './RecentlyUpdatedView';
import RecycleBinView from './RecycleBinView';
import AdminUsersView from './AdminUsersView';

export default function Dashboard() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { showToast } = useToast();

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState('folders'); // 'folders' | 'recent' | 'bin' | 'admin'
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Data state
  const [folders, setFolders] = useState([]);
  const [records, setRecords] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [folderMembers, setFolderMembers] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  // Modal state
  const [folderModal, setFolderModal] = useState({
    open: false,
    mode: 'create', // 'create' | 'rename' | 'share'
    folder: null,
  });
  const [recordEditor, setRecordEditor] = useState({
    open: false,
    mode: 'create', // 'create' | 'edit'
    record: null,
  });
  const [viewingRecord, setViewingRecord] = useState(null);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Delete',
    variant: 'danger',
    loading: false,
    onConfirm: null,
  });

  const currentUsername = profile?.username || user?.email?.split('@')[0] || 'Member';

  const fetchAllData = useCallback(async () => {
    if (!supabase) return;
    try {
      const [foldersRes, recordsRes, profilesRes, membersRes] = await Promise.all([
        supabase.from('folders').select('*').order('created_at', { ascending: false }),
        supabase.from('text_records').select('*').order('updated_at', { ascending: false }),
        supabase.from('profiles').select('*').order('username', { ascending: true }),
        supabase.from('folder_members').select('*'),
      ]);

      if (foldersRes.error) throw foldersRes.error;
      if (recordsRes.error) throw recordsRes.error;
      if (profilesRes.error) throw profilesRes.error;
      if (membersRes.error) throw membersRes.error;

      setFolders(foldersRes.data || []);
      setRecords(recordsRes.data || []);
      setProfiles(profilesRes.data || []);
      setFolderMembers(membersRes.data || []);
    } catch (err) {
      console.error('Failed to load data:', err);
      showToast(err?.message || 'Failed to load data from database.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Supabase Realtime Subscription
  useEffect(() => {
    if (!supabase) return;

    const channel = supabase
      .channel('mandram-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'folders' },
        () => fetchAllData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'text_records' },
        () => fetchAllData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'folder_members' },
        () => fetchAllData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => fetchAllData()
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAllData]);

  // Derived data
  const activeFolders = useMemo(
    () => folders.filter((f) => !f.is_deleted),
    [folders]
  );

  const deletedFolders = useMemo(
    () => folders.filter((f) => f.is_deleted),
    [folders]
  );

  const folderMap = useMemo(() => {
    const map = new Map();
    folders.forEach((f) => map.set(f.id, f));
    return map;
  }, [folders]);

  const activeRecords = useMemo(
    () =>
      records.filter((r) => {
        if (r.is_deleted) return false;
        const parent = folderMap.get(r.folder_id);
        return parent && !parent.is_deleted;
      }),
    [records, folderMap]
  );

  const deletedRecords = useMemo(
    () => records.filter((r) => r.is_deleted),
    [records]
  );

  const recordCountByFolder = useMemo(() => {
    const counts = new Map();
    activeRecords.forEach((r) => {
      counts.set(r.folder_id, (counts.get(r.folder_id) || 0) + 1);
    });
    return counts;
  }, [activeRecords]);

  const selectedFolder = useMemo(
    () => activeFolders.find((f) => f.id === selectedFolderId) || null,
    [activeFolders, selectedFolderId]
  );

  const selectedFolderRecords = useMemo(
    () => activeRecords.filter((r) => r.folder_id === selectedFolderId),
    [activeRecords, selectedFolderId]
  );

  const recycleBinCount = deletedFolders.length + deletedRecords.length;

  // Search filtering
  const isSearching = searchQuery.trim().length > 0;
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { folders: [], records: [] };
    return {
      folders: activeFolders.filter((f) => f.name.toLowerCase().includes(q)),
      records: activeRecords.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.content || '').toLowerCase().includes(q)
      ),
    };
  }, [searchQuery, activeFolders, activeRecords]);

  // Helper: check if user can manage folder settings (creator or admin)
  const canManageFolder = (folder) =>
    Boolean(folder && (isAdmin || folder.created_by === user?.id));

  // Folder CRUD Handlers
  const handleSaveFolder = async ({ name, is_shared, memberIds }) => {
    if (folderModal.mode === 'create') {
      const { data: newFolder, error } = await supabase
        .from('folders')
        .insert({
          name,
          is_shared,
          created_by: user.id,
          created_by_name: currentUsername,
        })
        .select()
        .single();

      if (error) throw error;

      if (!is_shared && memberIds.length > 0) {
        const rows = memberIds.map((uid) => ({
          folder_id: newFolder.id,
          user_id: uid,
          can_edit: true,
        }));
        const { error: memErr } = await supabase.from('folder_members').insert(rows);
        if (memErr) throw memErr;
      }

      showToast(`Folder "${name}" created.`, 'success');
      await fetchAllData();
      setSelectedFolderId(newFolder.id);
      setActiveTab('folders');
      setSearchQuery('');
    } else if (folderModal.mode === 'rename' && folderModal.folder) {
      const { error } = await supabase
        .from('folders')
        .update({ name })
        .eq('id', folderModal.folder.id);

      if (error) throw error;
      showToast(`Folder renamed to "${name}".`, 'success');
      await fetchAllData();
    } else if (folderModal.mode === 'share' && folderModal.folder) {
      const fid = folderModal.folder.id;
      const { error: updErr } = await supabase
        .from('folders')
        .update({ is_shared })
        .eq('id', fid);
      if (updErr) throw updErr;

      const { error: delErr } = await supabase
        .from('folder_members')
        .delete()
        .eq('folder_id', fid);
      if (delErr) throw delErr;

      if (!is_shared && memberIds.length > 0) {
        const rows = memberIds.map((uid) => ({
          folder_id: fid,
          user_id: uid,
          can_edit: true,
        }));
        const { error: insErr } = await supabase.from('folder_members').insert(rows);
        if (insErr) throw insErr;
      }

      showToast('Folder sharing settings updated.', 'success');
      await fetchAllData();
    }
  };

  const requestSoftDeleteFolder = (folder) => {
    setConfirmState({
      open: true,
      title: 'Move Folder to Recycle Bin?',
      message: `Are you sure you want to delete "${folder.name}"? It will be moved to the Recycle Bin where it can be restored later.`,
      confirmLabel: 'Move to Recycle Bin',
      variant: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          const { error } = await supabase
            .from('folders')
            .update({
              is_deleted: true,
              deleted_at: new Date().toISOString(),
              deleted_by: user.id,
            })
            .eq('id', folder.id);
          if (error) throw error;

          if (selectedFolderId === folder.id) {
            setSelectedFolderId(null);
          }
          showToast(`Folder "${folder.name}" moved to Recycle Bin.`, 'info');
          await fetchAllData();
        } catch (err) {
          showToast(err?.message || 'Failed to delete folder.', 'error');
        } finally {
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
        }
      },
    });
  };

  // Text Record CRUD Handlers
  const handleSaveRecord = async ({ title, content, expectedVersion, forceOverwrite }) => {
    if (recordEditor.mode === 'create') {
      const { error } = await supabase.from('text_records').insert({
        folder_id: selectedFolderId,
        title,
        content,
        created_by: user.id,
        created_by_name: currentUsername,
        updated_by: user.id,
        updated_by_name: currentUsername,
      });
      if (error) throw error;
      showToast(`"${title}" saved!`, 'success');
      await fetchAllData();
      return { conflict: false };
    }

    // Edit existing record with optimistic concurrency control
    const targetId = recordEditor.record.id;
    let query = supabase
      .from('text_records')
      .update({
        title,
        content,
        updated_by: user.id,
        updated_by_name: currentUsername,
      })
      .eq('id', targetId);

    if (!forceOverwrite) {
      query = query.eq('version', expectedVersion);
    }

    const { data, error } = await query.select().maybeSingle();
    if (error) throw error;

    if (!data && !forceOverwrite) {
      // Version mismatch — fetch latest record to show user
      const { data: latest, error: fetchErr } = await supabase
        .from('text_records')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();

      if (fetchErr || !latest) {
        throw new Error('This record was modified or deleted by another user.');
      }
      return { conflict: true, latestRecord: latest };
    }

    showToast(`"${title}" updated!`, 'success');
    await fetchAllData();
    return { conflict: false };
  };

  const requestSoftDeleteRecord = (record) => {
    setConfirmState({
      open: true,
      title: 'Delete Text Record?',
      message: `Move "${record.title}" to the Recycle Bin? You can restore it later if needed.`,
      confirmLabel: 'Move to Recycle Bin',
      variant: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          const { error } = await supabase
            .from('text_records')
            .update({
              is_deleted: true,
              deleted_at: new Date().toISOString(),
              deleted_by: user.id,
            })
            .eq('id', record.id);
          if (error) throw error;

          showToast(`"${record.title}" moved to Recycle Bin.`, 'info');
          await fetchAllData();
        } catch (err) {
          showToast(err?.message || 'Failed to delete record.', 'error');
        } finally {
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
        }
      },
    });
  };

  // Recycle Bin Actions
  const handleRestoreFolder = async (folder) => {
    try {
      const { error } = await supabase
        .from('folders')
        .update({ is_deleted: false, deleted_at: null, deleted_by: null })
        .eq('id', folder.id);
      if (error) throw error;
      showToast(`Folder "${folder.name}" restored.`, 'success');
      await fetchAllData();
    } catch (err) {
      showToast(err?.message || 'Failed to restore folder.', 'error');
    }
  };

  const handleRestoreRecord = async (rec) => {
    try {
      const parent = folderMap.get(rec.folder_id);
      if (parent?.is_deleted) {
        await supabase
          .from('folders')
          .update({ is_deleted: false, deleted_at: null, deleted_by: null })
          .eq('id', parent.id);
      }

      const { error } = await supabase
        .from('text_records')
        .update({ is_deleted: false, deleted_at: null, deleted_by: null })
        .eq('id', rec.id);
      if (error) throw error;
      showToast(`"${rec.title}" restored.`, 'success');
      await fetchAllData();
    } catch (err) {
      showToast(err?.message || 'Failed to restore record.', 'error');
    }
  };

  const handlePermanentDeleteFolder = (folder) => {
    setConfirmState({
      open: true,
      title: 'Permanently Delete Folder?',
      message: `This will permanently delete "${folder.name}" and all text records inside it. This action cannot be undone.`,
      confirmLabel: 'Delete Forever',
      variant: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          const { error } = await supabase.from('folders').delete().eq('id', folder.id);
          if (error) throw error;
          showToast(`Folder "${folder.name}" permanently deleted.`, 'info');
          await fetchAllData();
        } catch (err) {
          showToast(err?.message || 'Failed to permanently delete folder.', 'error');
        } finally {
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
        }
      },
    });
  };

  const handlePermanentDeleteRecord = (rec) => {
    setConfirmState({
      open: true,
      title: 'Permanently Delete Text Record?',
      message: `This will permanently delete "${rec.title}". This action cannot be undone.`,
      confirmLabel: 'Delete Forever',
      variant: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, loading: true }));
        try {
          const { error } = await supabase.from('text_records').delete().eq('id', rec.id);
          if (error) throw error;
          showToast(`"${rec.title}" permanently deleted.`, 'info');
          await fetchAllData();
        } catch (err) {
          showToast(err?.message || 'Failed to permanently delete record.', 'error');
        } finally {
          setConfirmState((prev) => ({ ...prev, open: false, loading: false }));
        }
      },
    });
  };

  // Admin Role Toggle
  const handleToggleUserRole = async (targetUser) => {
    const newRole = targetUser.role === 'admin' ? 'member' : 'admin';
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', targetUser.id);
      if (error) throw error;
      showToast(`${targetUser.username} is now ${newRole.toUpperCase()}.`, 'success');
      await fetchAllData();
    } catch (err) {
      showToast(err?.message || 'Failed to update user role.', 'error');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      showToast('Signed out.', 'info');
    } catch (err) {
      showToast(err?.message || 'Failed to sign out.', 'error');
    }
  };

  const openFolderById = (folderId) => {
    setSelectedFolderId(folderId);
    setActiveTab('folders');
    setSearchQuery('');
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  };

  const navItems = [
    { id: 'folders', label: 'All Folders', icon: Folder },
    { id: 'recent', label: 'Recently Updated', icon: Clock },
    { id: 'bin', label: 'Recycle Bin', icon: Trash2, badge: recycleBinCount },
    ...(isAdmin ? [{ id: 'admin', label: 'Members & Roles', icon: Users }] : []),
  ];

  // Sidebar Content (shared between Desktop fixed sidebar & Mobile drawer)
  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-blue-900 text-white">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-blue-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 shrink-0">
            <FolderOpen className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold tracking-wide leading-tight">
              MURPOKKU ILANGAR MANDRAM
            </h1>
            <p className="text-[11px] text-blue-200 mt-0.5">Text File Explorer</p>
          </div>
        </div>
      </div>

      {/* Primary Nav */}
      <nav className="px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id && (item.id !== 'folders' || !selectedFolderId);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (item.id !== 'folders') setSelectedFolderId(null);
                else setSelectedFolderId(null);
                setSearchQuery('');
                setMobileMenuOpen(false);
              }}
              className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-white text-blue-900 shadow-sm font-semibold'
                  : 'text-blue-100 hover:bg-blue-800/70'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {item.label}
              </span>
              {item.badge > 0 && (
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    isActive ? 'bg-blue-100 text-blue-900' : 'bg-blue-800 text-blue-100'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quick Folder Tree */}
      <div className="flex-1 overflow-y-auto px-3 py-2 border-t border-blue-800/70">
        <div className="flex items-center justify-between px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-blue-200">
          <span>Folders ({activeFolders.length})</span>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setFolderModal({ open: true, mode: 'create', folder: null });
            }}
            className="rounded-md p-1 hover:bg-blue-800 text-blue-100"
            title="Create Folder"
            aria-label="Create Folder"
          >
            <FolderPlus className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1">
          {activeFolders.map((folder) => {
            const isSelected = activeTab === 'folders' && selectedFolderId === folder.id;
            const count = recordCountByFolder.get(folder.id) || 0;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => openFolderById(folder.id)}
                className={`w-full min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${
                  isSelected
                    ? 'bg-blue-700 text-white font-semibold'
                    : 'text-blue-100 hover:bg-blue-800/60'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Folder className="h-4 w-4 shrink-0 text-blue-300" />
                  <span className="truncate">{folder.name}</span>
                </span>
                <span className="text-xs text-blue-200 shrink-0">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* User Footer */}
      <div className="p-3 border-t border-blue-800/80 bg-blue-950/40">
        <div className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-700 text-white font-bold text-sm shrink-0">
              {currentUsername.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{currentUsername}</div>
              <div className="text-[11px] text-blue-200 uppercase font-medium flex items-center gap-1">
                {isAdmin && <Shield className="h-3 w-3" />}
                {profile?.role || 'member'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="rounded-lg p-2 text-blue-200 hover:bg-blue-800 hover:text-white transition-colors"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Permanent Left Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 z-20 rounded-lg p-2 text-blue-100 hover:bg-blue-800"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-6">
        {/* Top Bar (Compact on mobile, full dashboard bar on desktop) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Mobile Menu + Brand Name */}
            <div className="flex items-center gap-2.5 min-w-0 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-extrabold text-blue-900 truncate">
                  MURPOKKU ILANGAR MANDRAM
                </h1>
              </div>
            </div>

            {/* Desktop Search Bar */}
            <div className="hidden md:flex flex-1 max-w-xl relative">
              <Search className="h-4.5 w-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search folder names, text titles, or content..."
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-9 py-2 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 outline-none transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Realtime indicator */}
              <div
                className={`hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border ${
                  realtimeConnected
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-100 text-slate-500'
                }`}
                title={realtimeConnected ? 'Real-time sync active' : 'Connecting real-time sync...'}
              >
                <Radio className={`h-3.5 w-3.5 ${realtimeConnected ? 'animate-pulse' : ''}`} />
                <span>{realtimeConnected ? 'Live' : 'Syncing'}</span>
              </div>

              {/* Create Folder Button (Desktop/Tablet) */}
              <button
                type="button"
                onClick={() => setFolderModal({ open: true, mode: 'create', folder: null })}
                className="hidden sm:inline-flex min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-sm font-semibold items-center gap-2 shadow-xs transition-colors"
              >
                <FolderPlus className="h-4.5 w-4.5" />
                <span>Create Folder</span>
              </button>

              {/* Mobile Profile Icon */}
              <div className="relative lg:hidden">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((p) => !p)}
                  aria-label="User profile"
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full bg-blue-100 text-blue-800 font-bold text-sm border border-blue-200"
                >
                  <User className="h-5 w-5" />
                </button>

                {profileMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setProfileMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-slate-200 shadow-xl z-50 p-3 space-y-2">
                      <div className="px-2 py-1.5 border-b border-slate-100">
                        <div className="font-semibold text-slate-900 truncate">
                          {currentUsername}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{user?.email}</div>
                        <span className="inline-block mt-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                          {profile?.role || 'member'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          handleSignOut();
                        }}
                        className="w-full min-h-[42px] flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Search Expandable Bar */}
          {mobileSearchOpen && (
            <div className="mt-3 md:hidden relative">
              <Search className="h-4.5 w-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search folders, titles, or text..."
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-10 py-2 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-600 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {loadingData ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="text-sm font-medium">Loading folders and text records...</p>
            </div>
          ) : isSearching ? (
            <SearchResultsView
              query={searchQuery}
              matchingFolders={searchResults.folders}
              matchingRecords={searchResults.records}
              folderMap={folderMap}
              onOpenFolder={openFolderById}
              onViewRecord={(rec) => setViewingRecord(rec)}
              onClearSearch={() => setSearchQuery('')}
            />
          ) : activeTab === 'recent' ? (
            <RecentlyUpdatedView
              records={activeRecords.slice(0, 30)}
              folderMap={folderMap}
              onViewRecord={(rec) => setViewingRecord(rec)}
              onEditRecord={(rec) => {
                setSelectedFolderId(rec.folder_id);
                setRecordEditor({ open: true, mode: 'edit', record: rec });
              }}
              onOpenFolder={openFolderById}
            />
          ) : activeTab === 'bin' ? (
            <RecycleBinView
              deletedFolders={deletedFolders}
              deletedRecords={deletedRecords}
              folderMap={folderMap}
              isAdmin={isAdmin}
              currentUserId={user?.id}
              onRestoreFolder={handleRestoreFolder}
              onPermanentDeleteFolder={handlePermanentDeleteFolder}
              onRestoreRecord={handleRestoreRecord}
              onPermanentDeleteRecord={handlePermanentDeleteRecord}
            />
          ) : activeTab === 'admin' && isAdmin ? (
            <AdminUsersView
              users={profiles}
              currentUserId={user?.id}
              onToggleRole={handleToggleUserRole}
            />
          ) : selectedFolder ? (
            /* ================= INSIDE A FOLDER ================= */
            <div className="space-y-5">
              {/* Folder Header Bar */}
              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedFolderId(null)}
                      className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-1.5 shrink-0"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Folders</span>
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <FolderOpen className="h-5 w-5 text-blue-700 shrink-0" />
                        <h2 className="text-lg sm:text-xl font-bold text-slate-900 break-words">
                          {selectedFolder.name}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            selectedFolder.is_shared
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {selectedFolder.is_shared ? (
                            <>
                              <Globe className="h-3 w-3" /> Shared
                            </>
                          ) : (
                            <>
                              <Lock className="h-3 w-3" /> Restricted
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {selectedFolderRecords.length} record(s) &bull; Created{' '}
                        {formatShortDate(selectedFolder.created_at)} by{' '}
                        {selectedFolder.created_by_name}
                      </p>
                    </div>
                  </div>

                  {/* Primary Action: Add New Information */}
                  <button
                    type="button"
                    onClick={() =>
                      setRecordEditor({ open: true, mode: 'create', record: null })
                    }
                    className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors shrink-0"
                  >
                    <FilePlus2 className="h-4.5 w-4.5" />
                    Add New Information
                  </button>
                </div>

                {/* Folder Secondary Actions */}
                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setFolderModal({ open: true, mode: 'rename', folder: selectedFolder })
                    }
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-medium flex items-center gap-1.5"
                  >
                    <Edit3 className="h-4 w-4" />
                    Rename Folder
                  </button>

                  {canManageFolder(selectedFolder) && (
                    <button
                      type="button"
                      onClick={() =>
                        setFolderModal({ open: true, mode: 'share', folder: selectedFolder })
                      }
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-medium flex items-center gap-1.5"
                    >
                      <Share2 className="h-4 w-4" />
                      Share &amp; Access
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => requestSoftDeleteFolder(selectedFolder)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs sm:text-sm font-medium flex items-center gap-1.5"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Folder
                  </button>
                </div>
              </div>

              {/* Text Records List */}
              {selectedFolderRecords.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
                  <FileText className="h-12 w-12 text-blue-200 mx-auto" />
                  <h3 className="text-base sm:text-lg font-semibold text-slate-800">
                    This folder is empty
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    Add your first text record to store notes, announcements, or member
                    information inside &ldquo;{selectedFolder.name}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setRecordEditor({ open: true, mode: 'create', record: null })
                    }
                    className="inline-flex min-h-[46px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold items-center gap-2"
                  >
                    <FilePlus2 className="h-4.5 w-4.5" />
                    Add New Information
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedFolderRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 hover:border-blue-300 transition-all shadow-xs"
                    >
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-start gap-2.5">
                            <FileText className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                            <h3 className="text-base sm:text-lg font-semibold text-slate-900 break-words">
                              {rec.title}
                            </h3>
                          </div>

                          <p className="text-sm text-slate-600 whitespace-pre-line break-words">
                            {truncateText(rec.content, 200) || '(Empty content)'}
                          </p>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                            <span>
                              Creator: <strong className="text-slate-700">{rec.created_by_name}</strong>
                            </span>
                            <span>
                              Created: <strong className="text-slate-700">{formatDateTime(rec.created_at)}</strong>
                            </span>
                            <span>
                              Last Modified: <strong className="text-slate-700">{formatDateTime(rec.updated_at)}</strong>
                            </span>
                          </div>
                        </div>

                        {/* Touch-friendly Action Buttons with clear spacing */}
                        <div className="flex flex-wrap sm:flex-nowrap gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setViewingRecord(rec)}
                            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium flex items-center justify-center gap-1.5"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setRecordEditor({ open: true, mode: 'edit', record: rec })
                            }
                            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center justify-center gap-1.5"
                          >
                            <Edit3 className="h-4 w-4" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => requestSoftDeleteRecord(rec)}
                            className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-medium flex items-center justify-center gap-1.5"
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ================= ALL FOLDERS GRID / LIST ================= */
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">All Folders</h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Select a folder to view, add, or edit text records
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFolderModal({ open: true, mode: 'create', folder: null })}
                  className="sm:hidden w-full min-h-[48px] px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 active:bg-blue-900 text-white text-base font-semibold flex items-center justify-center gap-2 shadow-sm"
                >
                  <FolderPlus className="h-5 w-5" />
                  Create Folder
                </button>
              </div>

              {activeFolders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
                  <Folder className="h-12 w-12 text-blue-200 mx-auto" />
                  <h3 className="text-base sm:text-lg font-semibold text-slate-800">
                    No folders created yet
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    Create your first folder to organize and share text records with members.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFolderModal({ open: true, mode: 'create', folder: null })}
                    className="inline-flex min-h-[46px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold items-center gap-2"
                  >
                    <FolderPlus className="h-4.5 w-4.5" />
                    Create Folder
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {activeFolders.map((folder) => {
                    const count = recordCountByFolder.get(folder.id) || 0;
                    return (
                      <div
                        key={folder.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => openFolderById(folder.id)}
                          className="text-left group flex items-start gap-3.5 w-full"
                        >
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-700 group-hover:text-white transition-colors shrink-0">
                            <Folder className="h-6 w-6" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-blue-700 break-words transition-colors">
                              {folder.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                              <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                                {count} {count === 1 ? 'record' : 'records'}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                {folder.is_shared ? (
                                  <>
                                    <Globe className="h-3 w-3 text-slate-400" /> Shared
                                  </>
                                ) : (
                                  <>
                                    <Lock className="h-3 w-3 text-amber-500" /> Restricted
                                  </>
                                )}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1.5">
                              Created {formatShortDate(folder.created_at)} by {folder.created_by_name}
                            </p>
                          </div>
                        </button>

                        {/* Folder Card Actions */}
                        <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => openFolderById(folder.id)}
                            className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFolderModal({ open: true, mode: 'rename', folder })
                            }
                            aria-label={`Rename ${folder.name}`}
                            title="Rename folder"
                            className="min-h-[42px] min-w-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          {canManageFolder(folder) && (
                            <button
                              type="button"
                              onClick={() =>
                                setFolderModal({ open: true, mode: 'share', folder })
                              }
                              aria-label={`Share ${folder.name}`}
                              title="Share & Access"
                              className="min-h-[42px] min-w-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center"
                            >
                              <Share2 className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => requestSoftDeleteFolder(folder)}
                            aria-label={`Delete ${folder.name}`}
                            title="Delete folder"
                            className="min-h-[42px] min-w-[42px] px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 flex items-center justify-center"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white border-t border-slate-200 shadow-lg flex items-center justify-around px-1 pb-[env(safe-area-inset-bottom)]"
      >
        <button
          type="button"
          onClick={() => {
            setActiveTab('folders');
            setSelectedFolderId(null);
            setSearchQuery('');
            setMobileSearchOpen(false);
          }}
          className={`flex-1 min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            activeTab === 'folders' && !mobileSearchOpen && !isSearching
              ? 'text-blue-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <Folder className="h-5 w-5" />
          <span>Folders</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('recent');
            setSelectedFolderId(null);
            setSearchQuery('');
            setMobileSearchOpen(false);
          }}
          className={`flex-1 min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            activeTab === 'recent' && !mobileSearchOpen && !isSearching
              ? 'text-blue-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <Clock className="h-5 w-5" />
          <span>Recent</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileSearchOpen((prev) => !prev)}
          className={`flex-1 min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            mobileSearchOpen || isSearching ? 'text-blue-700 font-semibold' : 'text-slate-500'
          }`}
        >
          <Search className="h-5 w-5" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('bin');
            setSelectedFolderId(null);
            setSearchQuery('');
            setMobileSearchOpen(false);
          }}
          className={`relative flex-1 min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            activeTab === 'bin' && !mobileSearchOpen && !isSearching
              ? 'text-blue-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <Trash2 className="h-5 w-5" />
          <span>Bin</span>
          {recycleBinCount > 0 && (
            <span className="absolute top-1.5 right-1/4 bg-blue-700 text-white text-[10px] font-bold px-1.5 rounded-full">
              {recycleBinCount}
            </span>
          )}
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setActiveTab('admin');
              setSelectedFolderId(null);
              setSearchQuery('');
              setMobileSearchOpen(false);
            }}
            className={`flex-1 min-h-[56px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeTab === 'admin' && !mobileSearchOpen && !isSearching
                ? 'text-blue-700 font-semibold'
                : 'text-slate-500'
            }`}
          >
            <Users className="h-5 w-5" />
            <span>Users</span>
          </button>
        )}
      </nav>

      {/* Modals */}
      <FolderModal
        isOpen={folderModal.open}
        mode={folderModal.mode}
        initialFolder={folderModal.folder}
        allUsers={profiles}
        initialMembers={
          folderModal.folder
            ? folderMembers.filter((m) => m.folder_id === folderModal.folder.id)
            : []
        }
        currentUserId={user?.id}
        onSave={handleSaveFolder}
        onClose={() => setFolderModal({ open: false, mode: 'create', folder: null })}
      />

      <TextRecordEditorModal
        isOpen={recordEditor.open}
        mode={recordEditor.mode}
        folderName={selectedFolder?.name || ''}
        initialRecord={recordEditor.record}
        onSave={handleSaveRecord}
        onClearNotice={() => showToast('Unsaved input cleared. Saved records are safe.', 'info')}
        onClose={() => setRecordEditor({ open: false, mode: 'create', record: null })}
      />

      <TextRecordViewModal
        record={viewingRecord}
        folderName={viewingRecord ? folderMap.get(viewingRecord.folder_id)?.name || '' : ''}
        canEdit={true}
        onEdit={(rec) => {
          setSelectedFolderId(rec.folder_id);
          setRecordEditor({ open: true, mode: 'edit', record: rec });
        }}
        onDelete={requestSoftDeleteRecord}
        onClose={() => setViewingRecord(null)}
      />

      <ConfirmModal
        isOpen={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        loading={confirmState.loading}
        onConfirm={confirmState.onConfirm}
        onCancel={() =>
          !confirmState.loading && setConfirmState((prev) => ({ ...prev, open: false }))
        }
      />
    </div>
  );
}
