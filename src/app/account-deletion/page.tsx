import type { Metadata } from "next";
import { LegalPage, SupportContact } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "刪除 CrewPlay 帳號" };

export default function AccountDeletionPage() {
  return (
    <LegalPage title="刪除 CrewPlay 帳號">
      <section>
        <h2>在 App 內刪除（最快）</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>開啟 CrewPlay App 並登入。</li>
          <li>點下方的「我的」。</li>
          <li>捲到最下方，點「刪除帳號」。</li>
          <li>用 Email 與密碼註冊的帳號需要輸入密碼確認，再按「確認刪除」。</li>
        </ol>
        <p className="mt-2">確認後會立即刪除你的帳號、登入方式（Email 與 LINE 綁定）與運動偏好，且無法復原。</p>
      </section>

      <section>
        <h2>無法開啟 App 時</h2>
        <p>請透過下方聯絡方式告訴我們你註冊時使用的 Email 或 LINE 名稱，我們確認身分後會協助刪除。</p>
        <SupportContact />
      </section>

      <section>
        <h2>哪些資料會被刪除、哪些會保留</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>會刪除：帳號、暱稱、Email 與密碼、LINE 綁定、運動偏好。</li>
          <li>
            可能保留：你過去用舊版 App 報名時填寫的姓名、聯絡方式與備註。你在 CrewPlay 官網（crewplay.tw）建立的帳號與報名由官網保存，不會隨 App 帳號刪除。如需一併刪除，請聯絡我們。
          </li>
        </ul>
        <p className="mt-2">
          更多說明請見<a className="text-brand-600 underline" href="/privacy">隱私權政策</a>。
        </p>
      </section>
    </LegalPage>
  );
}
