'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { addComment, deleteComment, getComments, type PostComment } from '../lib/supabase';
import { timeAgo } from './timeAgo';

type Props = {
  postId: string;
  viewerId: string | null;
  onNeedAuth: () => void;
  /** Called with +1 / -N when comments are added or removed, so the post card can update its counter. */
  onCountChange: (delta: number) => void;
};

function Avatar({ name, url }: { name: string; url: string | null }) {
  return (
    <span className="comment-avatar">
      {url ? <img src={url} alt="" /> : <span className="avatar-initial">{name.slice(0, 1).toUpperCase()}</span>}
    </span>
  );
}

export default function CommentThread({ postId, viewerId, onNeedAuth, onCountChange }: Props) {
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    getComments(postId).then((rows) => live && setComments(rows));
    return () => {
      live = false;
    };
  }, [postId]);

  const { top, repliesOf } = useMemo(() => {
    const all = comments || [];
    const map = new Map<string, PostComment[]>();
    for (const c of all) {
      if (c.parent_id) map.set(c.parent_id, [...(map.get(c.parent_id) || []), c]);
    }
    return { top: all.filter((c) => !c.parent_id), repliesOf: map };
  }, [comments]);

  async function submit(content: string, parentId: string | null) {
    if (!viewerId) return onNeedAuth();
    const clean = content.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError('');
    try {
      const created = await addComment(postId, viewerId, clean, parentId);
      setComments((cur) => [...(cur || []), created]);
      onCountChange(1);
      if (parentId) {
        setReplyText('');
        setReplyTo(null);
      } else {
        setText('');
      }
    } catch (err: any) {
      setError(err?.message || 'Could not post your comment.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(comment: PostComment) {
    if (!window.confirm('Delete this comment?')) return;
    setError('');
    try {
      await deleteComment(comment.id);
      const removed = 1 + (repliesOf.get(comment.id)?.length || 0);
      setComments((cur) => (cur || []).filter((c) => c.id !== comment.id && c.parent_id !== comment.id));
      onCountChange(-removed);
    } catch (err: any) {
      setError(err?.message || 'Could not delete the comment.');
    }
  }

  function renderComment(c: PostComment, isReply: boolean) {
    return (
      <div key={c.id} className={isReply ? 'comment comment-reply' : 'comment'}>
        <Avatar name={c.author_username} url={c.author_avatar_url} />
        <div className="comment-main">
          <div className="comment-meta">
            <Link href={`/u/${encodeURIComponent(c.author_username)}`}>
              <strong>{c.author_username}</strong>
            </Link>
            <span>{timeAgo(c.created_at)}</span>
          </div>
          <p className="comment-text">{c.content}</p>
          <div className="comment-tools">
            {!isReply && (
              <button type="button" onClick={() => (viewerId ? setReplyTo(replyTo === c.id ? null : c.id) : onNeedAuth())}>
                Reply
              </button>
            )}
            {viewerId === c.author_id && (
              <button type="button" onClick={() => remove(c)}>
                Delete
              </button>
            )}
          </div>
          {replyTo === c.id && (
            <form
              className="comment-form"
              onSubmit={(e) => {
                e.preventDefault();
                submit(replyText, c.id);
              }}
            >
              <input
                autoFocus
                value={replyText}
                maxLength={1000}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${c.author_username}…`}
                aria-label={`Reply to ${c.author_username}`}
              />
              <button type="submit" disabled={busy || !replyText.trim()}>
                Reply
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="comment-thread">
      <form
        className="comment-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text, null);
        }}
      >
        <input
          value={text}
          maxLength={1000}
          onChange={(e) => setText(e.target.value)}
          placeholder={viewerId ? 'Write a comment…' : 'Sign in to comment'}
          aria-label="Write a comment"
          onFocus={() => {
            if (!viewerId) onNeedAuth();
          }}
        />
        <button type="submit" disabled={busy || !text.trim()}>
          Post
        </button>
      </form>
      {error && <p className="comment-error" role="alert">{error}</p>}
      <div className="comment-list">
        {comments === null ? (
          <p className="empty-hint">Loading comments…</p>
        ) : top.length === 0 ? (
          <p className="empty-hint">Be the first to comment on this post.</p>
        ) : (
          top.map((c) => (
            <div key={c.id} className="comment-group">
              {renderComment(c, false)}
              {(repliesOf.get(c.id) || []).map((r) => renderComment(r, true))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
