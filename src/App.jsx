import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase.js";
import CandyAvatar, { speakWithLipSync } from "./CandyAvatar.jsx";
import { local } from "./localStore.js";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
let accessToken = "";
async function api(path, options = {}) {
  const response = await fetch(API_BASE + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...(options.headers || {}) }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const err = new Error(body.error || `Request failed (${response.status})`); err.status = response.status; throw err;
  }
  return response.status === 204 ? null : response.json();
}
const isNetworkError = e => !e.status;
const TAP_REACTIONS = ["playful", "wink", "laugh", "love", "surprised", "happy"];
const DEFAULT_PERSONA = { userName: "", style: "", voice: true, learning: true };

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [status, setStatus] = useState("Connecting…");
  const [memories, setMemories] = useState([]);
  const [memoryDraft, setMemoryDraft] = useState("");
  const [panel, setPanel] = useState(null); // memory | settings | chats
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [mood, setMood] = useState("happy");
  const [talking, setTalking] = useState(false);
  const [persona, setPersona] = useState(DEFAULT_PERSONA);
  const [outboxCount, setOutboxCount] = useState(0);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const stopSpeech = useRef(() => {});
  const moodTimer = useRef();
  const uid = session?.user?.id;

  function showToast(t) { setToast(t); setTimeout(() => setToast(""), 3500); }
  function react(next, ms = 4000) {
    clearTimeout(moodTimer.current); setMood(next);
    moodTimer.current = setTimeout(() => setMood("happy"), ms);
  }

  // ---------- auth ----------
  useEffect(() => {
    if (!supabase) { setError("Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the frontend environment."); setAuthReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); accessToken = data.session?.access_token || ""; setAuthReady(true); });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); accessToken = s?.access_token || ""; });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const up = () => { setOnline(true); flushOutbox(); }, down = () => { setOnline(false); setStatus("Offline · saved on phone"); };
    window.addEventListener("online", up); window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  });

  // ---------- load: phone first, then cloud ----------
  useEffect(() => {
    if (!uid) return;
    (async () => {
      const p = await local.meta(local.personaKey(uid)); if (p) setPersona({ ...DEFAULT_PERSONA, ...p });
      const cachedConvs = await local.conversations(uid);
      setConversations(cachedConvs); setMemories(await local.memories(uid));
      setOutboxCount((await local.outbox(uid)).length);
      if (cachedConvs.length) { setActiveId(cachedConvs[0].id); setMessages(await local.messages(uid, cachedConvs[0].id)); }
      try {
        const health = await api("/api/health");
        setStatus(health.configured ? "Online · synced to cloud" : "Needs OpenAI key on server");
        const rows = await syncConversations();
        await syncMemories();
        if (rows.length) await openConversation(rows[0].id); else await newConversation();
        flushOutbox();
      } catch (e) { setStatus("Offline · saved on phone"); if (!isNetworkError(e)) setError(e.message); }
    })();
  }, [uid]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);
  useEffect(() => { if (uid) local.setMeta(local.personaKey(uid), persona); }, [persona, uid]);

  async function syncConversations() { const rows = await api("/api/conversations"); setConversations(rows); await local.saveConversations(uid, rows); return rows; }
  async function syncMemories() { const rows = await api("/api/memories"); setMemories(rows); await local.saveMemories(uid, rows); return rows; }

  async function submitAuth(e) {
    e.preventDefault(); setAuthBusy(true); setError("");
    try {
      const action = authMode === "signup" ? supabase.auth.signUp({ email: email.trim(), password }) : supabase.auth.signInWithPassword({ email: email.trim(), password });
      const { data, error } = await action; if (error) throw error;
      if (authMode === "signup" && !data.session) setError("Account created. Check your email to confirm it, then sign in.");
    } catch (e) { setError(e.message); } finally { setAuthBusy(false); }
  }

  // ---------- conversations ----------
  async function newConversation() {
    try {
      const item = await api("/api/conversations", { method: "POST", body: "{}" });
      setActiveId(item.id); setMessages([]); await local.saveMessages(uid, item.id, []); await syncConversations();
      setPanel(null); react("happy"); inputRef.current?.focus();
    } catch (e) { setError(isNetworkError(e) ? "You're offline. New chats need internet, but your saved chats still open." : e.message); }
  }
  async function openConversation(id) {
    setActiveId(id); setPanel(null);
    setMessages(await local.messages(uid, id));
    try { const rows = await api(`/api/conversations/${id}/messages`); setMessages(rows); await local.saveMessages(uid, id, rows); setError(""); }
    catch (e) { if (!isNetworkError(e)) setError(e.message); }
  }
  async function deleteConversation(id) {
    if (!confirm("Delete this conversation from your phone and the cloud?")) return;
    try { await api(`/api/conversations/${id}`, { method: "DELETE" }); } catch (e) { setError(e.message); return; }
    await local.deleteMessages(uid, id);
    const rows = await syncConversations();
    if (activeId === id) { if (rows.length) await openConversation(rows[0].id); else await newConversation(); }
  }

  // ---------- chat ----------
  async function deliver(conversationId, text) {
    const result = await api("/api/chat", { method: "POST", body: JSON.stringify({ conversationId, message: text, persona: { userName: persona.userName, style: persona.style }, learning: persona.learning }) });
    return result;
  }
  async function sendMessage(e) {
    e?.preventDefault();
    const text = draft.trim(); if (!text || busy || !activeId) return;
    setDraft(""); setError(""); stopSpeech.current();
    const withUser = [...messages, { role: "user", content: text, created_at: new Date().toISOString() }];
    setMessages(withUser); await local.saveMessages(uid, activeId, withUser);
    if (!navigator.onLine) { await queue(activeId, text); return; }
    setBusy(true); setMood("thinking");
    try {
      const result = await deliver(activeId, text);
      const next = [...withUser, { role: "assistant", content: result.answer, mood: result.mood, created_at: new Date().toISOString() }];
      setMessages(next); await local.saveMessages(uid, activeId, next);
      react(result.mood || "happy", 7000);
      if (persona.voice) say(result.answer, result.mood);
      if (result.learned?.length) { showToast(`💜 Candy remembered: ${result.learned[0].content}`); syncMemories().catch(() => {}); }
      syncConversations().catch(() => {});
    } catch (e) {
      if (isNetworkError(e)) await queue(activeId, text);
      else { setError(e.message); react("sad"); }
    } finally { setBusy(false); inputRef.current?.focus(); }
  }
  async function queue(conversationId, text) {
    const box = [...(await local.outbox(uid)), { conversationId, text }];
    await local.saveOutbox(uid, box); setOutboxCount(box.length); react("sad", 3000);
    showToast("You're offline. Saved on your phone, and Candy will answer when you're back online.");
  }
  async function flushOutbox() {
    if (!uid || !navigator.onLine) return;
    const box = await local.outbox(uid); if (!box.length) return;
    setStatus("Online · syncing…");
    const left = [];
    for (const item of box) {
      try {
        const r = await deliver(item.conversationId, item.text);
        const rows = await api(`/api/conversations/${item.conversationId}/messages`);
        await local.saveMessages(uid, item.conversationId, rows);
        if (item.conversationId === activeId) { setMessages(rows); react(r.mood || "happy"); }
      } catch { left.push(item); }
    }
    await local.saveOutbox(uid, left); setOutboxCount(left.length); setStatus("Online · synced to cloud");
  }
  function say(text, m) {
    stopSpeech.current = speakWithLipSync(text, { onStart: () => setTalking(true), onEnd: () => { setTalking(false); if (m) react(m, 2500); } });
  }
  function startVoiceInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError("Voice input isn't supported here. Try Chrome."); return; }
    const r = new SR(); r.lang = "en-US"; r.interimResults = false;
    setMood("listening");
    r.onresult = ev => setDraft(prev => `${prev}${prev ? " " : ""}${ev.results[0][0].transcript}`);
    r.onerror = () => setError("Voice input wasn't available. Check microphone permission.");
    r.onend = () => setMood("happy");
    r.start();
  }

  // ---------- memory ----------
  async function saveMemory(e) {
    e.preventDefault(); if (!memoryDraft.trim()) return;
    try { await api("/api/memories", { method: "POST", body: JSON.stringify({ content: memoryDraft }) }); setMemoryDraft(""); await syncMemories(); react("love", 2500); }
    catch (e) { setError(e.message); }
  }
  async function deleteMemory(id) { try { await api(`/api/memories/${id}`, { method: "DELETE" }); await syncMemories(); } catch (e) { setError(e.message); } }

  // ---------- backup ----------
  async function importFile(ev) {
    const file = ev.target.files?.[0]; ev.target.value = ""; if (!file) return;
    try {
      const data = await local.importBackup(uid, file);
      setConversations(data.conversations || []); setMemories(data.memories || []);
      if (data.persona) setPersona({ ...DEFAULT_PERSONA, ...data.persona });
      try { const r = await api("/api/memories/restore", { method: "POST", body: JSON.stringify({ memories: data.memories || [] }) }); await syncMemories(); showToast(`Backup restored. ${r.added} memories added to the cloud.`); }
      catch { showToast("Backup restored on this phone. Cloud sync will happen when you're online."); }
      react("happy");
    } catch (e) { setError(e.message); }
  }

  // ---------- screens ----------
  if (!authReady) return <div className="auth-shell"><section className="auth-card"><CandyAvatar size={140} mood="happy" /><h1>Waking Candy up…</h1></section></div>;
  if (!session) return (
    <div className="auth-shell"><section className="auth-card">
      <div className="auth-avatar"><CandyAvatar size={150} mood={authBusy ? "thinking" : "wink"} /></div>
      <span className="eyebrow">CANDY AI</span><h1>{authMode === "signin" ? "Hey, welcome back." : "Let's get to know each other."}</h1>
      <p>Your animated AI companion. She learns what matters to you and keeps it on your phone and in the cloud.</p>
      <form onSubmit={submitAuth} className="auth-form">
        <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" autoComplete={authMode === "signin" ? "current-password" : "new-password"} minLength={8} value={password} onChange={e => setPassword(e.target.value)} required /></label>
        <button className="primary" disabled={authBusy}>{authBusy ? "Please wait…" : authMode === "signin" ? "Sign in" : "Create account"}</button>
      </form>
      <button className="auth-switch" onClick={() => { setAuthMode(authMode === "signin" ? "signup" : "signin"); setError(""); }}>{authMode === "signin" ? "New here? Create an account" : "Already registered? Sign in"}</button>
      {error && <div className="error-banner">{error}</div>}
    </section></div>
  );

  const compact = messages.length > 0;
  const catLabel = { profile: "About you", preference: "Likes", goal: "Goal", person: "People", project: "Project", other: "Note" };

  return (
    <div className="app">
      <header className="top">
        <button className="ghost" onClick={() => setPanel(panel === "chats" ? null : "chats")} aria-label="Chats">☰</button>
        <div className="title"><strong>Candy</strong><small><i className={online && status.startsWith("Online") ? "dot on" : "dot"} />{status}{outboxCount ? ` · ${outboxCount} waiting` : ""}</small></div>
        <button className="ghost" onClick={() => setPanel(panel === "memory" ? null : "memory")} aria-label="Memory">💜<span className="badge">{memories.length}</span></button>
        <button className="ghost" onClick={() => setPanel(panel === "settings" ? null : "settings")} aria-label="Settings">⚙</button>
      </header>

      <section className={`stage ${compact ? "compact" : ""}`}>
        <CandyAvatar size={compact ? 120 : 230} mood={busy ? "thinking" : mood} talking={talking} onTap={() => react(TAP_REACTIONS[Math.floor(Math.random() * TAP_REACTIONS.length)], 2500)} />
        {!compact && <div className="hello"><h2>Hey{persona.userName ? `, ${persona.userName}` : ""}! I'm Candy.</h2><p>Talk to me about anything. Tap me if you want a reaction 😉</p>
          <div className="chips">{["Help me write a hook for a rap song", "Teach me Python like I'm a beginner", "Plan my week with me", "Tell me something fun"].map(s => <button key={s} onClick={() => setDraft(s)}>{s}</button>)}</div></div>}
        {talking && <button className="stop-talk" onClick={() => stopSpeech.current()}>■ Stop talking</button>}
      </section>

      <section className="conversation">
        {messages.map((m, i) => <article className={`msg ${m.role}`} key={`${i}-${m.role}`}>
          <div className="bubble">{m.content}</div>
          {m.role === "assistant" && <button className="mini" onClick={() => say(m.content, m.mood)}>▶ Hear it</button>}
        </article>)}
        {busy && <article className="msg assistant"><div className="bubble typing"><i /><i /><i /></div></article>}
        <div ref={bottomRef} />
      </section>

      <footer className="composer-wrap">
        {error && <div className="error-banner">{error}<button onClick={() => setError("")}>×</button></div>}
        <form className="composer" onSubmit={sendMessage}>
          <button type="button" className="round" onClick={startVoiceInput} title="Talk">🎙</button>
          <textarea ref={inputRef} value={draft} onFocus={() => !busy && setMood("listening")} onBlur={() => !busy && setMood("happy")} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Message Candy…" rows="1" />
          <button type="submit" className="round send" disabled={busy || !draft.trim()}>↑</button>
        </form>
      </footer>

      {toast && <div className="toast">{toast}</div>}

      {panel && <div className="sheet-backdrop" onClick={() => setPanel(null)} />}
      {panel === "chats" && <aside className="sheet left">
        <div className="sheet-head"><strong>Your chats</strong><button onClick={() => setPanel(null)}>×</button></div>
        <button className="primary" onClick={newConversation}>＋ New chat</button>
        <div className="list">{conversations.map(c => <div className={`row ${activeId === c.id ? "sel" : ""}`} key={c.id}><button onClick={() => openConversation(c.id)}>{c.title}</button><button className="x" onClick={() => deleteConversation(c.id)}>×</button></div>)}</div>
      </aside>}
      {panel === "memory" && <aside className="sheet">
        <div className="sheet-head"><strong>What Candy remembers</strong><button onClick={() => setPanel(null)}>×</button></div>
        <p className="muted">She learns from your chats automatically. Add your own notes or remove anything.</p>
        <form onSubmit={saveMemory} className="row-form"><input value={memoryDraft} onChange={e => setMemoryDraft(e.target.value)} placeholder="Tell Candy something to remember…" maxLength={1000} /><button className="primary">Save</button></form>
        <div className="list">{memories.map(m => <div className="mem" key={m.id}><div><span className={`tag ${m.category || "other"}`}>{catLabel[m.category] || "Note"}{m.source === "learned" ? " · learned" : ""}</span><p>{m.content}</p></div><button onClick={() => deleteMemory(m.id)}>Remove</button></div>)}
          {!memories.length && <p className="muted">Nothing yet. Just chat, and she'll start learning.</p>}</div>
      </aside>}
      {panel === "settings" && <aside className="sheet">
        <div className="sheet-head"><strong>Settings</strong><button onClick={() => setPanel(null)}>×</button></div>
        <label className="field">What should Candy call you?<input value={persona.userName} onChange={e => setPersona({ ...persona, userName: e.target.value })} placeholder="e.g. Hollywood" maxLength={40} /></label>
        <label className="field">How should she act?<textarea value={persona.style} onChange={e => setPersona({ ...persona, style: e.target.value })} placeholder="e.g. hype me up, talk slang, keep answers short, be my music coach" maxLength={300} rows="3" /></label>
        <label className="toggle"><input type="checkbox" checked={persona.voice} onChange={e => setPersona({ ...persona, voice: e.target.checked })} />Candy talks out loud</label>
        <label className="toggle"><input type="checkbox" checked={persona.learning} onChange={e => setPersona({ ...persona, learning: e.target.checked })} />Learn from my chats</label>
        <h4>Phone & cloud storage</h4>
        <p className="muted">Chats and memories are saved on this phone and synced to your cloud account. Keep a backup file too.</p>
        <div className="btns">
          <button className="primary" onClick={() => local.exportBackup(uid).then(() => showToast("Backup saved to your phone's Downloads."))}>⬇ Save backup to phone</button>
          <label className="secondary">⬆ Restore backup<input type="file" accept="application/json,.json" hidden onChange={importFile} /></label>
          <button className="secondary" onClick={() => Promise.all([syncConversations(), syncMemories()]).then(() => { flushOutbox(); showToast("Synced with the cloud."); }).catch(() => setError("Can't reach the cloud right now."))}>⟳ Sync now</button>
          <button className="secondary" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </aside>}
    </div>
  );
}
