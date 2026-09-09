import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, deleteDoc, collection, getDocs }
  from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { firebaseConfig, ADMIN_UID } from "./config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const SITE = doc(db, "site", "main");

// dataURL déjà envoyées, pour ne pas les téléverser deux fois
const sent = new Map();   // dataURL -> id
const cache = new Map();  // id -> dataURL

const isImg = v => typeof v === "string" && v.startsWith("data:image");
const isRef = v => typeof v === "string" && v.startsWith("media:");
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// remplace les images par des références avant l'envoi
function pack(node, jobs) {
  if (Array.isArray(node)) return node.map(v => pack(v, jobs));
  if (node && typeof node === "object") {
    const o = {};
    for (const k in node) o[k] = pack(node[k], jobs);
    return o;
  }
  if (isImg(node)) {
    let id = sent.get(node);
    if (!id) { id = newId(); sent.set(node, id); cache.set(id, node); jobs.push([id, node]); }
    return "media:" + id;
  }
  return node;
}

// remet les images en place après la lecture
function unpack(node) {
  if (Array.isArray(node)) return node.map(unpack);
  if (node && typeof node === "object") {
    const o = {};
    for (const k in node) o[k] = unpack(node[k]);
    return o;
  }
  if (isRef(node)) {
    const d = cache.get(node.slice(6));
    if (d) { sent.set(d, node.slice(6)); return d; }
    return "";
  }
  return node;
}

function used(node, set) {
  if (Array.isArray(node)) return node.forEach(v => used(v, set));
  if (node && typeof node === "object") return Object.values(node).forEach(v => used(v, set));
  if (isRef(node)) set.add(node.slice(6));
}

let timer = null, pending = null, busy = false;

export const Store = {
  admin: false,

  async signIn(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    this.admin = cred.user.uid === ADMIN_UID;
    return this.admin ? "admin" : "invite";
  },

  async signOut() { await signOut(auth); location.reload(); },

  // lit le document du site puis toutes les images
  async load(fallback) {
    const media = await getDocs(collection(db, "media"));
    media.forEach(d => cache.set(d.id, d.data().d));
    const snap = await getDoc(SITE);
    if (!snap.exists()) return structuredClone(fallback);
    try { return unpack(JSON.parse(snap.data().json)); }
    catch (e) { console.error(e); return structuredClone(fallback); }
  },

  // enregistrement différé, pour ne pas écrire à chaque frappe
  save(state) {
    if (!this.admin) return;
    pending = state;
    clearTimeout(timer);
    timer = setTimeout(() => this.flush(), 900);
  },

  async flush() {
    if (!pending || !this.admin || busy) return;
    busy = true;
    const state = pending; pending = null;
    try {
      const jobs = [];
      const packed = pack(state, jobs);
      for (const [id, data] of jobs) await setDoc(doc(db, "media", id), { d: data });
      await setDoc(SITE, { json: JSON.stringify(packed), at: Date.now() });

      // ménage des images devenues inutiles
      const keep = new Set(); used(packed, keep);
      for (const id of [...cache.keys()]) {
        if (!keep.has(id)) {
          await deleteDoc(doc(db, "media", id)).catch(() => {});
          const url = cache.get(id); cache.delete(id); sent.delete(url);
        }
      }
      window.dispatchEvent(new CustomEvent("store:saved"));
    } catch (e) {
      console.error(e);
      window.dispatchEvent(new CustomEvent("store:error", { detail: e.message }));
    } finally { busy = false; if (pending) this.flush(); }
  }
};

// dernière tentative d'envoi si la page se ferme
addEventListener("beforeunload", () => { if (pending) Store.flush(); });
