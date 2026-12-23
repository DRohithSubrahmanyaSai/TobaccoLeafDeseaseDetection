import type { Metadata } from "next";
import { HistoryContent } from "@/components/history/HistoryContent";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "My diagnoses" };

export default function HistoryPage() {
  return (
    <>
      <PageHeader
        title="My diagnoses"
        description="Every leaf you have diagnosed, with the photo you used, the model's confidence, and your own record of whether it was right."
      />
      <HistoryContent />
    </>
  );
}
