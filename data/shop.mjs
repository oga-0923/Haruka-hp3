// お店の基本情報と公開設定。変更したら `node build.mjs` を実行する。
export const shop = {
  tel: '0538-44-4478',
  lunch: ['11:00', '14:30'],
  dinner: ['17:30', '22:00'],
  mapQuery: '静岡県袋井市大門14-10 インドカレー ハルカ',
  payments: ['PayPay', '楽天ペイ', 'd払い', 'au PAY', 'VISA', 'Mastercard', 'American Express'],
};
// 公開URL。Netlify では、設定した独自ドメイン（なければ xxx.netlify.app）が自動で入る
const env = process.env, live = env.NETLIFY === 'true' && env.CONTEXT === 'production';
const url = env.NETLIFY === 'true' ? (live ? env.URL : env.DEPLOY_PRIME_URL) : 'https://oga-0923.github.io/Haruka-hp3';
export const LAUNCH = true;   // 検索に出す。止めるときは false にする。検索に出るのは Netlify の本番だけ
export const site = { baseUrl: url.replace(/\/$/, '') + '/', noindex: !(LAUNCH && live) };
// Google Search Console の「HTML タグ」に出る content="..." の中身。空なら出力しない
export const GOOGLE_VERIFY = 'id21ATsg-SVzDWFD0sFKiIGpr5hcWJnTX6Q0ScHErC4';
// お知らせ: [日付, data/i18n.mjs のキー, 表示終了日（この日まで表示。なければ null）]
export const news = [['2026.05.05', 'n3', null]];
