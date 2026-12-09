import "@fontsource-variable/sometype-mono";
import { useGetLocale, useTranslate } from "@refinedev/core";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  File,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  List,
  Maximize2,
  Play,
  PlayCircle,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { useParams } from "react-router";
import { humanize } from "@/components/app/controls";
import { PageLoader } from "@/components/app/page";
import { RichHtml } from "@/components/app/rich-html";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { ApiDocument } from "@/client/types.gen";
import { documentUrl } from "@/lib/api";
import { ep } from "@/lib/endpoints";
import { useApi } from "@/lib/http";
import { cn } from "@/lib/utils";
import { youtubeEmbedUrl, youtubeVideoId } from "@/lib/youtube";
import { FRAME } from "./layout";

const externalLink = (link: string) => (/^https?:\/\//.test(link) ? link : `http://${link}`);

/** Article body: black headings in a medium weight, relaxed lines, underlined links (the Blueberry Labs article look). */
const BODY = cn(
  "text-base/[1.75] text-black/80 md:text-lg/[1.75] [&>*+*]:mt-[1.1em]",
  "[&_h1]:mt-[2.2em] [&_h1]:text-[1.75em] [&_h1]:leading-tight [&_h1]:font-medium [&_h1]:text-black",
  "[&_h2]:mt-[2.2em] [&_h2]:text-[1.75em] [&_h2]:leading-tight [&_h2]:font-medium [&_h2]:text-black",
  "[&_h3]:mt-[1.8em] [&_h3]:text-[1.3em] [&_h3]:leading-snug [&_h3]:font-medium [&_h3]:text-black",
  "[&_h4]:mt-[1.6em] [&_h4]:font-medium [&_h4]:text-black",
  "[&_:is(h1,h2,h3,h4)+*]:mt-[0.6em] [&_:is(h1,h2,h3,h4):first-child]:mt-0",
  "[&_ul]:list-disc [&_ul]:pl-[1.4em] [&_ol]:list-decimal [&_ol]:pl-[1.4em] [&_li+li]:mt-[0.4em] [&_li::marker]:text-black/40",
  "[&_a]:border-b [&_a]:border-black/30 [&_a]:text-black [&_a]:transition-colors hover:[&_a]:border-black",
  "[&_strong]:font-semibold [&_strong]:text-black",
  "[&_blockquote]:border-l-[3px] [&_blockquote]:border-[#b9d175] [&_blockquote]:pl-[1em] [&_blockquote]:italic",
  "[&_hr]:my-[2.5em] [&_hr]:border-black/20 [&_img]:rounded-xl"
);

/** Quiet round button, as in the Blueberry Labs lists: outlined, filled black on hover. */
const ACTION =
  "inline-flex h-9 items-center gap-2 rounded-full border border-black/20 px-4 text-sm font-medium text-black transition-colors hover:border-black hover:bg-black hover:text-white focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:outline-none";

/** On phones a row's actions shrink to round icon buttons. */
const ICON_ON_PHONE = "max-sm:w-9 max-sm:justify-center max-sm:px-0";

/** `1536000` → "1.5 MB". */
function fileSize(bytes?: number) {
  if (!bytes) return undefined;
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toLocaleString(undefined, { maximumFractionDigits: i ? 1 : 0 })} ${units[i]}`;
}

/** "cupping-protocol.pdf" → "PDF". */
const fileType = (doc: ApiDocument) =>
  (doc.name?.includes(".") ? doc.name.split(".").pop() : doc.contentType?.split("/").pop())?.toUpperCase() ?? "";

/** "PDF · 46.1 KB" */
const fileMeta = (doc: ApiDocument) => [fileType(doc), fileSize(doc.size)].filter(Boolean).join(" · ");

const fileIcon = (doc: ApiDocument) =>
  /sheet|excel|csv/.test(doc.contentType ?? "")
    ? FileSpreadsheet
    : doc.contentType === "application/pdf" || doc.contentType?.startsWith("text/")
      ? FileText
      : File;

/** Reading time at 200 words a minute, from the article's text. */
function minutesToRead(html?: string) {
  const words = (html ?? "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

type View = "grid" | "list";

/** A list/grid choice kept per section across visits. */
function useView(key: string): [View, (v: View) => void] {
  const storageKey = `inatraceBlogView.${key}`;
  const [view, setView] = useState<View>(() => (localStorage.getItem(storageKey) === "list" ? "list" : "grid"));
  return [
    view,
    (v) => {
      localStorage.setItem(storageKey, v);
      setView(v);
    },
  ];
}

/** Two-way switch between grid and list: icons, with their names for screen readers and on hover. */
function ViewSwitch({ view, onChange, label }: { view: View; onChange: (v: View) => void; label: string }) {
  const translate = useTranslate();
  const options = [
    { value: "grid" as const, Icon: LayoutGrid, name: translate("public.buttons.gridView") },
    { value: "list" as const, Icon: List, name: translate("public.buttons.listView") },
  ];
  return (
    <div role="group" aria-label={label} className="flex rounded-full border border-black/15 p-0.5">
      {options.map(({ value, Icon, name }) => (
        <button
          key={value}
          type="button"
          aria-pressed={view === value}
          title={name}
          onClick={() => onChange(value)}
          className={cn(
            "flex size-8 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-black focus-visible:outline-none",
            view === value ? "bg-black text-white" : "text-black/50 hover:text-black"
          )}
        >
          <Icon className="size-4" aria-hidden />
          <span className="sr-only">{name}</span>
        </button>
      ))}
    </div>
  );
}

/** A section under the article: title and count over a hairline, with the view switch on the right. */
function Block({
  title,
  count,
  view,
  onView,
  children,
}: {
  title: string;
  count: number;
  view: View;
  onView: (v: View) => void;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-4 border-b border-black/20 pb-3">
        <h2 className="flex items-baseline gap-3 text-2xl font-normal tracking-tight text-black md:text-3xl">
          {title}
          <span className="font-mono text-sm text-black/40">{String(count).padStart(2, "0")}</span>
        </h2>
        <ViewSwitch view={view} onChange={onView} label={title} />
      </div>
      {children}
    </section>
  );
}

/**
 * The article's YouTube video, 16:9. Nothing is loaded from YouTube until the reader presses play; then the player
 * comes from youtube-nocookie.com.
 */
function Video({ id, title }: { id: string; title: string }) {
  const translate = useTranslate();
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative aspect-video w-full max-w-5xl overflow-hidden rounded-2xl bg-[#2A2A2A]">
      {playing ? (
        <iframe
          src={youtubeEmbedUrl(id)}
          title={title}
          className="absolute inset-0 size-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 flex flex-col justify-between p-5 text-left text-white focus-visible:ring-4 focus-visible:ring-primary/60 focus-visible:outline-none focus-visible:ring-inset md:p-8"
        >
          <span
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle at 75% 30%, #b9d175 0, transparent 45%), radial-gradient(circle at 15% 90%, #f5fbda 0, transparent 40%)",
            }}
            aria-hidden
          />
          <span className="relative font-mono text-xs tracking-[0.16em] text-white/70 uppercase">YouTube</span>
          <span className="relative flex items-end justify-between gap-6">
            <span className="max-w-2xl text-xl/snug text-balance md:text-3xl/snug">{title}</span>
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white text-black transition-transform duration-300 group-hover:scale-110 md:size-20">
              <Play className="ml-1 size-6 fill-current md:size-8" aria-hidden />
              <span className="sr-only">{translate("public.buttons.playVideo")}</span>
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

/** A row in a list view: a square preview, the name over its type and size, then the actions. */
function Row({ preview, doc, children }: { preview: ReactNode; doc: ApiDocument; children: ReactNode }) {
  return (
    <li className="flex items-center gap-4 border-b border-black/10 py-3 first:pt-0">
      {preview}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-black">{doc.name}</span>
        <span className="font-mono text-xs text-black/50">{fileMeta(doc)}</span>
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </li>
  );
}

function DownloadLink({ doc, compact = false }: { doc: ApiDocument; compact?: boolean }) {
  const translate = useTranslate();
  return (
    <a href={documentUrl(doc.storageKey, true)} download={doc.name} className={cn(ACTION, compact && ICON_ON_PHONE)}>
      <Download className="size-4" aria-hidden />
      <span className={cn(compact && "max-sm:sr-only")}>{translate("public.buttons.download")}</span>
    </a>
  );
}

/** Image attachments, as thumbnails or as rows; one opens full size in a dialog. */
function Photos({ images, view }: { images: ApiDocument[]; view: View }) {
  const translate = useTranslate();
  const [open, setOpen] = useState<ApiDocument>();
  return (
    <>
      {view === "grid" ? (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
          {images.map((d) => (
            <li key={d.storageKey}>
              <button type="button" onClick={() => setOpen(d)} className="group flex w-full flex-col gap-2 text-left focus-visible:outline-none">
                <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-neutral-100 ring-1 ring-black/10 group-focus-visible:ring-2 group-focus-visible:ring-black">
                  <img
                    src={documentUrl(d.storageKey, true)}
                    alt={d.name}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-full bg-white/90 text-black opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Maximize2 className="size-3.5" aria-hidden />
                  </span>
                </span>
                <span className="truncate text-sm text-black/70">{d.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col">
          {images.map((d) => (
            <Row
              key={d.storageKey}
              doc={d}
              preview={
                <button
                  type="button"
                  onClick={() => setOpen(d)}
                  className="size-16 shrink-0 overflow-hidden rounded-lg bg-neutral-100 ring-1 ring-black/10 focus-visible:ring-2 focus-visible:ring-black focus-visible:outline-none"
                >
                  <img src={documentUrl(d.storageKey, true)} alt={d.name} loading="lazy" className="size-full object-cover" />
                </button>
              }
            >
              <button type="button" onClick={() => setOpen(d)} className={cn(ACTION, ICON_ON_PHONE)}>
                <Maximize2 className="size-4" aria-hidden />
                <span className="max-sm:sr-only">{translate("public.buttons.view")}</span>
              </button>
              <DownloadLink doc={d} compact />
            </Row>
          ))}
        </ul>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(undefined)}>
        <DialogContent className="gap-3 bg-white p-3 sm:max-w-5xl">
          <DialogTitle className="truncate pr-10 pl-1 text-sm font-normal text-black/70">{open?.name}</DialogTitle>
          {open && (
            <>
              <img
                src={documentUrl(open.storageKey, true)}
                alt={open.name}
                className="max-h-[75svh] w-full rounded-lg bg-neutral-100 object-contain"
              />
              <div className="justify-self-end">
                <DownloadLink doc={open} />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Other attachments (PDFs, …), as cards or as rows: icon, name, type and size, with open and download. */
function Documents({ files, view }: { files: ApiDocument[]; view: View }) {
  const translate = useTranslate();
  const open = (d: ApiDocument, compact: boolean) => (
    <a href={documentUrl(d.storageKey, true)} target="_blank" rel="noreferrer" className={cn(ACTION, compact && ICON_ON_PHONE)}>
      <ArrowUpRight className="size-4" aria-hidden />
      <span className={cn(compact && "max-sm:sr-only")}>{translate("public.buttons.open")}</span>
    </a>
  );

  if (view === "list")
    return (
      <ul className="flex flex-col">
        {files.map((d) => {
          const Icon = fileIcon(d);
          return (
            <Row
              key={d.storageKey}
              doc={d}
              preview={
                <span className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-black/60">
                  <Icon className="size-6" strokeWidth={1.5} aria-hidden />
                </span>
              }
            >
              {open(d, true)}
              <DownloadLink doc={d} compact />
            </Row>
          );
        })}
      </ul>
    );

  return (
    <ul className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
      {files.map((d) => {
        const Icon = fileIcon(d);
        return (
          <li key={d.storageKey} className="flex flex-col gap-8 rounded-2xl border border-black/10 p-5 transition-colors hover:border-black/30">
            <Icon className="size-8 text-black/50" strokeWidth={1.25} aria-hidden />
            <div className="flex flex-col gap-1">
              <p className="line-clamp-2 text-lg/snug break-words text-black">{d.name}</p>
              <p className="font-mono text-xs text-black/50">{fileMeta(d)}</p>
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              {open(d, false)}
              <DownloadLink doc={d} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A YouTube link that isn't a single video (a channel, a playlist): a row with a round arrow. */
function VideoLink({ href }: { href: string }) {
  const translate = useTranslate();
  return (
    <a
      href={externalLink(href)}
      target="_blank"
      rel="noreferrer"
      className="group relative flex items-center gap-4 border-y border-black/20 py-5 pr-14"
    >
      <PlayCircle className="size-6 shrink-0 text-black/50" aria-hidden />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-lg text-black transition-transform duration-300 group-hover:translate-x-2 md:text-2xl">
          {translate("public.buttons.watchOnYoutube")}
        </span>
        <span className="truncate text-sm text-black/60">{href.replace(/^https?:\/\/(www\.)?/, "")}</span>
      </span>
      <span className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/90 text-white transition-all duration-300 group-hover:scale-110 group-hover:bg-black">
        <ArrowRight className="size-4 -rotate-45 transition-transform duration-300 group-hover:rotate-0" aria-hidden />
      </span>
    </a>
  );
}

/**
 * `/blog/:productId/:type/:knowledgeBlogId` (KnowledgeBlogFrontComponent).
 * Uses the public endpoint so it also works for visitors who aren't logged in.
 */
export function PublicBlogPage() {
  const translate = useTranslate();
  const locale = useGetLocale()();
  const id = Number(useParams().knowledgeBlogId);
  const { data: blog, isLoading } = useApi(ep.getPublicProductKnowledgeBlog, { path: { id } });
  const [photosView, setPhotosView] = useView("photos");
  const [documentsView, setDocumentsView] = useView("documents");

  if (isLoading) return <PageLoader />;
  if (!blog)
    return (
      <div className={cn(FRAME, "flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center")}>
        <span className="flex size-12 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
          <FileText className="size-5" aria-hidden />
        </span>
        <p className="text-neutral-600">{translate("public.texts.thisArticleIsNotAvailable")}</p>
      </div>
    );

  const date = blog.date ? new Date(blog.date) : undefined;
  const documents = (blog.documents ?? []).filter((d) => d.storageKey);
  const images = documents.filter((d) => d.contentType?.startsWith("image/"));
  const files = documents.filter((d) => !d.contentType?.startsWith("image/"));
  const videoId = youtubeVideoId(blog.youtubeUrl);
  const meta = [
    date && !Number.isNaN(date.getTime()) && (
      <time dateTime={blog.date}>{date.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" })}</time>
    ),
    blog.content && translate("public.texts.minRead", { count: minutesToRead(blog.content) }),
  ].filter(Boolean);

  return (
    <section className={cn(FRAME, "flex flex-col pt-12 pb-20 md:pt-16 md:pb-28")}>
      <header className="flex flex-col gap-5 pb-8">
        <p className="font-mono text-xs tracking-[0.14em] text-black/50 uppercase">
          {translate("public.titles.knowledgeBlog")}
          {blog.type && (
            <>
              <span className="mx-2 text-black/25" aria-hidden>
                /
              </span>
              <span className="text-black">{humanize(blog.type)}</span>
            </>
          )}
        </p>
        <h1 className="max-w-6xl text-4xl font-normal tracking-tight text-balance text-black md:text-5xl lg:text-6xl">{blog.title}</h1>
        {blog.summary && (
          <RichHtml html={blog.summary} className="max-w-3xl text-base/relaxed text-black/60 md:text-xl/relaxed [&_p]:mb-0" />
        )}
        {meta.length > 0 && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-black/50">
            {meta.map((item, i) => (
              <span key={i} className="flex items-center gap-3">
                {i > 0 && <span className="size-1 rounded-full bg-black/25" aria-hidden />}
                {item}
              </span>
            ))}
          </p>
        )}
      </header>

      <hr className="mb-12 border-t border-black/20" />

      <div className="flex flex-col gap-16 md:gap-20">
        {videoId && <Video id={videoId} title={blog.title ?? ""} />}

        {blog.content && (
          <article>
            <RichHtml html={blog.content} className={BODY} />
          </article>
        )}

        {blog.youtubeUrl && !videoId && <VideoLink href={blog.youtubeUrl} />}

        {images.length > 0 && (
          <Block title={translate("public.titles.photos")} count={images.length} view={photosView} onView={setPhotosView}>
            <Photos images={images} view={photosView} />
          </Block>
        )}

        {files.length > 0 && (
          <Block title={translate("public.titles.documents")} count={files.length} view={documentsView} onView={setDocumentsView}>
            <Documents files={files} view={documentsView} />
          </Block>
        )}
      </div>
    </section>
  );
}
