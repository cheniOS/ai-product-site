export type VideoItem = {
  rank?: number | string;
  duration?: string;
  likes_or_heat?: string;
  title: string;
  author?: string;
  published?: string;
  video_page_url: string;
  cover_image_url?: string;
};

export type DouyinFeed = {
  source: {
    search_keyword?: string;
    search_page_url?: string;
    captured_at?: string;
    notes?: string[];
  };
  videos: VideoItem[];
};

const DOUYIN_VIDEO_RE = /douyin\.com\/video\/(\d+)/i;

export function daysAgoFromPublished(published: string | undefined): number | null {
  if (!published || typeof published !== "string") return null;
  const t = published.trim();
  const d = t.match(/(\d+)\s*天前/);
  if (d) return parseInt(d[1], 10);
  const w = t.match(/(\d+)\s*周前/);
  if (w) return parseInt(w[1], 10) * 7;
  const m = t.match(/(\d+)\s*月前/);
  if (m) return parseInt(m[1], 10) * 30;
  if (t === "昨天") return 1;
  if (t === "前天") return 2;
  return null;
}

export function isWithinPastWeek(published: string | undefined): boolean {
  const d = daysAgoFromPublished(published);
  if (d === null) return false;
  return d <= 7;
}

export function parseCopyFromTitle(title: string) {
  const hashtags: string[] = [];
  const re = /#([^#\s]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(title)) !== null) {
    hashtags.push(m[1]);
  }
  const mainText = title
    .replace(/#[^#\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { mainText, hashtags };
}

export function parseDurationToSeconds(dur: string | undefined): number | null {
  if (!dur || typeof dur !== "string") return null;
  const p = dur.trim().split(":");
  if (p.length === 2) {
    const a = parseInt(p[0], 10);
    const b = parseInt(p[1], 10);
    if (Number.isFinite(a) && Number.isFinite(b)) return a * 60 + b;
  }
  return null;
}

export function buildBreakdown(v: VideoItem) {
  const { mainText, hashtags } = parseCopyFromTitle(v.title);
  const durationSec = parseDurationToSeconds(v.duration);
  const blocks: { label: string; text: string }[] = [];

  blocks.push({
    label: "信息密度",
    text:
      durationSec !== null
        ? `时长约 ${durationSec} 秒；标题字数约 ${mainText.length} 字。${
            durationSec < 30
              ? "偏短，适合强钩子+单点证明。"
              : durationSec > 120
                ? "偏长，适合故事线或教程型结构。"
                : "中等长度，常见为问题—方案—背书。"
          }`
        : "无法解析时长，可从标题与话题判断叙事节奏。",
  });

  const hook = mainText.slice(0, Math.min(24, mainText.length));
  blocks.push({
    label: "推测钩子",
    text: hook
      ? `开头可能强调：「${hook}${mainText.length > 24 ? "…" : ""}」——从标题可看出优先传递的冲突或利益点。`
      : "标题以话题为主，钩子可能落在口播前 3 秒画面。",
  });

  blocks.push({
    label: "话题与意图",
    text:
      hashtags.length > 0
        ? `话题标签：侧重 ${hashtags.slice(0, 6).join("、")}${hashtags.length > 6 ? " 等" : ""}。通常兼顾本地搜索（地域/门店）与品类词。`
        : "未发现 # 话题，传播可能更依赖推荐与粉丝，而非搜索。",
  });

  blocks.push({
    label: "可拆解结构（模板）",
    text: "起：痛点/反差 → 承：过程或证据（施工、对比、口播）→ 转：信任背书（品牌、质保、案例）→ 合：行动（预约、私信、到店）。可按实际画面再校正。",
  });

  return blocks;
}

export function breakdownPlainText(v: VideoItem): string {
  return buildBreakdown(v)
    .map((b) => `${b.label}\n${b.text}`)
    .join("\n\n");
}

export function copyPlainText(v: VideoItem): string {
  const { mainText, hashtags } = parseCopyFromTitle(v.title);
  const tags = hashtags.map((t) => `#${t}`).join(" ");
  return `主文案：${mainText}\n话题：${tags}\n原始：${v.title}`;
}

export function extractVideoId(url: string): string | null {
  const m = String(url).match(DOUYIN_VIDEO_RE);
  return m ? m[1] : null;
}

export function normalizeDouyinUrl(url: string): string | null {
  const id = extractVideoId(url);
  if (!id) return null;
  return `https://www.douyin.com/video/${id}`;
}

export const ARCHITECTURE_SYSTEM_PROMPT =
  "你是中文短视频内容策略顾问，擅长抖音汽车后市场、本地生活类选题。输出要具体、可执行，避免空泛套话。";

export function buildArchitectureUserPrompt(v: VideoItem): string {
  const copyBlock = copyPlainText(v);
  const breakdownText = breakdownPlainText(v);
  const meta = [
    `标题：${v.title}`,
    v.author ? `作者：${v.author}` : null,
    v.published ? `发布时间文案：${v.published}` : null,
    v.duration ? `时长：${v.duration}` : null,
    `链接：${v.video_page_url}`,
  ]
    .filter(Boolean)
    .join("\n");

  return `以下是抖音视频的元数据与本地解析结果。请做「二次架构」：用 Markdown 输出，包含以下小节（用小标题）：
1) 一句话定位
2) 受众与场景
3) 叙事骨架（起-承-转-合或等价结构，结合标题与拆解）
4) 可复用的钩子/句式（列出 2–4 条）
5) 若做同类选题的改进建议（3–5 条）
6) 合规与表述风险提示（如有夸大、绝对化、对比竞品等）

--- 元数据 ---
${meta}

--- 解析文案 ---
${copyBlock}

--- 本地拆解 ---
${breakdownText}`;
}

export function getWeekList(feed: DouyinFeed): VideoItem[] {
  const all = feed.videos ?? [];
  const week = all.filter((v) => isWithinPastWeek(v.published));
  if (week.length === 0) return all;
  return week;
}

export function feedMetaLine(feed: DouyinFeed, list: VideoItem[]): string {
  const kw = feed.source?.search_keyword ?? "—";
  const cap = feed.source?.captured_at ?? "—";
  const all = feed.videos ?? [];
  const week = all.filter((v) => isWithinPastWeek(v.published));
  if (week.length === 0) {
    return `${kw} · ${cap} · 本周 0 条，已显示全部 ${all.length} 条`;
  }
  return `${kw} · ${cap} · 本周 ${list.length} 条`;
}

export function manualPlaceholderVideo(url: string): VideoItem {
  return {
    title: "（请从抖音页复制完整标题补充）",
    author: "—",
    published: "—",
    duration: "—",
    video_page_url: url,
    cover_image_url: "",
    rank: "—",
  };
}
