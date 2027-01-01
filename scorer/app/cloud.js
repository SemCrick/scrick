// ধাপ C — Firebase Auth + Firestore room sync (Boss-এর নিজের Firebase প্রজেক্ট,
// SemCrick/scrick repo-র firebase-applet-config.json অনুযায়ী)।
// বিদ্যমান firestore.rules স্কিমা মেনে চলা হয়: rooms/{8-সংখ্যার code},
// payload = JSON string, owner ছাড়া লেখা বন্ধ, isPublic হলে exact code দিয়ে পড়া যায়।
// apiKey: Firebase web apiKey পাবলিক আইডেন্টিফায়ার (গোপন নয়), কিন্তু এই
// পরিবেশে repo থেকে পড়ার সময় তা redacted এসেছে — তাই Account পেজে একবার
// বসালে localStorage-এ থাকে; Boss apiKey দিলে এখানে hardcode করা যাবে।
const FB_CONFIG = {
  apiKey: "AIzaSyB0bRNnAHkDkK6Zm88SOSOq61J8OLovzyQ",
  authDomain: "nodal-balancer-hdrm3.firebaseapp.com",
  projectId: "nodal-balancer-hdrm3",
  storageBucket: "nodal-balancer-hdrm3.firebasestorage.app",
  messagingSenderId: "328140831834",
  appId: "1:328140831834:web:5837e75d82766eaabaec63",
  firestoreDatabaseId: "scrick-db",
};
const SDK = "https://www.gstatic.com/firebasejs/11.6.1";
const APIKEY_KEY = "sk-fb-apikey";
const QUEUE_KEY = "sk-sync-queue";
const DEVICE_KEY = "sk-device-id";

export const getApiKey = () =>
  FB_CONFIG.apiKey || localStorage.getItem(APIKEY_KEY) || "";
export const setApiKey = (k) => {
  if (k.trim()) localStorage.setItem(APIKEY_KEY, k.trim());
  else localStorage.removeItem(APIKEY_KEY);
};
export const cloudConfigured = () => !!getApiKey();
export const deviceId = () => {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = "d" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
};

let fb = null; // {auth, db, authMod, fsMod}
let initPromise = null;
let currentUser = null;
const authListeners = new Set();
const statusListeners = new Set();
let syncStatus = { state: "off", pending: 0 }; // off|online|offline|error

function setStatus(state) {
  const pending = readQueue().length;
  syncStatus = { state, pending };
  statusListeners.forEach((cb) => { try { cb(syncStatus); } catch {} });
}
export const onSyncStatus = (cb) => { statusListeners.add(cb); cb(syncStatus); return () => statusListeners.delete(cb); };
export const getSyncStatus = () => syncStatus;

