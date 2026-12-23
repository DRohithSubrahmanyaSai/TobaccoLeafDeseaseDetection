import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";

// A user-contributed candidate training image, waiting for the team to review it offline.
// The image is stored as a small base64 JPEG thumbnail inline in the document (no Firebase Storage).
export type Submission = {
  id: string;
  label: string; // one of the 16 known disease classes
  features: string | null; // free-text notes the contributor added
  status: string; // "pending" until the offline review step changes it
  imageData: string; // data:image/jpeg;base64,... thumbnail
  createdAt: Date | null;
};

// Keep well under Firestore's 1 MB document limit; the rules reject anything over 900 KB.
const MAX_DATAURL_BYTES = 600_000;
const THUMB_MAX_SIDE = 384;

// Shrink an image to a small JPEG data URL suitable for inline storage. Browser-only (uses canvas).
export async function toThumbnailDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, THUMB_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser could not prepare the image.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const q of [0.8, 0.7, 0.6, 0.5, 0.4]) {
    const url = canvas.toDataURL("image/jpeg", q);
    if (url.length <= MAX_DATAURL_BYTES) return url;
  }
  throw new Error("The image could not be compressed small enough. Please try a smaller photo.");
}

export async function createSubmission(uid: string, label: string, features: string, imageData: string): Promise<void> {
  await addDoc(collection(getFirebaseDb(), "users", uid, "submissions"), {
    label,
    ...(features.trim() ? { features: features.trim() } : {}),
    imageData,
    status: "pending",
    createdAt: serverTimestamp(),
  });
}

export async function fetchSubmissions(uid: string, max = 50): Promise<Submission[]> {
  const q = query(collection(getFirebaseDb(), "users", uid, "submissions"), orderBy("createdAt", "desc"), limit(max));
  const snap = await getDocs(q);
  return snap.docs.flatMap((d) => {
    const data = d.data();
    if (typeof data.label !== "string" || typeof data.imageData !== "string") return [];
    const created = data.createdAt?.toDate?.();
    return [{
      id: d.id,
      label: data.label,
      features: typeof data.features === "string" ? data.features : null,
      status: typeof data.status === "string" ? data.status : "pending",
      imageData: data.imageData,
      createdAt: created instanceof Date ? created : null,
    }];
  });
}

export async function removeSubmission(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "submissions", id));
}
