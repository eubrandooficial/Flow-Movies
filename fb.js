/* FLOW MOVIES — fb.js (Auth Google + Realtime Database + Cinema Compartilhado + TV + Voz) */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, set, get, push, update, remove, onValue, off, runTransaction, onDisconnect } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyASxTiAzWJ3TNJ8OZLxNiNR85dbAl68t-U",
  authDomain: "zeniro.firebaseapp.com",
  databaseURL: "https://zeniro-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "zeniro",
  storageBucket: "zeniro.firebasestorage.app",
  messagingSenderId: "82254521841",
  appId: "1:82254521841:web:36a0726dd15fa3698a5050"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const provider = new GoogleAuthProvider();

const PEER_ID = 'peer_' + Math.random().toString(36).slice(2, 10);
const CHAT_TTL = 600000;
const rKey = (s) => String(s || 'unknown').replace(/[.#$\[\]\/]/g, '_');

let currentUser = null, activeRoom = null, roomListeners = [], chatTimer = null, rtcPC = null, localStream = null, isMuted = false;

const cleanMeta = (i) => ({
  uid: i.uid || rKey(i.imdbId || i.tmdbId || i.anilistId),
  imdbId: i.imdbId || null, tmdbId: i.tmdbId || null, anilistId: i.anilistId || null, malId: i.malId || null,
  type: i.type || 'movie', format: i.format || '', episodes: i.episodes || null,
  streams: Array.isArray(i.streams) ? i.streams.slice(0, 6) : null,
  category: i.category || '', logo: i.logo || null,
  title: i.title || 'Sem Título', year: i.year || '', poster: i.poster || '', backdrop: i.backdrop || '', rating: i.rating || '', overview: i.overview || ''
});

function formatAuthErr(e) {
  const code = e?.code || '';
  if (code === 'auth/unauthorized-domain') return `Domínio "${location.hostname || 'local'}" não autorizado no Firebase Auth.`;
  if (code === 'auth/operation-not-allowed') return 'Ative o provedor Google em Authentication → Sign-in method no Firebase.';
  if (code === 'auth/operation-not-supported-in-this-environment') return 'Abra o site via HTTPS ou localhost (não via file://).';
  if (code === 'auth/popup-closed-by-user') return 'Janela de login fechada.';
  return `Erro Google (${code || e?.message || 'desconhecido'})`;
}

async function signInGoogle() {
  try {
    const r = await signInWithPopup(auth, provider);
    currentUser = r.user;
    return r.user;
  } catch (e) {
    if (e?.code === 'auth/popup-blocked') { await signInWithRedirect(auth, provider); return null; }
    throw new Error(formatAuthErr(e));
  }
}

getRedirectResult(auth).catch((e) => { if (e) window.toast?.(formatAuthErr(e)); });

const ensureUser = async () => auth.currentUser || await signInGoogle();
async function signOutGoogle() { leaveCoopRoom(); await signOut(auth); currentUser = null; }
async function loadUserCloud() { if (!auth.currentUser) return null; const s = await get(ref(db, `users/${auth.currentUser.uid}/flowData`)); return s.exists() ? s.val() : null; }
async function saveUserCloud(payload) { if (!auth.currentUser) return; try { await set(ref(db, `users/${auth.currentUser.uid}/flowData`), { ...payload, updatedAt: Date.now() }); } catch (_) {} }

async function toggleLike(item) {
  const u = await ensureUser(); if (!u) return false;
  const k = rKey(item.uid || item.imdbId || item.tmdbId || item.anilistId);
  const uRef = ref(db, `userLikes/${k}/${u.uid}`), cRef = ref(db, `likes/${k}`);
  const already = (await get(uRef)).exists();
  if (already) {
    await remove(uRef);
    await runTransaction(cRef, (c) => { if (!c) return { count: 0 }; c.count = Math.max(0, (c.count || 1) - 1); return c; });
    return false;
  }
  await set(uRef, true);
  await runTransaction(cRef, (c) => { const n = c || {}; n.count = (n.count || 0) + 1; n.meta = cleanMeta(item); return n; });
  return true;
}

function subscribeLikes(itemUid, cb) {
  const k = rKey(itemUid), lRef = ref(db, `likes/${k}`);
  let uRef = null, count = 0, liked = false;
  const emit = () => cb({ count, liked });
  onValue(lRef, (s) => { count = s.val()?.count || 0; emit(); });
  if (auth.currentUser) {
    uRef = ref(db, `userLikes/${k}/${auth.currentUser.uid}`);
    onValue(uRef, (s) => { liked = s.exists(); emit(); });
  }
  return () => { off(lRef); if (uRef) off(uRef); };
}

async function getMostLiked(limit = 24) {
  const s = await get(ref(db, 'likes'));
  if (!s.exists()) return [];
  return Object.values(s.val()).filter((e) => e && e.count > 0 && e.meta).sort((a, b) => b.count - a.count).slice(0, limit).map((e) => ({ ...e.meta, likesCount: e.count }));
}

async function addComment(itemUid, { author, stars, text }) {
  const u = await ensureUser(); if (!u) return;
  await push(ref(db, `comments/${rKey(itemUid)}`), {
    author: author || u.displayName || 'Usuário',
    stars: Math.min(5, Math.max(1, Number(stars) || 5)),
    text: String(text || '').trim().slice(0, 300),
    uid: u.uid, ts: Date.now()
  });
}

function subscribeComments(itemUid, cb) {
  const cRef = ref(db, `comments/${rKey(itemUid)}`);
  onValue(cRef, (s) => {
    const list = Object.entries(s.val() || {}).map(([id, c]) => ({ id, ...c })).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const avg = list.length ? (list.reduce((a, x) => a + (Number(x.stars) || 5), 0) / list.length).toFixed(1) : null;
    cb({ list, avg, total: list.length });
  });
  return () => off(cRef);
}

/* CINEMA - COMPARTILHADO */
const genCode = () => 'FLW' + Array.from({ length: 3 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

async function regPeer(code, name) {
  const pRef = ref(db, `coopRooms/${code}/peers/${PEER_ID}`);
  await set(pRef, { name: name || 'Amigo', uid: auth.currentUser?.uid || '', joinedAt: Date.now() });
  onDisconnect(pRef).remove();
}

async function createCoopRoom(item, state, authorName) {
  const u = await ensureUser();
  if (!u) throw new Error('Redirecionando para login...');
  leaveCoopRoom();
  const code = genCode(), disp = authorName || u.displayName || 'Anfitrião';
  await set(ref(db, `coopRooms/${code}`), {
    hostId: PEER_ID, hostUid: u.uid, item: cleanMeta(item), createdAt: Date.now(),
    sync: {
      seq: 1, action: 'init', season: state.season || 1, episode: state.episode || 1,
      catId: state.catId || null, srcName: state.srcName || null, url: state.url || null,
      by: disp, byPeer: PEER_ID, ts: Date.now()
    }
  });
  await regPeer(code, disp);
  activeRoom = code;
  return code;
}

async function joinCoopRoom(codeIn, authorName) {
  const u = await ensureUser(), code = String(codeIn || '').trim().toUpperCase();
  if (!u) throw new Error('Redirecionando para login...');
  if (!code) throw new Error('Digite o código da sala.');
  const s = await get(ref(db, `coopRooms/${code}`));
  if (!s.exists()) throw new Error('Sala não encontrada ou expirada.');
  leaveCoopRoom();
  await regPeer(code, authorName || u.displayName || 'Amigo');
  activeRoom = code;
  return { code, data: s.val() };
}

function subscribeCoopRoom(code, { onSync, onPeers, onChat }) {
  clearRoomListeners();
  if (!auth.currentUser) return;
  const sRef = ref(db, `coopRooms/${code}/sync`), pRef = ref(db, `coopRooms/${code}/peers`), cRef = ref(db, `coopRooms/${code}/chat`);
  onValue(sRef, (s) => { const v = s.val(); if (v && v.byPeer !== PEER_ID) onSync?.(v); });
  onValue(pRef, (s) => onPeers?.(Object.values(s.val() || {})));

  const drawChat = (s) => {
    const now = Date.now(), valid = [];
    Object.entries(s.val() || {}).forEach(([id, m]) => {
      if (!m || now - (m.ts || 0) >= CHAT_TTL) remove(ref(db, `coopRooms/${code}/chat/${id}`)).catch(() => {});
      else valid.push({ id, ...m, isMe: m.peerId === PEER_ID });
    });
    valid.sort((a, b) => (a.ts || 0) - (b.ts || 0));
    onChat?.(valid);
  };
  onValue(cRef, drawChat);
  chatTimer = setInterval(async () => { if (activeRoom && auth.currentUser) { const s = await get(cRef).catch(() => null); if (s?.exists()) drawChat(s); } }, 15000);
  roomListeners = [sRef, pRef, cRef];
}

async function sendCoopSync(code, payload) {
  if (code && auth.currentUser) await update(ref(db, `coopRooms/${code}/sync`), { ...payload, byPeer: PEER_ID, ts: Date.now() });
}

async function sendCoopChat(code, author, text) {
  const u = await ensureUser();
  if (u && code && text.trim()) await push(ref(db, `coopRooms/${code}/chat`), { author: author || u.displayName || 'Amigo', text: text.trim().slice(0, 240), peerId: PEER_ID, ts: Date.now() });
}

function clearRoomListeners() { roomListeners.forEach((r) => off(r)); roomListeners = []; clearInterval(chatTimer); }

function leaveCoopRoom() {
  stopVoiceCall();
  if (activeRoom && auth.currentUser) remove(ref(db, `coopRooms/${activeRoom}/peers/${PEER_ID}`)).catch(() => {});
  clearRoomListeners();
  activeRoom = null;
}

/* VOZ WEBRTC */
async function startVoiceCall(code, remoteAudioEl, onState) {
  const u = await ensureUser(); if (!u) return;
  if (!code) throw new Error('Entre em uma sala primeiro.');
  if (rtcPC) { stopVoiceCall(); onState?.('idle'); return; }
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microfone indisponível (requer HTTPS).');

  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  isMuted = false;
  rtcPC = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] });
  localStream.getTracks().forEach((t) => rtcPC.addTrack(t, localStream));
  rtcPC.ontrack = (ev) => { if (remoteAudioEl && ev.streams[0]) { remoteAudioEl.srcObject = ev.streams[0]; remoteAudioEl.play().catch(() => {}); } onState?.('connected'); };

  const base = `coopRooms/${code}/rtc`, oRef = ref(db, `${base}/offer`), aRef = ref(db, `${base}/answer`), oIce = ref(db, `${base}/offerIce`), aIce = ref(db, `${base}/answerIce`);
  const oSnap = await get(oRef);

  if (!oSnap.exists() || oSnap.val()?.by === PEER_ID) {
    await remove(ref(db, base)).catch(() => {});
    rtcPC.onicecandidate = (e) => { if (e.candidate) push(oIce, e.candidate.toJSON()); };
    const offSdp = await rtcPC.createOffer();
    await rtcPC.setLocalDescription(offSdp);
    await set(oRef, { sdp: offSdp.sdp, type: offSdp.type, by: PEER_ID, ts: Date.now() });
    onState?.('calling');
    onValue(aRef, async (s) => { const a = s.val(); if (a && !rtcPC.currentRemoteDescription) { await rtcPC.setRemoteDescription(new RTCSessionDescription({ type: a.type, sdp: a.sdp })); onState?.('connected'); } });
    onValue(aIce, (s) => Object.values(s.val() || {}).forEach((c) => rtcPC?.addIceCandidate(new RTCIceCandidate(c)).catch(() => {})));
    roomListeners.push(aRef, aIce);
  } else {
    const ov = oSnap.val();
    rtcPC.onicecandidate = (e) => { if (e.candidate) push(aIce, e.candidate.toJSON()); };
    await rtcPC.setRemoteDescription(new RTCSessionDescription({ type: ov.type, sdp: ov.sdp }));
    const ansSdp = await rtcPC.createAnswer();
    await rtcPC.setLocalDescription(ansSdp);
    await set(aRef, { sdp: ansSdp.sdp, type: ansSdp.type, by: PEER_ID, ts: Date.now() });
    onState?.('connected');
    onValue(oIce, (s) => Object.values(s.val() || {}).forEach((c) => rtcPC?.addIceCandidate(new RTCIceCandidate(c)).catch(() => {})));
    roomListeners.push(oIce);
  }
}

function toggleMuteVoice() {
  if (!localStream) return false;
  isMuted = !isMuted;
  localStream.getAudioTracks().forEach((t) => { t.enabled = !isMuted; });
  return isMuted;
}

function stopVoiceCall() {
  if (activeRoom && rtcPC && auth.currentUser) remove(ref(db, `coopRooms/${activeRoom}/rtc`)).catch(() => {});
  if (rtcPC) { rtcPC.close(); rtcPC = null; }
  if (localStream) { localStream.getTracks().forEach((t) => t.stop()); localStream = null; }
  isMuted = false;
}

window.FlowFB = {
  get user() { return currentUser; }, get activeRoom() { return activeRoom; }, get peerId() { return PEER_ID; },
  signInGoogle, signOutGoogle, loadUserCloud, saveUserCloud,
  toggleLike, subscribeLikes, getMostLiked,
  addComment, subscribeComments,
  createCoopRoom, joinCoopRoom, subscribeCoopRoom, sendCoopSync, sendCoopChat, leaveCoopRoom,
  startVoiceCall, toggleMuteVoice, stopVoiceCall
};

onAuthStateChanged(auth, (u) => { currentUser = u || null; window.onFlowAuthChanged?.(currentUser); });
window.onFlowFBReady?.();