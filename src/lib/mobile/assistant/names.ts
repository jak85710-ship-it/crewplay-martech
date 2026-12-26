import { ALL_CITIES, DISTRICTS, shortDistrict, toTai } from "@/lib/crewplay/districts";
import { normalize } from "@/lib/crewplay/parse";
import type { Team } from "@/lib/crewplay/types";
import { teamText } from "./search";

export const squash = (text: string) => toTai(normalize(text)).replace(/\s+/g, "").toLowerCase();

const PLACE_WORDS = [...new Set([...ALL_CITIES, ...ALL_CITIES.map((c) => c.slice(0, 2)), ...Object.values(DISTRICTS).flat().flatMap((d) => [d, shortDistrict(d)])])];
const VENUE_KIND = "球場|球館|會館|體育館|運動中心|活動中心|中心|國小|國中|高中|大學";
/** 大安運動中心 names one venue; 運動中心 or 大安 alone does not. */
const PLACE_AND_KIND = new RegExp(`^(?:${PLACE_WORDS.join("|")})+(?:國民)?(?:羽球|匹克球|排球|桌球)?(?:館|體育館|運動中心|活動中心|國小|國中|高中|大學)$`);
/** Words that describe hundreds of entries instead of naming one. */
const GENERIC = new RegExp(
  `^(?:${PLACE_WORDS.join("|")})*(?:(?:星期|禮拜|週|周)[一二三四五六日天]|平日|假日|歡樂|快樂|早上|晚上|下午|午後|週末|新手|固定|綜合|純|來打|時段|國民|暨兒童)*(?:羽毛球|羽球|匹克球|匹克|排球|桌球|乒乓|籃球|棒球|球)*(?:隊|團|館|場|場地|${VENUE_KIND}|揪團|球團|球隊|訓練基地)?$`
);
const isGeneric = (text: string) => GENERIC.test(text) && !PLACE_AND_KIND.test(text);

export interface NameIndex {
  aliases: string[];
  texts: Map<string, string>;
}

const cache = new WeakMap<Team[], NameIndex>();

/** Every wording a player could use for a team or venue: full names, their parts, and venue names without 羽球館. */
export function nameIndex(teams: Team[]): NameIndex {
  const hit = cache.get(teams);
  if (hit) return hit;
  const aliases = new Set<string>();
  for (const team of teams) {
    for (const source of [team.name, team.place ?? ""]) {
      const parts = [source, ...source.split(/[-–—()（）「」《》【】/｜|~,，、。:：#_]/)];
      for (const part of parts.map(squash)) {
        const base = part.replace(/(?:\d+f|\d+樓|[一二三四]樓|第?\d[\d.,;、-]*(?:面|號)?場?).*$/, "");
        const venue = base.replace(/(?:羽球館|羽球會館|排球館|球館|匹克球場|羽球場|排球場|桌球館)$/, "");
        const local = base.replace(new RegExp(`^(?:${ALL_CITIES.map((c) => `${c}|${c.slice(0, 2)}`).join("|")})(?=.{4})`), "");
        for (const alias of [part, base, local]) if (alias.length >= 3 && alias.length <= 24 && !isGeneric(alias)) aliases.add(alias);
        if (venue !== base && venue.length >= 2 && !isGeneric(venue)) aliases.add(venue);
      }
    }
  }
  const index = {
    aliases: [...aliases].sort((a, b) => b.length - a.length),
    texts: new Map(teams.map((t) => [t.id, teamText(t)])),
  };
  cache.set(teams, index);
  return index;
}

/** The longest team or venue wording in the message, and the message without it. */
export function findName(message: string, teams: Team[]): { alias: string; rest: string } | null {
  const text = toTai(normalize(message)).toLowerCase();
  const flat = squash(message);
  const alias = nameIndex(teams).aliases.find((a) => flat.includes(a));
  if (!alias) return null;
  const spaced = new RegExp([...alias].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*"));
  return { alias, rest: text.replace(spaced, " ") };
}

const FILLER =
  /請問|幫我|幫忙|麻煩|拜託|推薦|介紹|找到|找找|尋找|搜尋|查詢|看看|有沒有|是不是|可不可以|可以|能不能|哪些|哪裡|哪一|哪個|什麼|怎麼樣|怎麼|如何|為什麼|多少|幾個|幾團|所有|全部|其他|另外|或者|或是|還是|還有|如果|但是|因為|所以|比較|最近|附近|這附近|球局|揪團|球團|球隊|球友|臨打|零打|場次|場地|活動|地方|時候|時間|時段|方便|適合|喜歡|希望|想要|需要|想|要|找|打球|打|去|來|有|沒|在|的|了|嗎|呢|吧|啊|喔|耶|嘛|是|我們|我|你們|你|妳|他|它|們|就|都|也|還|再|很|太|會|能|給|跟|和|或|與|及|到|從|用|球|團|館|場|隊|人|元|塊|改成|改|換成|換|那|這|個|一下|一個|一起|左右|附近的/g;

const TOO_BROAD = /^(?:中心|國民|球場|球館|羽毛|運動|綜合|歡樂|快樂|週末|固定|台灣|大門|高雄市|\d+)$/;

/** Words left over after the conditions were read, kept only when a live entry really contains them. */
export function findKeyword(rest: string, teams: Team[]): string | null {
  const { texts } = nameIndex(teams);
  const all = [...texts.values()];
  const words = rest
    .replace(FILLER, " ")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 2 && w.length <= 14 && !TOO_BROAD.test(w));
  return words.sort((a, b) => b.length - a.length).find((w) => all.some((t) => t.includes(w))) ?? null;
}
