import { collection, deleteDoc, doc, getDocs, limit, orderBy, query, updateDoc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { deleteImage } from "@/lib/imageStore";

// `correct` is the user's own verdict on a past diagnosis: true (right), false (wrong),
// or null (not judged yet). It is the only field the owner may change after a prediction is saved.
export type SavedPrediction = {
  id: string;
  label: string;
  confidence: number;
  correct: boolean | null;
  createdAt: Date | null;
};

// The signed-in user's saved diagnoses (label + confidence + verdict, never the image), newest first.
export async function fetchPredictions(uid: string, max = 50): Promise<SavedPrediction[]> {
  const q = query(collection(getFirebaseDb(), "users", uid, "predictions"), orderBy("createdAt", "desc"), limit(max));
  const snap = await getDocs(q);
  return snap.docs.flatMap((d) => {
    const data = d.data();
    if (typeof data.label !== "string" || typeof data.confidence !== "number") return [];
    const created = data.createdAt?.toDate?.();
    return [{
      id: d.id,
      label: data.label,
      confidence: data.confidence,
      correct: typeof data.correct === "boolean" ? data.correct : null,
      createdAt: created instanceof Date ? created : null,
    }];
  });
}

// Mark a past diagnosis right or wrong. Only this one field may change (see Firestore rules).
export async function markPrediction(uid: string, id: string, correct: boolean): Promise<void> {
  await updateDoc(doc(getFirebaseDb(), "users", uid, "predictions", id), { correct });
}

// Delete a past diagnosis and its locally stored image.
export async function removePrediction(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(getFirebaseDb(), "users", uid, "predictions", id));
  await deleteImage(id);
}
