'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import {
  BroadcastEvent,
  ChatMessage,
  ConnectionStatus,
  FloatingReaction,
  Player,
  PresenceAlert,
  RoomState,
  TypingState,
} from '@/types/game';
import {
  loadSeenPromptIds,
  loadStoredAiPrompts,
  saveSeenPromptIds,
  saveStoredAiPrompts,
} from '@/lib/gameEngine';

interface UseRoomRealtimeOptions {
  roomCode: string;
  currentPlayer: Player | null;
  onChatMessage: (msg: ChatMessage) => void;
  onReaction: (reaction: FloatingReaction) => void;
  onSystemNotice: (text: string) => void;
  onMessageDelivered: (messageId: string, receiverId: string) => void;
  onMessagesSeen: (messageIds: string[], receiverId: string) => void;
}

const LOCAL_ROOM_PREFIX = 'velvetdare_room_state_';
const LOCAL_PRESENCE_PREFIX = 'velvetdare_room_presence_';

function createInitialRoomState(roomCode: string): RoomState {
  return {
    roomCode,
    phase: 'lobby',
    selectedCategories: ['long_distance', 'love_romance', 'flirty_teasing', 'spicy_18'],
    currentTurnPlayerId: null,
    activePrompt: null,
    activePromptChosenBy: null,
    activePromptChosenAt: null,
    seenPromptIds: loadSeenPromptIds(),
    aiPrompts: loadStoredAiPrompts(),
    roundNumber: 1,
    lastUpdated: Date.now(),
    soloMode: false,
  };
}

