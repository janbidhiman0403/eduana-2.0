import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileText, Trash2, Upload } from 'lucide-react';
import { api } from '../api/client';
import {
  deleteGuestNote,
  getGuestNotes,
  saveGuestNote,
} from '../api/guestStore';
import type { PersonalNote, User } from '../types';

interface NotesWorkspaceProps {
  user: User | null;
  onPointsChanged: (newTotal: number) => void;
}

const ALLOWED_EXTENSIONS = ['.txt', '.md', '.pdf'];
const MAX_SIZE_BYTES = 1000 * 1024 * 1024; // 1000 MB

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function toSafeSlug(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'study-note';
}

function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function formatNoteMarkdown(note: PersonalNote): string {
  const dateStr = new Date(note.createdAt).toLocaleDateString();
  return [
    `# ${note.title}`,
    '',
    `- **Topic:** ${note.topicLabel}`,
    `- **Saved:** ${dateStr}`,
    `- **Source file:** ${note.fileName}`,
    '',
    note.contentText,
    '',
  ].join('\n');
}

function formatNotePlainText(note: PersonalNote): string {
  const dateStr = new Date(note.createdAt).toLocaleDateString();
  return [
    note.title,
    '='.repeat(Math.min(60, Math.max(8, note.title.length))),
    `Topic: ${note.topicLabel} | Saved: ${dateStr} | File: ${note.fileName}`,
    '',
    note.contentText,
    '',
  ].join('\n');
}

