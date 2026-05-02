import { DropZone } from "@/components/common/DropZone";
import { Layout } from "@/components/layout/Layout";
import { useAppStore } from "@/store/useAppStore";
import { DocumentViewer } from "./DocumentViewer";

export function DocumentPage() {
  const { openFiles, activeFileId } = useAppStore();

  const activeFile = openFiles.find(
    (f) => f.id === activeFileId && f.category === "documents",
  );

  // fallback to most recent document if active is not a document
  const docFile =
    activeFile ?? openFiles.filter((f) => f.category === "documents").at(-1);

  return (
    <Layout>
      <div className="flex flex-col h-full" data-ocid="documents.page">
        {docFile ? (
          <DocumentViewer file={docFile} />
        ) : (
          <div
            className="flex-1 flex items-center justify-center p-8"
            data-ocid="documents.dropzone"
          >
            <DropZone category="documents" className="max-w-xl w-full" />
          </div>
        )}
      </div>
    </Layout>
  );
}
