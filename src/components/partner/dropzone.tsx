"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { ALLOWED_MIME, formatBytes, UPLOAD_LIMITS, type UploadKind } from "@/lib/subscription/uploads";
import { FileIcon, TrashIcon, UploadIcon } from "@/components/public/icons";

export interface UploadValue {
  id: string;
  fileName: string;
  sizeBytes?: number;
}

type Status = "idle" | "uploading" | "error";

/**
 * Drag-and-drop uploader with progress, retry and remove. Files are posted to
 * `/api/partner/uploads`; the returned upload id is held by the parent form.
 */
export function Dropzone({
  kind,
  label,
  hint,
  value,
  onChange,
  onBusyChange,
  compact = false,
  showThumbnail = false,
}: {
  kind: UploadKind;
  label: string;
  hint?: string;
  value: UploadValue | null;
  onChange: (value: UploadValue | null) => void;
  onBusyChange?: (busy: boolean) => void;
  compact?: boolean;
  showThumbnail?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [uploadingName, setUploadingName] = useState("");
  const [dragging, setDragging] = useState(false);

  const limits = UPLOAD_LIMITS[kind];

  function upload(file: File) {
    if (status === "uploading") return;
    setError(null);
    if (file.size === 0) {
      setStatus("error");
      setError("The selected file is empty.");
      setLastFile(null);
      return;
    }
    if (file.size > limits.maxBytes) {
      setStatus("error");
      setError(`${limits.label} files must be ${Math.round(limits.maxBytes / (1024 * 1024))} MB or smaller.`);
      setLastFile(null);
      return;
    }
    if (file.type && !ALLOWED_MIME[kind].includes(file.type)) {
      setStatus("error");
      setError(
        limits.imagesOnly
          ? "Please choose a JPG, PNG or WebP image."
          : "Please choose a PDF, JPG or PNG file.",
      );
      setLastFile(null);
      return;
    }

    setStatus("uploading");
    setProgress(0);
    setUploadingName(file.name);
    setLastFile(file);
    onBusyChange?.(true);

    const form = new FormData();
    form.append("kind", kind);
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/partner/uploads");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onerror = () => {
      setStatus("error");
      setError("Upload failed — check your connection and try again.");
      onBusyChange?.(false);
    };
    xhr.onload = () => {
      type UploadResponse = { ok?: boolean; error?: string; upload?: UploadValue };
      let payload: UploadResponse | null = null;
      try {
        payload = JSON.parse(xhr.responseText) as UploadResponse;
      } catch {
        payload = null;
      }
      onBusyChange?.(false);
      if (xhr.status >= 200 && xhr.status < 300 && payload?.ok && payload.upload) {
        setProgress(100);
        setStatus("idle");
        setLastFile(null);
        onChange({ id: payload.upload.id, fileName: payload.upload.fileName, sizeBytes: payload.upload.sizeBytes });
      } else {
        setStatus("error");
        setError(payload?.error ?? `Upload failed (error ${xhr.status}). Please try again.`);
      }
    };
    xhr.send(form);
  }

  function remove() {
    if (value) {
      void fetch(`/api/partner/uploads/${encodeURIComponent(value.id)}`, { method: "DELETE" }).catch(() => undefined);
    }
    onChange(null);
    setStatus("idle");
    setError(null);
    setLastFile(null);
  }

  if (value) {
    return (
      <div>
        <p className="label">{label}</p>
        <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5">
          {showThumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/uploads/${value.id}`}
              alt=""
              className="h-11 w-11 flex-none rounded-lg border border-line object-cover"
            />
          ) : (
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-lg bg-forest-mist text-forest">
              <FileIcon className="h-4 w-4" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-charcoal">{value.fileName}</span>
            <span className="text-[11px] text-muted">
              {value.sizeBytes ? `${formatBytes(value.sizeBytes)} · ` : ""}Uploaded
            </span>
          </span>
          <button
            type="button"
            onClick={remove}
            aria-label={`Remove ${label}`}
            className="rounded-full p-2 text-muted transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="label">{label}</p>
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file) upload(file);
        }}
        className={clsx(
          "flex cursor-pointer items-center rounded-xl border border-dashed px-4 text-left transition-colors focus-within:ring-2 focus-within:ring-gold/70",
          compact ? "py-3" : "py-4",
          dragging ? "border-forest bg-forest-mist" : "border-line bg-white hover:border-forest/40 hover:bg-ivory/60",
          status === "uploading" && "cursor-progress border-forest/50",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept={ALLOWED_MIME[kind].join(",")}
          disabled={status === "uploading"}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload(file);
            event.target.value = "";
          }}
          aria-label={`Upload ${label}`}
        />

        {status === "uploading" ? (
          <span className="w-full">
            <span className="flex items-center justify-between text-xs font-medium text-forest">
              <span>Uploading…</span>
              <span className="tabular">{progress}%</span>
            </span>
            <span className="mt-2 block h-1.5 w-full overflow-hidden rounded-full bg-sand">
              <span
                className="block h-full rounded-full bg-forest transition-[width] duration-200"
                style={{ width: `${Math.max(4, progress)}%` }}
              />
            </span>
            <span className="mt-1.5 block truncate text-[11px] text-muted">{uploadingName}</span>
          </span>
        ) : status === "error" ? (
          <span className="w-full">
            <span className="block text-xs font-medium text-red-700" role="alert">
              {error}
            </span>
            <span className="mt-2 flex flex-wrap items-center gap-2">
              {lastFile ? (
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (lastFile) upload(lastFile);
                  }}
                >
                  Try again
                </button>
              ) : null}
              <span className="text-[11px] text-muted">or choose another file</span>
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-2.5">
            <UploadIcon className="h-4 w-4 flex-none text-forest" />
            <span className="text-xs text-charcoal/80">
              <span className="font-medium text-forest">Choose a file</span> or drag &amp; drop
              {hint ? <span className="block text-[11px] text-muted">{hint}</span> : null}
            </span>
          </span>
        )}
      </label>
    </div>
  );
}
