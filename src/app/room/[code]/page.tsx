'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Heart,
  LogOut,
  MessageCircleHeart,
  Play,
  RotateCcw,
  Settings,
  Users,
  Volume2,
  VolumeX,
  X,
  Eye,
} from 'lucide-react';
import { AVATAR_OPTIONS, CATEGORY_MAP } from '@/data/categories';
import {
  clearSeenPromptIds,
  createPlayerId,
  drawNextPrompt,
  getCategoryUnseenCounts,
  getUnseenPool,
  loadSavedProfile,
  normalizeRoomCode,
  saveProfile,
} from '@/lib/gameEngine';
import { playCardFlip, playChatPop, playReactionPop, playTurnChime } from '@/lib/sound';
import { useRoomRealtime } from '@/hooks/useRoomRealtime';
import {
  CategoryId,
  ChatMessage,
  FloatingReaction,
  Player,
  PromptItem,
  PromptType,
} from '@/types/game';
import { CategorySelector } from '@/components/CategorySelector';
import { GameBoard } from '@/components/GameBoard';
import { ChatSidebar } from '@/components/ChatSidebar';
import { FloatingReactions } from '@/components/FloatingReactions';

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const rawCode = typeof params?.code === 'string' ? params.code : 'LUV-000';
  const roomCode = normalizeRoomCode(rawCode);

  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // Quick Join state (if someone opens invite link directly without profile)
  const [quickName, setQuickName] = useState('');
  const [quickAvatar, setQuickAvatar] = useState(AVATAR_OPTIONS[4]);

  // UI state — floating chat widget starts minimized cleanly
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  const aiFetchingRef = useRef(false);
  const prevTurnRef = useRef<string | null>(null);
  const prevPromptIdRef = useRef<string | null>(null);
  const seenMsgIdsRef = useRef<Set<string>>(new Set());
  const chatOpenRef = useRef(chatOpen);
  const currentPlayerRef = useRef<Player | null>(currentPlayer);
  const broadcastDeliveredRef = useRef<(id: string) => void>(() => {});
  const broadcastSeenRef = useRef<(ids: string[]) => void>(() => {});
  const ackedSeenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    chatOpenRef.current = chatOpen;
  }, [chatOpen]);

  useEffect(() => {
    currentPlayerRef.current = currentPlayer;
  }, [currentPlayer]);

  // Load saved profile from localStorage
  useEffect(() => {
    const saved = loadSavedProfile();
    if (saved) {
      setCurrentPlayer({
        id: saved.id,
        name: saved.name,
        avatar: saved.avatar,
        isHost: false,
        joinedAt: Date.now(),
        online: true,
      });
    }
    setProfileLoading(false);
  }, []);

  const appendMessage = useCallback(
    (msg: ChatMessage) => {
      if (seenMsgIdsRef.current.has(msg.id)) return;
      seenMsgIdsRef.current.add(msg.id);

      const me = currentPlayerRef.current;
      const isIncomingChat = msg.kind === 'chat' && me && msg.senderId !== me.id;

      setMessages((prev) => [
        ...prev,
        msg.kind === 'chat' ? { ...msg, status: msg.status ?? 'sent' } : msg,
      ]);

      if (msg.kind === 'chat') {
        playChatPop(muted);
      }

      // Kulfi-style read receipt handshake on incoming partner chat message
      if (isIncomingChat) {
        broadcastDeliveredRef.current(msg.id);

        const isVisibleNow =
          typeof document !== 'undefined' && document.visibilityState === 'visible';

        if (chatOpenRef.current && isVisibleNow) {
          ackedSeenIdsRef.current.add(msg.id);
          broadcastSeenRef.current([msg.id]);
        } else {
          setUnreadCount((c) => c + 1);
        }
      }
    },
    [muted]
  );

  const handleMessageDelivered = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.status !== 'seen'
          ? { ...m, status: 'delivered' }
          : m
      )
    );
  }, []);

  const handleMessagesSeen = useCallback((messageIds: string[]) => {
    const idSet = new Set(messageIds);
    setMessages((prev) =>
      prev.map((m) => (idSet.has(m.id) ? { ...m, status: 'seen' } : m))
    );
  }, []);

  const pushSystemNotice = useCallback((text: string) => {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kind: 'system',
      senderId: 'system',
      senderName: 'System',
      senderAvatar: '✨',
      text,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, msg]);
  }, []);

  const pushReaction = useCallback(
    (reaction: FloatingReaction) => {
      playReactionPop(muted);
      setReactions((prev) => [...prev.slice(-18), reaction]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
      }, 2600);
    },
    [muted]
  );

  const {
    roomState,
    players,
    presenceList,
    presenceAlert,
    dismissPresenceAlert,
    connectionStatus,
    typingUsers,
    updateRoomState,
    broadcastChat,
    broadcastReaction,
    broadcastTypingUpdate,
    broadcastDelivered,
    broadcastSeen,
    broadcastLeave,
  } = useRoomRealtime({
    roomCode,
    currentPlayer,
    onChatMessage: appendMessage,
    onReaction: pushReaction,
    onSystemNotice: pushSystemNotice,
    onMessageDelivered: handleMessageDelivered,
    onMessagesSeen: handleMessagesSeen,
  });

  useEffect(() => {
    broadcastDeliveredRef.current = broadcastDelivered;
    broadcastSeenRef.current = broadcastSeen;
  }, [broadcastDelivered, broadcastSeen]);

  // Helper to mark all unseen incoming messages as SEEN when chat is open & tab visible
  const flushSeenReceipts = useCallback(() => {
    const me = currentPlayerRef.current;
    if (!me || !chatOpenRef.current) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;

    const unseenIncomingIds = messages
      .filter(
        (m) =>
          m.kind === 'chat' &&
          m.senderId !== me.id &&
          !ackedSeenIdsRef.current.has(m.id)
      )
      .map((m) => m.id);

    if (unseenIncomingIds.length > 0) {
      unseenIncomingIds.forEach((id) => ackedSeenIdsRef.current.add(id));
      broadcastSeen(unseenIncomingIds);
    }
    setUnreadCount(0);
  }, [messages, broadcastSeen]);

  // Flush seen receipts whenever chat opens or new messages arrive while open
  useEffect(() => {
    if (chatOpen) {
      flushSeenReceipts();
    }
  }, [chatOpen, messages, flushSeenReceipts]);

  // Flush seen receipts when user returns to the browser tab / focuses window
  useEffect(() => {
    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && chatOpenRef.current) {
        flushSeenReceipts();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
    };
  }, [flushSeenReceipts]);

  // Subtle turn chime when it becomes my turn
  useEffect(() => {
    if (!currentPlayer) return;
    if (
      roomState.phase === 'playing' &&
      roomState.currentTurnPlayerId &&
      roomState.currentTurnPlayerId !== prevTurnRef.current
    ) {
      if (roomState.currentTurnPlayerId === currentPlayer.id) {
        playTurnChime(muted);
      }
      prevTurnRef.current = roomState.currentTurnPlayerId;
    }
  }, [roomState.phase, roomState.currentTurnPlayerId, currentPlayer, muted]);

  // Card flip sound when a new prompt is revealed
  useEffect(() => {
    const id = roomState.activePrompt?.id ?? null;
    if (id && id !== prevPromptIdRef.current) {
      playCardFlip(muted);
    }
    prevPromptIdRef.current = id;
  }, [roomState.activePrompt?.id, muted]);

  const effectivePlayers = useMemo(() => {
    if (players.length > 0) return players;
    return currentPlayer ? [{ ...currentPlayer, isHost: true, online: true }] : [];
  }, [players, currentPlayer]);

  // Display list for header pills: includes offline known partners too
  const headerPresencePlayers = useMemo(() => {
    if (presenceList.length > 0) return presenceList;
    return effectivePlayers;
  }, [presenceList, effectivePlayers]);

  const amIHost = useMemo(() => {
    if (!currentPlayer) return false;
    const me = effectivePlayers.find((p) => p.id === currentPlayer.id);
    return me ? me.isHost : true;
  }, [effectivePlayers, currentPlayer]);

  const categoryCounts = useMemo(
    () => getCategoryUnseenCounts(roomState.seenPromptIds, roomState.aiPrompts),
    [roomState.seenPromptIds, roomState.aiPrompts]
  );

  const unseenTruths = useMemo(
    () =>
      getUnseenPool(
        roomState.selectedCategories,
        roomState.seenPromptIds,
        roomState.aiPrompts,
        'truth'
      ).length,
    [roomState.selectedCategories, roomState.seenPromptIds, roomState.aiPrompts]
  );

  const unseenDares = useMemo(
    () =>
      getUnseenPool(
        roomState.selectedCategories,
        roomState.seenPromptIds,
        roomState.aiPrompts,
        'dare'
      ).length,
    [roomState.selectedCategories, roomState.seenPromptIds, roomState.aiPrompts]
  );

  const totalUnseenSelected = unseenTruths + unseenDares;

  // Automatic Infinite AI Refill when unseen prompts of a type drop below 5
  const triggerAiRefillIfNeeded = useCallback(
    async (type: PromptType, remainingAfterDraw: number) => {
      if (remainingAfterDraw >= 5 || aiFetchingRef.current) return;
      aiFetchingRef.current = true;
      setIsGeneratingAI(true);
      try {
        const recentTexts = roomState.aiPrompts.slice(-15).map((p) => p.text);
        const res = await fetch('/api/generate-prompts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            categories: roomState.selectedCategories,
            type,
            count: 15,
            recentPrompts: recentTexts,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { prompts?: PromptItem[]; provider?: string };
          if (Array.isArray(data.prompts) && data.prompts.length > 0) {
            updateRoomState((prev) => ({
              ...prev,
              aiPrompts: [...prev.aiPrompts, ...data.prompts!],
            }));
            broadcastChat({
              id: `sys_ai_${Date.now()}`,
              kind: 'system',
              senderId: 'system',
              senderName: 'System',
              senderAvatar: '✨',
              text: `✨ AI added ${data.prompts.length} fresh non-repeating Hinglish ${type.toUpperCase()} prompts!`,
              timestamp: Date.now(),
            });
          }
        }
      } catch {
        // Silent fallback — curated bank continues working
      } finally {
        aiFetchingRef.current = false;
        setIsGeneratingAI(false);
      }
    },
    [roomState.aiPrompts, roomState.selectedCategories, updateRoomState, broadcastChat]
  );

  // Handlers
  const handleQuickJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (trimmed.length < 2) return;
    const id = createPlayerId();
    saveProfile({ id, name: trimmed, avatar: quickAvatar });
    setCurrentPlayer({
      id,
      name: trimmed,
      avatar: quickAvatar,
      isHost: false,
      joinedAt: Date.now(),
      online: true,
    });
  };

  const handleCopyInvite = async () => {
    const url = `${window.location.origin}/room/${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleCategoriesChange = (next: CategoryId[]) => {
    updateRoomState((prev) => ({
      ...prev,
      selectedCategories: next,
    }));
  };

  const handleStartGame = (enableSolo = false) => {
    if (!currentPlayer) return;
    const starterPool = effectivePlayers;
    const firstPlayer =
      starterPool[Math.floor(Math.random() * starterPool.length)] ?? currentPlayer;

    updateRoomState((prev) => ({
      ...prev,
      phase: 'playing',
      soloMode: enableSolo,
      currentTurnPlayerId: firstPlayer.id,
      activePrompt: null,
      activePromptChosenBy: null,
      activePromptChosenAt: null,
      roundNumber: 1,
    }));

    broadcastChat({
      id: `sys_start_${Date.now()}`,
      kind: 'system',
      senderId: 'system',
      senderName: 'System',
      senderAvatar: '🎉',
      text: enableSolo
        ? `🎉 Solo Preview Mode started! Test Truth & Dare cards anytime.`
        : `🎉 Game started! First turn goes to ${firstPlayer.avatar} ${firstPlayer.name}!`,
      timestamp: Date.now(),
    });
  };

  const handlePickType = async (type: PromptType) => {
    if (!currentPlayer) return;
    if (!roomState.soloMode && roomState.currentTurnPlayerId !== currentPlayer.id) return;

    const { prompt, remainingOfType } = drawNextPrompt(
      roomState.selectedCategories,
      type,
      roomState.seenPromptIds,
      roomState.aiPrompts
    );

    if (!prompt) {
      await triggerAiRefillIfNeeded(type, 0);
      pushSystemNotice(
        `All built-in ${type.toUpperCase()} prompts in these categories are played! Add more categories or configure GROQ_API_KEY for infinite AI prompts.`
      );
      return;
    }

    const catMeta = CATEGORY_MAP[prompt.category];

    updateRoomState((prev) => ({
      ...prev,
      activePrompt: prompt,
      activePromptChosenBy: currentPlayer.id,
      activePromptChosenAt: Date.now(),
      seenPromptIds: Array.from(new Set([...prev.seenPromptIds, prompt.id])),
    }));

    broadcastChat({
      id: `sys_pick_${Date.now()}_${prompt.id}`,
      kind: 'system',
      senderId: 'system',
      senderName: 'System',
      senderAvatar: currentPlayer.avatar,
      text: `🎯 ${currentPlayer.name} picked ${catMeta?.label ?? ''} ${type.toUpperCase()} ${type === 'dare' ? '🔥' : '💜'}`,
      timestamp: Date.now(),
      meta: { promptType: type, categoryId: prompt.category },
    });

    if (remainingOfType < 5) {
      triggerAiRefillIfNeeded(type, remainingOfType);
    }
  };

  const handleCompleteTurn = () => {
    if (!currentPlayer) return;
    if (!roomState.soloMode && roomState.currentTurnPlayerId !== currentPlayer.id) return;

    const list = effectivePlayers;
    let nextPlayerId = currentPlayer.id;
    if (list.length > 1) {
      const idx = list.findIndex((p) => p.id === roomState.currentTurnPlayerId);
      const nextIdx = (idx + 1) % list.length;
      nextPlayerId = list[nextIdx].id;
    }

    const nextPlayer = list.find((p) => p.id === nextPlayerId);

    updateRoomState((prev) => ({
      ...prev,
      activePrompt: null,
      activePromptChosenBy: null,
      activePromptChosenAt: null,
      currentTurnPlayerId: nextPlayerId,
      roundNumber: prev.roundNumber + 1,
    }));

    if (nextPlayer) {
      broadcastChat({
        id: `sys_next_${Date.now()}`,
        kind: 'system',
        senderId: 'system',
        senderName: 'System',
        senderAvatar: nextPlayer.avatar,
        text: `✅ Turn completed! Ab baari hai ${nextPlayer.avatar} ${nextPlayer.name} ki.`,
        timestamp: Date.now(),
      });
    }
  };

  const handleSendChat = (text: string) => {
    if (!currentPlayer) return;
    broadcastChat({
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      kind: 'chat',
      senderId: currentPlayer.id,
      senderName: currentPlayer.name,
      senderAvatar: currentPlayer.avatar,
      text,
      timestamp: Date.now(),
      status: 'sent', // starts with 1 blank outlined heart
    });
  };

  const handleSendReaction = (emoji: string) => {
    if (!currentPlayer) return;
    const reaction: FloatingReaction = {
      id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      emoji,
      senderName: currentPlayer.name,
      xPercent: 18 + Math.random() * 58,
      createdAt: Date.now(),
    };
    broadcastReaction(reaction);
  };

  const handleResetSeenHistory = () => {
    clearSeenPromptIds();
    updateRoomState((prev) => ({
      ...prev,
      seenPromptIds: [],
      activePrompt: null,
    }));
    setShowSettingsModal(false);
    pushSystemNotice('Seen history reset. Saare prompts phir se fresh ho gaye!');
  };

  const handleLeaveRoom = () => {
    broadcastLeave();
    router.push('/');
  };

  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#FF2E7E] border-t-transparent" />
      </div>
    );
  }

  // Quick Join gate if opened via invite link directly
  if (!currentPlayer) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="glass-panel-strong w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-[0_0_50px_rgba(255,46,126,0.2)]">
          <div className="mb-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF2E7E]/40 bg-[#FF2E7E]/15 px-3 py-1 font-mono text-xs font-bold text-pink-200">
              ROOM {roomCode}
            </span>
            <h1 className="mt-3 text-2xl font-black text-white">Join VelvetDare</h1>
            <p className="mt-1 text-xs text-zinc-400">
              Apna nickname aur avatar choose karo aur turant enter karo!
            </p>
          </div>

          <form onSubmit={handleQuickJoinSubmit} className="space-y-5">
            <input
              type="text"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              placeholder="Your Nickname"
              maxLength={24}
              required
              className="w-full rounded-2xl border border-white/12 bg-black/45 px-4 py-3 text-sm font-medium text-white placeholder-zinc-500 outline-none focus:border-[#FF2E7E]"
            />

            <div className="grid grid-cols-6 gap-2">
              {AVATAR_OPTIONS.map((emo) => (
                <button
                  key={emo}
                  type="button"
                  onClick={() => setQuickAvatar(emo)}
                  className={`flex h-10 items-center justify-center rounded-xl border text-lg transition ${
                    quickAvatar === emo
                      ? 'border-[#FF2E7E] bg-[#FF2E7E]/25 scale-105'
                      : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  {emo}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-gradient-to-r from-[#FF2E7E] via-[#D946EF] to-[#8B5CF6] py-3.5 text-sm font-extrabold text-white shadow-[0_0_24px_rgba(255,46,126,0.4)] transition hover:brightness-110"
            >
              Enter Room
            </button>
          </form>
        </div>
      </main>
    );
  }

  const waitingForPartner = effectivePlayers.length < 2;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden">
      {/* Real-time Floating Emoji Reactions Overlay */}
      <FloatingReactions reactions={reactions} />

      {/* Prominent Top-Center Disconnect / Reconnect Presence Alert (z-[60]) */}
      <AnimatePresence>
        {presenceAlert && (
          <motion.div
            key={presenceAlert.id}
            initial={{ opacity: 0, y: -32, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="fixed top-4 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-2xl"
            style={{
              backgroundColor:
                presenceAlert.type === 'offline'
                  ? 'rgba(32, 10, 16, 0.96)'
                  : 'rgba(8, 28, 20, 0.96)',
              borderColor:
                presenceAlert.type === 'offline'
                  ? 'rgba(244, 63, 94, 0.6)'
                  : 'rgba(16, 185, 129, 0.6)',
              boxShadow:
                presenceAlert.type === 'offline'
                  ? '0 0 32px rgba(244, 63, 94, 0.35)'
                  : '0 0 32px rgba(16, 185, 129, 0.3)',
            }}
          >
            <span className="text-sm leading-none">
              {presenceAlert.type === 'offline' ? '🔴' : '🟢'}
            </span>
            <p
              className={`text-xs font-bold tracking-wide sm:text-sm ${
                presenceAlert.type === 'offline' ? 'text-rose-200' : 'text-emerald-200'
              }`}
            >
              {presenceAlert.type === 'offline'
                ? `${presenceAlert.playerName} went offline / left the room`
                : `${presenceAlert.playerName} is back online!`}
            </p>
            <button
              type="button"
              onClick={dismissPresenceAlert}
              className="rounded-lg p-1 text-white/70 transition hover:bg-white/10 hover:text-white"
              aria-label="Dismiss alert"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#07070B]/90 px-4 py-3 backdrop-blur-xl sm:px-6">
        {/* Brand + Room Code */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleLeaveRoom}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF2E7E] to-[#8B5CF6] shadow-[0_0_18px_rgba(255,46,126,0.4)]"
            title="Back to Home"
          >
            <Heart className="h-4 w-4 fill-white text-white" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-extrabold tracking-widest text-white">
                {roomCode}
              </span>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-pink-200 transition hover:border-[#FF2E7E]/60 hover:bg-[#FF2E7E]/20"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy Invite
                  </>
                )}
              </button>
            </div>
            <p className="text-[10px] text-zinc-400">
              {roomState.seenPromptIds.length} played • {totalUnseenSelected} unseen ready
            </p>
          </div>
        </div>

        {/* Always-Visible Two-Way Online / Offline Presence Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {headerPresencePlayers.map((p) => {
              const isTurn =
                p.online &&
                roomState.phase === 'playing' &&
                roomState.currentTurnPlayerId === p.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                    !p.online
                      ? 'border-rose-500/35 bg-rose-500/10 text-rose-200/80'
                      : isTurn
                        ? 'border-[#FF2E7E] bg-[#FF2E7E]/20 text-white shadow-[0_0_16px_rgba(255,46,126,0.35)]'
                        : 'border-white/10 bg-white/[0.04] text-zinc-200'
                  }`}
                >
                  {p.online ? (
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-rose-500/80" />
                  )}
                  <span>{p.avatar}</span>
                  <span className="max-w-[90px] truncate">{p.name}</span>
                  <span
                    className={`hidden text-[10px] font-bold sm:inline ${
                      p.online ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {p.online ? 'Online' : 'Offline'}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            title={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="rounded-xl border border-white/10 bg-white/[0.04] p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            title="Room Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Game Arena (always 100% crisp, full-width, clickable behind floating chat) */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 pb-24 sm:px-6 sm:py-6">
        {roomState.phase === 'lobby' ? (
          <div className="space-y-6">
            {waitingForPartner ? (
              <div className="glass-panel flex flex-col items-start justify-between gap-4 rounded-2xl border-[#FF2E7E]/30 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FF2E7E]/15 ring-1 ring-[#FF2E7E]/40">
                    <Users className="h-5 w-5 text-[#FF2E7E]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">
                      Waiting for your partner to join...
                    </p>
                    <p className="text-xs text-zinc-400">
                      Copy the invite link &amp; send it to your partner to start live multiplayer.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white/[0.08] px-4 py-2 text-xs font-bold text-white ring-1 ring-white/15 transition hover:bg-[#FF2E7E]/25 hover:ring-[#FF2E7E]/50"
                >
                  {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedLink ? 'Invite Copied!' : 'Copy Invite Link'}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Both players are live in the room! Select categories and hit Start Game.</span>
              </div>
            )}

            <CategorySelector
              selectedCategories={roomState.selectedCategories}
              onChange={handleCategoriesChange}
              categoryCounts={categoryCounts}
              totalUnseenSelected={totalUnseenSelected}
              disabled={!amIHost}
            />

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={!amIHost || waitingForPartner}
                onClick={() => handleStartGame(false)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF2E7E] via-[#D946EF] to-[#8B5CF6] px-8 py-3.5 text-sm font-extrabold text-white shadow-[0_0_30px_rgba(255,46,126,0.4)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:text-base"
              >
                <Play className="h-5 w-5 fill-white" />
                <span>Start Game ({totalUnseenSelected} Prompts)</span>
              </button>

              {waitingForPartner && (
                <button
                  type="button"
                  onClick={() => handleStartGame(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-amber-500/12 px-5 py-3.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/20 sm:text-sm"
                >
                  <Eye className="h-4 w-4" />
                  <span>Solo Preview / Test Mode</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <GameBoard
            currentPlayer={currentPlayer}
            players={effectivePlayers}
            selectedCategories={roomState.selectedCategories}
            currentTurnPlayerId={roomState.currentTurnPlayerId}
            activePrompt={roomState.activePrompt}
            activePromptChosenBy={roomState.activePromptChosenBy}
            roundNumber={roomState.roundNumber}
            soloMode={roomState.soloMode}
            unseenTruths={unseenTruths}
            unseenDares={unseenDares}
            isGeneratingAI={isGeneratingAI}
            onPickType={handlePickType}
            onCompleteTurn={handleCompleteTurn}
            onSendReaction={handleSendReaction}
            onOpenCategoriesModal={() => setShowCategoriesModal(true)}
          />
        )}
      </main>

      {/* ===================================================================== */}
      {/* Compact Floating Square Chat Widget (NO backdrop, NO blur overlay!)   */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {chatOpen ? (
          <ChatSidebar
            key="floating-chat-open"
            messages={messages}
            currentPlayer={currentPlayer}
            presenceList={headerPresencePlayers}
            connectionStatus={connectionStatus}
            typingUsers={typingUsers}
            onSendMessage={handleSendChat}
            onSendReaction={handleSendReaction}
            onTypingUpdate={broadcastTypingUpdate}
            onClose={() => setChatOpen(false)}
          />
        ) : (
          <motion.button
            key="floating-chat-button"
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setChatOpen(true)}
            className="fixed right-4 bottom-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#FF2E7E] via-[#D946EF] to-[#8B5CF6] text-white shadow-[0_0_28px_rgba(255,46,126,0.5)] transition"
            aria-label="Open Live Chat"
            title="Open Live Chat"
          >
            <MessageCircleHeart className="h-6 w-6" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[11px] font-black text-black ring-2 ring-[#07070B]">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Mid-Game Switch Categories Modal */}
      <AnimatePresence>
        {showCategoriesModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setShowCategoriesModal(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel-strong max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-5 sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-white">Switch Categories Mid-Game</h3>
                <button
                  type="button"
                  onClick={() => setShowCategoriesModal(false)}
                  className="rounded-xl p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <CategorySelector
                selectedCategories={roomState.selectedCategories}
                onChange={handleCategoriesChange}
                categoryCounts={categoryCounts}
                totalUnseenSelected={totalUnseenSelected}
                disabled={!amIHost}
                compact
              />
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowCategoriesModal(false)}
                  className="rounded-2xl bg-gradient-to-r from-[#FF2E7E] to-[#D946EF] px-6 py-2.5 text-sm font-bold text-white"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal (includes buried Reset Seen History) */}
      <AnimatePresence>
        {showSettingsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setShowSettingsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel-strong w-full max-w-md rounded-3xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-white">Room Settings</h3>
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="rounded-xl p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/30 p-4 text-xs text-zinc-300 space-y-1.5">
                <p>
                  <span className="text-zinc-500">Room Code:</span>{' '}
                  <span className="font-mono font-bold text-white">{roomCode}</span>
                </p>
                <p>
                  <span className="text-zinc-500">Seen Prompts Tracked:</span>{' '}
                  <span className="font-bold text-pink-300">{roomState.seenPromptIds.length}</span>
                </p>
                <p>
                  <span className="text-zinc-500">AI Bonus Prompts:</span>{' '}
                  <span className="font-bold text-emerald-300">{roomState.aiPrompts.length}</span>
                </p>
                <p>
                  <span className="text-zinc-500">Sync Engine:</span>{' '}
                  <span className="font-semibold uppercase">{connectionStatus}</span>
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {roomState.phase === 'playing' && amIHost && (
                  <button
                    type="button"
                    onClick={() => {
                      updateRoomState((prev) => ({ ...prev, phase: 'lobby', activePrompt: null }));
                      setShowSettingsModal(false);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] py-3 text-xs font-bold text-white hover:bg-white/10"
                  >
                    Back to Category Lobby
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetSeenHistory}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/12 py-3 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Seen History (Allow Repeats)
                </button>

                <button
                  type="button"
                  onClick={handleLeaveRoom}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-black/30 py-3 text-xs font-semibold text-zinc-300 hover:bg-white/10"
                >
                  <LogOut className="h-4 w-4" />
                  Leave Room
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
