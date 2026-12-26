import React, { useState } from 'react';
import { Clock, MessageSquare, Send } from 'lucide-react';
import type { CommentEntry, ModuleKey, RevisionEntry } from '../../types/domain';
import { useBloodStore } from '../../store/useBloodStore';
import { formatDateTime } from '../../utils/format';

interface RevisionCommentsProps {
  module: ModuleKey;
  recordId: string;
  revisions: RevisionEntry[];
  comments: CommentEntry[];
}

export const RevisionCommentsPanel: React.FC<RevisionCommentsProps> = ({
  module,
  recordId,
  revisions,
  comments,
}) => {
  const addComment = useBloodStore((s) => s.addComment);
  const pushToast = useBloodStore((s) => s.pushToast);
  const [text, setText] = useState('');

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const res = addComment(module, recordId, text);
    if (res.ok) {
      setText('');
      pushToast({ title: 'Note added', variant: 'success' });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Audit / Revision History */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <Clock className="h-3.5 w-3.5 text-burgundy-700 dark:text-burgundy-400" />
          Revision &amp; Audit History ({revisions.length})
        </div>
        {revisions.length === 0 ? (
          <p className="text-xs text-slate-400">No revision entries recorded yet.</p>
        ) : (
          <ol className="space-y-2.5 border-l border-slate-200 pl-3 dark:border-slate-700">
            {revisions.map((r) => (
              <li key={r.id} className="relative">
                <span className="absolute -left-[16.5px] top-1.5 h-2 w-2 rounded-full bg-burgundy-600" />
                <div className="text-xs font-medium text-slate-800 dark:text-slate-100">
                  {r.summary}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {r.actorName} ({r.actorRole}) • {formatDateTime(r.timestamp)}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Staff Comments */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <MessageSquare className="h-3.5 w-3.5 text-burgundy-700 dark:text-burgundy-400" />
          Internal Notes ({comments.length})
        </div>
        <div className="mb-3 max-h-48 space-y-2 overflow-y-auto pr-1">
          {comments.length === 0 ? (
            <p className="text-xs text-slate-400">No staff notes yet. Add an administrative note below.</p>
          ) : (
            comments.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div className="text-slate-800 dark:text-slate-100">{c.text}</div>
                <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  {c.authorName} • {formatDateTime(c.timestamp)}
                </div>
              </div>
            ))
          )}
        </div>
        <form onSubmit={handlePost} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add administrative note..."
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-burgundy-500 focus:outline-none focus:ring-2 focus:ring-burgundy-500/15 dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-burgundy-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-burgundy-800"
          >
            <Send className="h-3 w-3" />
            Post
          </button>
        </form>
      </div>
    </div>
  );
};

export const PrintHeader: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => {
  const profile = useBloodStore((s) => s.settings.businessProfile);
  return (
    <div className="print-only mb-5 border-b-2 border-burgundy-700 pb-3">
      <div className="print-watermark">{profile.demoWatermarkText}</div>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-lg font-bold text-burgundy-800">LEO BloodConnect</div>
          <div className="text-sm font-semibold text-slate-900">{profile.organizationName}</div>
          <div className="text-xs text-slate-600">
            {profile.address}, {profile.cityState}
          </div>
          <div className="text-[11px] text-slate-500">
            Ref: {profile.registrationLabel} • {profile.phoneLabel}
          </div>
        </div>
        <div className="text-right">
          <div className="inline-block rounded border border-burgundy-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy-800">
            DEMO — SYNTHETIC DATA
          </div>
          <div className="mt-1 text-base font-bold text-slate-900">{title}</div>
          {subtitle && <div className="text-xs text-slate-600">{subtitle}</div>}
          <div className="mt-1 text-[10px] text-slate-500">Powered by Legendary One</div>
        </div>
      </div>
    </div>
  );
};
