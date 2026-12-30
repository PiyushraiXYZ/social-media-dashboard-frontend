import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MessageCircle, X, Send, Trash2, Sparkles, Bot, ShieldCheck, Mail } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Spinner } from '../../../components/ui/Spinner/Spinner.jsx';
import {
  openChat,
  closeChat,
  addMessage,
  setTyping,
  setError,
  clearMessages,
} from '../aiSlice.js';
import {
  useRagQueryMutation,
  useClearRagHistoryMutation,
} from '../api.js';

const MAX_CHAT_MESSAGE_LENGTH = 600;

export function AIChatWidget() {
  const dispatch = useDispatch();
  const { messages, isOpen, isTyping, error } = useSelector((s) => s.ai);

  const [input, setInput] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [chatBounds, setChatBounds] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const resizeRef = useRef(null);

  const [ragQuery] = useRagQueryMutation();
  const [clearHistory, { isLoading: clearing }] =
    useClearRagHistoryMutation();

  useEffect(() => {
    const onPointerMove = (event) => {
      const drag = resizeRef.current;
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      const minW = Math.min(320, window.innerWidth - 32);
      const minH = Math.min(360, window.innerHeight - 32);
      let { left, top, width, height } = drag.rect;
      if (drag.edge.includes('e')) width = Math.max(minW, Math.min(window.innerWidth - left - 16, drag.rect.width + dx));
      if (drag.edge.includes('s')) height = Math.max(minH, Math.min(window.innerHeight - top - 16, drag.rect.height + dy));
      if (drag.edge.includes('w')) {
        const nextWidth = Math.max(minW, Math.min(drag.rect.right - 16, drag.rect.width - dx));
        left = drag.rect.right - nextWidth;
        width = nextWidth;
      }
      if (drag.edge.includes('n')) {
        const nextHeight = Math.max(minH, Math.min(drag.rect.bottom - 16, drag.rect.height - dy));
        top = drag.rect.bottom - nextHeight;
        height = nextHeight;
      }
      setChatBounds({ left, top, width, height });
    };
    const onPointerUp = () => { resizeRef.current = null; };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const startResize = (edge, event) => {
    event.preventDefault();
    const rect = event.currentTarget.parentElement.getBoundingClientRect();
    resizeRef.current = { edge, x: event.clientX, y: event.clientY, rect };
    setChatBounds({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
  };

  // Auto-scroll
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isTyping) return;

    dispatch(addMessage({ role: 'user', text }));
    setInput('');
    dispatch(setTyping(true));
    dispatch(setError(null));

    try {
      const res = await ragQuery(text).unwrap();
      console.log('[RAG] response:', res);

      dispatch(
        addMessage({
          role: 'assistant',
          text: res.answer || "Sorry, I couldn't generate a response.",
          sources: res.sources || [],
        })
      );
    } catch (err) {
      console.error('[RAG] error:', err);
      const errorMsg =
        err?.data?.detail ||
        err?.error ||
        'Failed to reach AI assistant. Please try again.';

      dispatch(setError(errorMsg));
      dispatch(
        addMessage({
          role: 'assistant',
          text: `❌ ${errorMsg}`,
          isError: true,
        })
      );
    } finally {
      dispatch(setTyping(false));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearHistory().unwrap();
      dispatch(clearMessages());
      setShowClearConfirm(false);
    } catch (err) {
      console.error('Clear history failed:', err);
      dispatch(setError(
        err?.data?.detail ||
        err?.error ||
        'Could not reach the chat service. Please try again.'
      ));
    }
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => dispatch(openChat())}
          type="button"
          className="group fixed bottom-4 right-4 z-40 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-lg shadow-indigo-900/20 transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-105 hover:rounded-full hover:shadow-2xl hover:shadow-indigo-900/30 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 sm:bottom-5 sm:right-5"
          aria-label="Open AI assistant"
          title="Chat with AI Assistant"
        >
          <MessageCircle size={21} className="transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-110" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className={`ai-chat-window fixed z-50 flex h-[min(720px,calc(100dvh-2rem))] w-[440px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[1.35rem] border border-slate-200/80 bg-white shadow-[0_24px_80px_-20px_rgba(15,23,42,0.38)] ${chatBounds ? '' : 'bottom-4 right-4 sm:bottom-6 sm:right-6'}`}
          style={chatBounds ? { left: chatBounds.left, top: chatBounds.top, width: chatBounds.width, height: chatBounds.height } : undefined}
          role="dialog"
          aria-modal="false"
          aria-label="SocialDesk AI Assistant"
        >
          {[['n', 'top-0 left-3 right-3 h-2 cursor-n-resize'], ['s', 'bottom-0 left-3 right-3 h-2 cursor-s-resize'], ['e', 'right-0 top-3 bottom-3 w-2 cursor-e-resize'], ['w', 'left-0 top-3 bottom-3 w-2 cursor-w-resize'], ['ne', 'right-0 top-0 h-3 w-3 cursor-ne-resize'], ['nw', 'left-0 top-0 h-3 w-3 cursor-nw-resize'], ['se', 'right-0 bottom-0 h-3 w-3 cursor-se-resize'], ['sw', 'left-0 bottom-0 h-3 w-3 cursor-sw-resize']].map(([edge, position]) => (
            <div key={edge} onPointerDown={(event) => startResize(edge, event)} className={`absolute z-[5] touch-none ${position}`} aria-hidden="true" />
          ))}
          {/* Header */}
          <header className="relative flex items-center justify-between overflow-hidden bg-gradient-to-r from-brand-700 via-brand-600 to-indigo-600 px-4 py-4 text-white">
            <div className="pointer-events-none absolute -right-8 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex min-w-0 items-center gap-3">
              <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/15 shadow-inner backdrop-blur-sm">
                <Bot size={23} />
                <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-indigo-600 bg-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="truncate text-sm font-semibold tracking-wide">SocialDesk AI</div>
                  <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/90">Assistant</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-white/80">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_0_3px_rgba(110,231,183,0.15)]" />
                  Ready to help with your workspace
                </div>
              </div>
            </div>

            <div className="relative flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                disabled={clearing || messages.length === 0}
                className="grid h-9 w-9 place-items-center rounded-xl text-white/85 transition-all duration-200 hover:rotate-[-8deg] hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-40"
                title="Clear chat history"
                aria-label="Clear chat history"
              >
                {clearing ? <Spinner size={16} /> : <Trash2 size={16} />}
              </button>
              <button
                type="button"
                onClick={() => dispatch(closeChat())}
                className="grid h-9 w-9 place-items-center rounded-xl text-white/85 transition-all duration-200 hover:rotate-90 hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                title="Close chat"
                aria-label="Close chat"
              >
                <X size={19} />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="ai-chat-messages flex-1 space-y-4 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-50/60 via-slate-50 to-slate-50 px-4 py-5 sm:px-5">
            {messages.length === 0 && (
              <div className="flex min-h-full flex-col items-center justify-center py-6 text-center">
                <div className="relative mb-5">
                  <div className="absolute inset-0 rounded-3xl bg-brand-400/20 blur-xl" />
                  <div className="relative grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-lg shadow-indigo-900/20">
                    <Sparkles size={29} />
                  </div>
                </div>
                <h3 className="text-base font-bold tracking-tight text-slate-900">How can I help you today?</h3>
                <p className="mt-2 max-w-[260px] text-xs leading-5 text-slate-500">
                  Ask about your SocialDesk workspace, posts, approvals or connected accounts.
                </p>
                <div className="mt-5 grid w-full max-w-[300px] gap-2">
                  {[
                    'How do I manage post approvals?',
                    'Show me ways to improve engagement.',
                    'How can I manage connected accounts?',
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setInput(suggestion)}
                      className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-left text-xs font-medium text-slate-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:bg-brand-50/70 hover:text-brand-700 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                    >
                      <span>{suggestion}</span>
                      <span className="ml-2 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500">→</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((msg) => (
              <ChatBubble key={msg.id} message={msg} />
            ))}

            {isTyping && (
              <div className="flex items-end gap-2.5" aria-live="polite" aria-label="AI assistant is responding">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-sm">
                  <Bot size={17} />
                </div>
                <div className="rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-brand-500" />
                    <span className="ml-2 text-[11px] text-slate-400">Thinking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-start gap-2 border-t border-rose-100 bg-rose-50 px-4 py-2.5 text-xs text-rose-700" role="alert">
              <span aria-hidden="true">⚠</span>
              <span className="min-w-0 flex-1">{error}</span>
            </div>
          )}

          {/* Input */}
          <footer className="border-t border-slate-100 bg-white px-3 pb-3 pt-3 sm:px-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-2 transition-all duration-200 focus-within:border-brand-300 focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(99,102,241,0.08)]">
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Message SocialDesk AI..."
                  maxLength={MAX_CHAT_MESSAGE_LENGTH}
                  aria-label="Message to AI assistant"
                  disabled={isTyping}
                  className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2.5 text-sm leading-5 text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!input.trim() || isTyping}
                  aria-label="Send message"
                  title="Send message"
                  className="group grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-md hover:shadow-indigo-900/20 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:scale-100"
                >
                  {isTyping ? <Spinner size={16} /> : <Send size={16} className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />}
                </button>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={11} />
                <span>AI responses may need verification</span>
              </span>
              <span className={input.length > MAX_CHAT_MESSAGE_LENGTH * 0.85 ? 'font-semibold text-amber-600' : ''}>
                {input.length}/{MAX_CHAT_MESSAGE_LENGTH} · Enter to send
              </span>
            </div>
          </footer>
        </div>
      )}
      {isOpen && showClearConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[3px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !clearing) setShowClearConfirm(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-chat-title"
            aria-describedby="clear-chat-description"
            className="w-full max-w-[360px] overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_24px_80px_-18px_rgba(15,23,42,0.48)] animate-[clearDialogIn_180ms_ease-out]"
          >
            <div className="p-6 pb-5">
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                <Trash2 size={21} />
              </div>
              <h2 id="clear-chat-title" className="text-lg font-bold tracking-tight text-slate-900">Clear chat history?</h2>
              <p id="clear-chat-description" className="mt-2 text-sm leading-6 text-slate-500">
                This removes all messages from this conversation. You can’t undo this action.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/80 p-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                disabled={clearing}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-200 disabled:opacity-50"
              >
                Keep messages
              </button>
              <button
                type="button"
                onClick={handleClearHistory}
                disabled={clearing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-200 disabled:cursor-wait disabled:opacity-70"
              >
                {clearing && <Spinner size={15} />}
                {clearing ? 'Clearing…' : 'Clear history'}
              </button>
            </div>
          </section>
          <style>{`@keyframes clearDialogIn { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style>
        </div>
      )}
      <style>{`
        .ai-chat-window {
          transform-origin: bottom right;
          animation: aiChatEnter 220ms cubic-bezier(.2,.8,.2,1) both;
          resize: none;
          min-width: min(320px, calc(100vw - 2rem));
          min-height: min(360px, calc(100dvh - 2rem));
          max-width: calc(100vw - 2rem);
          max-height: calc(100dvh - 2rem);
        }
        .ai-chat-messages {
          scrollbar-width: thin;
          scrollbar-color: #cbd5e1 transparent;
        }
        .ai-chat-messages::-webkit-scrollbar { width: 6px; }
        .ai-chat-messages::-webkit-scrollbar-thumb {
          border-radius: 999px;
          background: #cbd5e1;
        }
        @keyframes aiChatEnter {
          from { opacity: 0; transform: translateY(12px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .ai-chat-window { animation: none; }
          .ai-chat-window *, .ai-chat-window *::before, .ai-chat-window *::after {
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
          }
        }
      `}</style>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════
   Chat Bubble Component — with Markdown Rendering
   ═══════════════════════════════════════════════════════════ */
function ChatBubble({ message }) {
  const isUser = message.role === 'user';
  const isError = message.isError;
  const emailDraft = !isUser && !isError ? parseEmailDraft(message.text) : null;

  return (
    <div className={`flex gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-sm">
          <Bot size={17} />
        </div>
      )}

      <div
        className={`max-w-[88%] break-words rounded-2xl px-4 py-3 text-sm shadow-sm transition-shadow duration-200 hover:shadow-md ${
          isUser
            ? 'rounded-br-md bg-gradient-to-br from-brand-600 to-indigo-600 text-white'
            : isError
              ? 'rounded-bl-md border border-rose-200 bg-rose-50 text-rose-800'
              : 'rounded-bl-md border border-slate-200/80 bg-white text-slate-800'
        }`}
      >
        {/* User message — plain text */}
        {isUser ? (
            <div className="whitespace-pre-wrap break-words">{message.text}</div>
        ) : (
          /* AI message — Markdown rendered */
          <div className="ai-markdown min-w-0 text-[13px] leading-6">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
              h1: ({ children }) => (
                  <h1 className="mt-3 mb-2 text-lg font-bold text-slate-900">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="mt-3 mb-2 text-base font-bold text-slate-900">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="mt-2 mb-1.5 text-sm font-bold text-slate-900">
                    {children}
                  </h3>
                ),
                h4: ({ children }) => (
                  <h4 className="mt-2 mb-1 text-sm font-semibold text-slate-800">
                    {children}
                  </h4>
                ),
                p: ({ children }) => (
                  <p className="mb-2 leading-relaxed text-slate-700 last:mb-0">
                    {children}
                  </p>
                ),
                ul: ({ children }) => (
                  <ul className="mb-2 list-disc space-y-1 pl-5 text-slate-700">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="mb-2 list-decimal space-y-1 pl-5 text-slate-700">
                    {children}
                  </ol>
                ),
                li: ({ children }) => (
                  <li className="leading-relaxed">{children}</li>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold text-slate-900">
                    {children}
                  </strong>
                ),
                em: ({ children }) => (
                  <em className="italic text-slate-700">{children}</em>
                ),
                code: ({ inline, children }) =>
                  inline ? (
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-pink-700">
                      {children}
                    </code>
                  ) : (
                    <pre className="my-2 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                      <code>{children}</code>
                    </pre>
                  ),
                blockquote: ({ children }) => (
                  <blockquote className="my-2 border-l-4 border-brand-500 bg-brand-50 py-2 pl-3 pr-2 text-sm italic text-slate-700">
                    {children}
                  </blockquote>
                ),
                a: ({ href, children }) => (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-600 underline hover:text-brand-700"
                  >
                    {children}
                  </a>
                ),
                table: ({ children }) => (
                  <div className="my-4 overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="min-w-full border-collapse text-[12px] leading-5">
                      {children}
                    </table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-slate-50">{children}</thead>
                ),
                th: ({ children }) => (
                  <th className="border-b border-r border-slate-200 px-3 py-2.5 text-left font-semibold text-slate-800 last:border-r-0">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="border-t border-r border-slate-200 px-3 py-2.5 align-top text-slate-700 last:border-r-0">
                    {children}
                  </td>
                ),
                hr: () => <hr className="my-3 border-slate-200" />,
              }}
            >
              {(message.text || '').replace(/<br\s*\/?>/gi, '; ')}
            </ReactMarkdown>
          </div>
        )}

        {emailDraft && (
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emailDraft.to)}&su=${encodeURIComponent(emailDraft.subject)}&body=${encodeURIComponent(emailDraft.body)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
            >
              <Mail size={14} />
              Open in Gmail
            </a>
            <a
              href={`mailto:${encodeURIComponent(emailDraft.to)}?subject=${encodeURIComponent(emailDraft.subject)}&body=${encodeURIComponent(emailDraft.body)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
            >
              <Mail size={14} />
              Open in email
            </a>
          </div>
        )}

        {/* RAG Sources */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-2 text-xs text-slate-500">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-600"><ShieldCheck size={12} /> References</div>
            <ul className="mt-1 list-inside list-disc space-y-0.5">
              {message.sources.slice(0, 3).map((src, i) => (
                <li key={i} className="truncate">
                  {typeof src === 'string'
                    ? src
                    : src.title || src.name || JSON.stringify(src)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function parseEmailDraft(text = '') {
  const lines = text.replace(/<br\s*\/?>/gi, '\n').split(/\r?\n/);
  const toIndex = lines.findIndex((line) => /^\s*(?:\*\*)?to(?:\*\*)?\s*:/i.test(line));
  const subjectIndex = lines.findIndex((line) => /^\s*(?:\*\*)?subject(?:\*\*)?\s*:/i.test(line));
  if (toIndex < 0 || subjectIndex < 0) return null;

  const toLine = lines[toIndex].replace(/^\s*(?:\*\*)?to(?:\*\*)?\s*:\s*/i, '');
  // AI replies may format the recipient as a Markdown or HTML mail link.
  const to = toLine.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || '';
  const subject = lines[subjectIndex].replace(/^\s*(?:\*\*)?subject(?:\*\*)?\s*:\s*/i, '').replace(/\*\*/g, '').trim();
  if (!subject) return null;

  const body = lines.filter((_, index) => index !== toIndex && index !== subjectIndex).join('\n').trim()
    .replace(/^\s*\*\*(.*?)\*\*\s*$/gm, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1');
  if (!body) return null;
  return { to, subject, body };
}