export async function initCloud() {
  if (fb) return fb;
  if (!cloudConfigured()) return null;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-auth.js`),
      import(`${SDK}/firebase-firestore.js`),
    ]);
    const app = appMod.initializeApp({ ...FB_CONFIG, apiKey: getApiKey() });
    const auth = authMod.getAuth(app);
    const db = fsMod.getFirestore(app, FB_CONFIG.firestoreDatabaseId);
    fb = { auth, db, authMod, fsMod };
    authMod.onAuthStateChanged(auth, (u) => {
      currentUser = u || null;
      authListeners.forEach((cb) => { try { cb(currentUser); } catch {} });
      if (currentUser) flushQueue();
    });
    window.addEventListener("online", () => flushQueue());
    window.addEventListener("offline", () => setStatus("offline"));
    return fb;
  })().catch((e) => { initPromise = null; throw e; });
  return initPromise;
}

export const getUser = () => currentUser;
export function onAuth(cb) {
  authListeners.add(cb);
  try { cb(currentUser); } catch {}
  initCloud().catch(() => {});
  return () => authListeners.delete(cb);
}

export async function signInGoogle() {
  const c = await initCloud();
  if (!c) throw new Error("NO_APIKEY");
  const provider = new c.authMod.GoogleAuthProvider();
  const cred = await c.authMod.signInWithPopup(c.auth, provider);
  return cred.user;
}
export async function signInEmail(email, password, create = false) {
  const c = await initCloud();
  if (!c) throw new Error("NO_APIKEY");
  const fn = create ? c.authMod.createUserWithEmailAndPassword
                    : c.authMod.signInWithEmailAndPassword;
  const cred = await fn(c.auth, email, password);
  return cred.user;
}
export async function signOutCloud() {
  if (!fb) return;
  await fb.authMod.signOut(fb.auth);
  currentUser = null;
}

// ---- room sync (বিদ্যমান rules স্কিমা) ----
const createdRooms = new Set();
function readQueue() {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY)) || []; } catch { return []; }
}
function writeQueue(q) { localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-20))); }

async function writeRoomNow(roomId, payloadStr, isPublic) {
  const c = await initCloud();
  if (!c || !c.auth.currentUser) throw new Error("AUTH_REQUIRED");
  const { doc, getDoc, setDoc, updateDoc, serverTimestamp } = c.fsMod;
  const ref = doc(c.db, "rooms", roomId);
  const base = {
    isPublic: !!isPublic, payload: payloadStr, fxLabel: "", fxId: "",
    senderId: deviceId().slice(0, 32), updatedAt: serverTimestamp(),
  };
  if (createdRooms.has(roomId)) { await updateDoc(ref, base); return; }
  const existing = await getDoc(ref);
  if (existing.exists()) await updateDoc(ref, base);
  else await setDoc(ref, { ownerId: c.auth.currentUser.uid, createdAt: serverTimestamp(), ...base });
  createdRooms.add(roomId);
}

// স্কোরার ফোন থেকে পাঠানো: ব্যর্থ হলে অফলাইন কিউতে জমে, নেট ফিরলে যায়।
export async function publishRoom(roomId, payloadObj, isPublic = true) {
  const payloadStr = JSON.stringify(payloadObj);
  if (payloadStr.length > 245000) throw new Error("PAYLOAD_TOO_LARGE");
  try {
    await writeRoomNow(roomId, payloadStr, isPublic);
    writeQueue(readQueue().filter((q) => q.roomId !== roomId));
    setStatus("online");
    return true;
  } catch (e) {
    const q = readQueue().filter((x) => x.roomId !== roomId);
    q.push({ roomId, payloadStr, isPublic, at: Date.now() });
    writeQueue(q);
    setStatus(navigator.onLine ? "error" : "offline");
    throw e;
  }
}
export async function flushQueue() {
  const q = readQueue();
  if (!q.length || !currentUser) { setStatus(currentUser ? "online" : "off"); return; }
  const rest = [];
  for (const item of q) {
    try { await writeRoomNow(item.roomId, item.payloadStr, item.isPublic); }
    catch { rest.push(item); }
  }
  writeQueue(rest);
  setStatus(rest.length ? (navigator.onLine ? "error" : "offline") : "online");
}

// ক্যামেরা/দর্শক: শুধু পড়া (rules: isPublic হলে exact code-এ get)।
export async function subscribeRoom(roomId, onData, onError) {
  const c = await initCloud();
  if (!c) throw new Error("NO_APIKEY");
  const { doc, onSnapshot } = c.fsMod;
  return onSnapshot(doc(c.db, "rooms", roomId), (snap) => {
    if (!snap.exists()) { onData(null); return; }
    const d = snap.data();
    let payload = null;
    try { payload = JSON.parse(d.payload || "null"); } catch {}
    onData({ payload, ownerId: d.ownerId || "", isPublic: !!d.isPublic });
  }, (e) => { if (onError) onError(e); });
}

// পাবলিক Feed তালিকা: বর্তমান rules-এ list শুধু owner-এর জন্য, তাই এটা
// ব্যর্থ হতে পারে — প্রস্তাবিত rules (firestore.rules.proposed) চালু হলে চলবে।
export async function listPublicRooms(max = 20) {
  const c = await initCloud();
  if (!c) throw new Error("NO_APIKEY");
  const { collection, query, where, limit, getDocs } = c.fsMod;
  const snap = await getDocs(query(
    collection(c.db, "rooms"), where("isPublic", "==", true), limit(max)));
  return snap.docs.map((d) => {
    let payload = null;
    try { payload = JSON.parse(d.data().payload || "null"); } catch {}
    return { roomId: d.id, payload };
  }).filter((r) => r.payload?.kind === "scrick-scorer");
}
