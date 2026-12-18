import { MockFacebookProvider } from "./mock-provider";
import type {
  PostComment,
  PostInsights,
  PublishedPost,
  PublishPostInput,
  ReplyToCommentInput,
  SendMessageInput,
  SentMessage,
} from "./types";

/**
 * Boundary between the acquisition logic and Facebook.
 *
 * A real implementation (Graph API / Marketing API / Messenger Platform) only
 * needs to implement this interface. Notes for that future work:
 * - publishPost: Pages API for the organic post, Marketing API for the ad.
 * - listPostComments / inbound messages: arrive via webhooks in production.
 * - sendMessage: Messenger only allows replies inside the 24-hour window
 *   (or approved message tags); the caller must handle that error.
 * - Requires Meta App Review and page access tokens kept server-side only.
 */
export interface FacebookProvider {
  readonly name: "mock" | "graph-api";
  publishPost(input: PublishPostInput): Promise<PublishedPost>;
  getPostInsights(postId: string): Promise<PostInsights>;
  listPostComments(postId: string): Promise<PostComment[]>;
  replyToComment(input: ReplyToCommentInput): Promise<SentMessage>;
  sendMessage(input: SendMessageInput): Promise<SentMessage>;
}

export function getFacebookProvider(): FacebookProvider {
  const requested = process.env.FB_PROVIDER ?? "mock";
  if (requested !== "mock") {
    throw new Error(
      `FB_PROVIDER=${requested} 尚未實作，目前僅支援 mock（見 FB_DEMO_README.md）`
    );
  }
  return new MockFacebookProvider();
}
