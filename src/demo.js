// Sample data so anyone can try the whole app without an API key.
// Translations are written for this sample; paraphrases and examples were generated with Claude.
export const DEMO_IMAGE = "demo/sample-page.jpg";

/** dueInDays is relative to the day the sample is loaded, so the review queue always has something in it. */
export const DEMO_WORDS = [
 {
  "en": "government",
  "ja": "政府",
  "paraphrases": [
   "the authorities",
   "administration",
   "rule"
  ],
  "distractors": [
   "governor",
   "movement",
   "management"
  ],
  "example": "The government announced a new plan to improve public transportation in the city.",
  "exampleJa": "政府は市の公共交通を改善する新しい計画を発表した。",
  "right": 3,
  "wrong": 0,
  "box": 3,
  "dueInDays": 4
 },
 {
  "en": "available",
  "ja": "利用できる、手に入る",
  "paraphrases": [
   "accessible",
   "obtainable",
   "ready to use"
  ],
  "distractors": [
   "valuable",
   "variable",
   "reliable"
  ],
  "example": "Tickets for the concert are available at the front desk until Friday.",
  "exampleJa": "コンサートのチケットは金曜日まで受付で入手できる。",
  "right": 1,
  "wrong": 2,
  "box": 1,
  "dueInDays": -1
 },
 {
  "en": "means",
  "ja": "手段、方法",
  "paraphrases": [
   "method",
   "way",
   "instrument"
  ],
  "distractors": [
   "meanings",
   "medians",
   "mines"
  ],
  "example": "Email is now the most common means of communication in many offices.",
  "exampleJa": "電子メールは今や多くの職場で最も一般的な連絡手段だ。",
  "right": 2,
  "wrong": 0,
  "box": 2,
  "dueInDays": -2
 },
 {
  "en": "likely",
  "ja": "ありそうな",
  "paraphrases": [
   "probable",
   "expected",
   "plausible"
  ],
  "distractors": [
   "lovely",
   "lively",
   "liked"
  ],
  "example": "It is likely to rain this afternoon, so take an umbrella with you.",
  "exampleJa": "今日の午後は雨が降りそうなので、傘を持っていきなさい。",
  "right": 0,
  "wrong": 0,
  "box": 0,
  "dueInDays": null
 },
 {
  "en": "therefore",
  "ja": "したがって",
  "paraphrases": [
   "as a result",
   "consequently",
   "for that reason"
  ],
  "distractors": [
   "however",
   "moreover",
   "meanwhile"
  ],
  "example": "The road was closed; therefore, we had to take a longer route home.",
  "exampleJa": "道路が閉鎖されていた。それで私たちは遠回りの道で帰らなければならなかった。",
  "right": 4,
  "wrong": 0,
  "box": 4,
  "dueInDays": 9
 },
 {
  "en": "evidence",
  "ja": "証拠",
  "paraphrases": [
   "proof",
   "testimony",
   "confirmation"
  ],
  "distractors": [
   "evident",
   "incidence",
   "evidently"
  ],
  "example": "The police found no evidence that he had been at the scene.",
  "exampleJa": "警察は彼が現場にいた証拠を何も見つけられなかった。",
  "right": 1,
  "wrong": 1,
  "box": 1,
  "dueInDays": 0
 },
 {
  "en": "range",
  "ja": "範囲",
  "paraphrases": [
   "scope",
   "extent",
   "span"
  ],
  "distractors": [
   "rage",
   "arrange",
   "change"
  ],
  "example": "The shop offers a wide range of products for people who love hiking.",
  "exampleJa": "その店はハイキング好きの人向けに幅広い商品を取りそろえている。",
  "right": 0,
  "wrong": 0,
  "box": 0,
  "dueInDays": null
 },
 {
  "en": "committee",
  "ja": "委員会",
  "paraphrases": [
   "panel",
   "board",
   "council"
  ],
  "distractors": [
   "community",
   "commodity",
   "commitment"
  ],
  "example": "The committee will meet next Tuesday to discuss the budget for next year.",
  "exampleJa": "委員会は来年の予算を話し合うため、来週火曜日に集まる。",
  "right": 2,
  "wrong": 1,
  "box": 2,
  "dueInDays": 1
 },
 {
  "en": "indeed",
  "ja": "実際に、本当に",
  "paraphrases": [
   "really",
   "in fact",
   "truly"
  ],
  "distractors": [
   "instead",
   "indeed not",
   "in need"
  ],
  "example": "The movie was long, but it was indeed worth watching until the end.",
  "exampleJa": "その映画は長かったが、最後まで見る価値が本当にあった。",
  "right": 0,
  "wrong": 1,
  "box": 1,
  "dueInDays": -1
 },
 {
  "en": "former",
  "ja": "以前の",
  "paraphrases": [
   "previous",
   "past",
   "earlier"
  ],
  "distractors": [
   "farmer",
   "formal",
   "foreign"
  ],
  "example": "My former teacher still sends me a card every New Year.",
  "exampleJa": "私の以前の先生は今でも毎年新年にカードを送ってくれる。",
  "right": 3,
  "wrong": 0,
  "box": 3,
  "dueInDays": -1
 },
 {
  "en": "issue",
  "ja": "問題、論点",
  "paraphrases": [
   "matter",
   "topic",
   "problem"
  ],
  "distractors": [
   "tissue",
   "assure",
   "ensue"
  ],
  "example": "Climate change is a serious issue that affects people all over the world.",
  "exampleJa": "気候変動は世界中の人々に影響する深刻な問題だ。",
  "right": 0,
  "wrong": 0,
  "box": 0,
  "dueInDays": null
 },
 {
  "en": "various",
  "ja": "さまざまな",
  "paraphrases": [
   "different",
   "diverse",
   "assorted"
  ],
  "distractors": [
   "variable",
   "vary",
   "vast"
  ],
  "example": "The museum has various kinds of paintings from many different countries.",
  "exampleJa": "その美術館にはさまざまな国のいろいろな種類の絵画がある。",
  "right": 1,
  "wrong": 0,
  "box": 1,
  "dueInDays": 0
 },
 {
  "en": "despite",
  "ja": "〜にもかかわらず",
  "paraphrases": [
   "in spite of",
   "regardless of",
   "notwithstanding"
  ],
  "distractors": [
   "desperate",
   "despise",
   "depict"
  ],
  "example": "Despite the heavy rain, thousands of fans came to watch the final match.",
  "exampleJa": "大雨にもかかわらず、何千人ものファンが決勝戦を見に来た。",
  "right": 0,
  "wrong": 2,
  "box": 1,
  "dueInDays": -3
 },
 {
  "en": "agreement",
  "ja": "合意、協定",
  "paraphrases": [
   "deal",
   "accord",
   "pact"
  ],
  "distractors": [
   "argument",
   "agreeable",
   "arrangement fee"
  ],
  "example": "After long talks, the two countries finally reached an agreement on trade rules.",
  "exampleJa": "長い協議の末、両国はついに貿易ルールについて合意に達した。",
  "right": 2,
  "wrong": 0,
  "box": 2,
  "dueInDays": 2
 },
 {
  "en": "growth",
  "ja": "成長、増加",
  "paraphrases": [
   "increase",
   "expansion",
   "development"
  ],
  "distractors": [
   "growl",
   "grove",
   "glow"
  ],
  "example": "The country has seen rapid economic growth over the last decade.",
  "exampleJa": "その国はこの10年間で急速な経済成長を遂げた。",
  "right": 0,
  "wrong": 0,
  "box": 0,
  "dueInDays": null
 },
 {
  "en": "relationship",
  "ja": "関係",
  "paraphrases": [
   "connection",
   "link",
   "association"
  ],
  "distractors": [
   "relation ship",
   "relevance",
   "relative"
  ],
  "example": "Researchers found a strong relationship between sleep and student test scores.",
  "exampleJa": "研究者たちは睡眠と生徒のテスト成績の間に強い関連があることを発見した。",
  "right": 5,
  "wrong": 0,
  "box": 5,
  "dueInDays": 24
 },
 {
  "en": "employment",
  "ja": "雇用",
  "paraphrases": [
   "work",
   "job",
   "occupation"
  ],
  "distractors": [
   "employee",
   "enjoyment",
   "equipment"
  ],
  "example": "Many graduates are still looking for employment after finishing university this spring.",
  "exampleJa": "多くの卒業生が今春大学を卒業した後もまだ職を探しています。",
  "right": 1,
  "wrong": 0,
  "box": 1,
  "dueInDays": -1
 },
 {
  "en": "significant",
  "ja": "重要な、かなりの",
  "paraphrases": [
   "important",
   "considerable",
   "meaningful"
  ],
  "distractors": [
   "significance",
   "signature",
   "insignificant"
  ],
  "example": "There has been a significant increase in the number of tourists this year.",
  "exampleJa": "今年は観光客の数が大幅に増加しました。",
  "right": 0,
  "wrong": 1,
  "box": 1,
  "dueInDays": 0
 },
 {
  "en": "income",
  "ja": "収入",
  "paraphrases": [
   "earnings",
   "salary",
   "revenue"
  ],
  "distractors": [
   "outcome",
   "increase",
   "outcry"
  ],
  "example": "Her monthly income is not enough to cover the high cost of living.",
  "exampleJa": "彼女の月収では高い生活費をまかなうのに十分ではありません。",
  "right": 0,
  "wrong": 0,
  "box": 0,
  "dueInDays": null
 },
 {
  "en": "attempt",
  "ja": "〜を試みる",
  "paraphrases": [
   "try",
   "endeavor",
   "seek"
  ],
  "distractors": [
   "attend",
   "attach",
   "attract"
  ],
  "example": "He attempted to climb the mountain alone despite the bad weather forecast.",
  "exampleJa": "彼は悪天候の予報にもかかわらず、一人でその山に登ろうと試みました。",
  "right": 2,
  "wrong": 0,
  "box": 2,
  "dueInDays": -1
 },
 {
  "en": "specific",
  "ja": "特定の、具体的な",
  "paraphrases": [
   "particular",
   "definite",
   "precise"
  ],
  "distractors": [
   "pacific",
   "specify",
   "special"
  ],
  "example": "Could you give me a specific example of what you mean?",
  "exampleJa": "あなたが言いたいことの具体的な例を挙げていただけますか。",
  "right": 0,
  "wrong": 0,
  "box": 0,
  "dueInDays": null
 },
 {
  "en": "potential",
  "ja": "可能性、潜在能力",
  "paraphrases": [
   "capacity",
   "possibility",
   "promise"
  ],
  "distractors": [
   "essential",
   "potent",
   "partial"
  ],
  "example": "The young player has the potential to become a great champion.",
  "exampleJa": "その若い選手には偉大なチャンピオンになる可能性があります。",
  "right": 1,
  "wrong": 1,
  "box": 1,
  "dueInDays": 1
 },
 {
  "en": "independent",
  "ja": "独立した",
  "paraphrases": [
   "autonomous",
   "self-reliant",
   "free"
  ],
  "distractors": [
   "dependent",
   "indifferent",
   "independence"
  ],
  "example": "She wanted to become independent and live on her own after graduation.",
  "exampleJa": "彼女は卒業後、独立して一人で暮らしたいと思っていました。",
  "right": 3,
  "wrong": 0,
  "box": 3,
  "dueInDays": 6
 },
 {
  "en": "influence",
  "ja": "影響",
  "paraphrases": [
   "effect",
   "impact",
   "power"
  ],
  "distractors": [
   "influenza",
   "inflow",
   "confluence"
  ],
  "example": "Parents have a strong influence on their children's attitudes toward learning.",
  "exampleJa": "親は子どもの学習に対する姿勢に強い影響を与えます。",
  "right": 0,
  "wrong": 0,
  "box": 0,
  "dueInDays": null
 }
];

