import { firebaseConfig } from './firebase-config.js';

let firebase;

export async function getFirebase() {
  if (firebase) return firebase;
  const [{ initializeApp, getApps }, firestore, authModule] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js'),
    import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js')
  ]);
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  firebase = { app, db: firestore.getFirestore(app), auth: authModule.getAuth(app), firestore, authModule };
  return firebase;
}

export async function loadRemoteCatalog() {
  const client = await getFirebase();
  const snapshot = await client.firestore.getDoc(client.firestore.doc(client.db, 'storefront', 'main'));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function saveRemoteCatalog(payload) {
  const client = await getFirebase();
  await client.firestore.setDoc(
    client.firestore.doc(client.db, 'storefront', 'main'),
    { ...payload, updatedAt: client.firestore.serverTimestamp() },
    { merge: false }
  );
}
