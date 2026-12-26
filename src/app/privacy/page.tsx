import type { Metadata } from "next";
import { LegalPage, SupportContact } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "隱私權政策｜CrewPlay" };

const ASSISTANT_USES_AI = Boolean(process.env.ASSISTANT_LLM_API_KEY);

export default function PrivacyPage() {
  return (
    <LegalPage title="隱私權政策">
      <p>
        CrewPlay（以下稱「我們」）提供運動球局搜尋與預約服務，包含 CrewPlay App 與網站。這份政策說明我們蒐集哪些資料、如何使用，以及你可以怎麼管理。
      </p>

      <section>
        <h2>我們蒐集的資料</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>帳號資料：暱稱、Email 與加密後的密碼（我們不會儲存或看到你的原始密碼）。</li>
          <li>LINE 登入：若你使用 LINE 登入，我們會取得你的 LINE 使用者識別碼與顯示名稱，用來辨識你的帳號。我們不會取得你的 LINE 好友或聊天內容。</li>
          <li>Apple 登入：若你使用 Sign in with Apple，我們只會取得 Apple 提供的使用者識別碼與你同意分享的姓名，不會要求你的 Email。</li>
          <li>運動偏好：你設定的運動項目、地區、程度、方便的日子與時段、預算。</li>
          <li>報名資料：報名在 CrewPlay 官網（crewplay.tw）進行，由官網依它的政策處理。使用舊版 App 報名時填寫的姓名、聯絡方式與備註，仍依這份政策保存。</li>
          <li>裝置識別碼：App 會產生一組隨機的裝置編號，用於防止濫用，並附在報名紀錄中，它無法用來辨識你的真實身分。</li>
          <li>與 AI 助理的對話：你輸入的文字只會用來產生球局建議，我們不會儲存對話內容。{ASSISTANT_USES_AI && "為了讓回答更自然，你輸入的文字會先移除你的暱稱、Email、電話與社群帳號，再傳送給 AI 服務供應商（OpenAI）處理。"}</li>
        </ul>
        <p className="mt-2">我們不蒐集你的精確位置、通訊錄、相簿或麥克風資料，也不使用廣告追蹤或第三方行為分析工具。</p>
      </section>

      <section>
        <h2>我們如何使用資料</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>讓你登入、保存偏好，並依偏好推薦球局。</li>
          <li>維護服務安全、防止濫用與排除故障。</li>
        </ul>
      </section>

      <section>
        <h2>資料的分享</h2>
        <p>
          App 不會把你的帳號或偏好提供給主揪或 CrewPlay 官網。我們不會出售你的個人資料，也不會為了廣告提供給第三方。
        </p>
        <p className="mt-2">
          我們使用以下服務供應商協助營運，它們只依我們的指示處理資料：資料庫與帳號儲存（Supabase）、網站與 API 主機（Netlify）、登入驗證（Apple 或 LINE，僅在你選擇該方式登入時）{ASSISTANT_USES_AI && "、AI 助理的文字產生（OpenAI，不含你的姓名與聯絡方式）"}。
        </p>
      </section>

      <section>
        <h2>資料保存與刪除</h2>
        <p>
          帳號與偏好資料會保存到你刪除帳號為止。你可以隨時在 App 的「我的」頁面選擇「刪除帳號」，帳號、登入方式與偏好會立即刪除。刪除步驟請見
          <a className="text-brand-600 underline" href="/account-deletion">帳號刪除說明</a>。
        </p>
        <p className="mt-2">
          在官網建立的報名與帳號，以及舊版 App 留下的報名紀錄，不會隨 App 帳號刪除自動消失。如果你希望一併刪除，請透過下方聯絡方式告訴我們，我們會協助處理。
        </p>
      </section>

      <section>
        <h2>你的權利</h2>
        <p>你可以要求查詢、更正、刪除我們持有的你的個人資料，或停止使用。請透過下方聯絡方式提出，我們會在合理期間內回覆。</p>
      </section>

      <section>
        <h2>資料安全</h2>
        <p>密碼以不可逆的方式加密儲存，傳輸使用 HTTPS，登入與註冊有次數限制以降低被濫用的風險。沒有任何系統能保證絕對安全，若發生可能影響你的資料外洩，我們會依法通知。</p>
      </section>

      <section>
        <h2>未成年人</h2>
        <p>本服務不是為 13 歲以下兒童設計，我們不會刻意蒐集 13 歲以下兒童的個人資料。</p>
      </section>

      <section>
        <h2>政策變更</h2>
        <p>如果政策有重大變更，我們會在 App 或網站上公告。</p>
      </section>

      <section>
        <h2>聯絡我們</h2>
        <SupportContact />
      </section>
    </LegalPage>
  );
}
