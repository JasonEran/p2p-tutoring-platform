'use client';

import {
  FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";

type Participant = {
  id: string;
  name: string | null;
  avatarUrl: string | null;
};

type MessageWithSender = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  sender: Participant;
};

type ConversationListItem = {
  id: string;
  createdAt: string;
  updatedAt: string;
  userAId: string;
  userBId: string;
  userA: Participant;
  userB: Participant;
  messages: MessageWithSender[];
};

type ConversationDetailResponse = {
  conversation: {
    id: string;
    userA: Participant;
    userB: Participant;
  };
  messages: MessageWithSender[];
};

const PREVIEW_LIMIT = 60;

const formatTimestamp = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

function InboxPageInner() {
  const searchParams = useSearchParams();
  const queryTarget = searchParams?.get("newConversationWith") ?? null;

  const [currentUser, setCurrentUser] = useState<Participant | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationListItem[]>(
    [],
  );
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversationsError, setConversationsError] = useState<string | null>(
    null,
  );
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<MessageWithSender[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [pendingReceiverId, setPendingReceiverId] = useState<string | null>(
    null,
  );
  const [pendingReceiverProfile, setPendingReceiverProfile] =
    useState<Participant | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await fetch("/api/profile");
        if (response.status === 401) {
          throw new Error("Please log in to access your inbox.");
        }

        if (!response.ok) {
          throw new Error("Unable to load your profile.");
        }

        const data = await response.json();
        if (!active) return;

        setCurrentUser({
          id: data.id,
          name: data.name ?? null,
          avatarUrl: data.avatarUrl ?? null,
        });
        setProfileError(null);
      } catch (error) {
        if (!active) return;
        setProfileError(
          error instanceof Error
            ? error.message
            : "Unable to load your profile.",
        );
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (queryTarget) {
      setPendingReceiverId(queryTarget);
      setSelectedConversationId(null);
    }
  }, [queryTarget]);

  const loadConversations = useCallback(async () => {
    setConversationsLoading(true);
    setConversationsError(null);
    try {
      const response = await fetch("/api/conversations");
      const payload = await response.json().catch(() => null);
      if (!response.ok || !Array.isArray(payload)) {
        throw new Error(
          typeof payload?.error === "string"
            ? payload.error
            : "Failed to load conversations.",
        );
      }

      setConversations(payload as ConversationListItem[]);
    } catch (error) {
      setConversationsError(
        error instanceof Error
          ? error.message
          : "Failed to load conversations.",
      );
    } finally {
      setConversationsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadConversationMessages = useCallback(async (conversationId: string) => {
    setMessagesLoading(true);
    setMessagesError(null);
  try {
    const response = await fetch(`/api/conversations/${conversationId}`);
    const payload = await response.json().catch(() => null);

    if (!response.ok || !payload) {
      const message =
        payload && typeof payload === "object" && "error" in payload
          ? (payload.error as string)
          : "Failed to load messages.";
      throw new Error(message);
    }

    if ("error" in (payload as Record<string, unknown>)) {
      throw new Error(
        typeof (payload as { error?: string })?.error === "string"
          ? (payload as { error?: string })?.error
          : "Failed to load messages.",
      );
    }

    setMessages((payload as ConversationDetailResponse).messages);
    } catch (error) {
      setMessagesError(
        error instanceof Error ? error.message : "Failed to load messages.",
      );
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedConversationId) {
      setMessages([]);
      return;
    }
    loadConversationMessages(selectedConversationId);
  }, [selectedConversationId, loadConversationMessages]);

  useEffect(() => {
    if (!pendingReceiverId) {
      setPendingReceiverProfile(null);
      return;
    }

    let active = true;
    const fetchReceiver = async () => {
      try {
        const response = await fetch(`/api/users/${pendingReceiverId}`);
        const payload = await response.json().catch(() => null);

        if (!response.ok || !payload) {
          throw new Error("Failed to load user info.");
        }

        if (active) {
          setPendingReceiverProfile({
            id: payload.id,
            name: payload.name ?? payload.email ?? "New conversation",
            avatarUrl: payload.avatarUrl ?? null,
          });
        }
      } catch {
        if (active) {
          setPendingReceiverProfile({
            id: pendingReceiverId,
            name: "New conversation",
            avatarUrl: null,
          });
        }
      }
    };

    fetchReceiver();
    return () => {
      active = false;
    };
  }, [pendingReceiverId]);

  useEffect(() => {
    if (!pendingReceiverId) return;
    const match = conversations.find(
      (conversation) =>
        conversation.userAId === pendingReceiverId ||
        conversation.userBId === pendingReceiverId,
    );
    if (match) {
      setSelectedConversationId(match.id);
      setPendingReceiverId(null);
      setPendingReceiverProfile(null);
    }
  }, [pendingReceiverId, conversations]);

  useEffect(() => {
    if (
      conversations.length > 0 &&
      !selectedConversationId &&
      !pendingReceiverId
    ) {
      setSelectedConversationId(conversations[0].id);
    }
  }, [conversations, selectedConversationId, pendingReceiverId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const activeConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation.id === selectedConversationId,
      ) ?? null,
    [conversations, selectedConversationId],
  );

  const otherParticipant = useMemo(() => {
    if (!activeConversation || !currentUser) return null;
    return activeConversation.userAId === currentUser.id
      ? activeConversation.userB
      : activeConversation.userA;
  }, [activeConversation, currentUser]);

  const canSendMessage =
    Boolean(currentUser) && Boolean(selectedConversationId || pendingReceiverId);

  const handleSelectConversation = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    setPendingReceiverId(null);
    setPendingReceiverProfile(null);
    setSendError(null);
    setMessageDraft("");
  };

  const handleSendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = messageDraft.trim();
    if (!trimmed || sending) {
      return;
    }

    const receiverId =
      pendingReceiverId ??
      (activeConversation
        ? activeConversation.userAId === currentUser?.id
          ? activeConversation.userBId
          : activeConversation.userAId
        : null);

    if (!receiverId) {
      setSendError("Select a conversation to send a message.");
      return;
    }

    setSending(true);
    setSendError(null);

    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId, content: trimmed }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload) {
        throw new Error(
          payload?.error ?? "Failed to send your message. Please try again.",
        );
      }

      setMessageDraft("");

      await loadConversations();

      const conversationId =
        (payload as MessageWithSender).conversationId ??
        selectedConversationId ??
        activeConversation?.id ??
        null;

      if (pendingReceiverId) {
        setPendingReceiverId(null);
        setPendingReceiverProfile(null);
      }

      if (conversationId) {
        setSelectedConversationId(conversationId);
        await loadConversationMessages(conversationId);
      }
    } catch (error) {
      setSendError(
        error instanceof Error
          ? error.message
          : "Failed to send your message.",
      );
    } finally {
      setSending(false);
    }
  };

  const headerName =
    pendingReceiverProfile?.name ??
    otherParticipant?.name ??
    "Select a conversation";

  const headerSubtext = (() => {
    if (pendingReceiverProfile && !selectedConversationId) {
      return "Send a first message to begin the conversation.";
    }
    if (otherParticipant) {
      return "You're connected - start chatting below.";
    }
    return "Choose a conversation to get started.";
  })();

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-4 py-10 text-[var(--color-text)] sm:px-6 lg:px-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:flex-row">
        <aside className="w-full border-b border-gray-100 pb-4 md:w-80 md:border-b-0 md:border-r md:pb-0 md:pr-4">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-gray-900">Inbox</h1>
            <button
              type="button"
              onClick={() => loadConversations()}
              className="text-sm font-medium text-[var(--color-primary)] hover:underline"
            >
              Refresh
            </button>
          </div>
          {profileError ? (
            <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {profileError}
            </p>
          ) : null}
          {conversationsError ? (
            <p className="rounded-xl bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
              {conversationsError}
            </p>
          ) : null}
          {conversationsLoading ? (
            <div className="mt-4 space-y-3">
              <div className="h-16 animate-pulse rounded-2xl bg-gray-100" />
              <div className="h-16 animate-pulse rounded-2xl bg-gray-100" />
              <div className="h-16 animate-pulse rounded-2xl bg-gray-100" />
            </div>
          ) : conversations.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              No conversations yet. Start by messaging a tutor.
            </p>
          ) : (
            <ul className="mt-2 space-y-2 overflow-y-auto pr-2">
              {conversations.map((conversation) => {
                const isActive = conversation.id === selectedConversationId;
                const lastMessage = conversation.messages[0] ?? null;
                const preview =
                  lastMessage?.content.slice(0, PREVIEW_LIMIT) ?? "No messages yet";
                const displayName =
                  conversation.userAId === currentUser?.id
                    ? conversation.userB?.name ?? "Conversation"
                    : conversation.userA?.name ?? "Conversation";

                return (
                  <li key={conversation.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectConversation(conversation.id)}
                      className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                        isActive
                          ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5"
                          : "border-transparent bg-gray-50 hover:bg-gray-100"
                      }`}
                    >
                      <p className="text-sm font-semibold text-gray-900">
                        {displayName}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {preview.length >= PREVIEW_LIMIT
                          ? `${preview}...`
                          : preview}
                      </p>
                      {lastMessage ? (
                        <p className="mt-1 text-xs text-gray-400">
                          {formatTimestamp(lastMessage.createdAt)}
                        </p>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <section className="flex flex-1 flex-col">
          <div className="rounded-2xl border border-gray-100 bg-gray-50 px-5 py-4">
            <h2 className="text-lg font-semibold text-gray-900">{headerName}</h2>
            <p className="text-sm text-gray-500">{headerSubtext}</p>
          </div>

          <div className="mt-4 flex-1 rounded-2xl border border-gray-100 bg-white p-4">
            {messagesError ? (
              <p className="text-sm text-red-600">{messagesError}</p>
            ) : null}
            {messagesLoading ? (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">
                Loading conversation...
              </div>
            ) : selectedConversationId || pendingReceiverId ? (
              <div className="flex h-full flex-col">
                <div className="flex-1 space-y-3 overflow-y-auto pr-2">
                  {messages.length === 0 && !pendingReceiverId ? (
                    <p className="text-center text-sm text-gray-500">
                      No messages yet. Say hello!
                    </p>
                  ) : null}
                  {pendingReceiverId ? (
                    <p className="text-center text-sm text-gray-500">
                      Start a conversation by sending the first message.
                    </p>
                  ) : null}
                  {messages.map((message) => {
                    const isMine = message.senderId === currentUser?.id;
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm ${
                            isMine
                              ? "bg-[var(--color-primary)] text-white"
                              : "bg-gray-100 text-gray-900"
                          }`}
                        >
                          <p>{message.content}</p>
                          <p className="mt-1 text-xs opacity-70">
                            {formatTimestamp(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="mt-4 flex items-center gap-3 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-2"
                >
                  <input
                    type="text"
                    value={messageDraft}
                    onChange={(event) => setMessageDraft(event.target.value)}
                    placeholder={
                      canSendMessage
                        ? "Type your message..."
                        : "Select a conversation to start chat."
                    }
                    disabled={!canSendMessage || sending}
                    className="flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!canSendMessage || sending || !messageDraft.trim()}
                    className="rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sending ? "Sending..." : "Send"}
                  </button>
                </form>
                {sendError ? (
                  <p className="mt-2 text-sm text-red-600">{sendError}</p>
                ) : null}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">
                Select a conversation to view messages.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function InboxPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading inbox…</div>}>
      <InboxPageInner />
    </Suspense>
  );
}
