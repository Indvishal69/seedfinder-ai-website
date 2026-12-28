'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { CommunityPost } from '../lib/supabase';
import CommentThread from './CommentThread';
import { timeAgo } from './timeAgo';

type Props = {
  post: CommunityPost;
  viewerId: string | null;
  onLike: (post: CommunityPost) => void;
  onPin: (post: CommunityPost) => void;
  onDelete: (post: CommunityPost) => void;
  onNeedAuth: () => void;
  onCommentCount: (postId: string, delta: number) => void;
};

export default function PostCard({ post, viewerId, onLike, onPin, onDelete, onNeedAuth, onCommentCount }: Props) {
  const [showComments, setShowComments] = useState(false);
  const isOwner = viewerId === post.author_id;
  const name = post.author_username || 'Anonymous';

  return (
    <article className={['feed-card', post.pinned_at ? 'is-pinned' : ''].filter(Boolean).join(' ')}>
      {post.pinned_at && <div className="feed-pinned-badge">📌 Pinned</div>}
      <div className="feed-header">
        <div className="feed-author">
          <div className="feed-avatar">
            {post.author_avatar_url ? (
              <img src={post.author_avatar_url} alt="" />
            ) : (
              <span className="avatar-initial">{name.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div>
            <Link href={`/u/${encodeURIComponent(name)}`} className="feed-author-name">
              <strong>{name}</strong>
            </Link>
            <span className="feed-time">{timeAgo(post.created_at)}</span>
          </div>
        </div>
      </div>

      <div className="feed-body">{post.content}</div>

      {post.image_url && (
        <a className="feed-image-link" href={post.image_url} target="_blank" rel="noopener noreferrer">
          <img className="feed-image" src={post.image_url} alt={`Picture shared by ${name}`} loading="lazy" />
        </a>
      )}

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
          aria-pressed={Boolean(post.my_like)}
          aria-label={post.my_like ? 'Unlike this post' : 'Like this post'}
          onClick={() => onLike(post)}
        >
          {post.my_like ? '❤️' : '🤍'}
          <span>{post.likes_count}</span>
        </button>
        <button
          type="button"
          aria-expanded={showComments}
          aria-label="Show comments"
          onClick={() => setShowComments((open) => !open)}
        >
          💬 <span>{post.comments_count}</span>
        </button>
        {isOwner && (
          <>
            <button
              type="button"
              className={post.pinned_at ? 'feed-pin pinned' : 'feed-pin'}
              title="Pin this post to the top of your profile"
              onClick={() => onPin(post)}
            >
              📌 {post.pinned_at ? 'Unpin' : 'Pin'}
            </button>
            <button type="button" className="feed-delete" onClick={() => onDelete(post)}>
              🗑 Delete
            </button>
          </>
        )}
        <Link href={`/u/${encodeURIComponent(name)}`} className="feed-user">
          @{name}
        </Link>
      </div>

      {showComments && (
        <CommentThread
          postId={post.id}
          viewerId={viewerId}
          onNeedAuth={onNeedAuth}
          onCountChange={(delta) => onCommentCount(post.id, delta)}
        />
      )}
    </article>
  );
}
