'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Send, X, MessageCircleHeart, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { QUICK_REACTIONS } from '@/data/categories';
import {
  ChatMessage,
  ConnectionStatus,
  MessageReceiptStatus,
  Player,
  TypingState,
} from '@/types/game';

interface ChatSidebarProps {
  messages: ChatMessage[];
  currentPlayer: Player;
  presenceList: Player[];
  connectionStatus: ConnectionStatus;
  typingUsers: Record<string, TypingState>;
  onSendMessage: (text: string) => void;
  onSendReaction: (emoji: string) => void;
  onTypingUpdate: (isTyping: boolean, charCount: number) => void;
  onClose: () => void;
}

/**
 * Crisp Kulfi-style SVG Heart icon for read receipts.
 */
function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-3 w-3 shrink-0 transition-all duration-200 ${
        filled
          ? 'text-[#FF2E54] drop-shadow-[0_0_5px_rgba(255,46,84,0.85)]'
          : 'text-white/65'
      }`}
      fill={filled ? '#FF2E54' : 'none'}
      stroke={filled ? '#FF2E54' : 'currentColor'}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

/**
 * 3 Exact Kulfi-Style Heart Read Receipt States:
 * - sent:      1 blank/outlined heart
 * - delivered: 2 blank/outlined hearts
 * - seen:      2 solid RED-filled hearts (#FF2E54) with soft glow
 */
function HeartReceipt({ status = 'sent' }: { status?: MessageReceiptStatus }) {
  if (status === 'seen') {
    return (
      <span
        className="inline-flex items-center -space-x-0.5"
        title="Seen"
        aria-label="Seen"
      >
        <HeartIcon filled />
        <HeartIcon filled />
      </span>
    );
  }
  if (status === 'delivered') {
    return (
      <span
        className="inline-flex items-center -space-x-0.5"
        title="Delivered"
        aria-label="Delivered"
      >
        <HeartIcon filled={false} />
        <HeartIcon filled={false} />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center" title="Sent" aria-label="Sent">
      <HeartIcon filled={false} />
    </span>
  );
}

export function ChatSidebar({
  messages,
  currentPlayer,
  presenceList,
  connectionStatus,
  typingUsers,
  onSendMessage,
  onSendReaction,
  onTypingUpdate,
  onClose,
}: ChatSidebarProps) {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastEmitRef = useRef<number>(0);
  const trailingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (trailingTimerRef.current) clearTimeout(trailingTimerRef.current);
    };
  }, []);

  const emitTypingThrottled = (charCount: number) => {
    const isTyping = charCount > 0;
    const now = Date.now();
    const throttleMs = 90;

    if (!isTyping) {
      if (trailingTimerRef.current) clearTimeout(trailingTimerRef.current);
      lastEmitRef.current = now;
      onTypingUpdate(false, 0);
      return;
    }

    if (now - lastEmitRef.current >= throttleMs) {
      lastEmitRef.current = now;
      onTypingUpdate(true, charCount);
    } else {
      if (trailingTimerRef.current) clearTimeout(trailingTimerRef.current);
      trailingTimerRef.current = setTimeout(() => {
        lastEmitRef.current = Date.now();
        onTypingUpdate(true, charCount);
      }, throttleMs);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSendMessage(text);
    setDraft('');
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (trailingTimerRef.current) clearTimeout(trailingTimerRef.current);
    onTypingUpdate(false, 0);
  };

  const handleInputChange = (val: string) => {
    setDraft(val);
    emitTypingThrottled(val.length);

    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (val.length > 0) {
      // Auto-clear after 2.5 seconds of inactivity
      idleTimerRef.current = setTimeout(() => {
        onTypingUpdate(false, 0);
      }, 2500);
    }
  };

  const typingList = Object.values(typingUsers).filter((t) => t.isTyping && t.charCount > 0);
  const partners = presenceList.filter((p) => p.id !== currentPlayer.id);
  const primaryPartner = partners[0] ?? null;

  const renderStatus = () => {
    if (primaryPartner) {
      return primaryPartner.online ? (
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          {primaryPartner.name} Online
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-rose-400/90">
          <span className="h-2 w-2 rounded-full bg-rose-500/80" />
          {primaryPartner.name} Offline
        </span>
      );
    }

    switch (connectionStatus) {
      case 'live':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Live • Waiting for partner
          </span>
        );
      case 'reconnecting':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400">
            <RefreshCw className="h-2.5 w-2.5 animate-spin" />
            Reconnecting...
          </span>
        );
      case 'connecting':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-400">
            <Wifi className="h-2.5 w-2.5 animate-pulse" />
            Connecting...
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-fuchsia-300">
            <WifiOff className="h-2.5 w-2.5" />
            Local Sync
          </span>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 18, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className="fixed right-4 bottom-4 z-50 flex h-[360px] w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0E0D15]/95 shadow-2xl shadow-pink-500/10 sm:h-[400px] sm:w-[370px] sm:max-w-[370px]"
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF2E7E]/30 to-[#D946EF]/30 ring-1 ring-[#FF2E7E]/40">
            <MessageCircleHeart className="h-3.5 w-3.5 text-[#FF2E7E]" />
          </div>
          <div className="leading-tight">
            <h3 className="text-xs font-bold text-white">Live Couple Chat</h3>
            {renderStatus()}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Minimize chat"
          title="Minimize chat"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <span className="text-2xl">💌</span>
            <p className="mt-1.5 text-xs font-semibold text-zinc-300">
              Chat hamesha ready hai!
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Game bilkul crisp dikhta rahega — yahan se tease karo!
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.kind === 'system') {
              return (
                <div
                  key={msg.id}
                  className="mx-auto max-w-[95%] rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-center text-[10px] font-medium text-pink-200/90"
                >
                  {msg.text}
                </div>
              );
            }

            const isMe = msg.senderId === currentPlayer.id;

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-1.5 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-xs ring-1 ring-white/10">
                  {msg.senderAvatar}
                </div>
                <div
                  className={`max-w-[78%] rounded-2xl px-3 py-1.5 text-xs leading-relaxed shadow-sm ${
                    isMe
                      ? 'rounded-br-sm bg-gradient-to-br from-[#FF2E7E]/90 to-[#8B5CF6]/90 text-white'
                      : 'rounded-bl-sm border border-white/10 bg-white/[0.07] text-zinc-100'
                  }`}
                >
                  {!isMe && (
                    <p className="mb-0.5 text-[10px] font-bold text-pink-300">
                      {msg.senderName}
                    </p>
                  )}
                  <p className="break-words">{msg.text}</p>
                  <div
                    className={`mt-1 flex items-center gap-1.5 text-[9px] ${
                      isMe ? 'justify-end text-white/75' : 'justify-start text-zinc-500'
                    }`}
                  >
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {isMe && <HeartReceipt status={msg.status} />}
                  </div>
                </div>
              </div>
            );
          })
        )}

        <div ref={bottomRef} />
      </div>

      {/* Live Character Typing Indicator (right above input box) */}
      {typingList.length > 0 && (
        <div className="flex items-center gap-2 border-t border-white/[0.06] bg-black/25 px-3 py-1.5 text-[11px] font-medium text-pink-300">
          <span className="flex gap-0.5">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#FF2E7E]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#D946EF] [animation-delay:0.15s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8B5CF6] [animation-delay:0.3s]" />
          </span>
          <span className="truncate">
            {typingList
              .map(
                (t) =>
                  `${t.senderName} is typing... (${t.charCount} ${
                    t.charCount === 1 ? 'char' : 'chars'
                  })`
              )
              .join(' • ')}
          </span>
        </div>
      )}

      {/* Compact Quick Reaction Bar */}
      <div className="border-t border-white/[0.08] px-3 pt-2 pb-1">
        <div className="flex items-center justify-between gap-1">
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSendReaction(emoji)}
              className="flex flex-1 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] py-1 text-base transition hover:scale-110 hover:border-[#FF2E7E]/50 hover:bg-[#FF2E7E]/15 active:scale-95"
              title={`Send ${emoji} reaction`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-2.5 pt-1">
        <div className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-black/45 p-1 pl-3 focus-within:border-[#FF2E7E]/60 focus-within:ring-1 focus-within:ring-[#FF2E7E]/40">
          <input
            type="text"
            value={draft}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Kuch cute ya naughty likho..."
            maxLength={400}
            className="flex-1 bg-transparent text-xs text-white placeholder-zinc-500 outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-[#FF2E7E] to-[#D946EF] text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </motion.div>
  );
}
