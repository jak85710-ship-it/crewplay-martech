import { NextRequest, NextResponse } from "next/server";
import { commentReplyText } from "@/lib/fb-demo/bot";
import { generateCampaignCopy } from "@/lib/fb-demo/copy";
import { getFacebookProvider } from "@/lib/fb-demo/provider";
import { parseCampaignInput } from "@/lib/fb-demo/validate";

const MOCK_PAGE_ID = "crewplay_mock_page";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const campaign = parseCampaignInput(body);
  if (typeof campaign === "string") {
    return NextResponse.json({ error: campaign }, { status: 400 });
  }

  const message = (body as { message?: unknown }).message;
  if (typeof message !== "string" || !message.trim() || message.length > 500) {
    return NextResponse.json({ error: "message 為必填且不可超過 500 字" }, { status: 400 });
  }

  try {
    const provider = getFacebookProvider();
    const { ad } = generateCampaignCopy(campaign);
    const post = await provider.publishPost({
      pageId: MOCK_PAGE_ID,
      message: message.trim(),
      campaign,
      ad,
    });
    const [insights, comments] = await Promise.all([
      provider.getPostInsights(post.postId),
      provider.listPostComments(post.postId),
    ]);
    const withReplies = await Promise.all(
      comments.map(async (comment) => {
        const aiReply = commentReplyText(comment.text);
        await provider.replyToComment({ commentId: comment.commentId, text: aiReply });
        return { ...comment, aiReply };
      })
    );

    return NextResponse.json({
      provider: provider.name,
      campaign,
      ad,
      post,
      insights,
      comments: withReplies,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "發布失敗" },
      { status: 500 }
    );
  }
}
