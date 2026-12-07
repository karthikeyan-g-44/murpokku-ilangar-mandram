-- ============================================================================
-- MURPOKKU ILANGAR MANDRAM - Supabase PostgreSQL Schema & RLS Policies
-- Run this entire script in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. FOLDERS TABLE
CREATE TABLE IF NOT EXISTS public.folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 120),
  is_shared BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL DEFAULT 'Member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- 3. FOLDER MEMBERS TABLE (Per-folder access control for private/restricted folders)
CREATE TABLE IF NOT EXISTS public.folder_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id UUID NOT NULL REFERENCES public.folders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  can_edit BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (folder_id, user_id)
);

-- 4. TEXT RECORDS TABLE
CREATE TABLE IF NOT EXISTS public.text_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id UUID NOT NULL REFERENCES public.folders(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0 AND char_length(title) <= 200),
  content TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL DEFAULT 'Member',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by_name TEXT NOT NULL DEFAULT 'Member',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Indexes for fast search and folder listing
CREATE INDEX IF NOT EXISTS idx_folders_deleted ON public.folders(is_deleted);
CREATE INDEX IF NOT EXISTS idx_text_records_folder ON public.text_records(folder_id, is_deleted);
CREATE INDEX IF NOT EXISTS idx_text_records_updated ON public.text_records(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_folder_members_user ON public.folder_members(user_id);

-- 5. HELPER FUNCTIONS (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_folder_member(target_folder_id UUID, require_edit BOOLEAN DEFAULT FALSE)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.folder_members fm
    WHERE fm.folder_id = target_folder_id
      AND fm.user_id = auth.uid()
      AND (NOT require_edit OR fm.can_edit = TRUE)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_folder(target_folder_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.folders f
    WHERE f.id = target_folder_id
      AND (
        public.is_admin()
        OR f.created_by = auth.uid()
        OR f.is_shared = TRUE
        OR EXISTS (
          SELECT 1 FROM public.folder_members fm
          WHERE fm.folder_id = f.id AND fm.user_id = auth.uid()
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_edit_folder(target_folder_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.folders f
    WHERE f.id = target_folder_id
      AND (
        public.is_admin()
        OR f.created_by = auth.uid()
        OR f.is_shared = TRUE
        OR EXISTS (
          SELECT 1 FROM public.folder_members fm
          WHERE fm.folder_id = f.id AND fm.user_id = auth.uid() AND fm.can_edit = TRUE
        )
      )
  );
$$;

-- 6. TRIGGERS
-- Automatically create profile on user signup; first user becomes admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
  assigned_role TEXT;
  derived_username TEXT;
BEGIN
  SELECT COUNT(*) INTO user_count FROM public.profiles;
  IF user_count = 0 THEN
    assigned_role := 'admin';
  ELSE
    assigned_role := 'member';
  END IF;

  derived_username := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'username'), ''),
    split_part(NEW.email, '@', 1)
  );

  INSERT INTO public.profiles (id, username, email, role)
  VALUES (NEW.id, derived_username, NEW.email, assigned_role)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Automatically update updated_at and increment version on text_records
CREATE OR REPLACE FUNCTION public.handle_text_record_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  IF (NEW.title IS DISTINCT FROM OLD.title) OR (NEW.content IS DISTINCT FROM OLD.content) THEN
    NEW.version := OLD.version + 1;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_text_record_updated ON public.text_records;
CREATE TRIGGER on_text_record_updated
  BEFORE UPDATE ON public.text_records
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_text_record_update();

-- Automatically update updated_at on folders
CREATE OR REPLACE FUNCTION public.handle_folder_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_folder_updated ON public.folders;
CREATE TRIGGER on_folder_updated
  BEFORE UPDATE ON public.folders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_folder_update();

-- 7. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folder_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.text_records ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Users can update own username" ON public.profiles;
CREATE POLICY "Users can update own username"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()))
    OR public.is_admin()
  );

-- Folders policies (use SECURITY DEFINER is_folder_member to avoid recursion and allow INSERT ... RETURNING *)
DROP POLICY IF EXISTS "Users can view authorized folders" ON public.folders;
CREATE POLICY "Users can view authorized folders"
  ON public.folders FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR created_by = auth.uid()
    OR is_shared = TRUE
    OR public.is_folder_member(id, FALSE)
  );

DROP POLICY IF EXISTS "Authenticated users can create folders" ON public.folders;
CREATE POLICY "Authenticated users can create folders"
  ON public.folders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authorized users can update folders" ON public.folders;
CREATE POLICY "Authorized users can update folders"
  ON public.folders FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    OR created_by = auth.uid()
    OR is_shared = TRUE
    OR public.is_folder_member(id, TRUE)
  )
  WITH CHECK (
    public.is_admin()
    OR created_by = auth.uid()
    OR is_shared = TRUE
    OR public.is_folder_member(id, TRUE)
  );

DROP POLICY IF EXISTS "Admins or creators can permanently delete folders" ON public.folders;
CREATE POLICY "Admins or creators can permanently delete folders"
  ON public.folders FOR DELETE
  TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());

-- Folder members policies
DROP POLICY IF EXISTS "Users can view folder memberships" ON public.folder_members;
CREATE POLICY "Users can view folder memberships"
  ON public.folder_members FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.folders f WHERE f.id = folder_id AND f.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "Admins or folder creators can manage folder members" ON public.folder_members;
CREATE POLICY "Admins or folder creators can manage folder members"
  ON public.folder_members FOR ALL
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.folders f WHERE f.id = folder_id AND f.created_by = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.folders f WHERE f.id = folder_id AND f.created_by = auth.uid())
  );

-- Text records policies
DROP POLICY IF EXISTS "Users can view records in authorized folders" ON public.text_records;
CREATE POLICY "Users can view records in authorized folders"
  ON public.text_records FOR SELECT
  TO authenticated
  USING (public.can_access_folder(folder_id));

DROP POLICY IF EXISTS "Authorized users can create text records" ON public.text_records;
CREATE POLICY "Authorized users can create text records"
  ON public.text_records FOR INSERT
  TO authenticated
  WITH CHECK (public.can_edit_folder(folder_id) AND created_by = auth.uid());

DROP POLICY IF EXISTS "Authorized users can update text records" ON public.text_records;
CREATE POLICY "Authorized users can update text records"
  ON public.text_records FOR UPDATE
  TO authenticated
  USING (public.can_edit_folder(folder_id))
  WITH CHECK (public.can_edit_folder(folder_id));

DROP POLICY IF EXISTS "Admins or creators can permanently delete text records" ON public.text_records;
CREATE POLICY "Admins or creators can permanently delete text records"
  ON public.text_records FOR DELETE
  TO authenticated
  USING (public.is_admin() OR created_by = auth.uid());

-- 8. GRANT TABLE & FUNCTION PRIVILEGES TO AUTHENTICATED ROLE (RLS enforces row-level rules)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- 9. ENABLE SUPABASE REALTIME
ALTER PUBLICATION supabase_realtime ADD TABLE public.folders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.text_records;
ALTER PUBLICATION supabase_realtime ADD TABLE public.folder_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
