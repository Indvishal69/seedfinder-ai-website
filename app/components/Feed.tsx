'use client';

import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import {
  getCommunityPosts,
  toggleLikePost,
  addComment,
  getProfile,
  createPost,
  getUserPosts,
} from '../lib/supabase';
import { useAuth } from './AuthContext';

export default function Feed({ myPosts, userId }: { myPosts?: boolean; userId?: string }) {
  const { user, loading: authLoading } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newSeed, setNewSeed] = useState('');
  const [newEdition, setNewEdition] = useState('Any');
  const [commentOpen, setCommentOpen] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentingOn, setCommentingOn] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const data = myPosts && userId ? await getUserPosts(userId) : await getCommunityPosts();
      setPosts(data);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [myPosts, user]);

  useEffect(() => {
    if (!authLoading) loadPosts();
  }, [authLoading, loadPosts]);

  async function handleLike(post: any) {
    if (!user) return;
    const liked = await toggleLikePost(post.id, user.id);
    setPosts((cur) => cur.map((p) => {
      if (p.id !== post.id) return p;
      return {
        ...p,
        my_like: liked,
        likes_count: liked ? (p.my_like ? p.likes_count : p.likes_count + 1) : Math.max(0, p.likes_count - 1),
      };
    }));
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !commentText.trim() || !commentingOn) return;
    await addComment(commentingOn, user.id, commentText.trim());
    setCommentText('');
    setPosts((cur) => cur.map((p) => (p.id === commentingOn ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p)));
    setCommentOpen(null);
    setCommentingOn(null);
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !newContent.trim()) return;
    setCreating(true);
    try {
      const created = await createPost({
        author_id: user.id,
        content: newContent.trim(),
        seed: newSeed.trim() || null,
        edition: newEdition === 'Any' ? null : newEdition,
        tags: [],
      });
      setPosts((cur) => [created, ...cur]);
      setNewContent('');
      setNewSeed('');
      setCreating(false);
      window.scrollTo(0, 0);
    } catch (err: any) {
      alert(err?.message || 'Could not create post');
      setCreating(false);
    }
  }

  let feedContent: any;
  if (loading) {
    feedContent = <div className="empty-card">Loading posts…</div>;
  } else if (posts.length === 0) {
    feedContent = (
      <div className="empty-card">
        {myPosts ? 'You haven\'t posted anything yet.' : 'No posts yet. Be the first to share a seed!'}
      </div>
    );
  } else {
    feedContent = (
      <div className="feed-grid">
        {posts.map((post) => (
          <article key={post.id} className="feed-card">
            <div className="feed-header">
              <div className="feed-author">
                <div className="feed-avatar">
                  {post.author_avatar_url ? (
                    <img src={post.author_avatar_url} alt="" />
                  ) : (
                    <span className="avatar-initial">{String(post.author_username || 'U').slice(0, 1).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <strong>{post.author_username || 'Anonymous'}</strong>
                  <span className="feed-time">{new Date(post.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
            <div className="feed-body">{post.content}</div>
            {post.seed && (
              <div className="feed-seed">
                {post.edition && <span className="feed-seed-label">{post.edition}</span>}
                <span className="feed-seed-value">#{post.seed}</span>
                {post.coordinates && <span className="feed-coords">📍 {post.coordinates}</span>}
              </div>
            )}
            <div className="feed-actions">
              <button
                className={`feed-like ${post.my_like ? 'liked' : ''}`}
                type="button"
                onClick={() => handleLike(post)}
              >
                <>
                  {post.my_like ? '❤️' : '🤍'}
                  <span>{post.likes_count}</span>
                </>
              </button>
              <button
                type="button"
                onClick={() => setCommentOpen(commentOpen === post.id ? null : post.id)}
              >
                <>
                  💬 <span>{post.comments_count}</span>
                </>
              </button>
              <Link href={`/u/${post.author_id}`} className="feed-user">
                @{post.author_username}
              </Link>
            </div>
            {commentOpen === post.id && (
              <div className="comment-thread">
                <form onSubmit={handleAddComment} className="comment-form">
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a comment…"
                    disabled={commentingOn !== null && commentingOn !== post.id}
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim() || (commentingOn !== null && commentingOn !== post.id)}
                  >
                    Reply
                  </button>
                </form>
                <div className="comment-list">
                  <p className="empty-hint">Be the first to comment on this post.</p>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    );
  }

  return (
    <div className="feed-page">
      {!myPosts && (
        <section className="feed-composer">
          <form onSubmit={handleCreatePost} className="composer-card">
            <div className="composer-header">
              <div className="composer-avatar">{user ? 'U' : '?'}</div>
              <div className="composer-input-area">
                {user ? (
                  <>
                    <textarea
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      placeholder="Share a seed, your base coordinates, or a Minecraft discovery…"
                      rows={3}
                      disabled={creating}
                    />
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
                    <button type="submit" className="post-submit" disabled={creating || !newContent.trim()}>
                      {creating ? 'Posting…' : 'Share post'}
                    </button>
                  </>
                ) : (
                  <p style={{ color: '#cbd5e1', margin: 0, fontSize: '1rem' }}>Sign in to create posts and share your seeds.</p>
                )}
              </div>
            </div>
          </form>
        </section>
      )}

      <section className={['feed-list', myPosts ? 'my-posts' : ''].filter(Boolean).join(' ')}>
        <h2>{myPosts ? 'My Posts' : 'Community Feed'}</h2>
        {feedContent}
      </section>
    </div>
  );
}
