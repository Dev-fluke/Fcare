"use client";

import { ExternalLink, X } from "lucide-react";

interface ReceiptPreviewModalProps {
  url: string;
  title?: string;
  onClose: () => void;
}

export function ReceiptPreviewModal({
  url,
  title,
  onClose,
}: ReceiptPreviewModalProps) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-orange-100 px-4 py-3">
          <span className="truncate text-sm font-bold text-slate-900">
            {title || "รูปใบเสร็จ / อะไหล่"}
          </span>
          <div className="flex items-center gap-1.5">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-orange-200 px-2.5 py-1 text-xs font-semibold text-orange-600 hover:bg-orange-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              เปิดเต็มจอ
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิด"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center overflow-auto bg-slate-900/5 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={title || "รูปใบเสร็จ"}
            className="max-h-[75vh] w-auto rounded-xl object-contain"
          />
        </div>
      </div>
    </div>
  );
}
