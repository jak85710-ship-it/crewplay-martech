import type { Metadata } from "next";
import { LegalPage, SupportContact } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "服務條款｜CrewPlay" };

export default function TermsPage() {
  return (
    <LegalPage title="服務條款">
      <p>歡迎使用 CrewPlay。使用我們的 App 或網站，即表示你同意以下條款。</p>

      <section>
        <h2>服務內容</h2>
        <p>
          CrewPlay 協助球友搜尋球局，並前往 CrewPlay 官網預約。球局由主揪或場館舉辦，App 顯示的內容來自官網公開的揪團資料，時間、費用與名額以官網和主揪的說明為準，實際活動與收費由主揪或場館負責，CrewPlay 不是活動的主辦方。
        </p>
      </section>

      <section>
        <h2>帳號</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>請提供真實的暱稱與可聯絡的資料，並妥善保管你的密碼。</li>
          <li>你要為帳號下發生的行為負責。發現帳號被盜用時，請盡快聯絡我們。</li>
          <li>你可以隨時在 App 內刪除帳號。</li>
        </ul>
      </section>

      <section>
        <h2>預約與費用</h2>
        <p>
          App 會開啟 CrewPlay 官網的預約頁，報名在官網完成，並適用<a className="text-brand-600 underline" href="https://crewplay.tw/terms">官網的服務條款</a>與取消規則，是否成功以官網顯示為準。App 不處理付款，費用請依主揪或場館的說明支付。
        </p>
      </section>

      <section>
        <h2>使用規範</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>不得冒用他人身分、散布違法或騷擾性內容，或干擾服務的運作。</li>
          <li>不得以自動化方式大量存取、攻擊或試圖破解服務。</li>
          <li>違反規範時，我們可以暫停或終止你的帳號。</li>
        </ul>
      </section>

      <section>
        <h2>運動安全</h2>
        <p>運動有受傷風險，請依自己的身體狀況與程度參加，並遵守場館規定。因活動造成的傷害或損失，由參加者與主辦方依法自行處理，CrewPlay 在法律允許的範圍內不負賠償責任。</p>
      </section>

      <section>
        <h2>服務變更與免責</h2>
        <p>我們會持續改善服務，也可能調整或暫停部分功能。服務依現況提供，我們不保證不會中斷或完全沒有錯誤。</p>
      </section>

      <section>
        <h2>隱私</h2>
        <p>我們如何處理你的資料，請見<a className="text-brand-600 underline" href="/privacy">隱私權政策</a>。</p>
      </section>

      <section>
        <h2>聯絡我們</h2>
        <SupportContact />
      </section>
    </LegalPage>
  );
}
