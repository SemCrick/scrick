/**
 * Scrick — Firebase Auth (Google Sign-In) & Firestore Enterprise Real-Time Sync Client
 * Loads firebase-applet-config.json and exposes window.ScrickCloud for index.html.
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

let app = null;
let auth = null;
let db = null;
let config = null;
let currentUser = null;
let initError = null;
let initialized = false;
const authListeners = new Set();
const createdRooms = new Set();

function buildFirestoreErrorInfo(error, operationType, path) {
  const u = auth ? auth.currentUser : null;
  return {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo: u && u.providerData
        ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
        : []
    }
  };
}

function handleFirestoreError(error, operationType, path) {
  const info = buildFirestoreErrorInfo(error, operationType, path);
  const msg = JSON.stringify(info);
  console.error('Firestore Error:', msg);
  return new Error(msg);
}

async function init() {
  if (initialized) return !!db;
  try {
    const res = await fetch('./firebase-applet-config.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('firebase-applet-config.json not found (' + res.status + ')');
    config = await res.json();
    if (!config || !config.apiKey || !config.projectId) {
      throw new Error('Invalid Firebase config');
    }
    app = initializeApp(config);
    auth = getAuth(app);
    db = config.firestoreDatabaseId
      ? getFirestore(app, config.firestoreDatabaseId)
      : getFirestore(app);

    onAuthStateChanged(auth, (user) => {
      currentUser = user || null;
      authListeners.forEach((cb) => {
        try { cb(currentUser); } catch (e) { console.error(e); }
      });
    });

    initialized = true;
    return true;
  } catch (err) {
    initError = err;
    console.warn('ScrickCloud init skipped:', err && err.message ? err.message : err);
    return false;
  }
}

async function signIn() {
  const ok = await init();
  if (!ok || !auth) throw new Error('Firebase তৈরি হয়নি');

  // Firebase Auth authorizes localhost, not numeric 127.0.0.1
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return null;
  }

  const provider = new GoogleAuthProvider();
  try {
    const cred = await signInWithPopup(auth, provider);
    currentUser = cred.user;
    return cred.user;
  } catch (err) {
    const code = err && err.code ? err.code : '';
    const wrapped = new Error(err && err.message ? err.message : String(err));
    wrapped.code = code;
    wrapped.standaloneUrl = standaloneUrl.toString();
    throw wrapped;
  }
}

async function signOut() {
  if (!auth) return;
  await fbSignOut(auth);
  currentUser = null;
  createdRooms.clear();
}

function onAuth(cb) {
  authListeners.add(cb);
  if (initialized) {
    try { cb(currentUser); } catch (e) {}
  }
  return () => authListeners.delete(cb);
}

function subscribeRoom(roomId, onData, onStatus, onError) {
  if (!db || !/^[0-9]{8}$/.test(roomId)) return () => {};
  const path = `rooms/${roomId}`;
  const ref = doc(db, 'rooms', roomId);
  const unsub = onSnapshot(
    ref,
    (snap) => {
      if (onStatus) onStatus(true);
      if (!snap.exists()) {
        if (onData) onData(null);
        return;
      }
      const d = snap.data();
      if (onData) {
        onData({
          d: d.payload || '',
          fx: d.fxLabel ? { l: d.fxLabel, i: d.fxId || '' } : null,
          from: d.senderId || '',
          ownerId: d.ownerId || ''
        });
      }
    },
    (err) => {
      if (onStatus) onStatus(false);
      const wrapped = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(wrapped);
    }
  );
  return unsub;
}

async function writeRoom(roomId, payloadStr, fxObj, senderId) {
  const ok = await init();
  if (!ok || !db) throw new Error('Firebase তৈরি হয়নি');
  if (!auth || !auth.currentUser) {
    const e = new Error('AUTH_REQUIRED');
    e.code = 'AUTH_REQUIRED';
    throw e;
  }
  if (!/^[0-9]{8}$/.test(roomId)) throw new Error('Invalid room ID');
  if (payloadStr.length > 245000) throw new Error('Payload too large');

  const path = `rooms/${roomId}`;
  const ref = doc(db, 'rooms', roomId);
  const uid = auth.currentUser.uid;
  const fxLabel = fxObj && fxObj.l ? String(fxObj.l).slice(0, 32) : '';
  const fxId = fxObj && fxObj.i ? String(fxObj.i).slice(0, 64) : '';
  const safeSender = String(senderId || 'web').slice(0, 32);

  try {
    if (createdRooms.has(roomId)) {
      await updateDoc(ref, {
        isPublic: true,
        payload: payloadStr,
        fxLabel,
        fxId,
        senderId: safeSender,
        updatedAt: serverTimestamp()
      });
      return true;
    }

    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        isPublic: true,
        payload: payloadStr,
        fxLabel,
        fxId,
        senderId: safeSender,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        isPublic: true,
        payload: payloadStr,
        fxLabel,
        fxId,
        senderId: safeSender,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    createdRooms.add(roomId);
    return true;
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function deleteRoom(roomId) {
  if (!db || !auth || !auth.currentUser || !/^[0-9]{8}$/.test(roomId)) return;
  const path = `rooms/${roomId}`;
  try {
    await deleteDoc(doc(db, 'rooms', roomId));
    createdRooms.delete(roomId);
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, path);
  }
}

window.ScrickCloud = {
  init,
  signIn,
  signOut,
  onAuth,
  subscribeRoom,
  writeRoom,
  deleteRoom,
  getUser: () => currentUser,
  isReady: () => initialized && !!db,
  getProjectId: () => (config ? config.projectId : ''),
  getDatabaseId: () => (config ? config.firestoreDatabaseId || '' : ''),
  getInitError: () => initError
};

// Auto-initialize on load and notify listeners
init().then((ok) => {
  window.dispatchEvent(new CustomEvent('scrick-cloud-ready', { detail: { ok } }));
});
