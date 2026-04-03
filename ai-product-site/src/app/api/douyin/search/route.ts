import { NextRequest, NextResponse } from "next/server";

import { searchDouyinVideos } from "@/lib/douyin-api";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const keyword = searchParams.get("keyword")?.trim();

  if (!keyword) {
    return NextResponse.json(
      { error: "缺少 keyword 参数" },
      {
        status: 400,
      }
    );
  }

  try {
    const result = await searchDouyinVideos({
      keyword,
      count: 15,
      cursor: Number(searchParams.get("cursor") ?? "0") || 0,
      search_id: searchParams.get("search_id") || undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "抖音搜索接口调用失败，请稍后重试",
      },
      {
        status: 500,
      }
    );
  }
}

