import { CITY_DEFAULT_DISTRICT, COMMENTER_TEMPLATES } from "./mock-data";
import type {
  PostComment,
  PostInsights,
  PublishedPost,
  PublishPostInput,
  ReplyToCommentInput,
  SendMessageInput,
  SentMessage,
} from "./types";
import type { FacebookProvider } from "./provider";

interface StoredPost {
  input: PublishPostInput;
  published: PublishedPost;
}

function hashString(value: string): string {
  let hash = 5381;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) + hash + value.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

/** Deterministic, in-memory stand-in for Facebook. No network calls. */
export class MockFacebookProvider implements FacebookProvider {
  readonly name = "mock" as const;
  private posts = new Map<string, StoredPost>();
  private counter = 0;

  private nextId(prefix: string): string {
    this.counter += 1;
    return `${prefix}_${hashString(`${prefix}${this.counter}${Date.now()}`)}`;
  }

  private getPost(postId: string): StoredPost {
    const post = this.posts.get(postId);
    if (!post) throw new Error(`找不到模擬貼文：${postId}`);
    return post;
  }

  async publishPost(input: PublishPostInput): Promise<PublishedPost> {
    const postId = `${input.pageId}_${hashString(input.message + Date.now())}`;
    const published: PublishedPost = {
      postId,
      adId: this.nextId("mock_ad"),
      permalink: `https://www.facebook.com/${input.pageId}/posts/${postId}`,
      publishedAt: new Date().toISOString(),
      spend: input.campaign.dailyBudget * input.campaign.durationDays,
    };
    this.posts.set(postId, { input, published });
    return published;
  }

  async getPostInsights(postId: string): Promise<PostInsights> {
    const { published } = this.getPost(postId);
    const spend = published.spend;
    const impressions = Math.round(spend * 28);
    const clicks = Math.round(impressions * 0.018);
    return {
      postId,
      impressions,
      reach: Math.round(impressions * 0.62),
      clicks,
      reactions: Math.round(impressions * 0.012),
      comments: Math.max(4, Math.round(clicks * 0.05)),
      messagingConversations: Math.max(3, Math.round(clicks * 0.06)),
      spend,
    };
  }

  async listPostComments(postId: string): Promise<PostComment[]> {
    const { input } = this.getPost(postId);
    const { persona, sport, city } = input.campaign;
    const district = CITY_DEFAULT_DISTRICT[city] ?? null;

    return COMMENTER_TEMPLATES[persona].map((template, index) => ({
      commentId: `${postId}_c${index + 1}`,
      authorId: `mock_user_${index + 1}`,
      authorName: template.authorName,
      text: template.comment(sport, city),
      script: template.script(sport, city, district),
    }));
  }

  async replyToComment(input: ReplyToCommentInput): Promise<SentMessage> {
    return {
      messageId: `${input.commentId}_reply`,
      sentAt: new Date().toISOString(),
      simulated: true,
    };
  }

  async sendMessage(input: SendMessageInput): Promise<SentMessage> {
    return {
      messageId: this.nextId(`mock_msg_${input.recipientId}`),
      sentAt: new Date().toISOString(),
      simulated: true,
    };
  }
}
