import React from 'react';
import { NetworkLog, SecureStorageItem } from '../types';
import { Activity, Shield, Trash2, ArrowUpRight, ArrowDownLeft, Clock } from 'lucide-react';

interface Props {
  logs: NetworkLog[];
  storageItems: SecureStorageItem[];
  onClearLogs: () => void;
  onClearStorage: () => void;
}

export const NetworkInspector: React.FC<Props> = ({
  logs,
  storageItems,
  onClearLogs,
  onClearStorage,
}) => {
  return (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden bg-white dark:bg-[#121214] rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm text-left">
      {/* Network Logs List */}
      <div className="flex-1 flex flex-col border-r border-zinc-200 dark:border-zinc-800 h-1/2 md:h-full overflow-hidden">
        <div className="p-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-500" />
            <span className="font-extrabold text-xs tracking-tight text-zinc-900 dark:text-zinc-100">
              Dio HTTP Traffic & Interceptors
            </span>
          </div>
          <button
            onClick={onClearLogs}
            className="p-1 rounded-md text-zinc-400 hover:text-red-500 transition"
            title="Clear Network Logs"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {logs.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-zinc-400 font-medium">
              No API requests recorded yet. Trigger a login or action.
            </div>
          ) : (
            logs.map((log) => {
              const isSuccess = log.status >= 200 && log.status < 300;
              return (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-xs font-mono"
                >
                  <div className="flex items-center justify-between mb-1.5 font-bold">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-extrabold ${
                          log.method === 'POST'
                            ? 'bg-blue-500/10 text-blue-500'
                            : 'bg-emerald-500/10 text-emerald-500'
                        }`}
                      >
                        {log.method}
                      </span>
                      <span className="text-zinc-800 dark:text-zinc-200">{log.endpoint}</span>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isSuccess
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : 'bg-red-500/10 text-red-500'
                      }`}
                    >
                      {log.status} ({log.durationMs}ms)
                    </span>
                  </div>

                  {/* Headers injection inspection */}
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 space-y-1 mt-2 border-t border-zinc-200 dark:border-zinc-800/80 pt-2">
                    <div className="text-[10px] uppercase font-bold text-zinc-400">Injected Auth Headers:</div>
                    {Object.entries(log.requestHeaders).map(([k, v]) => (
                      <div key={k} className="truncate">
                        <span className="text-amber-500">{k}:</span> {v}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* flutter_secure_storage Inspector */}
      <div className="w-full md:w-80 flex flex-col h-1/2 md:h-full bg-zinc-50/30 dark:bg-zinc-950/20 overflow-hidden">
        <div className="p-3.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-500" />
            <span className="font-extrabold text-xs tracking-tight text-zinc-900 dark:text-zinc-100">
              flutter_secure_storage
            </span>
          </div>
          <button
            onClick={onClearStorage}
            className="p-1 rounded-md text-zinc-400 hover:text-red-500 transition"
            title="Clear Secure Storage"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-normal">
            Hardware-backed keychain/keystore emulation for mobile authentication tokens.
          </div>

          {storageItems.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-center text-xs text-zinc-400">
              Secure Storage is empty
            </div>
          ) : (
            storageItems.map((item) => (
              <div
                key={item.key}
                className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs"
              >
                <div className="flex items-center justify-between text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                  <span>{item.key}</span>
                  <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {item.updatedAt}
                  </span>
                </div>
                <div className="text-[11px] font-mono p-2 rounded bg-zinc-100 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 break-all">
                  {item.value}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
