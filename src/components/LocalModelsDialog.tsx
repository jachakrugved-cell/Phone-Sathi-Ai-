import { CheckCircle2, Cpu, Download, X } from 'lucide-react';
import type { LocalModelSpec } from '../core/chatLogic';

export type ModelSetupStatus = 'idle' | 'downloading' | 'ready';

interface LocalModelsDialogProps {
  open: boolean;
  onClose: () => void;
  models: LocalModelSpec[];
  activeModelId: string;
  modelStatuses: Record<string, { status: ModelSetupStatus; progress: number }>;
  onDownloadAndSetup: (model: LocalModelSpec) => void;
  onSelectReadyModel: (model: LocalModelSpec) => void;
}

export function LocalModelsDialog({
  open,
  onClose,
  models,
  activeModelId,
  modelStatuses,
  onDownloadAndSetup,
  onSelectReadyModel,
}: LocalModelsDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Local background models"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-3xl border border-amber-400/35 bg-[#0A1222] p-6 space-y-5 shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Background Local Models
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Pick a model and tap Download. Setup and Termux background launch run automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close local models dialog"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {models.map((model) => {
            const entry = modelStatuses[model.id] ?? { status: 'idle', progress: 0 };
            const isActive = activeModelId === model.id && entry.status === 'ready';

            return (
              <div
                key={model.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  isActive
                    ? 'border-amber-400/60 bg-amber-400/5'
                    : 'border-slate-800 bg-[#060B16]'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <Cpu className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-100">
                        {model.name}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {model.sizeLabel} · {model.description}
                      </div>
                    </div>
                  </div>

                  {entry.status === 'ready' ? (
                    <button
                      type="button"
                      onClick={() => onSelectReadyModel(model)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isActive ? 'Active' : 'Use Model'}
                    </button>
                  ) : entry.status === 'downloading' ? (
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                      {entry.progress}%
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDownloadAndSetup(model)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  )}
                </div>

                {entry.status === 'downloading' && (
                  <div className="mt-3 space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-200"
                        style={{ width: `${entry.progress}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-amber-200/80">
                      Downloading GGUF and configuring Termux background runner...
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-semibold text-slate-100 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
