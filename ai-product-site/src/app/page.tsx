import type { Metadata } from "next";

import { ContentLab } from "@/components/lab/content-lab";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import feedData from "@/data/douyin_videos.json";
import type { DouyinFeed } from "@/lib/douyin-lab";

export const metadata: Metadata = {
  title: "内容拆解台",
  description:
    "近一周抖音选题：解析标题文案、拆解结构，并可用 AI 做二次架构。支持粘贴视频链接分析。",
};

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader />
      <div className="mesh-bg flex-1">
        <div className="border-b border-border/50 bg-background/40 px-4 py-8 backdrop-blur-sm md:px-6">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            内容拆解台
          </h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            基于采集数据浏览近一周内容；可选中条目或使用链接单独分析。AI
            架构依赖 OpenAI，请在环境变量中配置{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">
              OPENAI_API_KEY
            </code>
            。
          </p>
        </div>
        <ContentLab feed={feedData as DouyinFeed} />
      </div>
      <SiteFooter />
    </div>
  );
}
