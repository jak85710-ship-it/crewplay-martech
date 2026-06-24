import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import { SOCIAL_PLATFORMS, type AarPost } from "@/types/database";
import { ExternalLink, Pencil } from "lucide-react";

interface AarPostTableProps {
  posts: AarPost[];
  onEdit?: (post: AarPost) => void;
}

export function AarPostTable({ posts, onEdit }: AarPostTableProps) {
  if (posts.length === 0) {
    return (
      <div className="rounded-xl border border-card-border bg-card p-12 text-center text-muted">
        尚無 AAR 貼文紀錄
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-card-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-card-border bg-card text-left text-xs uppercase tracking-wider text-muted">
            <th className="px-4 py-3 font-medium">貼文主題</th>
            <th className="px-4 py-3 font-medium">平台</th>
            <th className="px-4 py-3 font-medium">發布日期</th>
            <th className="px-4 py-3 text-right font-medium">觸及目標</th>
            <th className="px-4 py-3 text-right font-medium">實際觸及</th>
            <th className="px-4 py-3 text-right font-medium">獲取名單</th>
            <th className="px-4 py-3 font-medium">AAR 筆記</th>
            {onEdit && <th className="px-4 py-3 font-medium w-10" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-card-border bg-background">
          {posts.map((post) => {
            const platformLabel =
              SOCIAL_PLATFORMS.find((p) => p.value === post.platform)?.label ??
              post.platform;
            const reachRate =
              post.reach_target && post.reach_actual
                ? Math.round((post.reach_actual / post.reach_target) * 100)
                : null;

            return (
              <tr
                key={post.id}
                className="transition-colors hover:bg-white/[0.02]"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{post.title}</span>
                    {post.post_url && (
                      <a
                        href={post.post_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-500 hover:text-brand-600"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge color="#1E3A5F">{platformLabel}</Badge>
                </td>
                <td className="px-4 py-3 text-muted">
                  {formatDate(post.published_at)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {post.reach_target?.toLocaleString() ?? "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="tabular-nums">
                    {post.reach_actual?.toLocaleString() ?? "—"}
                  </span>
                  {reachRate !== null && (
                    <span
                      className={`ml-1 text-xs ${
                        reachRate >= 100
                          ? "text-green-400"
                          : reachRate >= 80
                            ? "text-brand-500"
                            : "text-red-400"
                      }`}
                    >
                      ({reachRate}%)
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="font-semibold tabular-nums text-brand-500">
                    {post.leads_generated}
                  </span>
                </td>
                <td className="max-w-xs px-4 py-3">
                  <p className="line-clamp-2 text-xs text-muted">
                    {post.aar_notes ?? "—"}
                  </p>
                </td>
                {onEdit && (
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onEdit(post)}
                      className="rounded p-1 text-muted hover:bg-brand-50 hover:text-brand-600"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