export function NotesWorkspace({ user, onPointsChanged }: NotesWorkspaceProps) {
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [topicLabel, setTopicLabel] = useState('');
  const [fileName, setFileName] = useState('study-note.md');
  const [mimeType, setMimeType] = useState('text/markdown');
  const [sizeBytes, setSizeBytes] = useState(0);
  const [contentText, setContentText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!user) {
      setNotes(getGuestNotes());
      setLoading(false);
      return;
    }
    api
      .get<{ items: PersonalNote[] }>('/api/me/notes')
      .then((res) => {
        if (active) setNotes(res.items);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load notes.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!hasAllowedExt) {
      setError('Only .txt, .md, and .pdf files are supported for personal study notes.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('Selected file exceeds the 1000 MB size limit.');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);
    setSizeBytes(file.size);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.(txt|md|pdf)$/i, ''));
    }

    if (lower.endsWith('.pdf')) {
      setMimeType('application/pdf');
      setContentText(
        `Attached PDF reference: ${file.name} (${formatFileSize(file.size)}). Add your key summary points below so they stay searchable.`
      );
      return;
    }

    setMimeType(lower.endsWith('.md') ? 'text/markdown' : 'text/plain');
    // For large text files (up to 1000 MB), preview only the opening 16 KB in the textarea while streaming the full file on save.
    const previewBlob = file.size > 512 * 1024 ? file.slice(0, 16384) : file;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setContentText(text.slice(0, 19500));
    };
    reader.readAsText(previewBlob);
  }

  function uploadNoteWithProgress(formData: FormData): Promise<{
    note: PersonalNote;
    pointsAwarded: number;
    totalPoints: number;
  }> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/notes/upload');
      xhr.withCredentials = true;

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          setUploadProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      };

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}') as {
            error?: string;
            note?: PersonalNote;
            pointsAwarded?: number;
            totalPoints?: number;
          };
          if (xhr.status >= 200 && xhr.status < 300 && parsed.note) {
            setUploadProgress(100);
            resolve({
              note: parsed.note,
              pointsAwarded: parsed.pointsAwarded ?? 0,
              totalPoints: parsed.totalPoints ?? 0,
            });
          } else {
            reject(new Error(parsed.error || 'Unable to upload file.'));
          }
        } catch {
          reject(new Error('Unexpected response while uploading study file.'));
        }
      };

      xhr.onerror = () => reject(new Error('Network error while uploading study file.'));
      xhr.send(formData);
    });
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (title.trim().length < 2 || (!contentText.trim() && !selectedFile)) {
      setError('Please enter a note title and content or attach a file.');
      return;
    }

    setSaving(true);
    setUploadProgress(selectedFile ? 0 : null);
    try {
      if (selectedFile) {
        const fd = new FormData();
        fd.append('title', title.trim());
        fd.append('topicLabel', topicLabel.trim() || 'Personal Study');
        fd.append('contentText', contentText.trim());
        fd.append('file', selectedFile);

        const uploaded = await uploadNoteWithProgress(fd);
        if (user) {
          setNotes((prev) => [uploaded.note, ...prev]);
          onPointsChanged(uploaded.totalPoints);
          setNotice(
            uploaded.pointsAwarded > 0
              ? `File uploaded & saved (+${uploaded.pointsAwarded} points recorded).`
              : 'File uploaded & saved.'
          );
        } else {
          const res = saveGuestNote({
            id: uploaded.note.id,
            title: uploaded.note.title,
            topicLabel: uploaded.note.topicLabel,
            fileName: uploaded.note.fileName,
            mimeType: uploaded.note.mimeType,
            sizeBytes: uploaded.note.sizeBytes,
            contentText: uploaded.note.contentText,
            hasAttachment: uploaded.note.hasAttachment,
            downloadUrl: uploaded.note.downloadUrl,
          });
          setNotes((prev) => [res.note, ...prev]);
          onPointsChanged(res.totalPoints);
          setNotice(`File uploaded & saved (+${res.pointsAwarded} points recorded).`);
        }
      } else if (user) {
        const res = await api.post<{
          note: PersonalNote;
          pointsAwarded: number;
          totalPoints: number;
        }>('/api/me/notes', {
          title,
          topicLabel: topicLabel || 'Personal Study',
          fileName,
          mimeType,
          sizeBytes: sizeBytes || new Blob([contentText]).size,
          contentText,
        });
        setNotes((prev) => [res.note, ...prev]);
        onPointsChanged(res.totalPoints);
        setNotice(
          res.pointsAwarded > 0
            ? `Note saved (+${res.pointsAwarded} points recorded).`
            : 'Note saved.'
        );
      } else {
        const res = saveGuestNote({
          title: title.trim(),
          topicLabel: topicLabel.trim() || 'Personal Study',
          fileName,
          mimeType,
          sizeBytes: sizeBytes || new Blob([contentText]).size,
          contentText: contentText.trim(),
        });
        setNotes((prev) => [res.note, ...prev]);
        onPointsChanged(res.totalPoints);
        setNotice(`Note saved (+${res.pointsAwarded} points recorded).`);
      }

      setTitle('');
      setTopicLabel('');
      setContentText('');
      setSelectedFile(null);
      setFileName('study-note.md');
      setMimeType('text/markdown');
      setSizeBytes(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    if (!user) {
      deleteGuestNote(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
      void api.del(`/api/notes/${id}`).catch(() => {});
      return;
    }
    try {
      await api.del(`/api/me/notes/${id}`);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete note.');
    }
  }

  function handleExportSingle(note: PersonalNote, format: 'md' | 'txt') {
    const slug = toSafeSlug(note.title);
    if (format === 'md') {
      triggerFileDownload(
        formatNoteMarkdown(note),
        `${slug}.md`,
        'text/markdown;charset=utf-8'
      );
      setNotice(`Exported "${note.title}" as Markdown (.md).`);
    } else {
      triggerFileDownload(
        formatNotePlainText(note),
        `${slug}.txt`,
        'text/plain;charset=utf-8'
      );
      setNotice(`Exported "${note.title}" as plain text (.txt).`);
    }
  }

  function handleExportAll(format: 'md' | 'txt' | 'json') {
    if (notes.length === 0) return;
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'md') {
      const bundle = notes.map(formatNoteMarkdown).join('\n---\n\n');
      triggerFileDownload(
        bundle,
        `eduana-study-notes-${stamp}.md`,
        'text/markdown;charset=utf-8'
      );
      setNotice(`Exported ${notes.length} note(s) to Markdown (.md).`);
    } else if (format === 'txt') {
      const bundle = notes.map(formatNotePlainText).join('\n\n----------------------------------------\n\n');
      triggerFileDownload(
        bundle,
        `eduana-study-notes-${stamp}.txt`,
        'text/plain;charset=utf-8'
      );
      setNotice(`Exported ${notes.length} note(s) to plain text (.txt).`);
    } else {
      const payload = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          count: notes.length,
          notes,
        },
        null,
        2
      );
      triggerFileDownload(
        payload,
        `eduana-study-notes-${stamp}.json`,
        'application/json;charset=utf-8'
      );
      setNotice(`Exported ${notes.length} note(s) as JSON backup.`);
    }
  }

  async function handleCopyNote(note: PersonalNote) {
    try {
      await navigator.clipboard.writeText(`${note.title}\n\n${note.contentText}`);
      setCopiedId(note.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === note.id ? null : curr));
      }, 1800);
    } catch {
      setError('Clipboard access is unavailable in this browser context.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900">
          My study notes
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Keep personal revision sheets or import validated .txt, .md, and .pdf files (up to 1000 MB).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveNote}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Create a study note
          </h2>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}
          {notice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {notice}
            </div>
          )}

          <div>
            <label htmlFor="note-file" className="block text-xs font-medium text-slate-700 mb-1.5">
              Optional file import (.txt, .md, .pdf up to 1000 MB)
            </label>
            <label
              htmlFor="note-file"
              className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-slate-500" />
              <span>
                {selectedFile
                  ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                  : 'Choose file from device (up to 1000 MB)'}
              </span>
              <input
                id="note-file"
                type="file"
                accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"
                onChange={handleFilePick}
                className="sr-only"
              />
            </label>
            {selectedFile && (
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span className="tabular-nums">Ready to stream ({formatFileSize(selectedFile.size)})</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setSizeBytes(0);
                    setFileName('study-note.md');
                  }}
                  className="text-red-700 hover:underline cursor-pointer"
                >
                  Remove attachment
                </button>
              </div>
            )}
            {uploadProgress !== null && (
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-[11px] text-slate-600 tabular-nums">
                  <span>Uploading file...</span>
                  <span className="font-mono">{uploadProgress}%</span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-700 transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="note-title" className="block text-xs font-medium text-slate-700 mb-1">
              Note title
            </label>
            <input
              id="note-title"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Quadratic Formula Summary"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="note-topic" className="block text-xs font-medium text-slate-700 mb-1">
              Subject or topic label
            </label>
            <input
              id="note-topic"
              type="text"
              maxLength={80}
              value={topicLabel}
              onChange={(e) => setTopicLabel(e.target.value)}
              placeholder="e.g. Algebra & Geometry"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="note-body" className="block text-xs font-medium text-slate-700 mb-1">
              Note content
            </label>
            <textarea
              id="note-body"
              rows={6}
              required
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              placeholder="Write key formulas, definitions, or questions to revisit..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-700"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {saving ? 'Saving note...' : 'Save personal note (+10 pts)'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Saved notebook ({notes.length})
            </h2>

            {notes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExportAll('md')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  Export all (.md)
                </button>
                <button
                  type="button"
                  onClick={() => handleExportAll('txt')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  Export all (.txt)
                </button>
                <button
                  type="button"
                  onClick={() => handleExportAll('json')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  Export (.json)
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="h-40 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ) : notes.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <p className="text-sm font-medium text-slate-800">
                No personal notes saved yet.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Write a summary or attach a study sheet on the left to build your personal notebook.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {notes.map((note) => {
                const isCopied = copiedId === note.id;
                return (
                  <div
                    key={note.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 tabular-nums">
                          <span>{note.topicLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{note.fileName}</span>
                          {note.sizeBytes > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{formatFileSize(note.sizeBytes)}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{new Date(note.createdAt).toLocaleDateString()}</span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mt-1 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                          <span>{note.title}</span>
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {note.downloadUrl && (
                          <a
                            href={note.downloadUrl}
                            download={note.fileName}
                            className="px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg inline-flex items-center gap-1 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>File</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyNote(note)}
                          aria-label={`Copy ${note.title}`}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportSingle(note, 'md')}
                          aria-label={`Download ${note.title} as Markdown`}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.md</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportSingle(note, 'txt')}
                          aria-label={`Download ${note.title} as Text`}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.txt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(note.id)}
                          aria-label={`Delete ${note.title}`}
                          className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed pt-2 border-t border-slate-100">
                      {note.contentText}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
