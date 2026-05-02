import { Toaster } from "@/components/ui/sonner";
import { HomePage } from "@/pages/HomePage";
import { useAppStore } from "@/store/useAppStore";
import {
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { ThemeProvider } from "next-themes";
import { Suspense, lazy, useEffect } from "react";

const ImagePage = lazy(() =>
  import("@/pages/images/ImagePage").then((m) => ({ default: m.ImagePage })),
);
const DocumentPage = lazy(() =>
  import("@/pages/documents/DocumentPage").then((m) => ({
    default: m.DocumentPage,
  })),
);
const DataPage = lazy(() =>
  import("@/pages/data/DataPage").then((m) => ({ default: m.DataPage })),
);
const AudioPage = lazy(() =>
  import("@/pages/audio/AudioPage").then((m) => ({ default: m.AudioPage })),
);
const VideoPage = lazy(() =>
  import("@/pages/video/VideoPage").then((m) => ({ default: m.VideoPage })),
);
const ArchivePage = lazy(() =>
  import("@/pages/archives/ArchivePage").then((m) => ({
    default: m.ArchivePage,
  })),
);
const CodePage = lazy(() =>
  import("@/pages/code/CodePage").then((m) => ({ default: m.CodePage })),
);
const BatchRenamePage = lazy(() =>
  import("@/pages/tools/BatchRenamePage").then((m) => ({
    default: m.BatchRenamePage,
  })),
);
const FileSizeAnalyzerPage = lazy(() =>
  import("@/pages/tools/FileSizeAnalyzerPage").then((m) => ({
    default: m.FileSizeAnalyzerPage,
  })),
);
const DuplicateDetectorPage = lazy(() =>
  import("@/pages/tools/DuplicateDetectorPage").then((m) => ({
    default: m.DuplicateDetectorPage,
  })),
);

const rootRoute = createRootRoute();

function LazyPage({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});
const imagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/images",
  component: () => (
    <LazyPage>
      <ImagePage />
    </LazyPage>
  ),
});
const documentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/documents",
  component: () => (
    <LazyPage>
      <DocumentPage />
    </LazyPage>
  ),
});
const dataRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/data",
  component: () => (
    <LazyPage>
      <DataPage />
    </LazyPage>
  ),
});
const audioRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/audio",
  component: () => (
    <LazyPage>
      <AudioPage />
    </LazyPage>
  ),
});
const videoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/video",
  component: () => (
    <LazyPage>
      <VideoPage />
    </LazyPage>
  ),
});
const archivesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/archives",
  component: () => (
    <LazyPage>
      <ArchivePage />
    </LazyPage>
  ),
});
const codeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/code",
  component: () => (
    <LazyPage>
      <CodePage />
    </LazyPage>
  ),
});
const batchRenameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/tools/batch-rename",
  component: () => (
    <LazyPage>
      <BatchRenamePage />
    </LazyPage>
  ),
});
const sizeAnalyzerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/tools/size-analyzer",
  component: () => (
    <LazyPage>
      <FileSizeAnalyzerPage />
    </LazyPage>
  ),
});
const duplicatesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/tools/duplicates",
  component: () => (
    <LazyPage>
      <DuplicateDetectorPage />
    </LazyPage>
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  imagesRoute,
  documentsRoute,
  dataRoute,
  audioRoute,
  videoRoute,
  archivesRoute,
  codeRoute,
  batchRenameRoute,
  sizeAnalyzerRoute,
  duplicatesRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

function ThemeSync() {
  const theme = useAppStore((s) => s.theme);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  return null;
}

export default function App() {
  const theme = useAppStore((s) => s.theme);

  return (
    <ThemeProvider attribute="class" defaultTheme={theme} enableSystem={false}>
      <ThemeSync />
      <RouterProvider router={router} />
      <Toaster position="bottom-right" richColors theme="dark" />
    </ThemeProvider>
  );
}
