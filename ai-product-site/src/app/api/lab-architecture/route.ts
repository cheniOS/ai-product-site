import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import { z } from "zod";

import {
  ARCHITECTURE_SYSTEM_PROMPT,
  buildArchitectureUserPrompt,
  type VideoItem,
} from "@/lib/douyin-lab";

export const maxDuration = 120;

const videoSchema = z.object({
  title: z.string(),
  video_page_url: z.string().url(),
  author: z.string().optional(),
  published: z.string().optional(),
  duration: z.string().optional(),
  cover_image_url: z.string().optional(),
  likes_or_heat: z.string().optional(),
  rank: z.union([z.string(), z.number()]).optional(),
});

const bodySchema = z.object({
  video: videoSchema,
});

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      {
        error:
          "未配置 OPENAI_API_KEY。请在 .env.local 中设置后重启开发服务器。",
      },
      { status: 503 }
    );
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return Response.json({ error: "请求体不是合法 JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "参数无效", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const video = parsed.data.video as VideoItem;

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system: ARCHITECTURE_SYSTEM_PROMPT,
    prompt: buildArchitectureUserPrompt(video),
    temperature: 0.55,
  });

  return result.toTextStreamResponse();
}
