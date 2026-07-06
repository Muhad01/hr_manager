"use client";

import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";

interface DocumentUploadProps {
  employeeId: string;
}

export function DocumentUpload({ employeeId }: DocumentUploadProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [name, setName] = useState("");

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const file = fileRef.current?.files?.[0];
    if (!file) { setError("Please select a file"); return; }
    if (!name.trim()) { setError("Please enter a document name"); return; }

    startTransition(async () => {
      // 1. Get Cloudinary signed params
      const signRes = await fetch("/api/documents/sign", { method: "POST" });
      if (!signRes.ok) {
        const d = await signRes.json();
        setError(d.error ?? "Could not get upload credentials");
        return;
      }
      const { timestamp, signature, apiKey, cloudName, folder } = await signRes.json();

      // 2. Upload directly to Cloudinary
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", apiKey);
      formData.append("timestamp", String(timestamp));
      formData.append("signature", signature);
      formData.append("folder", folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
        { method: "POST", body: formData }
      );

      if (!uploadRes.ok) {
        setError("Cloudinary upload failed");
        return;
      }

      const { secure_url, bytes, format } = await uploadRes.json();

      // 3. Save metadata to our database
      const saveRes = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          name: name.trim(),
          fileUrl: secure_url,
          fileType: format,
          fileSize: bytes,
        }),
      });

      if (!saveRes.ok) {
        setError("File uploaded but failed to save metadata");
        return;
      }

      setSuccess(true);
      setName("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleUpload}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Upload Document</h2>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Document Name</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. National ID, Degree Certificate"
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">File</label>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          className="w-full text-sm text-slate-600 dark:text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 dark:file:bg-indigo-900/30 file:text-indigo-700 dark:file:text-indigo-400 file:px-3 file:py-1.5 file:text-xs file:font-medium"
        />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}
      {success && <p className="text-sm text-emerald-600 dark:text-emerald-400">Document uploaded successfully.</p>}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-medium px-4 py-2 text-sm transition-colors"
      >
        {isPending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}
