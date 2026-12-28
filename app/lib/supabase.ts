import { createClient } from '@supabase/supabase-js';
import type { Database } from './database-types';
import { prepareImage } from './imageCompress';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail loud but graceful — the app still works in demo mode for browsing/search.
  console.warn(
    '[SeedFinder] Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Auth and community features will fall back to localStorage.'
  );
}

let browserClient: any = null;

/** Browser (client-side) Supabase client. Safe to use in components and event handlers.
 *  In the browser every caller gets the same client: a login completed in the sign-in modal
 *  must be seen by the auth listener in AuthProvider, which only works on a shared instance. */
export function createBrowserClient(): any {
  if (typeof window === 'undefined') return createClient<Database>(supabaseUrl, supabaseAnonKey);
  if (!browserClient) browserClient = createClient<Database>(supabaseUrl, supabaseAnonKey);
  return browserClient;
}

/* ---------------------------------------------------------------- */
/* Database helpers (used by client components with RLS policies)   */
/* ---------------------------------------------------------------- */

export type UserFavorite = {
  id: string;
  user_id: string;
  seed: any;
  created_at: string;
};

export type SavedSearch = {
  id: string;
  user_id: string;
  query: string;
  created_at: string;
};

export async function getUserFavorites(userId: string): Promise<any[]> {
  const sb = createBrowserClient();
  const { data, error } = await sb
    .from('favorites')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((row: any) => row.seed);
}

export async function getUserFavoriteRows(userId: string): Promise<any[]> {
  const sb = createBrowserClient();
  const { data, error } = await sb
    .from('favorites')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function saveUserFavorite(userId: string, seed: any): Promise<void> {
  const sb = createBrowserClient();
  const { error } = await sb.from('favorites').insert({
    user_id: userId,
    seed,
  });
  if (error) throw error;
}

export async function removeUserFavorite(favoriteId: string): Promise<void> {
  const sb = createBrowserClient();
  const { error } = await sb.from('favorites').delete().eq('id', favoriteId);
  if (error) throw error;
}

export async function saveSearchHistory(userId: string, query: string): Promise<void> {
  const sb = createBrowserClient();
  const { error } = await sb.from('search_histories').insert({
    user_id: userId,
    query,
  });
  if (error) throw error;
}

export async function getSearchHistory(userId: string, limit = 20): Promise<string[]> {
  const sb = createBrowserClient();
  const { data, error } = await sb
    .from('search_histories')
    .select('query')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data || []).map((row: any) => row.query);
}

/* ---------------------------------------------------------------- */
/* Community helpers                                                */
/* ---------------------------------------------------------------- */

export type CommunityPost = {
  id: string;
  author_id: string;
  author_username?: string;
  author_avatar_url?: string | null;
  content: string;
  image_url?: string | null;
  seed?: string | null;
  edition?: string | null;
  version?: string | null;
  coordinates?: string | null;
  tags: string[];
  likes_count: number;
  comments_count: number;
  pinned_at?: string | null;
  my_like?: boolean;
  created_at: string;
};

export type PostComment = {
  id: string;
  post_id: string;
  author_id: string;
  author_username: string;
  author_avatar_url: string | null;
  content: string;
  parent_id: string | null;
  created_at: string;
};

const POST_SELECT = '*, profiles(username, avatar_url)';
const POST_IMAGE_BUCKET = 'post-images';

function mapPost(row: any): CommunityPost {
  return {
    id: row.id,
    author_id: row.author_id,
    author_username: row.profiles?.username || 'Anonymous',
    author_avatar_url: row.profiles?.avatar_url || null,
    content: row.content,
    image_url: row.image_url,
    seed: row.seed,
    edition: row.edition,
    version: row.version,
    coordinates: row.coordinates,
    tags: row.tags || [],
    likes_count: row.likes_count || 0,
    comments_count: row.comments_count || 0,
    pinned_at: row.pinned_at || null,
    my_like: false,
    created_at: row.created_at,
  };
}

function mapComment(row: any): PostComment {
  return {
    id: row.id,
    post_id: row.post_id,
    author_id: row.author_id,
    author_username: row.profiles?.username || 'Anonymous',
    author_avatar_url: row.profiles?.avatar_url || null,
    content: row.content,
    parent_id: row.parent_id || null,
    created_at: row.created_at,
  };
}

/** Marks which of these posts the signed-in viewer has already liked. */
async function withMyLikes(sb: any, posts: CommunityPost[], viewerId?: string | null): Promise<CommunityPost[]> {
  if (!viewerId || posts.length === 0) return posts;
  const { data } = await sb
    .from('post_likes')
    .select('post_id')
    .eq('user_id', viewerId)
    .in('post_id', posts.map((p) => p.id));
  const liked = new Set((data || []).map((row: any) => row.post_id));
  return posts.map((p) => ({ ...p, my_like: liked.has(p.id) }));
}

export async function getCommunityPosts(limit = 50, viewerId?: string | null): Promise<CommunityPost[]> {
  const sb = createBrowserClient();
  const { data: rows, error } = await sb
    .from('posts')
    .select(POST_SELECT)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !rows) return [];
  return withMyLikes(sb, rows.map(mapPost), viewerId);
}

/** A player's posts: their pinned post first, then newest first. */
export async function getUserPosts(userId: string, viewerId?: string | null): Promise<CommunityPost[]> {
  const sb = createBrowserClient();
  const { data: rows, error } = await sb
    .from('posts')
    .select(POST_SELECT)
    .eq('author_id', userId)
    .order('pinned_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error || !rows) return [];
  return withMyLikes(sb, rows.map(mapPost), viewerId);
}

export async function toggleLikePost(postId: string, userId: string): Promise<boolean> {
  const sb = createBrowserClient();
  const { data: existing } = await sb
    .from('post_likes')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await sb.from('post_likes').delete().eq('id', existing.id);
    if (error) throw error;
    return false;
  }

  const { error } = await sb.from('post_likes').insert({ post_id: postId, user_id: userId });
  if (error) throw error;
  return true;
}

