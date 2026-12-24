import { useEffect, useState } from "react";
import { Code2, Github, Loader2, Terminal, X } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { saveCoderAccounts, syncAllPlatforms } from "@/lib/coding-sync.functions";
import { isValidPlatformHandle, normalizePlatformHandle } from "@/lib/handle-utils";
import { toast } from "sonner";

type Props = {
  open: boolean;
  onClose: () => void;
  initial: {
    leetcode: string;
    codeforces: string;
    github: string;
  };
};

export function LinkAccountsModal({ open, onClose, initial }: Props) {
  const [leetcode, setLeetcode] = useState(initial.leetcode);
  const [codeforces, setCodeforces] = useState(initial.codeforces);
  const [github, setGithub] = useState(initial.github);
  const [errors, setErrors] = useState<{ [k: string]: string }>({});
  const queryClient = useQueryClient();
  const save = useServerFn(saveCoderAccounts);
  const sync = useServerFn(syncAllPlatforms);

  useEffect(() => {
    if (!open) return;
    setLeetcode(initial.leetcode);
    setCodeforces(initial.codeforces);
    setGithub(initial.github);
    setErrors({});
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

  const mutation = useMutation({
    mutationFn: async (opts: { andSync: boolean }) => {
      const lc = normalizePlatformHandle(leetcode, "leetcode");
      const cf = normalizePlatformHandle(codeforces, "codeforces");
      const gh = normalizePlatformHandle(github, "github");
      const errs: { [k: string]: string } = {};
      const validate = (v: string, k: string) => {
        if (v && !isValidPlatformHandle(v)) errs[k] = "Enter a valid username or profile URL";
      };
      validate(lc, "leetcode");
      validate(cf, "codeforces");
      validate(gh, "github");
      if (Object.keys(errs).length) {
        setErrors(errs);
        throw new Error("Invalid handle");
      }
      setErrors({});
      await save({ data: { leetcode: lc, codeforces: cf, github: gh } });
      if (opts.andSync && (lc || cf || gh)) {
        const res = await sync({});
        if (!res.ok) throw new Error(res.error || "Sync failed");
        return res;
      }
      return { ok: true, status: {} as Record<string, { ok: boolean; error?: string }> };
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["coder"] });
      const failures = Object.entries(res.status ?? {}).filter(([, v]) => !v.ok);
      if (failures.length) {
        toast.error("Some platforms failed to sync", {
          description: failures.map(([p, v]) => `${p}: ${v.error}`).join(" · "),
        });
      } else {
        toast.success("Accounts saved");
      }
      onClose();
    },
    onError: (e) => {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      if (msg !== "Invalid handle") toast.error(msg);
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="link-accounts-title">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-md rounded-t-3xl border border-slate-200/70 bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 id="link-accounts-title" className="font-display text-lg font-extrabold text-[#0b1220]">
              Link Coding Accounts
            </h3>
            <p className="text-[11px] font-medium text-slate-600">Connect your usernames — we pull public stats only.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:text-[#0b1220]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-5">
          <HandleField
            icon={<Terminal className="h-4 w-4" />}
            iconTone="bg-amber-50 text-amber-600 border-amber-100"
            label="LeetCode"
            placeholder="your-leetcode-username"
            value={leetcode}
            onChange={setLeetcode}
            error={errors.leetcode}
          />
          <HandleField
            icon={<Code2 className="h-4 w-4" />}
            iconTone="bg-sky-50 text-sky-600 border-sky-100"
            label="Codeforces"
            placeholder="your-codeforces-handle"
            value={codeforces}
            onChange={setCodeforces}
            error={errors.codeforces}
          />
          <HandleField
            icon={<Github className="h-4 w-4" />}
            iconTone="bg-slate-100 text-slate-700 border-slate-200"
            label="GitHub"
            placeholder="your-github-username"
            value={github}
            onChange={setGithub}
            error={errors.github}
          />

          <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
            Leave a field blank to disconnect that platform. All data comes from public APIs — no passwords, no OAuth.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={() => mutation.mutate({ andSync: false })}
            disabled={mutation.isPending}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => mutation.mutate({ andSync: true })}
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b1220] px-5 py-2.5 text-[12px] font-bold uppercase tracking-wider text-white shadow-[0_10px_24px_-14px_rgba(11,18,32,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {mutation.isPending ? "Syncing…" : "Save & Sync"}
          </button>
        </div>
      </div>
    </div>
  );
}

function HandleField({
  icon,
  iconTone,
  label,
  placeholder,
  value,
  onChange,
  error,
}: {
  icon: React.ReactNode;
  iconTone: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-600">
        <span className={`flex h-6 w-6 items-center justify-center rounded-lg border ${iconTone}`}>{icon}</span>
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={160}
        placeholder={placeholder}
        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0b1220] shadow-xs outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
      />
      {error && <p className="mt-1 text-[11px] font-medium text-red-600">{error}</p>}
    </div>
  );
}