export function useRoomRealtime({
  roomCode,
  currentPlayer,
  onChatMessage,
  onReaction,
  onSystemNotice,
  onMessageDelivered,
  onMessagesSeen,
}: UseRoomRealtimeOptions) {
  const [roomState, setRoomState] = useState<RoomState>(() => createInitialRoomState(roomCode));
  const [players, setPlayers] = useState<Player[]>([]);
  const [knownPlayers, setKnownPlayers] = useState<Record<string, Player>>({});
  const [presenceAlert, setPresenceAlert] = useState<PresenceAlert | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    isSupabaseConfigured ? 'connecting' : 'local-demo'
  );
  const [typingUsers, setTypingUsers] = useState<Record<string, TypingState>>({});

  const channelRef = useRef<RealtimeChannel | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const roomStateRef = useRef<RoomState>(roomState);
  const onChatMessageRef = useRef(onChatMessage);
  const onReactionRef = useRef(onReaction);
  const onSystemNoticeRef = useRef(onSystemNotice);
  const onMessageDeliveredRef = useRef(onMessageDelivered);
  const onMessagesSeenRef = useRef(onMessagesSeen);
  const typingTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const prevOnlineMapRef = useRef<Map<string, Player>>(new Map());
  const onlineAlertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    roomStateRef.current = roomState;
  }, [roomState]);

  useEffect(() => {
    onChatMessageRef.current = onChatMessage;
    onReactionRef.current = onReaction;
    onSystemNoticeRef.current = onSystemNotice;
    onMessageDeliveredRef.current = onMessageDelivered;
    onMessagesSeenRef.current = onMessagesSeen;
  }, [onChatMessage, onReaction, onSystemNotice, onMessageDelivered, onMessagesSeen]);

  // Persist seen IDs & AI prompts locally whenever roomState updates
  useEffect(() => {
    saveSeenPromptIds(roomState.seenPromptIds);
  }, [roomState.seenPromptIds]);

  useEffect(() => {
    if (roomState.aiPrompts.length > 0) {
      saveStoredAiPrompts(roomState.aiPrompts);
    }
  }, [roomState.aiPrompts]);

  const dismissPresenceAlert = useCallback(() => {
    setPresenceAlert(null);
    if (onlineAlertTimerRef.current) {
      clearTimeout(onlineAlertTimerRef.current);
      onlineAlertTimerRef.current = null;
    }
  }, []);

  const showOfflineAlert = useCallback((playerId: string, playerName: string, playerAvatar?: string) => {
    if (onlineAlertTimerRef.current) {
      clearTimeout(onlineAlertTimerRef.current);
      onlineAlertTimerRef.current = null;
    }
    setPresenceAlert({
      id: `off_${Date.now()}_${playerId}`,
      type: 'offline',
      playerId,
      playerName,
      playerAvatar,
    });
  }, []);

  const showBackOnlineAlert = useCallback((playerId: string, playerName: string, playerAvatar?: string) => {
    if (onlineAlertTimerRef.current) {
      clearTimeout(onlineAlertTimerRef.current);
    }
    setPresenceAlert({
      id: `on_${Date.now()}_${playerId}`,
      type: 'online',
      playerId,
      playerName,
      playerAvatar,
    });
    onlineAlertTimerRef.current = setTimeout(() => {
      setPresenceAlert((curr) => (curr?.type === 'online' && curr.playerId === playerId ? null : curr));
    }, 3500);
  }, []);

  const mergeIncomingRoomState = useCallback((incoming: RoomState) => {
    setRoomState((prev) => {
      // Always union seenPromptIds & aiPrompts so no question can EVER repeat
      const mergedSeen = Array.from(new Set([...prev.seenPromptIds, ...incoming.seenPromptIds]));
      const aiById = new Map(prev.aiPrompts.map((p) => [p.id, p]));
      for (const p of incoming.aiPrompts) {
        aiById.set(p.id, p);
      }
      const mergedAi = Array.from(aiById.values());

      if (incoming.lastUpdated >= prev.lastUpdated) {
        return {
          ...incoming,
          seenPromptIds: mergedSeen,
          aiPrompts: mergedAi,
        };
      }
      return {
        ...prev,
        seenPromptIds: mergedSeen,
        aiPrompts: mergedAi,
      };
    });
  }, []);

  const handleTypingUpdate = useCallback(
    (payload: TypingState) => {
      if (!currentPlayer || payload.senderId === currentPlayer.id) return;

      const existing = typingTimeoutsRef.current.get(payload.senderId);
      if (existing) clearTimeout(existing);

      if (payload.isTyping && payload.charCount > 0) {
        setTypingUsers((prev) => ({
          ...prev,
          [payload.senderId]: payload,
        }));
        // Auto-clear after 2.5 seconds of inactivity
        const timeout = setTimeout(() => {
          setTypingUsers((prev) => {
            const copy = { ...prev };
            delete copy[payload.senderId];
            return copy;
          });
        }, 2500);
        typingTimeoutsRef.current.set(payload.senderId, timeout);
      } else {
        setTypingUsers((prev) => {
          const copy = { ...prev };
          delete copy[payload.senderId];
          return copy;
        });
      }
    },
    [currentPlayer]
  );

  const sendEvent = useCallback((event: BroadcastEvent) => {
    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: event.type,
        payload: event.payload,
      });
    }
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage(event);
    }
  }, []);

  const handleIncomingEvent = useCallback(
    (event: BroadcastEvent) => {
      switch (event.type) {
        case 'STATE_UPDATE':
          mergeIncomingRoomState(event.payload);
          break;
        case 'REQUEST_STATE':
          if (currentPlayer && event.payload.requesterId !== currentPlayer.id) {
            sendEvent({ type: 'STATE_UPDATE', payload: roomStateRef.current });
          }
          break;
        case 'CHAT_MESSAGE':
          onChatMessageRef.current(event.payload);
          break;
        case 'REACTION':
          onReactionRef.current(event.payload);
          break;
        case 'typing_update':
          handleTypingUpdate(event.payload);
          break;
        case 'msg_delivered':
          if (currentPlayer && event.payload.receiverId !== currentPlayer.id) {
            onMessageDeliveredRef.current(event.payload.messageId, event.payload.receiverId);
          }
          break;
        case 'msg_seen':
          if (currentPlayer && event.payload.receiverId !== currentPlayer.id) {
            onMessagesSeenRef.current(event.payload.messageIds, event.payload.receiverId);
          }
          break;
        case 'PLAYER_LEAVE':
          if (currentPlayer && event.payload.playerId !== currentPlayer.id) {
            onSystemNoticeRef.current(`${event.payload.playerName} left the room.`);
            showOfflineAlert(event.payload.playerId, event.payload.playerName);
            setKnownPlayers((prev) => {
              const existing = prev[event.payload.playerId];
              if (!existing) return prev;
              return {
                ...prev,
                [event.payload.playerId]: { ...existing, online: false },
              };
            });
          }
          break;
      }
    },
    [currentPlayer, handleTypingUpdate, mergeIncomingRoomState, sendEvent, showOfflineAlert]
  );

  // Hydrate room state from localStorage on mount (refresh recovery)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(`${LOCAL_ROOM_PREFIX}${roomCode}`);
      if (saved) {
        const parsed = JSON.parse(saved) as RoomState;
        if (parsed && parsed.roomCode === roomCode) {
          mergeIncomingRoomState(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, [roomCode, mergeIncomingRoomState]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(`${LOCAL_ROOM_PREFIX}${roomCode}`, JSON.stringify(roomState));
    } catch {
      // ignore
    }
  }, [roomCode, roomState]);

  // Main Realtime subscription (Supabase Realtime OR local BroadcastChannel fallback)
  useEffect(() => {
    if (!currentPlayer || !roomCode) return;

    const reconcilePresence = (onlinePlayers: Player[]) => {
      const currentMap = new Map(onlinePlayers.map((p) => [p.id, p]));
      const prevMap = prevOnlineMapRef.current;

      // Update knownPlayers so offline partners still display as Offline in the status bar
      setKnownPlayers((prev) => {
        const next: Record<string, Player> = {};
        for (const [id, p] of Object.entries(prev)) {
          next[id] = { ...p, online: currentMap.has(id) };
        }
        for (const p of onlinePlayers) {
          next[p.id] = { ...p, online: true };
        }
        return next;
      });

      if (prevMap.size > 0) {
        // Joins / reconnects
        for (const p of onlinePlayers) {
          if (p.id !== currentPlayer.id && !prevMap.has(p.id)) {
            onSystemNoticeRef.current(`🟢 ${p.avatar} ${p.name} is back online!`);
            showBackOnlineAlert(p.id, p.name, p.avatar);
          }
        }
        // Leaves / disconnects
        for (const [oldId, oldPlayer] of prevMap.entries()) {
          if (oldId !== currentPlayer.id && !currentMap.has(oldId)) {
            onSystemNoticeRef.current(`🔴 ${oldPlayer.name} went offline / left the room`);
            showOfflineAlert(oldId, oldPlayer.name, oldPlayer.avatar);
          }
        }
      }

      prevOnlineMapRef.current = currentMap;
    };

    const supabase = getSupabaseClient();

    if (supabase) {
      setConnectionStatus('connecting');
      const channel = supabase.channel(`room:${roomCode}`, {
        config: {
          broadcast: { self: false },
          presence: { key: currentPlayer.id },
        },
      });
      channelRef.current = channel;

      const syncPresence = () => {
        const state = channel.presenceState<Player>();
        const list: Player[] = [];
        Object.values(state).forEach((entries) => {
          if (entries.length > 0) {
            list.push({ ...entries[0], online: true });
          }
        });
        list.sort((a, b) => a.joinedAt - b.joinedAt);
        const normalized = list.map((p, idx) => ({ ...p, isHost: idx === 0 }));
        setPlayers(normalized);
        reconcilePresence(normalized);
      };

      channel
        .on('presence', { event: 'sync' }, syncPresence)
        .on('presence', { event: 'join' }, syncPresence)
        .on('presence', { event: 'leave' }, ({ leftPresences }) => {
          // Immediately surface offline alert from Supabase leave event
          if (Array.isArray(leftPresences)) {
            for (const entry of leftPresences as unknown as Player[]) {
              if (entry?.id && entry.id !== currentPlayer.id && entry.name) {
                showOfflineAlert(entry.id, entry.name, entry.avatar);
              }
            }
          }
          syncPresence();
        })
        .on('broadcast', { event: 'STATE_UPDATE' }, ({ payload }) =>
          handleIncomingEvent({ type: 'STATE_UPDATE', payload })
        )
        .on('broadcast', { event: 'REQUEST_STATE' }, ({ payload }) =>
          handleIncomingEvent({ type: 'REQUEST_STATE', payload })
        )
        .on('broadcast', { event: 'CHAT_MESSAGE' }, ({ payload }) =>
          handleIncomingEvent({ type: 'CHAT_MESSAGE', payload })
        )
        .on('broadcast', { event: 'REACTION' }, ({ payload }) =>
          handleIncomingEvent({ type: 'REACTION', payload })
        )
        .on('broadcast', { event: 'typing_update' }, ({ payload }) =>
          handleIncomingEvent({ type: 'typing_update', payload })
        )
        .on('broadcast', { event: 'msg_delivered' }, ({ payload }) =>
          handleIncomingEvent({ type: 'msg_delivered', payload })
        )
        .on('broadcast', { event: 'msg_seen' }, ({ payload }) =>
          handleIncomingEvent({ type: 'msg_seen', payload })
        )
        .on('broadcast', { event: 'PLAYER_LEAVE' }, ({ payload }) =>
          handleIncomingEvent({ type: 'PLAYER_LEAVE', payload })
        )
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            setConnectionStatus('live');
            await channel.track({
              ...currentPlayer,
              online: true,
            });
            sendEvent({
              type: 'REQUEST_STATE',
              payload: { requesterId: currentPlayer.id },
            });
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            setConnectionStatus('reconnecting');
          }
        });

      return () => {
        channel.untrack().catch(() => {});
        supabase.removeChannel(channel);
        channelRef.current = null;
      };
    }

    // Local Browser Fallback (BroadcastChannel + localStorage heartbeat)
    setConnectionStatus('local-demo');
    const bc = new BroadcastChannel(`velvetdare_room_${roomCode}`);
    broadcastChannelRef.current = bc;
    const presenceKey = `${LOCAL_PRESENCE_PREFIX}${roomCode}`;

    const writeHeartbeat = () => {
      try {
        const raw = window.localStorage.getItem(presenceKey);
        const map: Record<string, { player: Player; ts: number }> = raw ? JSON.parse(raw) : {};
        map[currentPlayer.id] = { player: { ...currentPlayer, online: true }, ts: Date.now() };
        const now = Date.now();
        for (const [k, v] of Object.entries(map)) {
          if (now - v.ts > 8000) delete map[k];
        }
        window.localStorage.setItem(presenceKey, JSON.stringify(map));

        const list = Object.values(map)
          .map((v) => v.player)
          .sort((a, b) => a.joinedAt - b.joinedAt)
          .map((p, idx) => ({ ...p, isHost: idx === 0 }));
        setPlayers(list);
        reconcilePresence(list);
      } catch {
        setPlayers([{ ...currentPlayer, isHost: true, online: true }]);
      }
    };

    bc.onmessage = (e: MessageEvent<BroadcastEvent>) => {
      if (e.data && e.data.type) {
        handleIncomingEvent(e.data);
      }
    };

    writeHeartbeat();
    sendEvent({ type: 'REQUEST_STATE', payload: { requesterId: currentPlayer.id } });

    const interval = setInterval(writeHeartbeat, 2000);
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === presenceKey) writeHeartbeat();
    };
    window.addEventListener('storage', onStorage);

    const onBeforeUnload = () => {
      try {
        const raw = window.localStorage.getItem(presenceKey);
        const map: Record<string, { player: Player; ts: number }> = raw ? JSON.parse(raw) : {};
        delete map[currentPlayer.id];
        window.localStorage.setItem(presenceKey, JSON.stringify(map));
      } catch {
        // ignore
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('beforeunload', onBeforeUnload);
      onBeforeUnload();
      bc.close();
      broadcastChannelRef.current = null;
    };
  }, [roomCode, currentPlayer, handleIncomingEvent, sendEvent, showBackOnlineAlert, showOfflineAlert]);

  const updateRoomState = useCallback(
    (updater: (prev: RoomState) => RoomState) => {
      setRoomState((prev) => {
        const next = {
          ...updater(prev),
          lastUpdated: Date.now(),
        };
        roomStateRef.current = next;
        sendEvent({ type: 'STATE_UPDATE', payload: next });
        return next;
      });
    },
    [sendEvent]
  );

  const broadcastChat = useCallback(
    (message: ChatMessage) => {
      onChatMessageRef.current(message);
      sendEvent({ type: 'CHAT_MESSAGE', payload: message });
    },
    [sendEvent]
  );

  const broadcastReaction = useCallback(
    (reaction: FloatingReaction) => {
      onReactionRef.current(reaction);
      sendEvent({ type: 'REACTION', payload: reaction });
    },
    [sendEvent]
  );

  const broadcastTypingUpdate = useCallback(
    (isTyping: boolean, charCount: number) => {
      if (!currentPlayer) return;
      sendEvent({
        type: 'typing_update',
        payload: {
          senderId: currentPlayer.id,
          senderName: currentPlayer.name,
          isTyping,
          charCount,
        },
      });
    },
    [currentPlayer, sendEvent]
  );

  const broadcastDelivered = useCallback(
    (messageId: string) => {
      if (!currentPlayer) return;
      sendEvent({
        type: 'msg_delivered',
        payload: { messageId, receiverId: currentPlayer.id },
      });
    },
    [currentPlayer, sendEvent]
  );

  const broadcastSeen = useCallback(
    (messageIds: string[]) => {
      if (!currentPlayer || messageIds.length === 0) return;
      sendEvent({
        type: 'msg_seen',
        payload: { messageIds, receiverId: currentPlayer.id },
      });
    },
    [currentPlayer, sendEvent]
  );

  const broadcastLeave = useCallback(() => {
    if (!currentPlayer) return;
    sendEvent({
      type: 'PLAYER_LEAVE',
      payload: { playerId: currentPlayer.id, playerName: currentPlayer.name },
    });
  }, [currentPlayer, sendEvent]);

  // All known participants with live online/offline status
  const presenceList = Object.values(knownPlayers).sort((a, b) => a.joinedAt - b.joinedAt);

  return {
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
  };
}
