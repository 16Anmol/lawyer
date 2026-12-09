import { useEffect, useState, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { Lawyers } from "../api/client";
import { useToast } from "../auth/AuthContext";
import { Empty, Loading, titleCase, when } from "../components/ui";

export default function Chat() {
  const toast = useToast();
  const location = useLocation();
  const [chats, setChats] = useState(null);
  const [active, setActive] = useState(null); // caseId
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [maskNote, setMaskNote] = useState(null);
  const [sending, setSending] = useState(false);
  const bodyRef = useRef();
  const lastAt = useRef(null);

  useEffect(() => {
    Lawyers.chats()
      .then((r) => {
        setChats(r.chats);
        const preselect = location.state?.caseId;
        const pick =
          r.chats.find((c) => c.case._id === preselect) || r.chats[0];
        if (pick) setActive(pick.case._id);
      })
      .catch((e) => {
        toast.bad(e.message);
        setChats([]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scrollDown = () => {
    requestAnimationFrame(() => {
      if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    });
  };

  const openChat = useCallback(
    async (caseId) => {
      setActive(caseId);
      setMessages([]);
      try {
        const r = await Lawyers.messages(caseId);
        setMessages(r.messages);
        lastAt.current = r.messages.at(-1)?.createdAt || new Date(0).toISOString();
        setChats((cs) =>
          cs.map((c) => (c.case._id === caseId ? { ...c, unreadByLawyer: 0 } : c)),
        );
        scrollDown();
      } catch (e) {
        toast.bad(e.message);
      }
    },
    [toast],
  );

  useEffect(() => {
    if (active) openChat(active);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Spec §8 chat is in-app only; there's no socket layer, so poll (same
  // approach the existing customer/owner chat uses).
  useEffect(() => {
    if (!active) return;
    const t = setInterval(async () => {
      try {
        const r = await Lawyers.poll(active, lastAt.current || new Date(0).toISOString());
        if (r.messages?.length) {
          setMessages((m) => [...m, ...r.messages]);
          lastAt.current = r.messages.at(-1).createdAt;
          scrollDown();
        }
      } catch (_) {}
    }, 5000);
    return () => clearInterval(t);
  }, [active]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setMaskNote(null);
    try {
      const r = await Lawyers.send(active, body);
      setMessages((m) => [...m, r.message]);
      lastAt.current = r.message.createdAt;
      setText("");
      scrollDown();
      // Spec §8 — tell them we masked, rather than silently changing their text.
      if (r.masked) {
        setMaskNote(
          r.masked.includes("email")
            ? "Email addresses are hidden in chat. Share documents through the platform."
            : "Phone numbers are hidden in chat. Keep everything on LexNLand.",
        );
      }
    } catch (e) {
      toast.bad(e.message);
    } finally {
      setSending(false);
    }
  };

  const report = async () => {
    const reason = window.prompt(
      "Report this conversation to support. What's the issue?",
    );
    if (reason === null) return;
    try {
      await Lawyers.reportChat(active, reason);
      toast.good("Reported to support. They'll review this chat.");
    } catch (e) {
      toast.bad(e.message);
    }
  };

  const activeChat = chats?.find((c) => c.case._id === active);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Spec §8</span>
          <h1>Chat</h1>
          <p>
            In-app only. Phone numbers and email addresses are hidden
            automatically — share documents right here in the case.
          </p>
        </div>
      </div>

      {chats === null ? (
        <Loading rows={2} />
      ) : chats.length === 0 ? (
        <div className="list">
          <Empty mark="§" title="No conversations yet">
            When you accept a case, a chat with that customer opens here and
            stays open until the case is completed.
          </Empty>
        </div>
      ) : (
        <div className="chat-wrap">
          <div className="chat-list">
            {chats.map((c) => (
              <div
                key={c._id}
                className={`chat-item ${active === c.case._id ? "is-on" : ""}`}
                onClick={() => setActive(c.case._id)}
              >
                <span className="cid mono">{c.case.caseId}</span>
                {c.unreadByLawyer > 0 && <span className="dot" />}
                <div className="last">{c.lastMessage || "No messages yet"}</div>
                <div style={{ fontSize: 10.5, color: "var(--faint)", marginTop: 2 }}>
                  {titleCase(c.case.serviceSlug)} · {c.case.city}
                </div>
              </div>
            ))}
          </div>

          <div className="chat-pane">
            {activeChat && (
              <div className="chat-head">
                <span className="row-id mono">{activeChat.case.caseId}</span>
                <span style={{ fontSize: 13, color: "var(--muted)" }}>
                  {titleCase(activeChat.case.serviceSlug)}
                </span>
                {activeChat.case.status === "completed" && (
                  <span className="pill pill-done" style={{ marginLeft: "auto" }}>
                    Closed
                  </span>
                )}
              </div>
            )}

            <div className="chat-body" ref={bodyRef}>
              {messages.map((m) => (
                <div
                  key={m._id}
                  className={`msg ${
                    m.senderType === "system"
                      ? "is-system"
                      : m.senderType === "lawyer"
                        ? "is-mine"
                        : "is-theirs"
                  }`}
                >
                  {m.senderType === "admin" && (
                    <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 3, opacity: 0.8 }}>
                      🛡️ LexNLand Support
                    </div>
                  )}
                  {m.text}
                  {m.fileName && (
                    <div style={{ fontSize: 11.5, marginTop: 4, opacity: 0.85 }}>
                      {m.fileUrl ? (
                        <a href={m.fileUrl} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
                          📎 {m.fileName}
                        </a>
                      ) : (
                        <>📎 {m.fileName}</>
                      )}
                    </div>
                  )}
                  {m.senderType !== "system" && (
                    <div className="when">{when(m.createdAt)}</div>
                  )}
                </div>
              ))}
            </div>

            {maskNote && <div className="mask-note">{maskNote}</div>}

            {activeChat?.isClosed ? (
              <div className="chat-foot" style={{ justifyContent: "center", color: "var(--muted)", fontSize: 13 }}>
                This case is closed. Chat is read-only.
              </div>
            ) : activeChat?.isFrozen ? (
              <div className="chat-foot" style={{ justifyContent: "center", color: "var(--muted)", fontSize: 13 }}>
                This chat is paused by support while it's reviewed.
              </div>
            ) : (
              <div className="chat-foot">
                <input
                  className="input"
                  placeholder="Type a message…"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                />
                <button className="btn btn-primary" onClick={send} disabled={sending}>
                  Send
                </button>
                <button
                  className="btn btn-ghost"
                  title="Report this conversation to support"
                  onClick={report}
                  style={{ padding: "0 12px" }}
                >
                  ⚑
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
