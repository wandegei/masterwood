import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.');
}

export const supabase = createClient(
  supabaseUrl || 'https://example.supabase.co',
  supabaseKey || 'missing-publishable-key',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
);

const TABLES = {
  Product: 'products', Category: 'categories', Order: 'orders', Enquiry: 'enquiries',
  CustomRequest: 'custom_requests', Project: 'projects', SiteSettings: 'site_settings',
  StaffAccess: 'staff_access',
};

const dbColumn = (column = '') => ({ created_date: 'created_at', updated_date: 'updated_at' }[column] || column);
const normalize = (row) => row && ({ ...row, created_date: row.created_at, updated_date: row.updated_at });
const normalizeMany = (rows) => (rows || []).map(normalize);

function applyFilter(query, filters = {}) {
  for (const [key, value] of Object.entries(filters || {})) {
    if (value === undefined) continue;
    if (value && typeof value === 'object' && !Array.isArray(value) && '$regex' in value) {
      query = query.ilike(key, `%${String(value.$regex).replace(/[%_]/g, '\\$&')}%`);
    } else if (value === null) {
      query = query.is(key, null);
    } else if (Array.isArray(value)) {
      query = query.in(key, value);
    } else {
      query = query.eq(key, value);
    }
  }
  return query;
}

function applyOptions(query, options = {}) {
  const sort = typeof options === 'string' ? options : options.sort;
  const limit = typeof options === 'number' ? options : options.limit;
  if (sort) {
    const descending = sort.startsWith('-');
    query = query.order(dbColumn(descending ? sort.slice(1) : sort), { ascending: !descending });
  }
  if (Number.isFinite(limit)) query = query.limit(limit);
  return query;
}

function entityApi(table) {
  return {
    async list(options = {}, legacyLimit) {
      let query = supabase.from(table).select('*');
      if (typeof options === 'string') query = applyOptions(query, { sort: options, limit: legacyLimit });
      else query = applyOptions(query, options);
      const { data, error } = await query;
      if (error) throw error;
      return normalizeMany(data);
    },
    async filter(filters = {}, options = {}) {
      let query = applyFilter(supabase.from(table).select('*'), filters);
      query = applyOptions(query, options);
      const { data, error } = await query;
      if (error) throw error;
      return normalizeMany(data);
    },
    async get(id) {
      const { data, error } = await supabase.from(table).select('*').eq('id', id).single();
      if (error) throw error;
      return normalize(data);
    },
    async create(payload) {
      // Public checkout may create a pending order, but must not gain SELECT access
      // to the orders table. Avoid RETURNING for orders; the checkout already has
      // the validated order snapshot and reference it needs for confirmation.
      if (table === 'orders') {
        const { error } = await supabase.from(table).insert(payload);
        if (error) throw error;
        return normalize(payload);
      }
      const { data, error } = await supabase.from(table).insert(payload).select('*').single();
      if (error) throw error;
      return normalize(data);
    },
    async update(id, payload) {
      const { data, error } = await supabase.from(table).update(payload).eq('id', id).select('*').single();
      if (error) throw error;
      return normalize(data);
    },
    async delete(id) {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw error;
      return { id };
    },
  };
}

const entities = Object.fromEntries(Object.entries(TABLES).map(([name, table]) => [name, entityApi(table)]));

const auth = {
  async me() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!user) throw new Error('Not signed in');
    const { data: profile, error: profileError } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (profileError) throw profileError;
    return { id: user.id, email: user.email, full_name: profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || '', role: profile?.role || 'user', ...profile };
  },
  async loginViaEmailPassword(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },
  async register({ email, password, full_name }) {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name } } });
    if (error) throw error;
    return data;
  },
  async verifyOtp({ email, otpCode }) {
    const { data, error } = await supabase.auth.verifyOtp({ email, token: otpCode, type: 'email' });
    if (error) throw error;
    return data;
  },
  async resendOtp(email) {
    const { data, error } = await supabase.auth.resend({ type: 'signup', email });
    if (error) throw error;
    return data;
  },
  async loginWithProvider(provider, returnTo = '/') {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: new URL(returnTo, window.location.origin).href } });
    if (error) throw error;
  },
  async resetPasswordRequest(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw error;
  },
  async resetPassword({ newPassword }) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  },
  async logout(redirectTo) {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    if (typeof redirectTo === 'string') window.location.assign(redirectTo.startsWith('/') ? redirectTo : '/');
  },
  setToken() { /* Supabase persists and refreshes its own session. */ },
  redirectToLogin(returnTo = window.location.href) {
    const path = new URL('/login', window.location.origin);
    path.searchParams.set('returnTo', returnTo);
    window.location.assign(path.href);
  },
};

export const base44 = {
  entities,
  auth,
  app: { async getPublicSettings() { return {}; } },
  integrations: {
    Core: {
      async UploadPublicFile({ file, bucket = 'product-images' }) {
        if (!['product-images', 'project-images'].includes(bucket)) throw new Error('Unsupported public image bucket.');
        if (!file?.type?.startsWith('image/')) throw new Error('Only image files can be uploaded.');
        const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type });
        if (error) throw error;
        const { data } = supabase.storage.from(bucket).getPublicUrl(path);
        return { file_url: data.publicUrl, path, bucket };
      },
      async UploadPrivateFile({ file }) {
        const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const { error } = await supabase.storage.from('request-files').upload(path, file, { upsert: false, contentType: file.type });
        if (error) throw error;
        return { file_uri: `request-files/${path}`, path, bucket: 'request-files' };
      },
      async CreateFileSignedUrl({ file_uri, expires_in = 300 }) {
        const [bucket, ...parts] = String(file_uri).split('/');
        const { data, error } = await supabase.storage.from(bucket).createSignedUrl(parts.join('/'), expires_in);
        if (error) throw error;
        return { signed_url: data.signedUrl };
      },
    },
  },
};
