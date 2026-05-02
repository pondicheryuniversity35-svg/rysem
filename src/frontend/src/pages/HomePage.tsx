import { DropZone } from "@/components/common/DropZone";
import { Layout } from "@/components/layout/Layout";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { FileCategory } from "@/types";
import { Link } from "@tanstack/react-router";
import {
  Archive,
  ArrowRight,
  Clock,
  Code2,
  Database,
  FileText,
  Image,
  Music,
  Video,
} from "lucide-react";
import { motion } from "motion/react";

const CATEGORIES: {
  key: FileCategory;
  path: string;
  icon: React.FC<{ className?: string }>;
  color: string;
}[] = [
  { key: "images", path: "/images", icon: Image, color: "text-violet-400" },
  {
    key: "documents",
    path: "/documents",
    icon: FileText,
    color: "text-blue-400",
  },
  { key: "data", path: "/data", icon: Database, color: "text-emerald-400" },
  { key: "audio", path: "/audio", icon: Music, color: "text-pink-400" },
  { key: "video", path: "/video", icon: Video, color: "text-orange-400" },
  {
    key: "archives",
    path: "/archives",
    icon: Archive,
    color: "text-yellow-400",
  },
  { key: "code", path: "/code", icon: Code2, color: "text-cyan-400" },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export function HomePage() {
  const { t } = useTranslation();
  const { recentFiles, addFile } = useAppStore();

  return (
    <Layout>
      <div className="min-h-full p-6 space-y-8" data-ocid="home.page">
        {/* Hero */}
        <motion.section
          className="relative overflow-hidden rounded-2xl border border-border/40 bg-gradient-to-br from-card/80 to-primary/10 p-8 lg:p-12"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          data-ocid="home.hero.section"
        >
          <div className="relative z-10 max-w-2xl space-y-4">
            <h1 className="font-display text-4xl lg:text-5xl font-bold text-foreground leading-tight">
              {t("home.headline")}
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              {t("home.subheadline")}
            </p>
            <DropZone className="mt-6 min-h-[180px]" />
          </div>
          {/* Decorative orb */}
          <div className="absolute right-0 top-0 w-72 h-72 bg-primary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        </motion.section>

        {/* Category Grid */}
        <section data-ocid="home.categories.section">
          <h2 className="font-display text-lg font-semibold text-foreground mb-4">
            {t("home.fileTools")}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
            {CATEGORIES.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <motion.div
                  key={cat.key}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06, duration: 0.35 }}
                  data-ocid={`home.category.${cat.key}.card`}
                >
                  <Link
                    to={cat.path}
                    className="group flex flex-col items-center gap-3 p-4 rounded-xl border border-border/40 bg-card/40 backdrop-blur-sm hover:border-primary/40 hover:bg-primary/8 transition-smooth text-center"
                    data-ocid={`home.category.${cat.key}.link`}
                  >
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl glass flex items-center justify-center shadow-glass group-hover:shadow-glass-elevated transition-smooth",
                      )}
                    >
                      <Icon className={cn("w-5 h-5", cat.color)} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {t(`home.categories.${cat.key}`)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 hidden lg:block">
                        {t(`home.categoryDesc.${cat.key}`)}
                      </p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/50 group-hover:text-primary transition-colors" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Recent Files */}
        <section data-ocid="home.recent.section">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <h2 className="font-display text-lg font-semibold text-foreground">
                {t("home.recentFiles")}
              </h2>
            </div>
          </div>
          {recentFiles.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center py-12 rounded-xl border border-dashed border-border/40 text-center"
              data-ocid="home.recent.empty_state"
            >
              <Clock className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">
                {t("home.noRecentFiles")}
              </p>
            </div>
          ) : (
            <div
              className="rounded-xl border border-border/40 bg-card/30 overflow-hidden"
              data-ocid="home.recent.list"
            >
              {recentFiles.slice(0, 8).map((file, idx) => {
                const catData = CATEGORIES.find((c) => c.key === file.category);
                const Icon = catData?.icon ?? FileText;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => addFile(file)}
                    className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-white/5 transition-smooth border-b border-border/20 last:border-b-0 text-left group"
                    data-ocid={`home.recent.item.${idx + 1}`}
                  >
                    <div
                      className={cn(
                        "w-8 h-8 rounded-lg glass flex items-center justify-center flex-shrink-0",
                      )}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4",
                          catData?.color ?? "text-muted-foreground",
                        )}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted-foreground uppercase">
                        {file.format} · {formatBytes(file.size)}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary opacity-0 group-hover:opacity-100 transition-smooth flex-shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
