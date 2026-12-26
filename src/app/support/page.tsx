import type { Metadata } from "next";
import { LegalPage, SupportContact } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "CrewPlay 客服與支援" };

export default function SupportPage() {
  return (
    <LegalPage title="CrewPlay 客服與支援">
      <section>
        <h2>聯絡我們</h2>
        <p>App 使用、登入或球局的問題，都可以透過以下方式告訴我們。請附上畫面截圖，如果有錯誤代碼也請一起提供。</p>
        <SupportContact />
      </section>

      <section>
        <h2>常見問題</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>怎麼報名：在 App 打開球局，按「前往官網預約」，在 CrewPlay 官網完成報名。</li>
          <li>怎麼查詢或取消報名：用報名時的 LINE 或 Email 登入官網的「我的預約」。</li>
          <li>不登入可以用嗎：可以，找球局和 AI 助理都不需要登入。登入後可以儲存你的偏好。</li>
          <li>
            怎麼刪除帳號：請見<a className="text-brand-600 underline" href="/account-deletion">帳號刪除說明</a>。
          </li>
        </ul>
      </section>
    </LegalPage>
  );
}
