'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getCommunityPosts,
  getUserPosts,
  toggleLikePost,
  togglePinPost,
  createPost,
  deletePost,
  uploadPostImage,
  removeUploadedImage,
  type CommunityPost,
} from '../lib/supabase';
import { useAuth } from './AuthContext';
import AuthModal from './AuthModal';
import PostCard from './PostCard';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_PICKED_BYTES = 25 * 1024 * 1024; // before shrinking

export default function Feed({ myPosts, userId }: { myPosts?: boolean; userId?: string }) {
  const { user, loading: authLoading } = useAuth();
  const viewerId = user?.id ?? null;

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [notice, setNotice] = useState('');

  const [creating, setCreating] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newSeed, setNewSeed] = useState('');
  const [newEdition, setNewEdition] = useState('Any');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const textArea = useRef<HTMLTextAreaElement | null>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const data = myPosts && userId ? await getUserPosts(userId, viewerId) : await getCommunityPosts(50, viewerId);
      setPosts(data);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [myPosts, userId, viewerId]);

  useEffect(() => {
    if (!authLoading) loadPosts();
  }, [authLoading, loadPosts]);

  // /feed/create sends people here as /feed?create=1: take them straight to the composer.
  useEffect(() => {
    if (authLoading || myPosts) return;
    if (new URLSearchParams(window.location.search).get('create') !== '1') return;
    if (!viewerId) setShowAuth(true);
    else textArea.current?.focus();
  }, [authLoading, viewerId, myPosts]);

  // Picture preview: create the temporary URL when a file is picked and free it afterwards.
  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  // Messages fade away on their own.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setNotice('Please choose a JPG, PNG, WebP or GIF picture.');
    if (file.size > MAX_PICKED_BYTES) return setNotice('That picture is too big. Please choose one under 25 MB.');
    setImageFile(file);
  }

  async function handleLike(post: CommunityPost) {
    if (!viewerId) return setShowAuth(true);
    try {
      const liked = await toggleLikePost(post.id, viewerId);
      setPosts((cur) =>
        cur.map((p) => {
          if (p.id !== post.id) return p;
          const was = Boolean(p.my_like);
          if (was === liked) return p;
          return { ...p, my_like: liked, likes_count: Math.max(0, p.likes_count + (liked ? 1 : -1)) };
        })
      );
    } catch (err: any) {
      setNotice(err?.message || 'Could not update your like.');
    }
  }

  async function handlePin(post: CommunityPost) {
    try {
      const pinned = await togglePinPost(post.id);
      const stamp = new Date().toISOString();
      setPosts((cur) => {
        const next = cur.map((p) => {
          if (p.id === post.id) return { ...p, pinned_at: pinned ? stamp : null };
          if (pinned && p.author_id === post.author_id) return { ...p, pinned_at: null };
          return p;
        });
        // On a profile the pinned post goes first. In the community feed the order stays newest first.
        if (!myPosts) return next;
        return [...next].sort((a, b) => {
          if (Boolean(a.pinned_at) !== Boolean(b.pinned_at)) return a.pinned_at ? -1 : 1;
          return b.created_at.localeCompare(a.created_at);
        });
      });
      setNotice(pinned ? 'Pinned to the top of your profile.' : 'Unpinned.');
    } catch (err: any) {
      setNotice(err?.message || 'Could not pin this post.');
    }
  }

  async function handleDelete(post: CommunityPost) {
    if (!window.confirm('Delete this post? Its likes and comments will be deleted too.')) return;
    try {
      await deletePost(post);
      setPosts((cur) => cur.filter((p) => p.id !== post.id));
    } catch (err: any) {
      setNotice(err?.message || 'Could not delete this post.');
    }
  }

  function changeCommentCount(postId: string, delta: number) {
    setPosts((cur) =>
      cur.map((p) => (p.id === postId ? { ...p, comments_count: Math.max(0, (p.comments_count || 0) + delta) } : p))
    );
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!viewerId) return setShowAuth(true);
    if (!newContent.trim() || creating) return;
    setCreating(true);
    let uploaded: string | null = null;
    try {
      if (imageFile) uploaded = await uploadPostImage(viewerId, imageFile);
      const created = await createPost({
        author_id: viewerId,
        content: newContent.trim(),
        image_url: uploaded,
        seed: newSeed.trim() || null,
        edition: newEdition === 'Any' ? null : newEdition,
        tags: [],
      });
      setPosts((cur) => [created, ...cur]);
      setNewContent('');
      setNewSeed('');
      setImageFile(null);
      window.scrollTo(0, 0);
    } catch (err: any) {
      if (uploaded) await removeUploadedImage(uploaded);
      setNotice(err?.message || 'Could not create the post.');
    } finally {
      setCreating(false);
    }
  }

  let feedContent: React.ReactNode;
  if (loading) {
    feedContent = <div className="empty-card">Loading posts…</div>;
  } else if (posts.length === 0) {
    feedContent = (
      <div className="empty-card">
        {myPosts
          ? viewerId && viewerId === userId
            ? "You haven't posted anything yet."
            : 'No posts yet.'
          : 'No posts yet. Be the first to share a seed!'}
      </div>
    );
  } else {
    feedContent = (
      <div className="feed-grid">
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            viewerId={viewerId}
            onLike={handleLike}
            onPin={handlePin}
            onDelete={handleDelete}
            onNeedAuth={() => setShowAuth(true)}
            onCommentCount={changeCommentCount}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="feed-page">
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      {notice && (
        <div className="feed-notice" role="status">
          {notice}
        </div>
      )}

      {!myPosts && (
        <section className="feed-composer">
          <form onSubmit={handleCreatePost} className="composer-card">
            <div className="composer-header">
              <div className="composer-avatar">{user ? (user.email || 'U').slice(0, 1).toUpperCase() : '?'}</div>
              <div className="composer-input-area">
                {user ? (
                  <>
                    <textarea
                      ref={textArea}
                      value={newContent}
                      maxLength={2000}
                      onChange={(e) => setNewContent(e.target.value)}
                      placeholder="Share a seed, your base coordinates, or a Minecraft discovery…"
                      rows={3}
                      disabled={creating}
                    />
                    {imagePreview && (
                      <div className="composer-preview">
                        <img src={imagePreview} alt="Selected picture" />
                        <button
                          type="button"
                          className="composer-preview-remove"
                          aria-label="Remove the picture"
                          onClick={() => setImageFile(null)}
                          disabled={creating}
                        >
                          ✕
                        </button>
                      </div>
                    )}
                    <div className="composer-fields">
                      <input
                        value={newSeed}
                        onChange={(e) => setNewSeed(e.target.value)}
                        placeholder="Seed number (optional)"
                        disabled={creating}
                      />
                      <select value={newEdition} onChange={(e) => setNewEdition(e.target.value)} disabled={creating}>
                        <option>Any</option>
                        <option>Java</option>
                        <option>Bedrock</option>
                      </select>
                    </div>
                    <div className="composer-actions">
                      <input
                        ref={fileInput}
                        type="file"
                        accept={IMAGE_TYPES.join(',')}
                        hidden
                        onChange={pickImage}
                      />
                      <button
                        type="button"
                        className="composer-attach"
                        onClick={() => fileInput.current?.click()}
                        disabled={creating}
                      >
                        📷 {imageFile ? 'Change picture' : 'Add picture'}
                      </button>
                      <button type="submit" className="post-submit" disabled={creating || !newContent.trim()}>
                        {creating ? (imageFile ? 'Uploading…' : 'Posting…') : 'Share post'}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p>Sign in to create posts, add pictures, like and comment.</p>
                    <button type="button" className="post-submit" onClick={() => setShowAuth(true)}>
                      🔑 Sign in
                    </button>
                  </>
                )}
              </div>
            </div>
          </form>
        </section>
      )}

      <section className={['feed-list', myPosts ? 'my-posts' : ''].filter(Boolean).join(' ')}>
        <h2>{myPosts ? 'Posts' : 'Community Feed'}</h2>
        {feedContent}
      </section>
    </div>
  );
}