/** What reading demo/sample-page.jpg returns. */
export const DEMO_PAGE = [
 {
  "no": "0101",
  "en": "legal",
  "ja": "法律の、合法の",
  "paraphrases": [
   "lawful",
   "legitimate",
   "permitted by law"
  ],
  "distractors": [
   "illegal",
   "regal",
   "local"
  ],
  "example": "You need to get legal advice before signing a contract like this.",
  "exampleJa": "このような契約書に署名する前に、法的な助言を受ける必要がある。"
 },
 {
  "no": "0102",
  "en": "theory",
  "ja": "理論",
  "paraphrases": [
   "hypothesis",
   "doctrine",
   "set of principles"
  ],
  "distractors": [
   "theater",
   "therapy",
   "thesis"
  ],
  "example": "Einstein's theory of relativity changed the way scientists think about time and space.",
  "exampleJa": "アインシュタインの相対性理論は、科学者の時間と空間についての考え方を変えた。"
 },
 {
  "no": "0103",
  "en": "throughout",
  "ja": "〜の至る所で",
  "paraphrases": [
   "all over",
   "everywhere in",
   "across"
  ],
  "distractors": [
   "through",
   "thorough",
   "throughput"
  ],
  "example": "The festival is celebrated throughout the country every summer.",
  "exampleJa": "その祭りは毎年夏に国中の至る所で祝われる。"
 },
 {
  "no": "0104",
  "en": "firm",
  "ja": "会社",
  "paraphrases": [
   "company",
   "business",
   "corporation"
  ],
  "distractors": [
   "farm",
   "form",
   "fame"
  ],
  "example": "She works for a small law firm in the center of Osaka.",
  "exampleJa": "彼女は大阪の中心部にある小さな法律事務所で働いています。"
 },
 {
  "no": "0105",
  "en": "contract",
  "ja": "契約",
  "paraphrases": [
   "agreement",
   "deal",
   "pact"
  ],
  "distractors": [
   "contrast",
   "contact",
   "content"
  ],
  "example": "The company signed a three-year contract with a new supplier last month.",
  "exampleJa": "その会社は先月、新しい供給業者と3年契約を結びました。"
 },
 {
  "no": "0106",
  "en": "consider",
  "ja": "よく考える",
  "paraphrases": [
   "regard",
   "think about",
   "contemplate"
  ],
  "distractors": [
   "consist",
   "conceive",
   "consume"
  ],
  "example": "Many people consider him to be the best player in the league.",
  "exampleJa": "多くの人が彼をリーグ最高の選手だと見なしています。"
 },
 {
  "no": "0107",
  "en": "claim",
  "ja": "〜と主張する",
  "paraphrases": [
   "assert",
   "maintain",
   "insist"
  ],
  "distractors": [
   "clam",
   "climb",
   "exclaim"
  ],
  "example": "He claimed that he had never met the man before.",
  "exampleJa": "彼はその男に以前会ったことは一度もないと主張しました。"
 },
 {
  "no": "0108",
  "en": "benefit",
  "ja": "利益、恩恵",
  "paraphrases": [
   "advantage",
   "gain",
   "profit"
  ],
  "distractors": [
   "beneficial",
   "benefactor",
   "bonus"
  ],
  "example": "Regular exercise has many health benefits for people of all ages.",
  "exampleJa": "定期的な運動は、あらゆる年齢の人々にとって多くの健康上の利点があります。"
 }
];
