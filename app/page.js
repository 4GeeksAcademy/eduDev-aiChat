"use client";

import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "ai-engineering-chat-session";
const MODEL = "llama-3.1-8b-instant";
const EMPTY_METRICS = {
  promptTokens: 0,
  completionTokens: 0,
  totalTokens: 0,
  model: "—",
};

function isValidMessage(message) {
  return (
    message &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string"
  );
}

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isValidMetrics(metrics) {
  return (
    metrics &&
    isNonNegativeNumber(metrics.promptTokens) &&
    isNonNegativeNumber(metrics.completionTokens) &&
    metrics.totalTokens === metrics.promptTokens + metrics.completionTokens &&
    typeof metrics.model === "string"
  );
}

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [metrics, setMetrics] = useState(EMPTY_METRICS);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const conversationRef = useRef(null);

  useEffect(() => {
    const savedSession = localStorage.getItem(STORAGE_KEY);

    if (savedSession) {
      try {
        const snapshot = JSON.parse(savedSession);

        if (
          !Array.isArray(snapshot.messages) ||
          !snapshot.messages.every(isValidMessage) ||
          !isValidMetrics(snapshot.metrics)
        ) {
          throw new Error("Invalid session snapshot");
        }

        setMessages(snapshot.messages);
        setMetrics(snapshot.metrics);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
        setError("The saved session could not be restored and was cleared.");
      }
    }

    setSessionLoaded(true);
  }, []);

  useEffect(() => {
    if (!sessionLoaded) return;

    const isEmptySession =
      messages.length === 0 &&
      metrics.promptTokens === 0 &&
      metrics.completionTokens === 0;

    if (isEmptySession) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, metrics }));
  }, [messages, metrics, sessionLoaded]);

  useEffect(() => {
    const conversation = conversationRef.current;
    if (!conversation) return;

    conversation.scrollTop = conversation.scrollHeight;
  }, [messages, loading]);

  async function handleSubmit(event) {
    event.preventDefault();

    const content = input.trim();
    if (!content || loading) return;

    const apiKey = process.env.NEXT_PUBLIC_GROQ_API_KEY;
    if (!apiKey) {
      setError(
        "Groq API key is missing. Add NEXT_PUBLIC_GROQ_API_KEY to .env.local and restart the app.",
      );
      return;
    }

    const nextMessages = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      let response;

      try {
        response = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: MODEL,
              messages: nextMessages,
            }),
          },
        );
      } catch {
        setError(
          "The request could not reach Groq. Check your internet connection and try again.",
        );
        return;
      }

      let data;

      try {
        data = await response.json();
      } catch {
        if (!response.ok) {
          setError(`Groq request failed (${response.status}). Please try again.`);
        } else {
          setError("Groq returned a response that the app could not read.");
        }
        return;
      }

      if (!response.ok) {
        const apiMessage = data?.error?.message;
        setError(
          typeof apiMessage === "string" && apiMessage.trim()
            ? `Groq request failed (${response.status}): ${apiMessage}`
            : `Groq request failed (${response.status}). Please try again.`,
        );
        return;
      }

      const assistantContent = data?.choices?.[0]?.message?.content;
      const promptTokens = data?.usage?.prompt_tokens;
      const completionTokens = data?.usage?.completion_tokens;
      const returnedTotal = data?.usage?.total_tokens;
      const returnedModel = data?.model;

      const isMalformed =
        typeof assistantContent !== "string" ||
        !assistantContent.trim() ||
        !isNonNegativeNumber(promptTokens) ||
        !isNonNegativeNumber(completionTokens) ||
        !isNonNegativeNumber(returnedTotal) ||
        returnedTotal !== promptTokens + completionTokens ||
        typeof returnedModel !== "string" ||
        !returnedModel.trim();

      if (isMalformed) {
        setError("Groq returned an incomplete or malformed response.");
        return;
      }

      setMessages([
        ...nextMessages,
        { role: "assistant", content: assistantContent },
      ]);
      setMetrics((current) => {
        const nextPromptTokens = current.promptTokens + promptTokens;
        const nextCompletionTokens =
          current.completionTokens + completionTokens;

        return {
          promptTokens: nextPromptTokens,
          completionTokens: nextCompletionTokens,
          totalTokens: nextPromptTokens + nextCompletionTokens,
          model: returnedModel,
        };
      });
    } finally {
      setLoading(false);
    }
  }

  function clearConversation() {
    if (loading) return;

    localStorage.removeItem(STORAGE_KEY);
    setMessages([]);
    setMetrics(EMPTY_METRICS);
    setError("");
    setInput("");
  }

  const canClear =
    messages.length > 0 ||
    metrics.promptTokens > 0 ||
    metrics.completionTokens > 0 ||
    Boolean(error);

  return (
    <main className="app-shell">
      <section className="chat-card" aria-label="AI Engineering Chat">
        <div className="chat-layout">
          <aside className="session-panel" aria-label="Session controls and metrics">
            <header className="session-brand">
              <p className="eyebrow">Academic demo</p>
              <h1>AI Engineering Chat</h1>
            </header>

            <button
              className="secondary-button"
              type="button"
              onClick={clearConversation}
              disabled={loading || !canClear}
            >
              Clear conversation
            </button>

            <dl className="metrics-bar" aria-label="Cumulative session metrics">
              <div>
                <dt>Prompt tokens</dt>
                <dd>{metrics.promptTokens}</dd>
              </div>
              <div>
                <dt>Completion tokens</dt>
                <dd>{metrics.completionTokens}</dd>
              </div>
              <div>
                <dt>Total tokens</dt>
                <dd>{metrics.totalTokens}</dd>
              </div>
              <div className="model-metric">
                <dt>Last model</dt>
                <dd title={metrics.model}>{metrics.model}</dd>
              </div>
            </dl>
          </aside>

          <div className="chat-main">
            {error && (
              <div className="error-strip" role="alert">
                {error}
              </div>
            )}

            <div
              className="conversation"
              ref={conversationRef}
              aria-live="polite"
              aria-busy={loading}
            >
              {messages.length === 0 && !loading ? (
                <div className="empty-state">
                  <div className="empty-mark" aria-hidden="true">
                    AI
                  </div>
                  <h2>Start a conversation</h2>
                  <p>Ask a question and the response will appear here.</p>
                </div>
              ) : (
                messages.map((message, index) => (
                  <article
                    className={`message message-${message.role}`}
                    key={`${message.role}-${index}`}
                  >
                    <p className="message-label">
                      {message.role === "user" ? "You" : "Assistant"}
                    </p>
                    <div className="message-bubble">{message.content}</div>
                  </article>
                ))
              )}

              {loading && (
                <article className="message message-assistant thinking-message">
                  <p className="message-label">Assistant</p>
                  <div className="message-bubble thinking-indicator">
                    <span />
                    <span />
                    <span />
                    <span className="thinking-text">Thinking</span>
                  </div>
                </article>
              )}
            </div>

            <form className="composer" onSubmit={handleSubmit}>
              <label htmlFor="chat-input">Message</label>
              <div className="composer-row">
                <textarea
                  id="chat-input"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  placeholder="Ask anything..."
                  rows="2"
                  disabled={loading}
                />
                <button
                  className="send-button"
                  type="submit"
                  disabled={loading || !input.trim()}
                >
                  {loading ? "Thinking…" : "Send"}
                </button>
              </div>
              <p className="composer-hint">
                Enter to send · Shift + Enter for a new line
              </p>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
