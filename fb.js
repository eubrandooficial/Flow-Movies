/* =========================================================
   FLOW MOVIES & ANIME — fb.js
   Firebase Auth (Google) + Realtime Database + Co-op + Voz
========================================================= */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getDatabase,
  ref,
  set,
  get,
  push,
  update,
  remove,
  onValue,
  off,
  runTransaction,
  onDisconnect
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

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
const googleProvider = new GoogleAuthProvider();

const DEVICE_ID =
  localStorage.getItem('flow_device_id') ||
  (() => {
    const id = 'dev_' + Math.random().toString(36).slice(2, 11);
    localStorage.setItem('flow_device_id', id);
    return id;
  })();

const PEER_ID = 'peer_' + Math.random().toString(36).slice(2, 10);
const CHAT_TTL_MS = 10 * 60 * 1000; // 10 minutos

const rtdbKey = (s) => String(s || 'unknown').replace(/[.#$\[\]\/]/g, '_');
const getActorId = () => auth.currentUser?.uid || DEVICE_ID;

/* =========================================================
   GOOGLE AUTH & SINCRONIZAÇÃO NA NUVEM
========================================================= */
let currentUser = null;

async function signInGoogle() {
  const res = await signInWithPopup(auth, googleProvider);
  currentUser = res.user;
  return res.user;
}

async function signOutGoogle() {
  await signOut(auth);
  currentUser = null;
}

async function loadUserCloud() {
  if (!auth.currentUser) return null;
  const snap = await get(ref(db, `users/${auth.currentUser.uid}/flowData`));
  return snap.exists() ? snap.val() : null;
}

async function saveUserCloud(payload) {
  if (!auth.currentUser) return;
  try {
    await set(ref(db, `users/${auth.currentUser.uid}/flowData`), {
      ...payload,
      updatedAt: Date.now()
    });
  } catch (e) {
    console.warn('Erro ao salvar na nuvem:', e);
  }
}

/* =========================================================
   SISTEMA DE MAIS CURTIDOS
========================================================= */
async function toggleLike(item) {
  const key = rtdbKey(item.uid || item.imdbId || item.tmdbId || item.anilistId);
  const voter = getActorId();
  const userLikeRef = ref(db, `userLikes/${key}/${voter}`);
  const countRef = ref(db, `likes/${key}`);

  const snap = await get(userLikeRef);
  const already = snap.exists();

  if (already) {
    await remove(userLikeRef);
    await runTransaction(countRef, (cur) => {
      if (!cur) return { count: 0 };
      cur.count = Math.max(0, (cur.count || 1) - 1);
      return cur;
    });
    return false;
  } else {
    await set(userLikeRef, true);
    await runTransaction(countRef, (cur) => {
      const next = cur || {};
      next.count = (next.count || 0) + 1;
      next.meta = {
        uid: item.uid || key,
        imdbId: item.imdbId || null,
        tmdbId: item.tmdbId || null,
        anilistId: item.anilistId || null,
        malId: item.malId || null,
        type: item.type || 'movie',
        format: item.format || '',
        episodes: item.episodes || null,
        title: item.title || 'Sem Título',
        year: item.year || '',
        poster: item.poster || '',
        backdrop: item.backdrop || '',
        rating: item.rating || '',
        overview: item.overview || ''
      };
      return next;
    });
    return true;
  }
}

function subscribeLikes(itemUid, cb) {
  const key = rtdbKey(itemUid);
  const voter = getActorId();
  const lRef = ref(db, `likes/${key}`);
  const uRef = ref(db, `userLikes/${key}/${voter}`);

  let count = 0;
  let liked = false;
  const emit = () => cb({ count, liked });

  const unsub1 = onValue(lRef, (s) => {
    count = s.val()?.count || 0;
    emit();
  });
  const unsub2 = onValue(uRef, (s) => {
    liked = s.exists();
    emit();
  });

  return () => {
    off(lRef);
    off(uRef);
    if (typeof unsub1 === 'function') unsub1();
    if (typeof unsub2 === 'function') unsub2();
  };
}

async function getMostLiked(limit = 24) {
  const snap = await get(ref(db, 'likes'));
  if (!snap.exists()) return [];
  const val = snap.val();
  return Object.values(val)
    .filter((entry) => entry && entry.count > 0 && entry.meta)
    .sort((a, b) => (b.count || 0) - (a.count || 0))
    .slice(0, limit)
    .map((entry) => ({ ...entry.meta, likesCount: entry.count }));
}

/* =========================================================
   COMENTÁRIOS COM NOTA DE 1 A 5 ESTRELAS
========================================================= */
async function addComment(itemUid, { author, stars, text }) {
  const key = rtdbKey(itemUid);
  const listRef = ref(db, `comments/${key}`);
  await push(listRef, {
    author: author || 'Visitante',
    stars: Math.min(5, Math.max(1, Number(stars) || 5)),
    text: String(text || '').trim().slice(0, 300),
    uid: getActorId(),
    ts: Date.now()
  });
}

function subscribeComments(itemUid, cb) {
  const key = rtdbKey(itemUid);
  const cRef = ref(db, `comments/${key}`);
  onValue(cRef, (snap) => {
    const val = snap.val() || {};
    const list = Object.entries(val)
      .map(([id, c]) => ({ id, ...c }))
      .sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const avg = list.length
      ? (list.reduce((acc, x) => acc + (Number(x.stars) || 5), 0) / list.length).toFixed(1)
      : null;
    cb({ list, avg, total: list.length });
  });
  return () => off(cRef);
}

/* =========================================================
   MODO CINEMA CO-OP (SALA + SYNC + CHAT 10 MIN + VOZ WEBRTC)
========================================================= */
let activeRoom = null;
let roomListeners = [];
let chatCleanupTimer = null;
let rtcPC = null;
let localStream = null;
let isMuted = false;

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'FLW';
  for (let i = 0; i < 3; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function sanitizeMediaForRoom(item) {
  return {
    uid: item.uid,
    imdbId: item.imdbId || null,
    tmdbId: item.tmdbId || null,
    anilistId: item.anilistId || null,
    malId: item.malId || null,
    type: item.type || 'movie',
    format: item.format || '',
    episodes: item.episodes || null,
    title: item.title || 'Título',
    year: item.year || '',
    poster: item.poster || '',
    backdrop: item.backdrop || '',
    rating: item.rating || '',
    overview: item.overview || ''
  };
}

async function createCoopRoom(item, state, authorName) {
  leaveCoopRoom();
  const code = genRoomCode();
  const roomRef = ref(db, `coopRooms/${code}`);
  await set(roomRef, {
    hostId: PEER_ID,
    item: sanitizeMediaForRoom(item),
    sync: {
      seq: 1,
      action: 'init',
      season: state.season || 1,
      episode: state.episode || 1,
      catId: state.catId || null,
      srcName: state.srcName || null,
      by: authorName || 'Anfitrião',
      byPeer: PEER_ID,
      ts: Date.now()
    },
    createdAt: Date.now()
  });
  await registerPeerPresence(code, authorName);
  activeRoom = code;
  return code;
}

async function joinCoopRoom(codeInput, authorName) {
  const code = String(codeInput || '').trim().toUpperCase();
  if (!code) throw new Error('Digite o código da sala.');
  const snap = await get(ref(db, `coopRooms/${code}`));
  if (!snap.exists()) throw new Error('Sala não encontrada ou expirada.');
  leaveCoopRoom();
  await registerPeerPresence(code, authorName);
  activeRoom = code;
  return { code, data: snap.val() };
}

async function registerPeerPresence(code, authorName) {
  const pRef = ref(db, `coopRooms/${code}/peers/${PEER_ID}`);
  await set(pRef, { name: authorName || 'Amigo', joinedAt: Date.now() });
  onDisconnect(pRef).remove();
}

function subscribeCoopRoom(code, { onSync, onPeers, onChat }) {
  clearRoomListeners();
  const syncRef = ref(db, `coopRooms/${code}/sync`);
  const peersRef = ref(db, `coopRooms/${code}/peers`);
  const chatRef = ref(db, `coopRooms/${code}/chat`);

  onValue(syncRef, (snap) => {
    const val = snap.val();
    if (val && val.byPeer !== PEER_ID) onSync?.(val);
  });
  onValue(peersRef, (snap) => {
    const val = snap.val() || {};
    onPeers?.(Object.values(val));
  });

  const renderFilteredChat = (snap) => {
    const val = snap.val() || {};
    const now = Date.now();
    const valid = [];
    Object.entries(val).forEach(([msgId, m]) => {
      if (!m || now - (m.ts || 0) >= CHAT_TTL_MS) {
        remove(ref(db, `coopRooms/${code}/chat/${msgId}`)).catch(() => {});
      } else {
        valid.push({ id: msgId, ...m, isMe: m.peerId === PEER_ID });
      }
    });
    valid.sort((a, b) => (a.ts || 0) - (b.ts || 0));
    onChat?.(valid);
  };

  onValue(chatRef, renderFilteredChat);

  // Varredura automática a cada 15s para apagar mensagens que completaram 10 minutos
  chatCleanupTimer = setInterval(async () => {
    if (!activeRoom) return;
    try {
      const snap = await get(chatRef);
      if (snap.exists()) renderFilteredChat(snap);
    } catch (_) {}
  }, 15000);

  roomListeners = [syncRef, peersRef, chatRef];
}

async function sendCoopSync(code, payload) {
  if (!code) return;
  await update(ref(db, `coopRooms/${code}/sync`), {
    ...payload,
    byPeer: PEER_ID,
    ts: Date.now()
  });
}

async function sendCoopChat(code, author, text) {
  if (!code || !text.trim()) return;
  await push(ref(db, `coopRooms/${code}/chat`), {
    author: author || 'Amigo',
    text: text.trim().slice(0, 240),
    peerId: PEER_ID,
    ts: Date.now()
  });
}

function clearRoomListeners() {
  roomListeners.forEach((r) => off(r));
  roomListeners = [];
  clearInterval(chatCleanupTimer);
}

function leaveCoopRoom() {
  stopVoiceCall();
  if (activeRoom) {
    remove(ref(db, `coopRooms/${activeRoom}/peers/${PEER_ID}`)).catch(() => {});
  }
  clearRoomListeners();
  activeRoom = null;
}

/* =========================================================
   CALL DE VOZ WEBRTC VIA REALTIME DATABASE
========================================================= */
async function startVoiceCall(code, remoteAudioEl, onState) {
  if (!code) throw new Error('Entre em uma sala Co-op primeiro.');
  if (rtcPC) {
    stopVoiceCall();
    onState?.('idle');
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Navegador sem suporte a microfone (requer HTTPS).');
  }

  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  isMuted = false;

  rtcPC = new RTCPeerConnection({
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  });

  localStream.getTracks().forEach((tr) => rtcPC.addTrack(tr, localStream));

  rtcPC.ontrack = (ev) => {
    if (remoteAudioEl && ev.streams[0]) {
      remoteAudioEl.srcObject = ev.streams[0];
      remoteAudioEl.play().catch(() => {});
    }
    onState?.('connected');
  };

  const rtcBase = `coopRooms/${code}/rtc`;
  const offerRef = ref(db, `${rtcBase}/offer`);
  const answerRef = ref(db, `${rtcBase}/answer`);
  const offerIceRef = ref(db, `${rtcBase}/offerIce`);
  const answerIceRef = ref(db, `${rtcBase}/answerIce`);

  const offerSnap = await get(offerRef);

  if (!offerSnap.exists() || offerSnap.val()?.by === PEER_ID) {
    // Anfitrião da Call cria a Offer
    await remove(ref(db, rtcBase)).catch(() => {});
    rtcPC.onicecandidate = (e) => {
      if (e.candidate) push(offerIceRef, e.candidate.toJSON());
    };

    const offer = await rtcPC.createOffer();
    await rtcPC.setLocalDescription(offer);
    await set(offerRef, { sdp: offer.sdp, type: offer.type, by: PEER_ID, ts: Date.now() });
    onState?.('calling');

    onValue(answerRef, async (snap) => {
      const ans = snap.val();
      if (ans && !rtcPC.currentRemoteDescription) {
        await rtcPC.setRemoteDescription(new RTCSessionDescription({ type: ans.type, sdp: ans.sdp }));
        onState?.('connected');
      }
    });
    onValue(answerIceRef, (snap) => {
      const val = snap.val() || {};
      Object.values(val).forEach((cand) => {
        rtcPC?.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      });
    });
    roomListeners.push(answerRef, answerIceRef);
  } else {
    // Amigo responde com Answer
    const offVal = offerSnap.val();
    rtcPC.onicecandidate = (e) => {
      if (e.candidate) push(answerIceRef, e.candidate.toJSON());
    };
    await rtcPC.setRemoteDescription(new RTCSessionDescription({ type: offVal.type, sdp: offVal.sdp }));
    const answer = await rtcPC.createAnswer();
    await rtcPC.setLocalDescription(answer);
    await set(answerRef, { sdp: answer.sdp, type: answer.type, by: PEER_ID, ts: Date.now() });
    onState?.('connected');

    onValue(offerIceRef, (snap) => {
      const val = snap.val() || {};
      Object.values(val).forEach((cand) => {
        rtcPC?.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      });
    });
    roomListeners.push(offerIceRef);
  }
}

function toggleMuteVoice() {
  if (!localStream) return false;
  isMuted = !isMuted;
  localStream.getAudioTracks().forEach((t) => {
    t.enabled = !isMuted;
  });
  return isMuted;
}

function stopVoiceCall() {
  if (activeRoom && rtcPC) {
    remove(ref(db, `coopRooms/${activeRoom}/rtc`)).catch(() => {});
  }
  if (rtcPC) {
    rtcPC.close();
    rtcPC = null;
  }
  if (localStream) {
    localStream.getTracks().forEach((t) => t.stop());
    localStream = null;
  }
  isMuted = false;
}

/* =========================================================
   EXPÕE API GLOBAL & MONITORA AUTH
========================================================= */
window.FlowFB = {
  get user() { return currentUser; },
  get activeRoom() { return activeRoom; },
  get peerId() { return PEER_ID; },
  signInGoogle,
  signOutGoogle,
  loadUserCloud,
  saveUserCloud,
  toggleLike,
  subscribeLikes,
  getMostLiked,
  addComment,
  subscribeComments,
  createCoopRoom,
  joinCoopRoom,
  subscribeCoopRoom,
  sendCoopSync,
  sendCoopChat,
  leaveCoopRoom,
  startVoiceCall,
  toggleMuteVoice,
  stopVoiceCall
};

onAuthStateChanged(auth, (user) => {
  currentUser = user || null;
  window.onFlowAuthChanged?.(currentUser);
});

window.onFlowFBReady?.();