/** Pins the post to the top of its author's profile, or unpins it. A player has at most one pinned post. */
export async function togglePinPost(postId: string): Promise<boolean> {
  const sb = createBrowserClient();
  const { data, error } = await sb.rpc('toggle_pin_post', { p_post_id: postId });
  if (error) throw error;
  return Boolean(data);
}

export async function getComments(postId: string): Promise<PostComment[]> {
  const sb = createBrowserClient();
  const { data, error } = await sb
    .from('post_comments')
    .select('*, profiles(username, avatar_url)')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
    .limit(300);
  if (error || !data) return [];
  return data.map(mapComment);
}

export async function addComment(
  postId: string,
  authorId: string,
  content: string,
  parentId?: string | null
): Promise<PostComment> {
  const sb = createBrowserClient();
  const { data, error } = await sb
    .from('post_comments')
    .insert({ post_id: postId, author_id: authorId, content, parent_id: parentId ?? null })
    .select('*, profiles(username, avatar_url)')
    .single();
  if (error) throw error;
  return mapComment(data);
}

export async function deleteComment(commentId: string): Promise<void> {
  const sb = createBrowserClient();
  const { error } = await sb.from('post_comments').delete().eq('id', commentId);
  if (error) throw error;
}

export async function getProfile(userId: string): Promise<any> {
  const sb = createBrowserClient();
  const { data, error } = await sb.from('profiles').select('*').eq('id', userId).single();
  if (error || !data) return null;
  return data;
}

export async function getProfileByUsername(username: string): Promise<any> {
  const sb = createBrowserClient();
  const { data, error } = await sb.from('profiles').select('*').eq('username', username).single();
  if (error || !data) return null;
  return data;
}

export async function updateProfile(
  userId: string,
  updates: { username?: string; avatar_url?: string; bio?: string }
): Promise<void> {
  const sb = createBrowserClient();
  const { error } = await sb.from('profiles').upsert({ id: userId, ...updates });
  if (error) throw error;
}

/** Shrinks the picture in the browser, then stores it in the public post-images bucket under the player's own folder. */
export async function uploadPostImage(userId: string, file: File): Promise<string> {
  const sb = createBrowserClient();
  const { blob, type, ext } = await prepareImage(file);
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage
    .from(POST_IMAGE_BUCKET)
    .upload(path, blob, { contentType: type, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return sb.storage.from(POST_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl as string;
}

function postImagePath(url?: string | null): string | null {
  if (!url) return null;
  const marker = `/${POST_IMAGE_BUCKET}/`;
  const at = url.indexOf(marker);
  return at === -1 ? null : decodeURIComponent(url.slice(at + marker.length).split('?')[0]);
}

export async function createPost(values: {
  author_id: string;
  content: string;
  image_url?: string | null;
  seed?: string | null;
  edition?: string | null;
  version?: string | null;
  coordinates?: string | null;
  tags?: string[];
}): Promise<CommunityPost> {
  const sb = createBrowserClient();
  const { data, error } = await sb.from('posts').insert(values).select(POST_SELECT).single();
  if (error) throw error;
  return mapPost(data);
}

/** Removes a picture that was uploaded for a post that never got created. Best effort. */
export async function removeUploadedImage(url?: string | null): Promise<void> {
  const path = postImagePath(url);
  if (!path) return;
  try {
    await createBrowserClient().storage.from(POST_IMAGE_BUCKET).remove([path]);
  } catch {
    /* nothing more to do */
  }
}

/** Deletes a post (its likes and comments go with it) and its picture, if it has one. */
export async function deletePost(post: { id: string; image_url?: string | null }): Promise<void> {
  const sb = createBrowserClient();
  const { error } = await sb.from('posts').delete().eq('id', post.id);
  if (error) throw error;
  const path = postImagePath(post.image_url);
  if (path) await sb.storage.from(POST_IMAGE_BUCKET).remove([path]); // best effort: the post is already gone
}

export async function submitSeedToLibrary(values: {
  submitted_by: string;
  title: string;
  seed: string;
  edition: string;
  version: string;
  tags?: string[];
  source_url?: string | null;
  description?: string | null;
}): Promise<void> {
  const sb = createBrowserClient();
  const { error } = await sb.from('seed_library').insert(values);
  if (error) throw error;
}

export async function getSeedLibrary(limit = 60): Promise<any[]> {
  const sb = createBrowserClient();
  const { data, error } = await sb
    .from('seed_library')
    .select('*, profiles(username)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data;
}

/* ---------------------------------------------------------------- */
/* Auth helpers                                                     */
/* ---------------------------------------------------------------- */

export async function signInWithOtp(email: string) {
  const sb = createBrowserClient();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: {
      data: { email },
      shouldCreateUser: true,
      emailRedirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/callback`,
    },
  });
  if (error) throw error;
}

export async function verifyOtp(token: string, email: string) {
  const sb = createBrowserClient();
  const { data, error } = await sb.auth.verifyOtp({ token, type: 'email', email });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const sb = createBrowserClient();
  await sb.auth.signOut();
}

export async function getSession() {
  const sb = createBrowserClient();
  const { data } = await sb.auth.getSession();
  return data.session;
}

export async function getUser() {
  const sb = createBrowserClient();
  const { data } = await sb.auth.getUser();
  return data.user;
}
