'use client';

import React, { useState, useEffect } from 'react';
import { Mail, X, RefreshCw, Inbox, CheckCircle2, Clock } from 'lucide-react';

interface VirtualInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VirtualInboxModal: React.FC<VirtualInboxModalProps> = ({ isOpen, onClose }) => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchEmails = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        const list = data.notifications || [];
        setNotifications(list);
        if (list.length > 0) {
          setSelectedNotification((prev: any) => {
            if (prev) {
              const found = list.find((item: any) => item.id === prev.id);
              return found || list[0];
            }
            return list[0];
          });
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchEmails();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-6 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl h-[88vh] max-h-[820px] flex flex-col overflow-hidden relative">
        
        {/* Header */}
        <div className="px-5 py-3.5 sm:px-6 sm:py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold shadow-inner">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <span>Virtual Email Inbox & Delivery Inspector</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-600 text-white">
                  Live HTML Preview
                </span>
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500">
                Inspect simulated email deliveries without needing real SMTP credentials
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchEmails}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition"
              title="Refresh emails"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          
          {/* Left: Email List */}
          <div className="w-full md:w-80 border-r border-slate-200 overflow-y-auto p-3 space-y-2 bg-slate-50/70 shrink-0">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
              Delivered Messages ({notifications.length})
            </div>

            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400 animate-pulse">Loading email logs...</div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
                <p>No emails dispatched yet. Book an appointment or trigger leave to generate messages.</p>
              </div>
            ) : (
              notifications.map((n) => {
                const isSelected = selectedNotification?.id === n.id;
                return (
                  <button
                    key={n.id}
                    onClick={() => setSelectedNotification(n)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all space-y-1 block ${
                      isSelected
                        ? 'bg-teal-50 border-teal-500 shadow-sm ring-1 ring-teal-500/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold uppercase text-teal-800 tracking-wider">
                        {n.notificationType?.replace(/_/g, ' ')}
                      </span>
                      <span className="text-slate-400">
                        {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate">{n.subject}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      To: {n.recipientName || n.recipientEmail}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right: Rendered HTML Email (Using sandboxed iframe for perfect styling & responsiveness) */}
          <div className="flex-1 bg-slate-100 p-3 sm:p-4 overflow-hidden flex flex-col min-h-0">
            {selectedNotification ? (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col flex-1 overflow-hidden">
                {/* Meta Bar */}
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs space-y-0.5 shrink-0">
                  <div className="font-bold text-slate-900 text-sm">
                    {selectedNotification.subject}
                  </div>
                  <div className="text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                    <span><strong>To:</strong> {selectedNotification.recipientName} &lt;{selectedNotification.recipientEmail}&gt;</span>
                    <span><strong>Status:</strong> <span className="text-emerald-700 font-bold">{selectedNotification.status}</span></span>
                    <span><strong>Sent:</strong> {new Date(selectedNotification.createdAt).toLocaleString()}</span>
                  </div>
                </div>

                {/* Live Isolated Email Viewer */}
                <div className="flex-1 w-full h-full bg-slate-100/50 overflow-hidden relative">
                  <iframe
                    title="Rendered Email Preview"
                    srcDoc={selectedNotification.renderedHtml}
                    className="w-full h-full border-0 bg-white"
                    sandbox="allow-same-origin allow-popups"
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                Select an email from the left sidebar to preview its full content.
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
