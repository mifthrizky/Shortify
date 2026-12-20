import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToast } from '../hooks/ToastContext';

interface CopyButtonProps {
  text: string;
  label?: string;
  compact?: boolean;
}

export function CopyButton({ text, label = 'Copy', compact = false }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('Short URL copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Failed to copy to clipboard', 'error');
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? 'Copied' : `Copy ${text}`}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border font-medium transition ${
        copied
          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      } ${compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}
