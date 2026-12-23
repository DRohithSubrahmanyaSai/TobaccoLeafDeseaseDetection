import type { Metadata } from "next";
import { ContributePanel } from "@/components/contribute/ContributePanel";
import { PageHeader } from "@/components/ui/PageHeader";
import { PurposeNote } from "@/components/ui/PurposeNote";

export const metadata: Metadata = { title: "Contribute an image" };

export default function ContributePage() {
  return (
    <>
      <PageHeader
        title="Contribute a training image"
        description="Add a tobacco leaf photo to help grow the training set. Images are scanned, labelled, and added to your contribution."
      />
      <PurposeNote>
        <p>
          Choose a leaf photo, let it be scanned, pick the disease and add any notes, then add it to the training set. Each image you
          add is counted towards your contribution, shown on the dashboard.
        </p>
      </PurposeNote>
      <ContributePanel />
    </>
  );
}
