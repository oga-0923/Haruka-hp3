// 使い方: node build.mjs  →  docs/ に 6ページ × 11言語 の HTML を書き出す（外部パッケージ不要）
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { langs, T as T0 } from './data/i18n.mjs';
import { S } from './data/i18n-sales.mjs';
import { shop, site, news } from './data/shop.mjs';
import * as M from './data/menu.mjs';

const T = { ...T0, ...S };
for (const [k, v] of Object.entries(T)) if (v.length !== langs.length) throw new Error('言語数が合いません: ' + k);
const OUT = new URL('./docs/', import.meta.url).pathname;
const PAGES = ['index', 'lunch', 'dinner', 'takeout', 'info', 'coupon'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => Number(n).toLocaleString('en-US');
const SERIF = { ja: ['Zen Old Mincho', 'Zen+Old+Mincho:wght@500;700'], zh: ['Noto Serif SC', 'Noto+Serif+SC:wght@500;700'], hi: ['Noto Serif Devanagari', 'Noto+Serif+Devanagari:wght@500;700'], bn: ['Noto Serif Bengali', 'Noto+Serif+Bengali:wght@500;700'], ar: ['Noto Naskh Arabic', 'Noto+Naskh+Arabic:wght@500;700'] };
// 動画は中身が変わるとURLも変わるようにする（ブラウザに残った古い動画と混ざって再生できなくなるのを防ぐ）
const fileVer = f => createHash('sha1').update(fs.readFileSync(OUT + f)).digest('hex').slice(0, 8);
const filmVer = fileVer('video/hero.mp4');
const ver = Date.now().toString(36);

function makeSite(lang, li) {
  const R = lang === 'ja' ? '' : '../';            // ルートへの相対パス
  const t = k => { if (!T[k]) throw new Error('文言がありません: ' + k); return esc(T[k][li]); };
  const nm = o => esc(lang === 'ja' ? o.ja : o.en); // 料理名: 日本語以外は英語表記
  const dl = lang === 'ja' || lang === 'en' ? '' : ' lang="en" dir="ltr"';
  const yen = v => `<b>${v}</b>`;               // 金額は数字だけで見せる（通貨は各ページの注記で一度だけ伝える）
  const plus = v => `+${v}`;
  const telHref = 'tel:' + shop.tel.replace(/-/g, '');
  const mapHref = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(shop.mapQuery);
  const img = (f, alt = '', w = 580, h = 390, eager) => `<img src="${R}img/${f}.webp" alt="${alt}" width="${w}" height="${h}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
  const hoursTxt = k => `<bdi>${shop[k][0]}–${shop[k][1]}</bdi>`;
  const callBtn = (cls = '') => `<a class="btn ${cls}" href="${telHref}">${t('call')} <bdi>${shop.tel}</bdi></a>`;

  const addBtn = (ja, name, price, inner, cls = '') => `<button type="button" class="add ${cls}" data-j="${esc(ja)}" data-n="${esc(name)}" data-p="${price}" title="${t('addl')}">${inner}<span class="pl" aria-hidden="true">+</span></button>`;
  const card = (i, take) => {
    const fix = take ? i.takeFix : i.dineFix;
    const p = i.prices.map(([l, v], k) => {
      const n = fix?.[k] ?? Math.round(v * (take ? 1.08 : 1.1)), txt = `${l ? `<i>${l}</i>` : ''}${yen(num(n))}`, x = l ? ' ' + l : '';
      return take ? addBtn(i.name.ja + x, (lang === 'ja' ? i.name.ja : i.name.en) + x, n, txt) : `<span>${txt}</span>`;
    }).join('');
    return `<li class="dish" data-s="${esc((i.name.ja + i.name.en + i.desc.ja + i.desc.en).toLowerCase())}">${i.img ? img(i.img) : `<span class="noimg"></span>`}<div${dl}><h4>${nm(i.name)}</h4><p>${nm(i.desc)}</p></div><p class="price">${p}</p></li>`;
  };
  const group = (id, items, take) => `<section class="group" id="${id}"><h3>${t(id)}</h3><ul class="dishes">${items.map(i => card(i, take)).join('')}</ul></section>`;
  const setCard = s => `<li class="set" id="s-${s.img}">${img(s.img, '', 560, 360)}<div><h3${dl}>${nm(s.name)}</h3>${s.badge ? `<p class="badge">${t(s.badge)}</p>` : ''}<p class="price"><span>${yen(num(Math.round(s.price * 1.1)))}</span></p><ul${dl}>${(lang === 'ja' ? s.contents.ja : s.contents.en).map(c => `<li>${esc(c)}</li>`).join('')}</ul></div></li>`;
  const order = (list, feat) => list.filter(s => s.img !== feat).sort((a, c) => (a.badge === 'kids') - (c.badge === 'kids') || c.price - a.price);
  const feature = (list, id, key) => { const s = list.find(x => x.img === id); return `<article class="feat" id="s-${s.img}"><div class="plate">${img(s.img, '', 560, 360, true)}</div><div><h3${dl}>${nm(s.name)}</h3><p class="say">${t(key)}</p><p class="price"><span>${yen(num(Math.round(s.price * 1.1)))}</span></p><ul${dl}>${(lang === 'ja' ? s.contents.ja : s.contents.en).map(c => `<li>${esc(c)}</li>`).join('')}</ul></div></article>`; };
  const NAAN = { 'チーズナン': 'cheese_nan', 'チョコナン': 'choco_nan', 'ゴマナン': 'goma_nan', 'ハニーナン': 'honey_nan', 'ガーリックナン': 'garlic_nan', 'ハニーチーズナン': 'honey_cheese_nan', 'ガーリックチーズナン': 'garlic_cheese_nan', 'ピザナン': 'pizza_nan' };
  const strip = list => `<ul class="strip">${list.map(([f, n, v]) => `<li>${img(f)}<b${dl}>${nm(n)}</b><span class="price"><b>${plus(v)}</b></span></li>`).join('')}</ul>`;
  const naanUp = swap => `<section class="band up"><div class="wrap"><h2>${t('upn')}</h2><p>${t('upnd')}</p>${strip([...swap].reverse().flatMap(([v, l]) => l.map(x => [NAAN[x.name.ja], x.name, v])))}</div></section>`;
  const chips = list => `<ul class="chips"${dl}>${list.map(c => `<li>${nm(c.name)}${c.v ? ` <b>${plus(c.v)}</b>` : ''}</li>`).join('')}</ul>`;
  const rows = list => `<dl class="rows"${dl}>${list.map(c => `<div><dt>${nm(c.name)}</dt><dd>${yen(c.v)}</dd></div>`).join('')}</dl>`;
  const swapRows = list => `<dl class="rows">${list.map(([v, l]) => `<div><dt${dl}>${l.map(x => nm(x.name)).join(lang === 'ja' ? '、' : ', ')}</dt><dd>${plus(v)}</dd></div>`).join('')}</dl>`;
  const spice = () => `<ol class="spice" start="0">${[0, 1, 2, 3, 4].map(n => `<li class="s${n}"><b>${n}</b><span>${t('sp' + n)}</span></li>`).join('')}</ol>`;
  const options = (drinks, extra) => `<section class="band options"><div class="wrap cols two">
    <div><h3>${t('setcurry')}</h3>${chips(M.setCurries)}<h3>${t('spice')}</h3>${spice()}</div>
    <div><h3>${t('setdrink')}</h3>${chips(drinks)}</div></div></section>`;
  const note = () => `<p class="note">${t('tax')}${t('engnote') ? ' ' + t('engnote') : ''}</p>`;
  const top = (k, body, f) => `<section class="top">${f ? img(f, '', 1280, 720, true) : ''}<div class="wrap"><h1>${t(k)}</h1>${body}</div></section>`;
  const status = () => `<p class="now" data-now hidden></p><p class="status" data-status><bdi>${shop.lunch.join('–')} / ${shop.dinner.join('–')}</bdi></p>`;
  const facts = () => `<dl class="facts">
    <div><dt>${t('address')}</dt><dd>${t('addr')}</dd></div>
    <div><dt>${t('tel')}</dt><dd><a href="${telHref}"><bdi>${shop.tel}</bdi></a></dd></div>
    <div><dt>${t('hours')}</dt><dd>${t('lunch')} ${hoursTxt('lunch')}<br>${t('dinner')} ${hoursTxt('dinner')}</dd></div>
    <div><dt>${t('closed')}</dt><dd>${t('tue')}</dd></div>
    <div><dt>${t('parking')}</dt><dd>${t('p15')}</dd></div>
    <div><dt>${t('pay')}</dt><dd>${[t('cashw'), ...shop.payments.map(esc)].join(lang === 'ja' ? '、' : ', ')}</dd></div></dl>`;
  const mapFrame = () => `<iframe class="map" src="https://www.google.com/maps?q=${encodeURIComponent('静岡県袋井市大門14-10')}&amp;hl=${lang}&amp;output=embed" title="${t('map')}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  const finder = groups => `<div class="finder"><div class="wrap"><nav class="jump" aria-label="${t('menu')}">${groups.map(g => `<a href="#${g}">${t(g)}</a>`).join('')}</nav><input type="search" id="q" placeholder="${t('search')}" aria-label="${t('search')}"></div></div>`;
  const none = () => `<p class="none" id="none" role="status" hidden>${t('none')}</p>`;
  const gl = [...M.curries, ...M.others].map(g => g.id === 'naan' ? { ...g, items: [...g.items].sort((a, c) => c.prices[0][1] - a.prices[0][1]) } : g);

  const body = {
    index: () => {
      return `<section class="hero"><video id="film" src="${R}video/hero.mp4?v=${filmVer}" poster="${R}img/ph_curry.webp" muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>
      <div class="wrap"><h1>${t('h1').replaceAll('|', '<br>')}</h1><div class="copy"><p class="lead">${t('lead')}</p>${status()}<p class="go"><a class="btn" href="dinner.html">${t('seemenu')}</a>${callBtn('line')}</p></div></div>
      <button id="filmbtn" data-pause="${t('pause')}" data-play="${t('play')}" aria-label="${t('pause')}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path class="i1" d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/><path class="i2" d="M8 5v14l11-7z"/></svg></button></section>
    <section class="band doors"><div class="wrap"><h2>${t('menu')}</h2><ul>${[['lunch', 'ph_cheese', 'ml'], ['dinner', 'ph_tandoor', 'md'], ['takeout', 'ph_table', 'mt']].map(([p, f, d]) => `<li><a href="${p}.html"><span class="pic">${img(f, '', 1280, 720)}</span><b>${t(p)}</b><span>${t(d)}</span><u>${t('seemenu')}</u></a></li>`).join('')}</ul></div></section>
    <section class="full right">${img('ph_naan', '', 1280, 720)}<div class="wrap"><div><h2>${t('naanh')}</h2><p>${t('naanhome')}</p></div></div></section>
    <section class="band scene"><div class="wrap"><h2>${t('scene')}</h2><ul>${[['sc1', 'tandori_dinner', 'dinner.html#s-dinner_special', 'dinner_special'], ['sc2', 'pair_dinner', 'dinner.html#s-pair_dinner', 'pair_dinner'], ['sc3', 'child_set', 'dinner.html#s-child_set', 'child_set'], ['sc4', 'mix_grill', 'dinner.html#party', '']].map(([k, f, h, id]) => { const s = M.dinnerSets.find(x => x.img === id); return `<li><a href="${h}">${img(id || f)}<b>${t(k)}</b>${s ? `<span${dl}>${nm(s.name)}</span>` : `<span>${t('party')}</span>`}</a></li>`; }).join('')}</ul></div></section>
    <section class="deals"><div class="wrap"><h2>${t('deals')}</h2><ul>
      <li data-thu><p class="when">${t('thu')} <em hidden>${t('today')}</em></p><p class="big"><bdi>20%<small>OFF</small></bdi></p><p>${t('thud')}</p></li>
      <li><p class="when">${t('beer')}</p><p class="big"><bdi>25%<small>OFF</small></bdi></p><p>${t('beerd')}</p></li>
      <li><p class="when">${t('cash')}</p><p class="big"><bdi>10%<small>OFF</small></bdi></p><p>${t('cashd')}</p><a class="more" href="coupon.html">${t('usecoupon')}</a></li></ul></div></section>
    <section class="full">${img('spices', '', 1280, 720)}<div class="wrap"><div><h2>${t('about')}</h2><p>${t('aboutd')}</p><a class="btn line" href="info.html#story">${t('watch')}</a></div></div></section>
    <section class="band how"><div class="wrap"><h2>${t('how')}</h2><ol class="steps">
      <li><h3>${t('how1')}</h3>${chips(M.setCurries)}</li><li><h3>${t('how2')}</h3>${spice()}</li><li><h3>${t('how3')}</h3><p>${t('how3d')}</p>${img('plane_nan')}</li></ol></div></section>
    <section class="party">${img('ph_table', '', 1280, 720)}<div><h2>${t('party')}</h2><p>${t('partyd')}</p><p><strong>${t('partyr')}</strong></p><p class="go"><a class="btn" href="dinner.html#party">${t('seemenu')}</a>${callBtn('line')}</p></div></section>
    <section class="band inside"><div class="wrap"><h2>${t('inside')}</h2><p>${t('insided')}</p><div class="photos">${['top_img24', 'top_img22', 'top_img23'].map(f => img(f, '', 1000, 500)).join('')}</div></div></section>
    <section class="band last"><div class="wrap cols two"><div><h2>${t('news')}</h2><ul class="news">${news.map(([d, k, u]) => `<li${u ? ` data-until="${u}"` : ''}><time>${d}</time><p>${t(k)}</p></li>`).join('')}</ul></div>
      <div><h2>${t('info')}</h2>${facts()}<a class="btn" href="${mapHref}" target="_blank" rel="noopener">${t('openmap')}</a></div></div></section>`;
    },

    lunch: () => `${top('lunch', `<p class="lead">${hoursTxt('lunch')}</p><p>${t('naanrule')}</p>${status()}`, 'ph_cheese')}
    <section class="band"><div class="wrap">${note()}${feature(M.lunchSets, 'special_lunch', 'fl')}<ul class="sets">${order(M.lunchSets, 'special_lunch').map(setCard).join('')}</ul></div></section>${naanUp(M.naanSwap)}
    <section class="band up2"><div class="wrap"><h2>${t('more')}</h2>${strip([['tandoori_chicken', 2], ['garlic_tikka', 1], ['chicken_tikka', 0], ['chicken_nugget', 4]].map(([f, k]) => [f, M.lunchExtras[k].name, M.lunchExtras[k].v]))}${rows([M.lunchExtras[3], ...M.lunchExtras.slice(5)])}</div></section>${options(M.lunchDrinks, true)}`,

    dinner: () => `${top('dinner', `<p class="lead">${hoursTxt('dinner')}</p><p>${t('naanrule')}</p>${status()}`, 'ph_curry')}
    ${finder(['set', 'party', ...gl.map(g => g.id), 'drink'])}
    <section class="band hide" id="set"><div class="wrap"><h2>${t('set')}</h2>${note()}${feature(M.dinnerSets, 'dinner_special', 'fd')}<ul class="sets">${order(M.dinnerSets, 'dinner_special').map(setCard).join('')}</ul><p class="value">${t('value')}</p></div></section><div class="hide">${naanUp(M.naanSwap)}</div><div class="hide">${options(M.dinnerDrinks, false)}</div>
    <section class="party hide" id="party">${img('ph_table', '', 1280, 720)}<div><h2>${t('party')}</h2><p class="price"><span>${yen('3,410')}</span></p><p>${t('partyp')}</p><p>${t('partyd')}</p><p class="sub">${t('partyi')}</p><p><strong>${t('partyr')}</strong></p>${callBtn()}</div></section>
    <section class="band"><div class="wrap">${none()}${gl.map(g => group(g.id, g.items, false)).join('')}${note()}</div></section>
    <section class="band options hide" id="drink"><div class="wrap"><h2>${t('drink')}</h2><div class="drinks">${M.drinks.map(([g, l]) => `<div><h3${dl}>${nm(g.name)}</h3>${rows(l)}</div>`).join('')}</div></div></section>`,

    takeout: () => {
      const tl = ([k, v, l], when) => `<li class="set pick"><div><h3>${k ? (lang === 'ja' ? `${k}セット` : `${k} set`) : t('set')}</h3><p class="price"><span>${yen(v)}</span></p></div><ul class="minis"${dl}>${l.map(x => { const ja = `${when === 'lunch' ? 'ランチ' : 'ディナー'}${k}セット ${x.name.ja}`; return `<li>${addBtn(ja, lang === 'ja' ? ja : `${when === 'lunch' ? 'Lunch' : 'Dinner'} ${k ? k + ' ' : ''}set: ${x.name.en}`, v.replace(',', ''), img(x.img) + `<span>${nm(x.name)}</span>`, 'mini')}</li>`; }).join('')}</ul></li>`;
      const bento = (v, when) => `<li class="set pick"><div><h3>${t('bento')}</h3><p class="price">${addBtn(`スペシャル弁当（${when === 'lunch' ? 'ランチ' : 'ディナー'}）`, lang === 'ja' ? `スペシャル弁当（${when === 'lunch' ? 'ランチ' : 'ディナー'}）` : `Special bento (${when})`, v, yen(v))}</p></div><p>${t('bentod')}</p></li>`;
      const take = gl.map(g => ({ ...g, items: g.items.filter(i => i.take) }));
      return `${top('takeout', `<p class="lead">${t('order')}</p><p>${t('noset')}</p>${status()}<p class="go">${callBtn()}</p>`, 'ph_naan')}
      <section class="band"><div class="wrap"><p class="memoi">${t('memoi')}</p><h2>${t('tl')}</h2>${note()}<p>${hoursTxt('lunch')}　${t('tincl')}<br>${t('tadd')}<br>${t('tnoc')}</p><ul class="picks">${[...M.takeLunch].reverse().map(x => tl(x, 'lunch')).join('')}${bento('864', 'lunch')}</ul>
        <h3>${t('single')}</h3><ul class="dishes">${M.takeLunchSingles.map(i => card(i, true)).join('')}</ul></div></section>
      <section class="band options"><div class="wrap"><h2>${t('td')}</h2><p>${hoursTxt('dinner')}　${t('tincl')}<br>${t('tadd')}</p><ul class="picks">${tl(['', ...M.takeDinner], 'dinner')}${bento('972', 'dinner')}</ul></div></section>
      ${naanUp(M.takeNaanSwap)}
      <section class="band options"><div class="wrap cols two"><div><h3>${t('spice')}</h3>${spice()}</div><div><h3>${t('drink')}</h3><p><bdi>M ${yen('216')} / L ${yen('324')}</bdi></p>${chips(M.takeDrinks)}<div class="price beers">${M.takeBeer.map(x => addBtn(x.name.ja, lang === 'ja' ? x.name.ja : x.name.en, x.v, `<i>${nm(x.name)}</i>${yen(x.v)}`)).join('')}</div></div></div></section>
      ${finder(take.map(g => g.id))}
      <section class="band"><div class="wrap"><h2>${t('td')} — ${t('single')}</h2>${none()}${take.map(g => group(g.id, g.items, true)).join('')}${note()}</div></section>
      <button type="button" id="memobar" hidden><span>${t('memo')} <b id="mcount"></b></span><b id="msum"></b></button>
      <dialog id="memo" aria-labelledby="mh" data-minus="${t('minus')}" data-plus="${t('plus1')}"><h2 id="mh">${t('memo')}</h2><p>${t('memoh')}</p><ul id="mlist"></ul><p class="mtotal"><span>${t('total')}</span><b id="mtotal"></b></p>${callBtn()}<p class="mfoot"><button type="button" id="mclear">${t('clear')}</button><button type="button" id="mclose">${t('close')}</button></p></dialog>`;
    },

    info: () => `${top('shop', `${status()}<p class="go">${callBtn()}</p>`, 'top_img23')}
    <section class="band"><div class="wrap cols two"><div>${facts()}</div><div>${img('shop_fukuroi', t('shop'), 768, 768)}</div></div><div class="wrap mapbox">${mapFrame()}<a class="btn" href="${mapHref}" target="_blank" rel="noopener">${t('openmap')}</a></div></section>
    <section class="band options" id="story"><div class="wrap"><h2>${t('omoi')}</h2><p>${t('omoid')}</p><ul class="videos">${[['top', 'tandoor', 'v0'], ...[1, 2, 3, 4, 5].map(n => ['omoi' + n, 'v' + n, 'v' + n])].map(([f, p, k]) => `<li><video src="${R}video/${f}.mp4" poster="${R}img/${p}.webp" controls preload="none" playsinline width="1280" height="720" aria-label="${t(k)}"></video><h3>${t(k)}</h3></li>`).join('')}</ul></div></section>
    <section class="band"><div class="wrap"><h2>${t('anjo')}</h2><p>${t('anjod')}</p><p><a href="tel:${shop.anjoTel.replace(/-/g, '')}"><bdi>${shop.anjoTel}</bdi></a></p><a class="btn" href="${shop.anjoUrl}" target="_blank" rel="noopener">${t('site')}</a></div></section>`,

    coupon: () => `<section class="top cp"><div class="wrap"><h1>${t('coupon')}</h1><p class="lead">${t('cpt')}</p>
      <div class="ticket" lang="ja" dir="ltr"><div><p>インドカレー ハルカ 袋井店</p><p class="big">10%<small>OFF</small></p><p><b>ホームページ限定クーポン</b></p></div><ul><li>ランチ</li><li>ディナー</li><li>ディナーテイクアウト</li><li>現金払いのみ</li></ul></div></div></section>
      <section class="band"><div class="wrap narrow"><h2>${t('cpr')}</h2><ul class="terms">${['cpf', 'tnoc', 'cp1', 'cp2', 'cp3'].map(k => `<li>${t(k)}</li>`).join('')}</ul></div></section>`,
  };

  const langMenu = p => `<details class="lang"><summary aria-label="${t('language')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg><span>${esc(langs[li][1])}</span></summary><ul>${langs.map(([c, n]) => `<li><a href="${R}${c === 'ja' ? '' : c + '/'}${p}.html" hreflang="${c}" lang="${c}" data-lang="${c}"${c === lang ? ' aria-current="true"' : ''}>${n}</a></li>`).join('')}</ul></details>`;

  const st = Object.fromEntries(['so', 'sn', 'se', 'sc', 'sy', 'nowthu', 'nowbeer', 'nextthu'].map(k => [k, T[k][li]]));
  const ld = { '@context': 'https://schema.org', '@type': 'Restaurant', name: 'インドカレー ハルカ 袋井店', servesCuisine: ['Indian', 'Nepali'], telephone: '+81-538-44-4478',
    address: { '@type': 'PostalAddress', postalCode: '437-0038', addressRegion: '静岡県', addressLocality: '袋井市', streetAddress: '大門14-10', addressCountry: 'JP' },
    openingHoursSpecification: ['lunch', 'dinner'].map(k => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: shop[k][0], closes: shop[k][1] })) };

  for (const p of PAGES) {
    const title = p === 'index' ? t('shop') : p === 'info' ? `${t('info')} | ${t('shop')}` : `${t(p)} | ${t('shop')}`;
    const url = (c, q) => site.baseUrl + (c === 'ja' ? '' : c + '/') + (q === 'index' ? '' : q + '.html');
    const seo = site.baseUrl ? `<link rel="canonical" href="${url(lang, p)}">${langs.map(([c]) => `<link rel="alternate" hreflang="${c}" href="${url(c, p)}">`).join('')}<meta property="og:image" content="${site.baseUrl}img/ogp.jpg">` : '';
    const html = `<!DOCTYPE html>
<html style="--serif:'${SERIF[lang]?.[0] ?? 'Cormorant'}'" lang="${lang === 'zh' ? 'zh-Hans' : lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${t('lead')}">${site.noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${title}"><meta property="og:description" content="${t('lead')}"><meta property="og:type" content="website">${seo}
<meta name="theme-color" content="#1d0a0b"><link rel="icon" href="${R}img/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Old+Mincho:wght@500;700&family=Cormorant:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700${SERIF[lang] && lang !== 'ja' ? '&family=' + SERIF[lang][1] : ''}&display=swap">
<link rel="stylesheet" href="${R}style.css?v=${ver}"><script type="application/ld+json">${JSON.stringify(ld)}</script></head>
<body data-page="${p}" data-l="${lang}">
<header><div class="wrap"><a class="logo" href="index.html" aria-label="${t('shop')}"><b lang="ja">ハルカ</b></a>
<nav id="nav" aria-label="${t('menu')}">${PAGES.slice(1).map(q => `<a href="${q}.html"${q === p ? ' aria-current="page"' : ''}>${t(q)}</a>`).join('')}</nav>
<a class="tel" href="${telHref}"><bdi>${shop.tel}</bdi></a>${langMenu(p)}
<button id="burger" aria-expanded="false" aria-controls="nav">${t('menu')}</button></div></header>
<main>${body[p]()}</main>
<footer><div class="wrap"><div><b class="mark" lang="ja">ハルカ</b><p>${t('shop')}<br>${t('addr')}</p></div><nav aria-label="footer">${PAGES.map(q => `<a href="${q}.html">${t(q === 'index' ? 'home' : q)}</a>`).join('')}</nav><p><a class="ftel" href="${telHref}"><bdi>${shop.tel}</bdi></a><br>${t('closed')}: ${t('tue')}</p></div><p class="wrap copyr">© ${t('shop')}</p></footer>
<nav class="bar" aria-label="quick"><a href="${telHref}">${t('call')}</a><a href="${mapHref}" target="_blank" rel="noopener">${t('map')}</a><a href="coupon.html">${t('coupon')}</a></nav>
<script>window.HARUKA=${JSON.stringify({ lunch: shop.lunch, dinner: shop.dinner, st }).replace(/</g, '\\u003c')}</script><script src="${R}app.js?v=${ver}"></script>
</body></html>`;
    const f = path.join(OUT, lang === 'ja' ? '' : lang, p + '.html');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, html);
  }
}
langs.forEach(([l], i) => makeSite(l, i));
fs.copyFileSync(new URL('./src/style.css', import.meta.url), OUT + 'style.css');
fs.copyFileSync(new URL('./src/app.js', import.meta.url), OUT + 'app.js');
fs.writeFileSync(OUT + '.nojekyll', '');
console.log(`${langs.length * PAGES.length} ページを docs/ に書き出しました`);
