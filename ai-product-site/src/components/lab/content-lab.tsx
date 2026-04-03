"use client";

import * as React from "react";
import { ExternalLink, Link2, Loader2, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  buildBreakdown,
  feedMetaLine,
  getWeekList,
  manualPlaceholderVideo,
  normalizeDouyinUrl,
  parseCopyFromTitle,
  type DouyinFeed,
  type VideoItem,
} from "@/lib/douyin-lab";
import { cn } from "@/lib/utils";

type Props = {
  feed: DouyinFeed;
};

export function ContentLab({ feed }: Props) {
  const [list, setList] = React.useState<VideoItem[]>(() => getWeekList(feed));
  const metaLine = React.useMemo(() => feedMetaLine(feed, list), [feed, list]);

  const [selected, setSelected] = React.useState<VideoItem | null>(null);
  const [manualUrl, setManualUrl] = React.useState("");
  const [aiText, setAiText] = React.useState("");
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiError, setAiError] = React.useState<string | null>(null);
  const [copyHint, setCopyHint] = React.useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = React.useState(
    feed.source.search_keyword ?? ""
  );
  const [searchLoading, setSearchLoading] = React.useState(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  const runArchitecture = React.useCallback(async (video: VideoItem) => {
    setAiText("");
    setAiError(null);
    setAiLoading(true);
    try {
      const res = await fetch("/api/lab-architecture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ video }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(err.error || `请求失败 ${res.status}`);
      }
      const reader = res.body?.getReader();
      if (!reader) throw new Error("无法读取响应流");
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setAiText(acc);
      }
    } catch (e) {
      setAiError(e instanceof Error ? e.message : String(e));
    } finally {
      setAiLoading(false);
    }
  }, []);

  const onSelect = (v: VideoItem) => {
    setSelected(v);
    setAiText("");
    setAiError(null);
  };

  const runSearch = async () => {
    const keyword = searchKeyword.trim();
    if (!keyword) {
      setSearchError("请输入要搜索的关键词");
      return;
    }
    setSearchError(null);
    setSearchLoading(true);
    try {
      const res = await fetch(
        `/api/douyin/search?keyword=${encodeURIComponent(keyword)}`
      );
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `搜索失败 ${res.status}`);
      }
      const data = (await res.json()) as {
        videos: VideoItem[];
      };
      setList(data.videos);
      setSelected(data.videos[0] ?? null);
    } catch (e) {
      setSearchError(e instanceof Error ? e.message : String(e));
    } finally {
      setSearchLoading(false);
    }
  };

  const onAnalyzeUrl = () => {
    const url = normalizeDouyinUrl(manualUrl.trim());
    if (!url) {
      setAiError("请输入有效的抖音视频链接（需包含 /video/ 与数字 ID）");
      return;
    }
    setAiError(null);
    setSelected(manualPlaceholderVideo(url));
    setManualUrl("");
  };

  const copyLink = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.video_page_url);
      setCopyHint("已复制");
      setTimeout(() => setCopyHint(null), 2000);
    } catch {
      setCopyHint("复制失败");
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-[minmax(0,340px)_1fr] md:gap-8 md:px-6">
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">近一周</h2>
          <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
            {metaLine}
          </p>
        </div>

        <Card className="glass border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">抖音关键词搜索</CardTitle>
            <CardDescription className="text-xs">
              通过抖音开放平台实时搜索视频，替换下方列表进行拆解。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="例如：上海车衣、本地洗车店、旅游城市名"
              className="text-sm"
            />
            <Button
              type="button"
              className="shrink-0"
              onClick={runSearch}
              disabled={searchLoading}
            >
              {searchLoading && (
                <Loader2 className="mr-1 size-3.5 animate-spin" />
              )}
              搜索
            </Button>
          </CardContent>
          {searchError && (
            <div className="text-destructive px-4 pb-3 text-xs">{searchError}</div>
          )}
        </Card>

        <Card className="glass border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">视频链接</CardTitle>
            <CardDescription className="text-xs">
              粘贴抖音视频页链接，解析文案与拆解（无封面）
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="url"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="https://www.douyin.com/video/…"
              className="text-sm"
            />
            <Button type="button" className="shrink-0" onClick={onAnalyzeUrl}>
              分析
            </Button>
          </CardContent>
        </Card>

        <ScrollArea className="h-[min(520px,55vh)] rounded-xl border border-border/60 md:h-[min(640px,70vh)]">
          <ul className="flex flex-col gap-2 p-2">
            {list.map((v) => (
              <li key={`${v.video_page_url}-${v.rank}`}>
                <button
                  type="button"
                  onClick={() => onSelect(v)}
                  className={cn(
                    "hover:bg-muted/60 flex w-full gap-3 rounded-lg border border-transparent p-2 text-left transition-colors",
                    selected?.video_page_url === v.video_page_url &&
                      selected?.title === v.title
                      ? "border-primary/40 bg-primary/5 shadow-sm"
                      : "bg-card/50"
                  )}
                >
                  {v.cover_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={v.cover_image_url}
                      alt=""
                      className="size-[4.5rem] shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <div className="bg-muted text-muted-foreground flex size-[4.5rem] shrink-0 items-center justify-center rounded-md text-[10px] font-medium">
                      链接
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-3 text-xs font-medium leading-snug">
                      {v.title}
                    </p>
                    <p className="text-muted-foreground mt-1 text-[11px] leading-snug">
                      {[v.author, v.published, v.duration]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </ScrollArea>
      </div>

      <div className="min-h-[320px]">
        {!selected ? (
          <Card className="glass border-border/60 flex h-full min-h-[360px] flex-col items-center justify-center border-dashed p-8 text-center">
            <Sparkles className="text-muted-foreground mb-3 size-10 opacity-60" />
            <p className="text-foreground font-medium">选择左侧一条视频</p>
            <p className="text-muted-foreground mt-1 max-w-xs text-sm">
              或粘贴链接后点击「分析」
            </p>
          </Card>
        ) : (
          <Card className="glass border-border/60 overflow-hidden">
            <CardHeader className="border-b border-border/50 bg-muted/20">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                {selected.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selected.cover_image_url}
                    alt="封面"
                    className="aspect-video w-full max-w-sm rounded-lg object-cover sm:w-56"
                  />
                ) : null}
                <div className="min-w-0 flex-1 space-y-2">
                  <Badge variant="secondary" className="text-[10px] uppercase">
                    {selected.rank != null && selected.rank !== "-"
                      ? `榜单 #${selected.rank}`
                      : "手动输入"}
                  </Badge>
                  <CardTitle className="text-balance text-lg leading-snug sm:text-xl">
                    {selected.title}
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    {[selected.author, selected.published, selected.duration]
                      .filter(Boolean)
                      .join(" · ")}
                  </CardDescription>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={selected.video_page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        buttonVariants({ size: "sm" }),
                        "inline-flex gap-1.5"
                      )}
                    >
                      <ExternalLink className="size-3.5" />
                      打开视频
                    </a>
                    <Button
                      size="sm"
                      variant="outline"
                      type="button"
                      onClick={copyLink}
                      className="gap-1.5"
                    >
                      <Link2 className="size-3.5" />
                      复制链接
                    </Button>
                    {copyHint ? (
                      <span className="text-muted-foreground self-center text-xs">
                        {copyHint}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Tabs defaultValue="copy" className="gap-0">
                <TabsList variant="line" className="w-full justify-start rounded-none border-b border-border/50 bg-transparent px-4 pt-2">
                  <TabsTrigger value="copy">文案</TabsTrigger>
                  <TabsTrigger value="breakdown">拆解</TabsTrigger>
                  <TabsTrigger value="ai">AI 架构</TabsTrigger>
                </TabsList>
                <TabsContent value="copy" className="px-4 py-4">
                  <CopyPanel video={selected} />
                </TabsContent>
                <TabsContent value="breakdown" className="px-4 py-4">
                  <BreakdownPanel video={selected} />
                </TabsContent>
                <TabsContent value="ai" className="px-4 py-4">
                  <div className="space-y-3">
                    <Button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => void runArchitecture(selected)}
                      className="gap-2"
                    >
                      {aiLoading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : null}
                      生成二次架构
                    </Button>
                    {aiError ? (
                      <p className="text-destructive text-sm">{aiError}</p>
                    ) : null}
                    <div className="bg-muted/40 rounded-lg border border-border/50 p-4">
                      <pre className="text-foreground font-sans text-sm leading-relaxed whitespace-pre-wrap wrap-break-word">
                        {aiText ||
                          (aiLoading
                            ? "生成中…"
                            : "点击按钮生成，流式输出将显示在此处。")}
                      </pre>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function CopyPanel({ video }: { video: VideoItem }) {
  const { mainText, hashtags } = parseCopyFromTitle(video.title);
  return (
    <div className="space-y-4 text-sm">
      <section>
        <h3 className="text-foreground mb-2 text-xs font-semibold uppercase tracking-wide">
          主文案
        </h3>
        <p className="text-muted-foreground leading-relaxed">
          {mainText || "（空）"}
        </p>
      </section>
      <Separator />
      <section>
        <h3 className="text-foreground mb-2 text-xs font-semibold uppercase tracking-wide">
          话题
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {hashtags.length === 0 ? (
            <span className="text-muted-foreground text-xs">（无 # 标签）</span>
          ) : (
            hashtags.map((t) => (
              <Badge key={t} variant="secondary" className="font-normal">
                #{t}
              </Badge>
            ))
          )}
        </div>
      </section>
      <Separator />
      <section>
        <h3 className="text-muted-foreground mb-1 text-xs font-medium">
          原始标题
        </h3>
        <p className="leading-relaxed">{video.title}</p>
      </section>
    </div>
  );
}

function BreakdownPanel({ video }: { video: VideoItem }) {
  const blocks = buildBreakdown(video);
  return (
    <div className="space-y-3">
      {blocks.map((b) => (
        <div
          key={b.label}
          className="rounded-lg border border-border/50 bg-muted/20 p-4"
        >
          <p className="text-primary mb-2 text-[10px] font-bold uppercase tracking-wider">
            {b.label}
          </p>
          <p className="text-sm leading-relaxed">{b.text}</p>
        </div>
      ))}
    </div>
  );
}
