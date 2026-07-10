import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

const schema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(80, "Name must be less than 80 characters"),
  bio: z.string().trim().max(280, "Bio must be less than 280 characters").optional(),
});

export type ProfileValues = {
  full_name: string;
  bio: string;
  avatar_url: string | null;
  avatar_display_url: string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  userId: string;
  initial: ProfileValues;
  onSaved: (next: ProfileValues) => void;
};

export function EditProfileModal({ open, onClose, userId, initial, onSaved }: Props) {
  const [name, setName] = useState(initial.full_name);
  const [bio, setBio] = useState(initial.bio);
  const [previewUrl, setPreviewUrl] = useState<string | null>(initial.avatar_display_url);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ full_name?: string; bio?: string }>({});
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName(initial.full_name);
    setBio(initial.bio);
    setPreviewUrl(initial.avatar_display_url);
    setFile(null);
    setError(null);
    setFieldErrors({});
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError("Image must be under 5MB.");
      return;
    }
    setError(null);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  }

  async function handleSave() {
    setError(null);
    const parsed = schema.safeParse({ full_name: name, bio });
    if (!parsed.success) {
      const errs: { full_name?: string; bio?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as "full_name" | "bio";
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      let avatarPath = initial.avatar_url;
      let displayUrl = initial.avatar_display_url;

      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "png";
        const path = `${userId}/avatar-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("avatars")
          .upload(path, file, { upsert: true, contentType: file.type });
        if (upErr) throw upErr;
        avatarPath = path;
        const { data: signed, error: signErr } = await supabase.storage
          .from("avatars")
          .createSignedUrl(path, 60 * 60 * 24 * 365);
        if (signErr) throw signErr;
        displayUrl = signed.signedUrl;
      }

      const payload = {
        id: userId,
        full_name: parsed.data.full_name,
        bio: parsed.data.bio ?? "",
        avatar_url: avatarPath,
      };
      const { error: dbErr } = await supabase
        .from("profiles" as never)
        .upsert(payload as never, { onConflict: "id" } as never);
      if (dbErr) throw dbErr;

      onSaved({
        full_name: parsed.data.full_name,
        bio: parsed.data.bio ?? "",
        avatar_url: avatarPath,
        avatar_display_url: displayUrl,
      });
      onClose();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Something went wrong. Please try again.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
    >
      <div
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md rounded-t-3xl border border-slate-200/70 bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 id="edit-profile-title" className="font-display text-lg font-extrabold text-[#0b1220]">
              Edit Profile
            </h3>
            <p className="text-[11px] font-medium text-slate-600">Update how you appear on GitFit.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:text-[#0b1220]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-5">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-slate-100 shadow-md">
                {previewUrl ? (
                  <img src={previewUrl} alt="Avatar preview" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-7 w-7 text-slate-400" />
                )}
              </div>
            </div>
            <div className="flex-1">
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                onChange={handleFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-bold uppercase tracking-wider text-[#0b1220] shadow-xs transition hover:bg-slate-50"
              >
                {previewUrl ? "Change photo" : "Upload photo"}
              </button>
              <p className="mt-1.5 text-[11px] text-slate-500">PNG or JPG · up to 5MB</p>
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-600" htmlFor="ep-name">
              Display name
            </label>
            <input
              id="ep-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0b1220] shadow-xs outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              placeholder="Your name"
            />
            {fieldErrors.full_name && (
              <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.full_name}</p>
            )}
          </div>

          {/* Bio */}
          <div>
            <label className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-600" htmlFor="ep-bio">
              <span>Bio</span>
              <span className="tabular-nums text-slate-500">{bio.length}/280</span>
            </label>
            <textarea
              id="ep-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={280}
              rows={4}
              className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0b1220] shadow-xs outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              placeholder="Tell the community about your grind."
            />
            {fieldErrors.bio && (
              <p className="mt-1 text-[11px] font-medium text-red-600">{fieldErrors.bio}</p>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b1220] px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider text-white shadow-[0_10px_24px_-14px_rgba(11,18,32,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
