import type { VideoItem } from "./douyin-lab";

function getDouyinCredentials(): { clientKey: string; clientSecret: string } {
  const clientKey = process.env.DOUYIN_CLIENT_KEY?.trim();
  const clientSecret = process.env.DOUYIN_CLIENT_SECRET?.trim();
  if (!clientKey || !clientSecret) {
    throw new Error(
      "未配置抖音凭证：请在 .env.local 中设置 DOUYIN_CLIENT_KEY 与 DOUYIN_CLIENT_SECRET，并重启 npm run dev"
    );
  }
  return { clientKey, clientSecret };
}

type DouyinClientTokenResponse = {
  data: {
    access_token: string;
    error_code: number;
    expires_in: number;
    description?: string;
  };
  message: string;
};

type DouyinSearchVideoItem = {
  item_id: string;
  title: string;
  cover?: string;
  create_time?: number;
  avatar?: string;
  nickname?: string;
  statistics?: {
    digg_count?: number;
  };
  link: string;
};

type DouyinSearchResponse = {
  err_no: number;
  err_msg: string;
  log_id: string;
  data?: {
    data?: {
      cursor: number;
      has_more: boolean;
      search_id?: string;
      video_list?: DouyinSearchVideoItem[];
    };
  };
};

type SearchOptions = {
  keyword: string;
  count?: number;
  cursor?: number;
  publish_time?: number;
  sort_type?: number;
  search_id?: string;
};

export type DouyinSearchResult = {
  videos: VideoItem[];
  cursor: number;
  hasMore: boolean;
  searchId?: string;
};

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getClientToken(): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now) {
    return cachedToken.token;
  }

  const { clientKey, clientSecret } = getDouyinCredentials();

  const res = await fetch("https://open.douyin.com/oauth/client_token/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      grant_type: "client_credential",
      client_key: clientKey,
      client_secret: clientSecret,
    }),
  });

  if (!res.ok) {
    throw new Error(`获取 client_token 失败：HTTP ${res.status}`);
  }

  const json = (await res.json()) as DouyinClientTokenResponse;
  if (json.data.error_code !== 0) {
    throw new Error(
      `获取 client_token 出错：${json.data.error_code} ${json.data.description || ""}`.trim()
    );
  }

  const { access_token, expires_in } = json.data;
  // 提前 5 分钟过期，避免边界问题
  const expiresAt = now + Math.max(0, expires_in - 300) * 1000;
  cachedToken = { token: access_token, expiresAt };

  return access_token;
}

function formatPublishedFromTimestamp(ts?: number): string | undefined {
  if (!ts || !Number.isFinite(ts)) return undefined;
  const d = new Date(ts * 1000);
  if (Number.isNaN(d.getTime())) return undefined;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function mapSearchItemToVideoItem(item: DouyinSearchVideoItem, index: number): VideoItem {
  return {
    rank: index + 1,
    title: item.title || "（无标题）",
    author: item.nickname,
    video_page_url: item.link,
    cover_image_url: item.cover,
    likes_or_heat:
      item.statistics && typeof item.statistics.digg_count === "number"
        ? String(item.statistics.digg_count)
        : undefined,
    published: formatPublishedFromTimestamp(item.create_time),
  };
}

export async function searchDouyinVideos(options: SearchOptions): Promise<DouyinSearchResult> {
  const { keyword, count = 15, cursor = 0, publish_time, sort_type = 0, search_id } = options;
  const token = await getClientToken();

  const url = new URL("https://open.douyin.com/dy_open_api/v2/search/video/");
  url.searchParams.set("keyword", keyword);
  url.searchParams.set("count", String(count));
  url.searchParams.set("cursor", String(cursor));
  url.searchParams.set("device_id", String(Math.floor(Math.random() * 1_000_000_000)));
  if (typeof publish_time === "number") {
    url.searchParams.set("publish_time", String(publish_time));
  }
  if (typeof sort_type === "number") {
    url.searchParams.set("sort_type", String(sort_type));
  }
  if (search_id) {
    url.searchParams.set("search_id", search_id);
  }

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "content-type": "application/json",
      "access-token": token,
    },
  });

  if (!res.ok) {
    throw new Error(`抖音搜索接口请求失败：HTTP ${res.status}`);
  }

  const json = (await res.json()) as DouyinSearchResponse;
  if (json.err_no !== 0) {
    throw new Error(`抖音搜索接口返回错误：${json.err_no} ${json.err_msg}`);
  }

  const inner = json.data?.data;
  const list = inner?.video_list ?? [];

  return {
    videos: list.map(mapSearchItemToVideoItem),
    cursor: inner?.cursor ?? 0,
    hasMore: Boolean(inner?.has_more),
    searchId: inner?.search_id,
  };
}

