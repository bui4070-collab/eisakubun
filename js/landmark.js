/* =====================================================================
   まなびタウン v34.0：ピアノ リクエストの ジャズ アレンジ／せっていで おんがく ぜんきょく クリア あつかい
   ※ v33.0：ランドマークタワー STEP1〜4（ぜんぶ）
   ・STEP4：ブティック（★0）… タワー限定の 家具（4しゅ）・衣装（2しゅ・住民の 着せかえ）・夜景フォト こうかん（5まい → 限定品）
            ★3 ライトアップ … タワーが 季節の 色で 光る（タワー画面・夜の まち）／ラウンジに キツネの サックス／BGM 豪華版（サビで 半音上げ）
   ----------------------------------------------------------------------
   ・STEP3：展望デッキ（★2）… 双眼鏡で まちさがし（60秒で 3もん・1日1かい）／夜景フォト（1日3まい・アルバム）／流れ星（夜だけ・1日3かい）
            BGM「夜空のピアノ」ほしぞら版（ハープ・ビブラフォン 多め）
   ・STEP2：スカイラウンジ（★1）… ピアノ リクエスト／住民の 来店（1日3〜4人）／モクテルの ちゅうもん（わりあい・計算の 問題 1日3かい）
            BGM「夜空のピアノ」ラウンジ版（28小節・約60秒）
   ----------------------------------------------------------------------
   ・まちの「ランドマークタワー」を タッチすると 専用画面（#lm）が ひらく
   ・タワートップ（スマホ縦：タワーが メニュー／iPad横：左 タワー・右 フロアガイド）
   ・ロビー（コンシェルジュ・きょうの ごほうび・ソファの 住民と おはなし）
   ・エレベーター（フロアを えらぶ。★が たりない 階は カギ。ラウンジ・デッキ・ブティックは STEP2〜4 で オープン）
   ・BGM「夜空のピアノ」しずか版（ピアノ・コントラバス・グロッケン・バイオリン。28小節の うち イントロ＋A の 12小節）
   ※ features.js・science.js の あとに 読みこむ。セーブは save.lm に 追加するだけ
   ===================================================================== */
(function(){
'use strict';
const ID = 'landmark', IMG = './assets/images/landmark/';
const im = n => IMG + n + '.webp';
const now = () => Date.now();
['lm_tower','lm_tower_l','lm_lobby','lm_bird_wave','lm_bird_bow','lm_bird_gift','ic_lm_elev','ic_lm_music','ic_lm_camera','ic_lm_gift','ic_lm_lock',
  'lm_boutique','lm_fox_clerk','lm_fox_sax','ic_lm_hanger','ic_lm_ticket','bt_moonlamp','bt_starsofa','bt_minipiano','bt_nightart','bt_snowglobe','bt_towermini','wr_tux','wr_dress',
  'lm_deck','lm_townview','lm_bird_scope','lm_bird_cam','lm_bird_wish','ic_lm_scope','ic_lm_album','lm_shootstar','lm_polaroid','lm_wishmedal',
  'lm_lounge','lm_bird_piano','lm_glass_lemon','lm_glass_orange','lm_glass_berry','lm_glass_grape','lm_fr_lemon','lm_fr_orange','lm_fr_berry','lm_fr_grape','lm_cup','ic_lm_score','ic_lm_shaker']
  .forEach(k => { try{ DEFAULT_ART[k] = im(k); }catch(e){} });

/* ---------- セーブ ---------- */
function D(){
  const d = save.lm || (save.lm = {});
  d.day = d.day || ''; d.talk = d.talk || {}; d.got = d.got || 0;
  if(d.day !== dayKey()){ d.day = dayKey(); d.talk = {}; d.gift = false; d.talkL = {}; d.mk = 0; d.hunt = 0; d.shot = 0; d.wish = 0; }
  d.album = d.album || []; d.hunt = d.hunt || 0; d.shot = d.shot || 0; d.wish = d.wish || 0;
  d.talkL = d.talkL || {}; d.mk = d.mk || 0; d.mkOk = d.mkOk || 0;
  d.wear = d.wear || {}; d.wInv = d.wInv || {}; d.exN = d.exN || 0;
  return d;
}
const cellsOf = () => save.town ? Object.entries(save.town.cells).filter(([k, v]) => v === ID).map(([k]) => k) : [];
const grade = () => cellsOf().reduce((a, k) => Math.max(a, (save.town.glv || {})[k] || 0), 0);

/* ---------- フロア ---------- */
/* z：タワーの 絵の 上の タッチ範囲（％：left, top, width, height）… lm_tower.webp（2:3） */
const FLOORS = [
  {id:'deck',     n:'展望デッキ',     s:'屋上',  g:2, step:1, z:[24, 12, 52, 11], c:'#9FB8FF', d:'双眼鏡で まちさがし・夜景フォト・流れ星'},
  {id:'lounge',   n:'スカイラウンジ', s:'上層',  g:1, step:1, z:[29, 27, 42, 15], c:'#F3C76A', d:'ピアノ リクエスト・住民の 来店・モクテル'},
  {id:'boutique', n:'ブティック',     s:'中層',  g:0, step:1, z:[29, 47, 42, 14], c:'#F0A6C0', d:'タワー限定の 家具・衣装・フォト こうかん'},
  {id:'lobby',    n:'ロビー',         s:'1F',    g:0, step:1, z:[30, 66, 40, 21], c:'#E9D38E', d:'コンシェルジュ・きょうの ごほうび・住民と おはなし'}
];
const FL = id => FLOORS.find(f => f.id === id);
const isL = () => matchMedia('(orientation: landscape) and (min-width: 700px)').matches;
const ico = (k, cls = '') => `<img class="${cls}" src="${esc(im(k))}" alt="" draggable="false">`;
const tod = () => { const h = new Date().getHours(); return h >= 5 && h < 10 ? 'mor' : h >= 10 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'eve' : 'ngt'; };

/* ---------- コンシェルジュの ひとこと（同じ日は 3パターンを じゅんばんに） ---------- */
const SAY = {
  mor:['おはようございます。けさの まちは きらきら していますね。','あさの ロビーは しずかで きもちが いいですよ。','きょうも ようこそ。すてきな 1日に なりますように。'],
  day:['ようこそ ランドマークタワーへ。ごゆっくり どうぞ。','エレベーターで いろいろな 階へ 行けますよ。','ロビーの ソファで 住民の みなさんが まっていますよ。'],
  eve:['ゆうやけの まちが きれいな 時間ですね。','そろそろ まちの あかりが ともりはじめますよ。','夜の タワーは もっと すてきに なりますよ。'],
  ngt:['こんばんは。夜景が いちばん きれいな 時間です。','おほしさまが よく 見えますね。','夜の タワーへ ようこそ。ピアノの 音を どうぞ。']
};
let sayN = 0;
function sayLine(){
  const d = D(), L = SAY[tod()];
  if(!d.gift) return 'きょうの ごほうびが ロビーに とどいています。ギフトの ボタンを タッチしてね。';
  return L[(sayN++) % L.length];
}

/* ---------- ロビーの 住民（日替わり 2〜3人） ---------- */
function lobbyRes(){
  if(!save.town) return [];
  const L = nonHuman(); if(!L.length) return [];
  const seed = hashN(dayKey() + 'lm'), n = Math.min(L.length, 2 + (Math.abs(seed) % 2));
  const a = L.slice().sort((x, y) => Math.abs(hashN(x.id + dayKey())) - Math.abs(hashN(y.id + dayKey())));
  return a.slice(0, n);
}

/* ====================================================================
   STEP4：ブティックの 商品
   ・家具（わたしの家）… ポイントで 買う
   ・衣装（住民の 着せかえ）… ポイントで 買って、住民に 着せる（1人 1つ。ぬぐと もどる）
   ・フォト こうかん … 夜景フォト 5まい → 限定品（スノードーム＝家具／タワーの ミニチュア＝まちの かざり）
   ==================================================================== */
const BT_FUR = [
  {id:'lm_moonlamp',  art:'bt_moonlamp',  n:'三日月ランプ',     p:2000, sty:8,  size:1.05, d:'金の 三日月が やさしく 光る ランプ'},
  {id:'lm_nightart',  art:'bt_nightart',  n:'夜景アート',       p:2500, sty:9,  size:1.0,  d:'タワーから 見た 夜景の 絵'},
  {id:'lm_starsofa',  art:'bt_starsofa',  n:'星のソファ',       p:3500, sty:12, size:1.6, foot:[2,1], d:'星の クッションが のった ベルベットの ソファ'},
  {id:'lm_minipiano', art:'bt_minipiano', n:'ミニグランドピアノ', p:6000, sty:20, size:1.5, foot:[2,1], d:'ラウンジと おなじ 金の ふちどりの ピアノ'}
];
const BT_WEAR = [
  {id:'tux',   art:'wr_tux',   n:'タキシード',     p:3000, d:'蝶ネクタイと えりで ちょっと おとなの きぶん'},
  {id:'dress', art:'wr_dress', n:'きらきらドレス', p:3000, d:'星の ジュエルが ついた リボンの カチューシャ'}
];
const BT_EX = [
  {id:'lm_snowglobe', art:'bt_snowglobe', n:'タワーのスノードーム', k:'fur',  sty:14, size:1.0, d:'夜景フォト 5まいで こうかん（わたしの家の 家具）'},
  {id:'d_lmtower',    art:'bt_towermini', n:'タワーのミニチュア',   k:'deco', dev:30, d:'夜景フォト 5まいで こうかん（まちの かざり）'}
];
const EX_N = 5;
try{
  BT_FUR.concat(BT_EX.filter(x => x.k === 'fur')).forEach(f => {
    if(!FURNITURE.some(x => x.id === f.id)) FURNITURE.push({id:f.id, name:f.n, art:f.art, type:'fur', price:f.p || 0, lv:1, sty:f.sty, special:true});
    try{ SHOP_ONLY[f.id] = 'landmark'; }catch(e){}
    try{ FUR_SIZE[f.id] = f.size || 1; if(f.foot) FOOT[f.id] = f.foot; SIDE_W[f.id] = f.foot ? f.foot[0] * 0.95 + 0.1 : 1; }catch(e){}
  });
  BT_EX.filter(x => x.k === 'deco').forEach(f => {
    if(!TOWN_ITEMS.some(x => x.id === f.id)) TOWN_ITEMS.push({id:f.id, type:'bld', cat:'deco', name:f.n, art:f.art, emoji:'\uD83D\uDDFC', price:4000, lv:1, dev:f.dev, ev:'landmark'});
    try{ SHOP_ONLY[f.id] = 'landmark'; }catch(e){}
  });
}catch(e){ console.warn('lm boutique items', e); }
const furN = id => { try{ return homeCount(id); }catch(e){ return 0; } };
const decoN = id => { const t = save.town; if(!t) return 0; return ((t.inv || {})[id] || 0) + Object.values(t.cells).filter(v => v === id).length; };
/* 衣装：住民の 絵に かさねる（ランク専用イラストの ときも 消えない クラス名） */
try{
  const _rp = resPic;
  resPic = function(r){
    let h = _rp.apply(this, arguments);
    try{
      const w = r && save.lm && save.lm.wear && save.lm.wear[r.id]; if(!w) return h;
      const s = SP(r.sp); if(s.human) return h;
      const H = Object.assign({top:.05, hw:.7, cx:.5, dy:.10, hs:.62}, (typeof HEADS !== 'undefined' && HEADS[s.art]) || {});
      const ov = w === 'tux'
        ? `<img class="lmWear tux" src="${esc(im('wr_tux'))}" alt="" style="left:${H.cx * 100}%;top:${(H.medY || .6) * 100}%;width:${Math.max(30, H.hw * 46)}%">`
        : `<img class="lmWear dress" src="${esc(im('wr_dress'))}" alt="" style="left:${H.cx * 100}%;top:${(H.top + H.dy * .4) * 100}%;width:${Math.max(36, H.hw * H.hs * 120)}%">`;
      const i = h.lastIndexOf('</span>'); if(i > 0) h = h.slice(0, i) + ov + h.slice(i);
    }catch(e){}
    return h;
  };
}catch(e){ console.warn('lm wear', e); }
/* ★3 ライトアップの 季節の 色 */
const SEASON = () => { const m = new Date().getMonth() + 1; return m >= 3 && m <= 5 ? 'spr' : m >= 6 && m <= 8 ? 'sum' : m >= 9 && m <= 11 ? 'aut' : 'win'; };
const SEASON_N = {spr:'さくら色', sum:'マリンブルー', aut:'もみじ色', win:'スノーホワイト'};
const lit = () => grade() >= 3;

/* ---------- ラウンジの 住民（日替わり 3〜4人・なかよしが 高いほど 来やすい） ---------- */
function loungeRes(){
  if(!save.town) return [];
  const L = nonHuman(); if(!L.length) return [];
  const lob = new Set(lobbyRes().map(r => r.id)), pool = L.length > 6 ? L.filter(r => !lob.has(r.id)) : L;
  const n = Math.min(pool.length, 3 + (Math.abs(hashN(dayKey() + 'lng')) % 2));
  const sc = r => (r.fr || 0) * 2 + (Math.abs(hashN(r.id + dayKey() + 'l')) % 100) / 8;
  return pool.slice().sort((a, b) => sc(b) - sc(a)).slice(0, n);
}
/* ====================================================================
   BGM（Web Audio）… v31.0：曲を 「イベントの ならび」に して ループ
   ・quiet … 夜空のピアノ しずか版（イントロ＋A 12小節・約26秒）… ロビー・タワートップ
   ・full  … 夜空のピアノ ラウンジ版（28小節・約60秒）… スカイラウンジ
             イントロ → A → B（サビ前）→ サビ → アウトロ。サビで いろいろな 楽器が かさなる
   ・song:〈id〉 … ピアノ リクエスト（おんがくで ★1いじょうの 曲を ラウンジ風に）
   ==================================================================== */
const SND = './assets/audio/music/', FN = ['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B'];
const SAMP = {
  pf:[48,51,54,57,60,63,66,69,72,75,78,81,84], cb:[30,31,34,36,38,40,42,44,45,49,52,56,59],
  gl:[79,84,91,96,103,108], vn:[57,60,64,67,69,72,76,79,81,84,88,91], vc:[36,39,41,43,46,49,52,55,58,61,64,67,72],
  ep:[29,35,40,45,50,55,59,62,65,71,76,81,86,91,96], vb:[53,56,59,62,65,68,71,74,77,80,83,86,89],
  sx:[49,52,55,58,61,64,67,70,73,76,79,81], hn:[33,36,39,43,50,53,60,69,74,77], fl:[60,64,69,72,76,81,84,88,93,96],
  tp:[53,57,60,63,67,70,74,77,81,84], hp:[28,31,35,38,41,45,48,52,55,59,62,65,69,72,76,79,83,86,89,93,95,98,101]
};
const REL = {pf:.9, ep:.7, vb:1.4, gl:1.6, hp:1.2, cb:.35, vn:.5, vc:.5, hn:.4, sx:.25, fl:.3, tp:.25, dr:0};
const ATK = {vn:.25, vc:.3, hn:.12};
const M = {ac:null, out:null, buf:{}, on:false, tr:null, key:'', timer:0};
/* コード（ボイシング：MIDI）… オリジナル */
const CH = {
  'Ebmaj7':[51,55,58,62], 'Cm9':[51,55,58,62], 'Abmaj7':[51,55,56,60], 'Bb7sus4':[51,53,56,58], 'Bb7':[50,53,56,58],
  'Gm7':[50,53,55,58], 'Cm7':[51,55,58,60], 'F9':[51,55,57,60], 'Fm7':[51,53,56,60], 'Eb7':[49,51,55,58], 'C7':[48,52,55,58],
  'Bb':[50,53,58,62], 'Bb/Ab':[50,53,56,58], 'Eb6':[51,55,58,60], 'Ebmaj9':[53,55,58,62]
};
const ROOT = {Ebmaj7:39, Cm9:36, Abmaj7:44, Bb7sus4:46, Bb7:46, Gm7:43, Cm7:36, F9:41, Fm7:41, Eb7:39, C7:36, Bb:46, 'Bb/Ab':44, Eb6:39, Ebmaj9:39};
/* 小節：[セクション, コード（2つなら 2拍ずつ）, メロディー（[拍, MIDI, 長さ]）] */
const INTRO = [['in',['Ebmaj7'],[]], ['in',['Cm9'],[]], ['in',['Abmaj7'],[]], ['in',['Bb7sus4','Bb7'],[[3,70,1]]]];
const PART_A = [
  ['a',['Ebmaj7','Gm7'],[[0,79,1.5],[1.5,77,.5],[2,75,1],[3,74,1]]], ['a',['Cm7','F9'],[[0,75,1.5],[1.5,72,.5],[2,74,2]]],
  ['a',['Fm7','Bb7'],[[0,72,1],[1,74,.5],[1.5,75,.5],[2,77,1],[3,79,1]]], ['a',['Ebmaj7','Eb7'],[[0,79,2.5],[3,82,1]]],
  ['a2',['Abmaj7'],[[0,84,1.5],[1.5,82,.5],[2,80,1],[3,79,1]]], ['a2',['Gm7','C7'],[[0,77,1.5],[1.5,79,.5],[2,76,2]]],
  ['a2',['Fm7'],[[0,77,1],[1,75,1],[2,72,1],[3,74,1]]], ['a2',['Bb7sus4'],[[0,75,3],[3,70,1]]]
];
const PART_B = [
  ['b',['Abmaj7'],[[0,72,1],[1,75,1],[2,79,1.5],[3.5,77,.5]]], ['b',['Bb/Ab'],[[0,77,1],[1,74,1],[2,70,2]]],
  ['b',['Gm7','C7'],[[0,74,1],[1,77,1],[2,79,1],[3,82,1]]], ['b',['Fm7','Bb7'],[[0,80,1.5],[1.5,79,.5],[2,77,1],[3,82,1]]]
];
const PART_C = [
  ['c',['Abmaj7','Bb'],[[0,84,1.5],[1.5,82,.5],[2,82,1],[3,79,1]]], ['c',['Gm7','Cm7'],[[0,82,1.5],[1.5,79,.5],[2,79,1],[3,75,1]]],
  ['c',['Fm7','Bb7'],[[0,77,1],[1,79,.5],[1.5,80,.5],[2,82,1],[3,84,1]]], ['c',['Ebmaj7','Eb7'],[[0,87,2.5],[2.5,86,.5],[3,82,1]]],
  ['c',['Abmaj7','Bb/Ab'],[[0,84,1.5],[1.5,82,.5],[2,82,1],[3,86,1]]], ['c',['Gm7','C7'],[[0,87,1.5],[1.5,86,.5],[2,84,1],[3,82,1]]],
  ['c',['Fm7','Bb7'],[[0,80,1],[1,79,1],[2,77,1],[3,74,1]]], ['c',['Eb6'],[[0,75,3],[3,70,1]]]
];
const OUTRO = [['o',['Abmaj7'],[[0,79,2],[2,75,2]]], ['o',['Gm7'],[[0,77,2],[2,74,2]]], ['o',['Fm7','Bb7'],[[0,72,1],[1,74,1],[2,77,2]]], ['o',['Ebmaj9'],[[0,75,4]]]];
const TRACKS = {
  quiet:{t:'夜空のピアノ', sub:'しずかな バージョン', bpm:112, bars:INTRO.concat(PART_A)},
  full: {t:'夜空のピアノ', sub:'ラウンジ バージョン', bpm:112, bars:INTRO.concat(PART_A, PART_B, PART_C, OUTRO)},
  deck: {t:'夜空のピアノ', sub:'ほしぞら バージョン', bpm:96, bars:INTRO.concat(PART_A, OUTRO), dk:1},
  full3:{t:'夜空のピアノ', sub:'ライトアップ バージョン', bpm:112, bars:INTRO.concat(PART_A, PART_B, PART_C, OUTRO), up:1}
};
/* 小節 → イベント */
function barsToEv(bars, dk, up){
  const ev = [], E = (b, k, m, d, v) => ev.push({b, k, m, d, v});
  bars.forEach(([sec, chs, mel], i) => {
    const b0 = i * 4, per = 4 / chs.length, big = sec === 'c', mid = sec === 'b', aa = sec === 'a' || sec === 'a2';
    chs.forEach((c, j) => {
      const v = CH[c], r = ROOT[c], bt = b0 + j * per;
      if(sec === 'in' || sec === 'o'){
        v.concat([v[0] + 12, v[1] + 12]).forEach((m, q) => E(bt + q * .5 * (per / 4), dk ? 'hp' : 'pf', m, 1.5, sec === 'o' ? .12 : dk ? .18 : .15));
        if(j === 0) E(bt, 'vb', v[3] + 12, 2, .07);
        if(sec === 'o') E(bt, 'cb', r, per * .9, .22);
        return;
      }
      /* コード：A＝エレピ、B・サビ＝ピアノ＋エレピ */
      v.forEach(m => E(bt, 'ep', m, .9, aa ? .12 : .1));
      v.forEach(m => E(bt + 1.5, 'ep', m, .4, aa ? .08 : .07));
      if(!aa) v.forEach(m => E(bt, 'pf', m + 12, .6, big ? .07 : .05));
      /* ベース（ウォーキング ぎみ） */
      E(bt, 'cb', r, .8, big ? .46 : .4); E(bt + (per > 2 ? 2 : 1), 'cb', r + 7, .7, big ? .34 : .28);
      if(per > 2){ E(bt + 1, 'cb', r + 4, .6, .2); E(bt + 3, 'cb', r + 5, .6, .2); }
      /* のばす 音：A2 から ストリングス、サビで ホルン */
      if(sec === 'a2' || mid || big || dk){ E(bt, 'vn', v[3] + 12, per, mid ? .07 : big ? .08 : .05); }
      if(dk) v.concat([v[0] + 12]).forEach((m, q) => E(bt + q * (per / 5), 'hp', m + 12, 1, .08));
      if(mid || big) E(bt, 'vc', r + 12, per, .1);
      if(big) E(bt, 'hn', v[1] + 12, per * .9, .1);
    });
    /* メロディー */
    mel.forEach(([b, m, l]) => {
      E(b0 + b, 'pf', m, l, dk ? .2 : big ? .32 : .3); if(dk){ E(b0 + b, 'vb', m, l, .1); }
      if(big){ E(b0 + b, 'fl', m, l, .12); E(b0 + b, 'sx', m - 12, l, .14); }
      if(sec === 'a2') E(b0 + b, 'vb', m, l, .06);
      if(up && aa) E(b0 + b, 'sx', m - 12, l, .1);   /* ★3：キツネの サックスが A から いっしょに 　ふく */
    });
    /* サビ前：サックスの 合いの手 */
    if(mid && i % 2 === 1){ [[2.5,82],[3,80],[3.5,79]].forEach(([b, m]) => E(b0 + b, 'sx', m - 12, .45, .16)); }
    /* サビ：トランペットの キメ・グロッケン */
    if(big){ if(i % 2 === 0) E(b0, 'gl', 91 + (i % 4 ? 0 : 3), 1, .07); if(i % 4 === 3){ E(b0 + 3, 'tp', 70, .5, .14); E(b0 + 3.5, 'tp', 75, .5, .16); } }
    /* ドラム：A＝ブラシ風（かるく）／B＝だんだん 強く／サビ＝スティック */
    if((aa || mid || big) && !dk){
      for(let q = 0; q < 8; q++) E(b0 + q * .5, 'dr', q % 2 ? 'hhc' : 'hhc', 0, aa ? (q % 2 ? .07 : .11) : big ? (q % 2 ? .14 : .2) : .13);
      E(b0, 'dr', 'kick', 0, aa ? .25 : .5); E(b0 + 2, 'dr', 'kick', 0, aa ? .18 : .42);
      if(!aa){ E(b0 + 1, 'dr', 'snare', 0, mid ? .12 + .05 * (i % 4) : .3); E(b0 + 3, 'dr', 'snare', 0, mid ? .14 + .05 * (i % 4) : .32); }
      else E(b0 + 3, 'dr', 'stick', 0, .12);
      if(mid && i % 4 === 3){ [2.5, 3, 3.5].forEach(b => E(b0 + b, 'dr', 'snare', 0, .26)); }
      if(sec === 'c' && (i === INTRO.length + PART_A.length + PART_B.length)) E(b0, 'dr', 'crash', 0, .3);
    }
  });
  return ev;
}
/* リクエスト曲：メロディー（ピアノ）＋ ビブラフォン ＋ コード（エレピ）＋ ベース */
const PCN = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
function pcsOf(nm){
  const m = /^([A-G])([#b]?)(.*)$/.exec(nm); if(!m) return null;
  const r = (PCN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12, q = m[3];
  const mi = /^m(?!aj)/.test(q), dim = /dim/.test(q);
  const a = [r, (r + (mi || dim ? 3 : 4)) % 12, (r + (dim ? 6 : 7)) % 12];
  if(/maj7/.test(q)) a.push((r + 11) % 12); else if(/7/.test(q)) a.push((r + 10) % 12); else if(/6/.test(q)) a.push((r + 9) % 12);
  return a;
}
const inR = (pc, lo) => { let m = lo - (lo % 12) + pc; if(m < lo) m += 12; return m; };
function songEv(s){
  const ev = [], E = (b, k, m, d, v) => ev.push({b, k, m, d, v});
  const lo = Math.min(...s.notes.map(n => n.m)), up = lo < 62 ? 12 : 0;
  s.notes.forEach(n => { E(n.b, 'pf', n.m + up, Math.max(.4, n.d * .95), .3); E(n.b, 'vb', n.m + up, n.d, .05); });
  const C = s.ch;
  if(C && C.c){
    const B = C.bt || 4, pk = C.pk || 0;
    C.c.split('|').map(x => x.trim().split(/\s+/)).forEach((chs, i) => {
      const b0 = pk + i * B; if(b0 >= s.beats) return; const per = B / chs.length;
      chs.forEach((c, j) => { const p = pcsOf(c); if(!p) return; const bt = b0 + j * per;
        const vo = p.map(pc => inR(pc, 52)).sort((a, b) => a - b);
        vo.forEach(m => E(bt, 'ep', m, per * .45, .09)); if(per >= 2) vo.forEach(m => E(bt + per / 2, 'ep', m, per * .35, .06));
        E(bt, 'cb', inR(p[0], 36), per * .8, .32); if(per >= 3) E(bt + per / 2, 'cb', inR(p[2], 36), per * .4, .2); });
    });
  } else {
    /* コードが ない 曲：ベースだけ（1小節 ごとに 最初の 音） */
    for(let b = 0; b < s.beats; b += 4){ const n = s.notes.find(x => x.b >= b && x.b < b + 4); if(n) E(b, 'cb', inR(n.m % 12, 36), 3, .26); }
  }
  return ev;
}
/* ====================================================================
   v34.0：ピアノ リクエストの ジャズ アレンジ（jazz_test v5 と おなじ ないよう）
   ・JAZZ_REHARM に ある 19きょくは ジャズ（イントロ 5しゅ → テーマ → サックス → テーマ → エンディング）
   ・それ いがい（あの雲のように・カノン・トルコ行進曲 など）は これまでの ラウンジ風
   ・くり返す たびに イントロ・強弱を 作りなおす
   ==================================================================== */
const JZ = (function(){
const PCN = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
function parseSong(s){
  if(s.notes) return s.notes; let t = 0; const a = [];
  s.n.trim().split(/\s+/).forEach(x => { const [nm, b] = x.split(':'), d = +b;
    if(nm !== 'R') a.push({m:12 * (+nm.slice(-1) + 1) + PCN[nm[0]] + (nm[1] === '#' ? 1 : 0), b:t, d});
    t += d; });
  s.beats = t; return s.notes = a;
}

/* =====================================================================
   ジャズ アレンジャー（jazz_test v5 と おなじ）
   ・JAZZ_REHARM … 参考音源の 解析から 作った 曲ごとの コード（1小節ずつ。2つなら 半分ずつ）
     bt＝1小節の 拍、key＝主音、mi＝短調、soft＝しずかな 曲
     弱起（pk）の 曲は、拍の 位置を ずらして 0小節目を「弱起の 小節」に する
   ===================================================================== */
const JAZZ_REHARM = {
  kira:     {bpm:112, key:0, c:'C6 A7|Dm7 C6|Fmaj7 Em7|G7 C6|C6 Dm7|Cmaj7 G7|Em7 Dm7|Em7 G7|C6 A7|Dm7 C6|Fmaj7 Em7|G7 C6'},
  kaeru:    {bpm:128, key:0, c:'Cmaj7 Dm7|Em7 A7|Cmaj7 F7|Em7 A7|Fmaj7 Fm6|Cmaj7 A7|Dm7 G7|G7 C6'},
  mary:     {bpm:124, key:0, c:'C6 Am7|Dm7 G7|Bm7b5 E7|Am7 G7|C6 Am7|Em7 A7|Dm7 G7|C69'},
  chou:     {bpm:120, key:0, c:'C6 Am7|Dm7 G7|C6 Dm7|Em7 A7|Dm7 G7|Bm7b5 E7|Am7 G7|C6|G7|Dm7 G7|Cmaj7 Am7|Fmaj7 Fm6|Em7 A7|Dm7 G7|Dm7 G7|C69'},
  london:   {bpm:116, key:0, c:'C6 G7|Cmaj7 A7|Dm7 G7|Em7 A7|Dm7 G7|Cmaj7 A7|Dm7 G7|C69'},
  acha:     {bpm:136, key:7, c:'G6 Em7|Am7 D7|Bm7 D7|G6 B7|Em7 A7|Dm7 G7|Cmaj7 Cm6|Am7 D7|G6 Em7|Am7 D7|Bm7 D7|G69'},
  hotcross: {bpm:108, key:0, c:'Cmaj7 Am7|Em7 Ebdim7|Dm7 G7|G7 C6|Cmaj7 Am7|Fmaj7 Fm6|Am7 D7|G7 C69'},
  frere:    {bpm:112, key:0, c:'Cmaj7 Am7|Dm7 G7|Cmaj7 Em7|Fmaj7 Fm6|C6 Am7|G7 C6|Am7 D7|Dm7 G7sus|Cmaj7 Am7|Dm7 G7|Cmaj7 Em7|Fmaj7 Fm6|C6 Am7|G7 C6|Am7 D7|Dm7 G7sus'},
  oldmac:   {bpm:120, key:0, c:'Cmaj7 A7|Dm7 G7|C6 G7|C6|C6 Am7|Fmaj7 Em7|Dm7 G7|C6|Cmaj7 C7|Fmaj7 Bb7|Dm7 G7|C69'},
  /* ---- ついかした 10きょく ---- */
  row:      {bpm:120, key:0, bt:3, c:'C6|Am7|Dm7 G7|Cmaj7|C6|Am7|Dm7 G7|C6|C6|Am7|Dm7 G7|Cmaj7|C6|Am7|Dm7 G7|C69'},
  joy:      {bpm:112, key:0, c:'Cmaj7 Fmaj7|Dm7 G7|C6 Em7|Dm7 G7|Cmaj7 Fmaj7|Dm7 G7|C6 Em7|G7sus C6|Dm7 Cmaj7|G7 Am7|Dm7 G7|Am7 G7|Cmaj7 Fmaj7|Dm7 G7|C6 Em7|G7sus C69'},
  saints:   {bpm:116, key:0, pk:3, c:'Dm7 G7|C6|C6 Dm7|C6|C6 Dm7|C6 A7|Dm7 G7|Dm7|G7|C6 C7|Fmaj7|F6 Fm6|Cmaj7 Dm7|Em7 A7|Dm7 G7|C69'},
  happy:    {bpm:100, key:0, bt:3, pk:1, c:'G7|C6|G7|Dm7 G7|C6 C7|Fmaj7|Dm7 G7|C6 G7|C6 G7|C6|G7|Dm7 G7|C6 C7|Fmaj7|Dm7 G7|C6 G7|C69'},
  fate:     {bpm:120, key:0, mi:1, long:1, c:'Cm6|G7|Cm6|Fm7 G7|Cm7|G7|Fm6 G7|G7|Cm7|Bb7|Abmaj7|G7|Cm6|G7|Bb7 Ebmaj7|Fm7 Bb7|Cm6|G7|G7|Cm6',
    n:'R:.5 G4:.5 G4:.5 G4:.5 D#4:2 R:.5 F4:.5 F4:.5 F4:.5 D4:2 R:.5 G4:.5 G4:.5 G4:.5 D#4:2 R:.5 G#4:.5 G#4:.5 G#4:.5 G4:2 R:.5 D#5:.5 D#5:.5 D#5:.5 C5:2 R:.5 G4:.5 G4:.5 G4:.5 D4:2 R:.5 G#4:.5 G#4:.5 G#4:.5 G4:2 R:.5 F5:.5 F5:.5 F5:.5 D5:2 R:.5 G5:.5 G5:.5 F5:.5 D#5:2 R:.5 F5:.5 F5:.5 D#5:.5 D5:2 R:.5 D#5:.5 D#5:.5 D5:.5 C5:2 R:.5 D5:.5 D5:.5 C5:.5 B4:2 R:.5 G4:.5 G4:.5 G4:.5 D#4:2 R:.5 F4:.5 F4:.5 F4:.5 D4:2 R:.5 A#4:.5 A#4:.5 A#4:.5 D#5:2 F5:2 A#4:2 R:.5 G4:.5 G4:.5 G4:.5 D#4:2 R:.5 F4:.5 F4:.5 F4:.5 D4:2 R:.5 G4:.5 G4:.5 G4:.5 B3:2 C4:4'},
  elise:    {bpm:126, key:9, mi:1, bt:3, pk:1, long:1, c:'E7|E7|Am7|E7|Am6|E7|Am7|Dm7 E7|Am6 E7|E7|Am7|E7|Am6|E7|Am7|Dm7 E7|Am7 G7|Cmaj7|G7|Am7|E7|Emaj7|E7|Am7|E7|Am6|E7|Am7|Dm7 E7|Am6',
    n:'E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1 R:.5 C4:.5 E4:.5 A4:.5 B4:1 R:.5 E4:.5 G#4:.5 B4:.5 C5:1 R:.5 E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1 R:.5 C4:.5 E4:.5 A4:.5 B4:1 R:.5 E4:.5 C5:.5 B4:.5 A4:2 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1 R:.5 C4:.5 E4:.5 A4:.5 B4:1 R:.5 E4:.5 G#4:.5 B4:.5 C5:1 R:.5 E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1 R:.5 C4:.5 E4:.5 A4:.5 B4:1 R:.5 E4:.5 C5:.5 B4:.5 A4:1 R:.5 B4:.5 C5:.5 D5:.5 E5:1.5 G4:.5 F5:.5 E5:.5 D5:1.5 F4:.5 E5:.5 D5:.5 C5:1.5 E4:.5 D5:.5 C5:.5 B4:.5 R:.5 E4:.5 E5:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1 R:.5 C4:.5 E4:.5 A4:.5 B4:1 R:.5 E4:.5 G#4:.5 B4:.5 C5:1 R:.5 E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1 R:.5 C4:.5 E4:.5 A4:.5 B4:1 R:.5 E4:.5 C5:.5 B4:.5 A4:3'},

  minuet:   {bpm:120, key:7, bt:3, long:1, c:'G6|Em7|Cmaj7|G6|Am7|Gmaj7|D7|Am7 D7|G6|Gmaj7 Em7|Am7 D7|G6 Em7|Am7|Gmaj7|Am7 D7|G6|Gmaj7|Am7 D7|Em7|A7|A7|Em7 A7|D6 A7|Dmaj7|Gmaj7|Cmaj7|Am7|D7|G6|Am7|G6 D7|G69',
    n:'D5:1 G4:.5 A4:.5 B4:.5 C5:.5 D5:1 G4:1 G4:1 E5:1 C5:.5 D5:.5 E5:.5 F#5:.5 G5:1 G4:1 G4:1 C5:1 D5:.5 C5:.5 B4:.5 A4:.5 B4:1 C5:.5 B4:.5 A4:.5 G4:.5 F#4:1 G4:.5 A4:.5 B4:.5 G4:.5 A4:3 D5:1 G4:.5 A4:.5 B4:.5 C5:.5 D5:1 G4:1 G4:1 E5:1 C5:.5 D5:.5 E5:.5 F#5:.5 G5:1 G4:1 G4:1 C5:1 D5:.5 C5:.5 B4:.5 A4:.5 B4:1 C5:.5 B4:.5 A4:.5 G4:.5 A4:1 B4:.5 A4:.5 G4:.5 F#4:.5 G4:3 B5:1 G5:.5 A5:.5 B5:.5 G5:.5 A5:1 D5:.5 E5:.5 F#5:.5 D5:.5 G5:1 E5:.5 F#5:.5 G5:.5 D5:.5 C#5:1 B4:.5 C#5:.5 A4:1 A4:.5 B4:.5 C#5:.5 D5:.5 E5:.5 F#5:.5 G5:1 F#5:1 E5:1 F#5:1 A4:1 C#5:1 D5:3 D5:1 G4:.5 F#4:.5 G4:1 E5:1 G4:.5 F#4:.5 G4:1 D5:1 C5:1 B4:1 A4:.5 G4:.5 F#4:.5 G4:.5 A4:1 D4:.5 E4:.5 F#4:.5 G4:.5 A4:.5 B4:.5 C5:1 B4:1 A4:1 B4:.5 D5:.5 G4:1 F#4:1 G4:3'},
  xm_jingle:{bpm:116, key:7, c:'G6|Gmaj7 A7|Am7 D7|Am7 D7|G6|G6 E7|Am7 D7|D7 G6|G6 Em7|Am7 D7|C6 Bm7|Am7 D7|G6 Em7|Am7 D7|C6 E7|D7 G69'},
  xm_silent:{bpm:72, key:10, bt:3, soft:1, c:'Bb6|Gm7|Cm7 F7|Bb6|Ebmaj7|Bb6 G7|Cm7|Bb6 G7|Cm7 F7|Bb6 Gm7|Cm7 F7|Bb69'},
  xm_wish:  {bpm:116, key:9, bt:3, pk:3, c:'E7|Amaj7|Dmaj7|B7|E7|C#7|F#m7|Bm7 E7|A6|F#m7|C#m7|F#m7 B7|E7|Amaj7 F#7|Bm7 E7|Dmaj7 E7|A69'}
};
const NOTE_PC = {C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
const NN = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
/* コード名 → {r:根音, iv:[構成音], g:[左手の 根音なし ボイシング（3・7・9／13）]} */
function chordOf(nm){
  const m = /^([A-G](?:#|b)?)(.*)$/.exec(nm); if(!m) return null;
  const r = NOTE_PC[m[1]], q = m[2];
  let iv, g;
  if(q === 'maj7')      { iv = [0,4,7,11]; g = [4,11,14,19]; }
  else if(q === '6')    { iv = [0,4,7,9];  g = [4,9,14,19]; }
  else if(q === '69')   { iv = [0,4,7,9,14]; g = [4,9,14,19]; }
  else if(q === 'm7')   { iv = [0,3,7,10]; g = [3,10,14,19]; }
  else if(q === 'm6')   { iv = [0,3,7,9];  g = [3,9,14,19]; }
  else if(q === '7')    { iv = [0,4,7,10]; g = [4,10,14,21]; }
  else if(q === '7sus') { iv = [0,5,7,10]; g = [5,10,14,19]; }
  else if(q === 'm7b5') { iv = [0,3,6,10]; g = [3,10,13,18]; }
  else if(q === 'dim7') { iv = [0,3,6,9];  g = [3,9,12,18]; }
  else if(q === 'm')    { iv = [0,3,7,10]; g = [3,10,14,19]; }
  else                  { iv = [0,4,7,9];  g = [4,9,14,19]; }   // 三和音 → 6th
  return {nm, r, iv, g, pcs:iv.map(x => (r + x) % 12)};
}
const nearPc = (pc, lo) => { let m = lo - (((lo % 12) + 12) % 12) + pc; if(m < lo) m += 12; return m; };
let BT = 4;   // いま アレンジ中の 曲の 1小節の 拍
/* 小節ごとの コード表（拍 → コード） */
function chartOf(chStr, beats, bt){
  bt = bt || BT;
  const bars = chStr.split('|').map(x => x.trim().split(/\s+/).map(chordOf)), seg = [];
  bars.forEach((cs, i) => { const per = bt / cs.length; cs.forEach((c, j) => seg.push({b:i * bt + j * per, d:per, c})); });
  const at = b => { let s = seg[0]; for(const x of seg){ if(x.b <= b + 1e-6) s = x; else break; } return s.c; };
  return {seg, at, bars:bars.length};
}
/* スウィング：8分の ウラ（.5）を うしろに ずらす */
const swingB = (b, r) => { const i = Math.floor(b + 1e-6), f = b - i; return Math.abs(f - .5) < 1e-6 ? i + r : b; };

/* ---------- 強弱 ---------- */
/* 拍の 強さ：1拍目 ＞ （4拍子なら 3拍目）＞ ほかの 拍 ＞ ウラ */
const metric = b => { const f = b - Math.floor(b + 1e-6), bb = ((Math.floor(b + 1e-6) % BT) + BT) % BT;
  if(f > .01) return .78; return bb === 0 ? 1 : (BT === 4 && bb === 2) ? .9 : .84; };
/* フレーズの 山：2小節の なかで ふくらんで しぼむ */
const arc = (b, len) => { const p = ((b % len) + len) % len / len; return .86 + .24 * Math.sin(Math.PI * Math.min(1, p * 1.15)); };
let RND = Math.random;
const jit = a => 1 + (RND() * 2 - 1) * a;

/* ---------- パートを つくる ---------- */
/* 右手：ブロックコード（メロディー＋下に コードの 音）。メロディーを 強く、内声は よわく */
function rhBlock(E, notes, chart, off, inst, vol, opt){
  const hi = Math.max(...notes.map(n => n.m)), lo = Math.min(...notes.map(n => n.m)), rng = Math.max(1, hi - lo);
  notes.forEach(n => {
    const c = chart.at(n.b), top = n.m + opt.up;
    const dv = vol * metric(n.b) * arc(n.b, 2 * BT) * (.9 + .2 * (n.m - lo) / rng) * jit(.07) * (n.d >= 2 ? 1.05 : 1);
    E(off + n.b, inst, top, Math.max(.35, n.d * .92), dv);
    if(!c || n.d < .5 - 1e-6 || opt.single) return;
    const cand = [];
    for(let m = top - 1; m >= top - 11; m--) if(c.pcs.includes(((m % 12) + 12) % 12) && top - m >= 2) cand.push(m);
    const pick = cand.filter((m, i) => i === 0 || cand[i - 1] - m >= 2).slice(0, n.d >= 1 ? 3 : 2);
    pick.forEach((m, k) => E(off + n.b + (k + 1) * .006, inst, m, Math.max(.3, n.d * .85), dv * (k === 0 ? .48 : .38) * jit(.08)));
  });
}
/* 左手：低い ルート（ベースの かわり）＋ ジャズ ボイシング
   4拍子＝チャールストン（1拍目＋2拍目ウラ）／3拍子＝ジャズワルツ（1拍目＋2拍目ウラ）。ウラは よわく */
function lhComp(E, chart, off, beats, vol, alt, root){
  chart.seg.forEach(s => {
    if(s.b >= beats) return;
    const c = s.c; if(!c) return;
    let base = nearPc((c.r + c.g[0]) % 12, 52); if(base > 60) base -= 12;
    const v = c.g.map(x => base + (x - c.g[0]));
    const voi = [...new Set(v.map(m => m > 70 ? m - 12 : m))].sort((x, y) => x - y);
    let hits;
    if(s.d >= 4) hits = alt ? [[0,1.4],[2.5,.6],[3.5,.4]] : [[0,1.3],[1.5,.5]];
    else if(s.d >= 3) hits = alt ? [[0,1.1],[1.5,.5],[2.5,.35]] : [[0,1.1],[1.5,.5]];
    else hits = [[0, s.d > 1 ? .9 : .5], ...(s.d >= 2 ? [[1.5, .4]] : [])];
    hits.forEach(([h, d], k) => { const dv = vol * (k ? .62 : 1) * jit(.1);
      voi.forEach((m, j) => E(off + s.b + h + j * .008, 'pf', m, d, dv * (j === voi.length - 1 ? 1.08 : .92))); });
    if(root !== false){ let r = nearPc(c.r, 36); if(r > 45) r -= 12; E(off + s.b, 'pf', r, Math.min(s.d, 2) * .9, vol * 1.05 * jit(.06)); }
  });
}
/* ドラム：4拍子＝ライドの スウィング＋ハイハット 2・4／3拍子＝ジャズワルツ（ライド 1・2・3、2拍目ウラ） */
function drums(E, off, beats, vol, soft){
  for(let b = 0; b < beats; b++){
    const bb = b % BT;
    if(BT === 3){
      E(off + b, 'dr', 'ride', 0, vol * (bb === 0 ? .5 : .4) * jit(.12));
      if(bb === 1) E(off + b + .5, 'dr', 'ride', 0, vol * .26 * jit(.15));
      if(bb !== 0){ E(off + b, 'dr', 'hhc', 0, vol * .36 * jit(.1)); E(off + b, 'dr', 'stick', 0, vol * (soft ? .08 : .13) * jit(.15)); }
      if(bb === 0) E(off + b, 'dr', 'kick', 0, vol * .15 * jit(.1));
    } else {
      E(off + b, 'dr', 'ride', 0, vol * (bb % 2 ? .55 : .42) * jit(.12));
      if(bb === 1 || bb === 3){ E(off + b + .5, 'dr', 'ride', 0, vol * .28 * jit(.15)); E(off + b, 'dr', 'hhc', 0, vol * .5 * jit(.1)); E(off + b, 'dr', 'stick', 0, vol * (soft ? .13 : .2) * jit(.15)); }
      if(bb === 0) E(off + b, 'dr', 'kick', 0, vol * .14 * jit(.1));
    }
    if(RND() < .12) E(off + b + .5, 'dr', 'snare', 0, vol * .06);   // ゴーストノート
  }
}
/* 2コーラス目：サックスの フェイク
   ・長い 音の あとの すきまは 音階に そって なめらかに（大きな 跳躍なし）
   ・すこし 下へ ふくらんで、次の 音の となりから そっと つなぐ／つなぎの 音は だんだん 弱く */
function saxFake(E, notes, chart, off, vol, key, mi){
  const SC = (mi ? [0,2,3,5,7,8,11] : [0,2,4,5,7,9,11]).map(x => (x + (key || 0)) % 12);
  const inSc = m => SC.includes(((m % 12) + 12) % 12);
  const snap = (p, c, strong) => {
    let best = null, bd = 99;
    for(let m = Math.floor(p) - 3; m <= Math.ceil(p) + 3; m++){
      if(!inSc(m) && !(c && c.pcs.includes(((m % 12) + 12) % 12))) continue;
      const d = Math.abs(m - p) - (strong && c && c.pcs.includes(((m % 12) + 12) % 12) ? .6 : 0);
      if(d < bd){ bd = d; best = m; } }
    return best;
  };
  const scNb = (g, dir) => { let m = g + dir, k = 0; while(!inSc(m) && k++ < 3) m += dir; return m; };
  notes.forEach((n, i) => {
    const nx = notes[i + 1], c = chart.at(n.b), dv = vol * metric(n.b) * arc(n.b, 2 * BT) * jit(.06);
    if(n.d >= 2 && c){
      E(off + n.b, 'sx', n.m, 1.15, dv * 1.06);
      const steps = Math.round((n.d - 1) * 2), goal = nx ? nx.m : n.m;
      const apr = goal > n.m + 2 ? scNb(goal, -1) : scNb(goal, +1);
      const dip = steps >= 4 ? 3 : steps >= 2 ? 1.5 : 0;
      let prev = n.m;
      for(let k = 0; k < steps; k++){
        const x = (k + 1) / steps, last = k === steps - 1;
        let m = last ? apr : snap(n.m + (apr - n.m) * x - dip * Math.sin(Math.PI * x), chart.at(n.b + 1 + k * .5), k % 2 === 0);
        if(!last && m === prev) m = snap(m + (apr < prev ? -1.2 : 1.2), null, false);
        if(Math.abs(m - prev) > 5) m = snap(prev + Math.sign(m - prev) * 3, null, false);
        E(off + n.b + 1 + k * .5, 'sx', m, last ? .55 : .45, vol * (k % 2 ? .58 : .7) * (1 - .35 * x) * jit(.06));
        prev = m;
      }
    } else if(n.d >= 1 && nx && Math.abs(nx.m - n.m) >= 3 && RND() < .4){
      E(off + n.b, 'sx', n.m, .45, dv); E(off + n.b + .5, 'sx', scNb(nx.m, nx.m > n.m ? -1 : 1), .4, dv * .55);
    } else E(off + n.b, 'sx', n.m, Math.max(.35, n.d * .9), dv);
  });
}

/* ---------- イントロ（5パターン・4小節。短調・3拍子にも 対応） ---------- */
const INTROS = {turn:{n:'ii–V の まわし'}, vamp:{n:'ゆらゆら ヴァンプ'}, solo:{n:'ピアノ ソロの アルペジオ'}, tail:{n:'さいごの フレーズから'}, drum:{n:'ドラムから'}};
const INTRO_ORDER = ['turn','vamp','solo','tail','drum'];
const SONG_INTRO = {kira:'solo', kaeru:'vamp', mary:'turn', chou:'solo', london:'drum', acha:'vamp', hotcross:'tail', frere:'tail', oldmac:'drum',
  row:'vamp', joy:'turn', saints:'drum', happy:'solo', fate:'drum', elise:'solo', minuet:'turn', xm_jingle:'drum', xm_silent:'solo', xm_wish:'vamp'};
function introChart(type, key, mi){
  const k = n => NN[(key + n) % 12], I = mi ? k(0) + 'm6' : k(0) + '6', iiV = mi ? `${k(2)}m7b5 ${k(7)}7` : `${k(2)}m7 ${k(7)}7`;
  if(type === 'turn') return mi ? `${iiV}|${I} ${k(5)}m7|${iiV}|${iiV}` : `${k(4)}m7 ${k(9)}7|${iiV}|${k(4)}m7 ${k(9)}7|${iiV}`;
  if(type === 'vamp') return mi ? `${I}|${k(5)}m7|${I}|${iiV}` : `${I}|${k(9)}m7|${I}|${iiV}`;
  if(type === 'solo') return mi ? `${I}|${k(8)}maj7|${iiV}|${k(2)}m7b5 ${k(7)}7sus` : `${k(0)}maj7|${k(5)}maj7|${k(4)}m7 ${k(9)}7|${k(2)}m7 ${k(7)}7sus`;
  return `${I}|${I}|${iiV}|${iiV}`;
}
function makeIntro(type, E, key, mi, notes, chart, up, P, total){
  const L = 4 * BT;
  if(type === 'turn'){
    const c = chartOf(introChart('turn', key, mi), L);
    if(P.comp) lhComp(E, c, 0, L, .15, true); drums(E, 0, L, .42, true);
    c.seg.forEach((s, i) => { if(P.mel && i % 2 === 1){ const x = s.c; [x.g[2], x.g[3]].forEach((g, j) => E(s.b + Math.min(1.5, s.d - .5) * .5 + j * .5, 'pf', nearPc((x.r + g) % 12, 72), .45, (.16 + i * .012) * jit(.1))); } });
    return {len:L, chart:c};
  }
  if(type === 'vamp'){
    const c = chartOf(introChart('vamp', key, mi), L);
    if(P.comp) lhComp(E, c, 0, L, .14, false); drums(E, 0, L, .36, true);
    if(P.mel) c.seg.forEach((s, i) => { const x = s.c; [s.d - 1.5, s.d - .5].forEach((h, j) => { if(h < .5) return;
      const tops = x.g.map(g => nearPc((x.r + g) % 12, 70)).sort((a, b) => a - b).slice(-3);
      tops.forEach((m, q) => E(s.b + h, 'pf', m, .35, (.11 + i * .02) * (q === 2 ? 1.1 : .8) * (j ? .8 : 1) * jit(.1))); }); });
    return {len:L, chart:c};
  }
  if(type === 'solo'){
    const c = chartOf(introChart('solo', key, mi), L);
    c.seg.forEach((s, i) => { const x = s.c, r = nearPc(x.r, 36);
      const arp = [r, r + 7, ...x.g.map(g => r + 12 + g)].filter(m => m < 86);
      const step = s.d >= 3 ? .5 : .25;
      arp.forEach((m, j) => { if(j * step < s.d) E(s.b + j * step, 'pf', m, s.d - j * step + .2, (.1 + .1 * j / arp.length) * (.85 + i * .05) * jit(.08)); });
      if(P.mel && s.d >= 3) E(s.b + s.d - 1.5, 'pf', nearPc((x.r + x.g[3]) % 12, 76), 1.4, .17 * jit(.1)); });
    return {len:L, chart:c};
  }
  if(type === 'tail'){   // 曲の さいご 2小節を ピアノだけで → ii–V
    const from = total - 2 * BT;
    const tail = notes.filter(n => n.b >= from).map(n => ({m:n.m, b:n.b - from, d:n.d}));
    const k = n => NN[(key + n) % 12], iiV = mi ? `${k(2)}m7b5 ${k(7)}7` : `${k(2)}m7 ${k(7)}7`;
    const barStr = i => chart.seg.filter(s => s.b >= from + i * BT - 1e-6 && s.b < from + (i + 1) * BT - 1e-6).map(s => s.c.nm).join(' ') || (mi ? k(0) + 'm6' : k(0) + '6');
    const c = chartOf(`${barStr(0)}|${barStr(1)}|${iiV}|${iiV}`, L);
    if(P.mel) rhBlock(E, tail, c, 0, 'pf', .2, {up});
    if(P.comp) lhComp(E, c, 0, L, .12, false);
    drums(E, 2 * BT, 2 * BT, .36, true);
    return {len:L, chart:c};
  }
  /* drum：ブラシだけ 2小節 → ii–V に ピアノが 入る */
  const c = chartOf(introChart('drum', key, mi), L);
  drums(E, 0, L, .46, true); E(2 * BT - 2, 'dr', 'snare', 0, .1); E(2 * BT - 1, 'dr', 'snare', 0, .14); E(2 * BT - .5, 'dr', 'toml', 0, .16);
  const k = n => NN[(key + n) % 12], iiV = mi ? `${k(2)}m7b5 ${k(7)}7` : `${k(2)}m7 ${k(7)}7`;
  if(P.comp) lhComp(E, chartOf(`${iiV}|${iiV}`, 2 * BT), 2 * BT, 2 * BT, .15, true);
  return {len:L, chart:c};
}

/* ---------- かえるのうた：輪唱（2小節ずつ おくれて パート2・3） ---------- */
function roundSection(E, notes, up, P){
  const len = Math.ceil(Math.max(...notes.map(n => n.b + n.d)) / 4) * 4, total = len + 16;
  const bars = total / 4, cs = [];
  for(let i = 0; i < bars; i++) cs.push(i === bars - 1 ? 'C69' : i % 4 === 3 ? 'Dm7 G7' : i % 2 ? 'Am7' : 'Cmaj7');
  const c = chartOf(cs.join('|'), total);
  const VO = [{inst:'pf', d:0, v:.3, up, n:'パート1（ピアノ）'}, {inst:'vb', d:8, v:.2, up, n:'パート2（ビブラフォン）'}, {inst:'sx', d:16, v:.22, up:0, n:'パート3（サックス）'}];
  VO.forEach((vo, i) => { if(!P.mel) return;
    const sh = notes.map(n => ({m:n.m, b:n.b + vo.d, d:n.d}));
    rhBlock(E, sh, c, 0, vo.inst, vo.v, {up:vo.up, single:i > 0}); });
  if(P.comp) lhComp(E, c, 0, total, .12, false);
  drums(E, 0, total, .44, true);
  return {len:total, chart:c, voices:VO.map(vo => ({n:vo.n, b:vo.d, e:vo.d + len}))};
}
/* ---------- 2コーラス目 → 3コーラス目の 余韻 ---------- */
function tailOver(E, notes, chart, len, P, round){
  if(!P.mel) return;
  const last = notes[notes.length - 1], c = chart.at(len - 1);
  if(!round) E(last.b, 'sx', last.m, last.d + 2.5, .14);
  if(c){ const vo = c.pcs.map(pc => nearPc(pc, 62)).sort((a, b) => a - b);
    vo.forEach((m, j) => E(len - 2 + j * .04, 'vb', m, 4.5, .06 * (j === vo.length - 1 ? 1.2 : .9))); }
  E(len - .5, 'dr', 'ride', 0, .1); E(len, 'dr', 'crash', 0, .08);
}

/* ---------- 曲 ぜんたい ---------- */
let PLAYN = {};
function jazzArrange(s, o){
  o = Object.assign({form:'full', swing:.62, intro:'auto', parts:{mel:1, comp:1, drum:1, sax:1}}, o || {});
  const R = JAZZ_REHARM[s.id]; BT = R.bt || 4;
  const pk = R.pk || 0, sh = (BT - pk % BT) % BT;   // 弱起：0小節目の おわりに くるように ずらす
  /* long：参考音源に あわせて ながく した メロディー（リズムゲームの 曲は そのまま） */
  const src = R.n ? (R._s || (R._s = {n:R.n})) : s;
  const notes = parseSong(src).map(n => ({m:n.m, b:n.b + sh, d:n.d}));
  const beats = Math.ceil((src.beats + sh) / BT - 1e-6) * BT;
  const key = R.key || 0, mi = !!R.mi, chart = chartOf(R.c, beats), ev = [], P = o.parts;
  let off = 0, sd = 1;
  const E = (b, k, m, d, v) => { if(k === 'dr' && !P.drum) return; ev.push({b:off + b, k, m, d, v:v * sd * (R.soft && k === 'dr' ? .7 : 1)}); };
  const lo = Math.min(...notes.map(n => n.m)), hi = Math.max(...notes.map(n => n.m)), up = lo < 70 && hi + 12 <= 90 ? 12 : 0;
  const secs = []; let t = 0;
  const sec = (n, len, ch, extra) => { secs.push(Object.assign({b:t, n, len, chart:ch}, extra || {})); };
  if(o.form === 'full'){
    const n = PLAYN[s.id] = (PLAYN[s.id] || 0) + 1;
    const type = o.intro === 'auto' ? INTRO_ORDER[(INTRO_ORDER.indexOf(SONG_INTRO[s.id]) + n - 1) % 5] : o.intro;
    off = t; sd = .8;
    const I = makeIntro(type, E, key, mi, notes, chart, up, P, beats);
    sec('イントロ：' + INTROS[type].n, I.len, I.chart); t += I.len;
  }
  const choruses = o.form === 'full' ? 3 : 1, SD = [1, 1.14, .96];
  for(let ch = 0; ch < choruses; ch++){
    off = t; sd = SD[ch];
    if(ch === 1 && s.id === 'kaeru'){
      const Rd = roundSection(E, notes, up, P);
      E(0, 'dr', 'crash', 0, .14); tailOver(E, notes, Rd.chart, Rd.len, P, true);
      sec('輪唱（3パート）', Rd.len, Rd.chart, {voices:Rd.voices}); t += Rd.len; continue;
    }
    const sax = ch === 1 && P.sax;
    if(P.mel){
      if(sax){ saxFake(E, notes, chart, 0, .26, key, mi); rhBlock(E, notes.filter(n => n.d >= 2), chart, 0, 'vb', .07, {up}); }
      else rhBlock(E, notes, chart, 0, 'pf', .3, {up});
    }
    if(P.comp) lhComp(E, chart, 0, beats, sax ? .16 : .13, sax);
    drums(E, 0, beats, ch === 1 ? .56 : .46, ch !== 1);
    if(ch === 1){ E(0, 'dr', 'crash', 0, .16); tailOver(E, notes, chart, beats, P); }
    sec(ch === 1 ? (sax ? '2コーラス目（サックス）' : '2コーラス目') : ch === 2 ? 'テーマ（もういちど）' : 'テーマ', beats, chart);
    t += beats;
  }
  if(o.form === 'full'){
    off = t; sd = .9;
    const tn = NN[key] + (mi ? 'm6' : '69'); sec('エンディング', 2 * BT, chartOf(tn + '|' + tn, 2 * BT));
    const b0 = 60 + key - (key > 5 ? 12 : 0);
    E(0, 'pf', b0 - 24, 6, .3);
    (mi ? [0,3,7,9,14] : [0,4,7,9,14,16]).forEach((x, i) => E(i * .12, 'pf', b0 + x, 6, .14 + i * .015));
    E(0, 'vb', b0 + (mi ? 26 : 26), 6, .07); E(0, 'dr', 'crash', 0, .2);
    E(6, 'dr', 'ride', 0, .0001); t += Math.max(8, 2 * BT + 2);
  }
  ev.forEach(e => { e.b = swingB(e.b, o.swing); });
  return {t:s.t, bpm:R.bpm, beats:t, ev:ev.sort((a, b) => a.b - b.b), secs, chStr:R.c, bt:BT};
}


return {has:id => !!JAZZ_REHARM[id], arrange:jazzArrange};
})();
function trackOf(key){
  if(key.startsWith('song:')){
    const id = key.slice(5), s = songList().find(x => x.id === id); if(!s) return trackOf('full');
    if(JZ.has(id)){ try{ const T = JZ.arrange(s, {}); return {t:s.t, sub:'ジャズ アレンジ', bpm:T.bpm, beats:T.beats, ev:T.ev, jz:1, regen:() => JZ.arrange(s, {})}; }catch(e){ console.warn('jazz', e); } }
    const bpm = Math.max(72, Math.min(116, Math.round(s.bpm * .88)));
    return {t:s.t, sub:'ラウンジ風 アレンジ', bpm, beats:Math.ceil(s.beats) + 4, ev:songEv(s)};
  }
  const T = TRACKS[key] || TRACKS.quiet;
  let ev = barsToEv(T.bars, T.dk, T.up);
  if(T.up){   /* ★3：サビ（PART_C）だけ 半音 上げて もりあげる */
    const c0 = (INTRO.length + PART_A.length + PART_B.length) * 4, c1 = c0 + PART_C.length * 4;
    ev = ev.map(e => e.k !== 'dr' && e.b >= c0 && e.b < c1 ? Object.assign({}, e, {m:e.m + 1}) : e);
  }
  return {t:T.t, sub:T.sub, bpm:T.bpm, beats:T.bars.length * 4, ev:ev.sort((a, b) => a.b - b.b)};
}
function mAC(){
  if(!M.ac){ const C = window.AudioContext || window.webkitAudioContext; if(!C) return null; M.ac = new C();
    const comp = M.ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.connect(M.ac.destination);
    M.out = M.ac.createGain(); M.out.gain.value = .55; M.out.connect(comp);
    try{ const len = M.ac.sampleRate * 1.8, ir = M.ac.createBuffer(2, len, M.ac.sampleRate);
      for(let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for(let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
      M.rev = M.ac.createConvolver(); M.rev.buffer = ir; const rg = M.ac.createGain(); rg.gain.value = .26; M.out.connect(M.rev); M.rev.connect(rg); rg.connect(comp); }catch(e){} }
  if(M.ac.state === 'suspended') M.ac.resume().catch(() => {});
  return M.ac;
}
const fileOf = (k, m) => k === 'dr' ? `${SND}dr_${m}.mp3` : `${SND}${k}_${FN[m % 12]}${Math.floor(m / 12) - 1}.mp3`;
function load(k, m){
  const key = k + m; if(M.buf[key]) return M.buf[key];
  return M.buf[key] = fetch(fileOf(k, m)).then(r => { if(!r.ok) throw 0; return r.arrayBuffer(); })
    .then(ab => new Promise((ok, ng) => { try{ const p = M.ac.decodeAudioData(ab, ok, ng); if(p && p.then) p.then(ok, ng); }catch(e){ ng(e); } })).catch(() => null);
}
const near = (k, m) => k === 'dr' ? m : SAMP[k].reduce((a, c) => Math.abs(c - m) < Math.abs(a - m) ? c : a);
async function note(tr, k, m, t, dur, vol){
  const b = near(k, m), buf = await load(k, b); if(!buf || !M.on || M.tr !== tr) return;
  const s = M.ac.createBufferSource(), g = M.ac.createGain(); s.buffer = buf; if(k !== 'dr') s.playbackRate.value = Math.pow(2, (m - b) / 12);
  const st = Math.max(t, M.ac.currentTime + .01), rel = tr.jz && k === 'sx' ? .45 : (REL[k] ?? .5);
  if(k === 'dr'){ g.gain.value = vol; s.connect(g); g.connect(tr.g); s.start(st); return; }
  g.gain.setValueAtTime(0, st); g.gain.linearRampToValueAtTime(vol, st + (ATK[k] || .008));
  g.gain.setValueAtTime(vol, st + dur); g.gain.exponentialRampToValueAtTime(.0001, st + dur + rel);
  if(tr.jz && (k === 'pf' || k === 'vb' || k === 'sx')){   /* ジャズ：強い 音ほど 明るい 音色 */
    const ref = k === 'sx' ? .26 : k === 'vb' ? .2 : .3, f = M.ac.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.value = 1400 + 11000 * Math.pow(Math.min(1.3, vol / ref), 1.6); f.Q.value = .5;
    s.connect(f); f.connect(g);
  } else s.connect(g);
  g.connect(tr.g); s.start(st); s.stop(st + dur + rel + .05);
}
function tick(){
  const tr = M.tr; if(!M.on || !tr) return;
  const spb = 60 / tr.bpm, end = M.ac.currentTime + 1.2;
  while(true){
    if(tr.i >= tr.ev.length){ tr.i = 0; tr.t0 += tr.beats * spb;
      if(tr.regen){ try{ const N = tr.regen(); tr.ev = N.ev; tr.beats = N.beats; }catch(e){} } }   /* ジャズ：くり返す たびに イントロを かえる */
    const e = tr.ev[tr.i], t = tr.t0 + e.b * spb; if(t > end) break;
    note(tr, e.k, e.m, t, e.d * spb, e.v); tr.i++;
  }
}
const bgmOK = () => save.settings && save.settings.bgm !== false && !(window.__ecoBgmOff && window.__ecoBgmOff()) && !(D().mute);
function startTrack(key){
  const ac = M.ac, T = trackOf(key), g = ac.createGain();
  g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(1, ac.currentTime + 1.2); g.connect(M.out);
  const seen = new Set(); T.ev.forEach(e => { const k = e.k + near(e.k, e.m); if(!seen.has(k)){ seen.add(k); load(e.k, near(e.k, e.m)); } });
  M.tr = Object.assign(T, {g, i:0, t0:ac.currentTime + .35}); M.key = key;
}
function dropTrack(){
  const tr = M.tr; M.tr = null; if(!tr || !M.ac) return;
  const t = M.ac.currentTime; try{ tr.g.gain.cancelScheduledValues(t); tr.g.gain.setValueAtTime(tr.g.gain.value, t); tr.g.gain.linearRampToValueAtTime(0, t + .45); }catch(e){}
  setTimeout(() => { try{ tr.g.disconnect(); }catch(e){} }, 3500);
}
function bgmStart(key){
  key = key || wantKey();
  if(!bgmOK() || document.hidden) return; const ac = mAC(); if(!ac) return;
  if(M.on && M.key === key) return;
  M.on = true; dropTrack(); startTrack(key);
  tick(); clearInterval(M.timer); M.timer = setInterval(tick, 250); paintMusic();
}
function bgmStop(){
  if(!M.on) return; M.on = false; clearInterval(M.timer); dropTrack(); M.key = ''; paintMusic();
}
function wantKey(){ if(!V) return 'quiet'; if(V.view === 'lounge') return V.req ? 'song:' + V.req : (lit() ? 'full3' : 'full'); if(V.view === 'deck') return 'deck'; return 'quiet'; }
function syncBgm(){ if(M.on && M.key !== wantKey()) bgmStart(wantKey()); }
document.addEventListener('visibilitychange', () => { if(!V) return; if(document.hidden) bgmStop(); else bgmStart(); });
/* まちの BGM は タワーの 中では ながさない */
try{ const W = window.__bgm643; if(W){ const t0 = W.target; W.target = () => document.querySelector('#lm.show') ? 0 : t0(); } }catch(e){}
/* リクエストできる 曲（おんがくの 曲） */
function songList(){ try{ return (window.__mu280 && window.__mu280.lounge) ? window.__mu280.lounge() : []; }catch(e){ return []; } }
/* v34.0：せってい（おうちの人）で「おんがく ぜんきょく クリア あつかい」… features.js の songRec も これを 見る */
window.__allSongs = () => !!(save && save.lm && save.lm.allSongs);
function allSongsSec(){
  const box = document.querySelector('#scr-settings .card'); if(!box) return;
  let sec = document.getElementById('lmAllSongs');
  if(!sec){
    sec = document.createElement('div'); sec.className = 'setSec'; sec.id = 'lmAllSongs';
    const ref = document.getElementById('adminRes'), after = ref && ref.closest('.setSec');
    if(after && after.nextSibling) box.insertBefore(sec, after.nextSibling); else box.appendChild(sec);
    sec.addEventListener('click', e => { const b = e.target.closest('[data-allsongs]'); if(!b) return;
      const d = save.lm || (save.lm = {}); d.allSongs = b.dataset.allsongs === '1'; persist(); allSongsSec();
      try{ toast(d.allSongs ? '🎵 おんがくの 曲を ぜんぶ クリア あつかいに したよ' : '🎵 クリア あつかいを もとに もどしたよ'); }catch(_){} });
  }
  const on = window.__allSongs();
  sec.innerHTML = `<h3>🎵 おんがく：ぜんきょく クリア あつかい（おとな用）</h3>
    <div class="seg"><button data-allsongs="0" class="${on ? '' : 'on'}">オフ</button><button data-allsongs="1" class="${on ? 'on' : ''}">オン</button></div>
    <p class="note">オンに すると、おんがく（リズムゲーム）の 曲が ぜんぶ ★1 クリア あつかいに なり、すべての 曲で あそべます。ランドマークタワーの ピアノ リクエストでも ぜんきょく えらべます。<br>オフに すると もとに もどります（ほんとうの きろく・★・ごほうびは かわりません）。</p>`;
}
try{ const _sh34 = show; show = function(name){ const o = _sh34.apply(this, arguments); if(name === 'settings') setTimeout(allSongsSec, 0); return o; }; }catch(e){}
setTimeout(allSongsSec, 1500);

/* ====================================================================
   画面
   ==================================================================== */
let V = null;   // {view:'top'|'lobby', key, elev}
function root(){
  let el = document.getElementById('lm');
  if(!el){ el = document.createElement('div'); el.id = 'lm'; document.body.appendChild(el); el.addEventListener('click', onClick);
    el.addEventListener('pointerdown', e => { if(e.target.closest('#lmHuntMap') && !e.target.closest('.lmHuntP')) huntMove(e); });
    el.addEventListener('pointermove', e => { if(e.target.closest('#lmHuntMap') && (e.buttons || e.pointerType === 'touch')) huntMove(e); });
    el.addEventListener('touchmove', e => { if(e.target.closest('#lmHuntMap')){ e.preventDefault(); huntMove(e); } }, {passive:false});
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if(V) render(); }, 150); }); }
  return el;
}
function bar(title, back){
  return `<div class="lmBar"><button class="lmBack" data-l="${back ? 'top' : 'close'}" aria-label="もどる"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <b class="lmTitle"><i></i><span>${title}</span><i></i></b>
    <span class="lmPt"><span class="coin sm">P</span>${nf(save.points.bal)}</span></div>`;
}
function stars(){ const g = grade(); return `<span class="lmStars">${'★'.repeat(g)}<em>${'★'.repeat(Math.max(0, 3 - g))}</em></span>`; }
function zone(f){
  const g = grade(), lock = f.g > g, soon = !lock && f.step > 1, [x, y, w, h] = f.z;
  return `<button class="lmZone ${lock ? 'lk' : soon ? 'soon' : 'on'}" data-l="floor:${f.id}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;--fc:${f.c}" aria-label="${f.n}">
    <span class="lmTag">${lock ? ico('ic_lm_lock', 'lmLockI') : ''}<b>${f.n}</b>${lock ? `<small>★${f.g}</small>` : soon ? '<small>じゅんび中</small>' : ''}</span></button>`;
}
function stageTower(extra){
  return `<div class="lmStage t-${tod()} ${lit() ? 'lit s-' + SEASON() : ''}"><img class="lmBg" src="${esc(im('lm_tower'))}" alt="" draggable="false"><i class="lmSky"></i>${lit() ? '<i class="lmLit"></i><i class="lmBeam b1"></i><i class="lmBeam b2"></i>' : ''}
    ${FLOORS.map(zone).join('')}<i class="lmStar s1"></i><i class="lmStar s2"></i><i class="lmStar s3"></i>${extra || ''}</div>`;
}
function concierge(){
  const d = D();
  return `<div class="lmCon" data-l="say"><img src="${esc(im(d.gift ? 'lm_bird_wave' : 'lm_bird_gift'))}" alt="" draggable="false"><div class="lmBub" id="lmSay">${esc(sayLine())}</div></div>`;
}
function dock(){
  const d = D();
  const btn = (k, l, lab, on) => `<button class="lmDk ${on ? 'on' : ''}" data-l="${l}">${ico(k)}<span>${lab}</span></button>`;
  return `<div class="lmDock">${btn('ic_lm_elev', 'elev', 'エレベーター')}${btn('ic_lm_music', 'music', M.on ? 'BGM オン' : 'BGM オフ', M.on)}
    ${btn('ic_lm_camera', 'camera', 'カメラ')}${btn('ic_lm_gift', 'gift', d.gift ? 'もらったよ' : 'ごほうび', !d.gift)}</div>`;
}
function card(f){
  const g = grade(), lock = f.g > g, soon = !lock && f.step > 1, [x, y, w, h] = f.z;
  const pos = `background-size:${(100 / w * 100).toFixed(1)}% auto;background-position:${(x / (100 - w) * 100).toFixed(1)}% ${((y + h / 2 - 9) / (100 - 18) * 100).toFixed(1)}%`;
  return `<button class="lmCard ${lock ? 'lk' : soon ? 'soon' : 'on'}" data-l="floor:${f.id}">
    <span class="lmThumb" style="background-image:url('${esc(im('lm_tower'))}');${pos}"></span>
    <span class="lmCtx"><b>${f.n}</b><small>${lock ? `★${f.g}で ひらく` : soon ? 'もうすぐ オープン' : esc(f.d)}</small></span>
    ${lock ? ico('ic_lm_lock', 'lmCardLock') : '<i class="lmChev"></i>'}</button>`;
}
function player(){
  return `<div class="lmPlay"><button class="lmPB ${M.on ? 'on' : ''}" data-l="music" aria-label="BGM">${M.on ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'}</button>
    <div><b>${esc(M.tr ? M.tr.t : trackOf(wantKey()).t)}</b><small>${esc(M.tr ? M.tr.sub : trackOf(wantKey()).sub)}</small></div><span class="lmEq ${M.on ? 'on' : ''}"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></div>`;
}
function vTop(){
  const L = isL();
  if(!L) return bar('ランドマークタワー', false) + `<div class="lmBody topP">${stageTower(concierge() + `<div class="lmGrade">${stars()}</div>`)}</div>${dock()}`;
  return bar('ランドマークタワー', false) + `<div class="lmBody topL"><div class="lmLeft">${stageTower()}</div>
    <aside class="lmSide"><div class="lmSideHd">${ico('lm_bird_wave', 'lmSideBird')}<div><b>フロアガイド</b>${stars()}</div></div>
    <div class="lmSideSay" data-l="say" id="lmSay">${esc(sayLine())}</div>
    <div class="lmCards">${FLOORS.map(card).join('')}</div>
    <div class="lmSideBtns"><button class="lmSB" data-l="elev">${ico('ic_lm_elev')}<span>エレベーター</span></button><button class="lmSB" data-l="camera">${ico('ic_lm_camera')}<span>カメラ</span></button><button class="lmSB ${D().gift ? '' : 'on'}" data-l="gift">${ico('ic_lm_gift')}<span>${D().gift ? 'もらったよ' : 'ごほうび'}</span></button></div>
    ${player()}</aside></div>`;
}
/* ---------- ロビー ---------- */
const SEATS = [[50, 70, 17], [19, 80, 15], [82, 80, 15]];   // ソファ・ひじかけ いす（left, bottom位置％, 高さ％）
function vLobby(){
  const L = isL(), d = D(), rs = lobbyRes();
  const ppl = rs.map((r, i) => { const [x, y, h] = SEATS[i], done = d.talk[r.id];
    return `<button class="lmRes ${done ? 'done' : ''}" data-l="talk:${r.id}" style="left:${x}%;top:${y}%;height:${h}%">${resPic(r)}${done ? '' : '<i class="lmHeart"></i>'}<b class="lmNm">${esc(r.name)}</b></button>`; }).join('');
  const stage = `<div class="lmStage lobby"><img class="lmBg" src="${esc(im('lm_lobby'))}" alt="" draggable="false">
    <img class="lmDesk" src="${esc(im(d.gift ? 'lm_bird_bow' : 'lm_bird_gift'))}" alt="" data-l="say">${ppl}</div>`;
  const info = `<div class="lmInfo"><div class="lmInfoHd">${ico('lm_bird_wave', 'lmInfoBird')}<p id="lmSay">${esc(rs.length ? (d.gift ? 'ソファの みなさんを タッチすると おはなし できますよ。' : sayLine()) : 'きょうは ロビーが しずかですね。まちに 住民が ふえると あそびに 来ますよ。')}</p></div>
    <div class="lmRow">${rs.map(r => `<span class="${d.talk[r.id] ? 'ok' : ''}">${esc(r.name)}${d.talk[r.id] ? ' ♡' : ''}</span>`).join('')}</div>
    <div class="lmBtns"><button class="lmB gold" data-l="gift" ${d.gift ? 'disabled' : ''}>${ico('ic_lm_gift')}<span>${d.gift ? 'きょうは もらったよ' : 'きょうの ごほうび'}</span></button>
      <button class="lmB" data-l="elev">${ico('ic_lm_elev')}<span>エレベーター</span></button></div></div>`;
  return bar('ロビー（1F）', true) + `<div class="lmBody ${L ? 'lobL' : 'lobP'}">${stage}${info}</div>`;
}
/* ---------- スカイラウンジ（★1） ---------- */
const LSEATS = [[25.9, 83.5, 15], [69.8, 83.5, 15], [10.7, 68.5, 12.5], [89.4, 67.8, 12.5]];
const MK_MAX = 3;
function vLounge(){
  const L = isL(), d = D(), rs = loungeRes(), playing = M.on;
  const ppl = rs.map((r, i) => { const [x, y, h] = LSEATS[i], done = d.talkL[r.id];
    return `<button class="lmRes ${done ? 'done' : ''}" data-l="talkL:${r.id}" style="left:${x}%;top:${y}%;height:${h}%">${resPic(r)}${done ? '' : '<i class="lmHeart"></i>'}<b class="lmNm">${esc(r.name)}</b></button>`; }).join('');
  const notes = playing ? '<i class="lmFloat n1"></i><i class="lmFloat n2"></i><i class="lmFloat n3"></i>' : '';
  const stage = `<div class="lmStage lounge ${playing ? 'play' : ''}"><img class="lmBg" src="${esc(im('lm_lounge'))}" alt="" draggable="false">
    <img class="lmPianist" src="${esc(im('lm_bird_piano'))}" alt="" data-l="req">${lit() ? `<img class="lmSax" src="${esc(im('lm_fox_sax'))}" alt="" data-l="req">` : ''}${notes}${ppl}</div>`;
  const now = M.tr ? M.tr.t + (V.req ? '' : '（ラウンジ版）') : trackOf(wantKey()).t;
  const left = MK_MAX - d.mk;
  const say = rs.length ? (left > 0 ? `いらっしゃいませ。${esc(rs[0].name)}さんが モクテルを まっていますよ。` : 'きょうの モクテルは おしまい。ピアノを たのしんでくださいね。')
    : 'きょうの ラウンジは しずかですね。住民が ふえると あそびに 来ますよ。';
  const info = `<div class="lmInfo"><div class="lmInfoHd">${ico('lm_bird_wave', 'lmInfoBird')}<p id="lmSay">${say}</p></div>
    <div class="lmNow">${ico('ic_lm_score', 'lmNowI')}<span><small>いま ながれている 曲</small><b>${esc(now)}</b></span>${playing ? '<span class="lmEq on"><i></i><i></i><i></i><i></i><i></i></span>' : ''}</div>
    <div class="lmRow">${rs.map(r => `<span class="${d.talkL[r.id] ? 'ok' : ''}">${esc(r.name)}${d.talkL[r.id] ? ' ♡' : ''}</span>`).join('')}</div>
    <div class="lmBtns">
      <button class="lmB gold" data-l="req">${ico('ic_lm_score')}<span>リクエスト</span></button>
      <button class="lmB ${left > 0 && rs.length ? 'pink' : ''}" data-l="mk" ${left > 0 && rs.length ? '' : 'disabled'}>${ico('ic_lm_shaker')}<span>モクテル ${Math.max(0, left)}/${MK_MAX}</span></button>
      <button class="lmB" data-l="music">${ico('ic_lm_music')}<span>${M.on ? 'BGM オン' : 'BGM オフ'}</span></button>
      <button class="lmB" data-l="elev">${ico('ic_lm_elev')}<span>エレベーター</span></button></div></div>`;
  return bar('スカイラウンジ', true) + `<div class="lmBody ${L ? 'lobL' : 'lobP'} lng">${stage}${info}</div>`;
}
/* ---------- ピアノ リクエスト ---------- */
function vReq(){
  const L = songList(), cur = V.req || '';
  const row = (id, t, sub, ok) => `<button class="lmEl ${ok ? 'on' : 'lk'} ${cur === id ? 'cur' : ''}" data-l="${ok ? 'play:' + id : 'reqlk'}">
    ${ico(ok ? 'ic_lm_score' : 'ic_lm_lock', 'lmReqI')}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span>${cur === id ? '<em>えんそう中</em>' : ok ? '<em>ひく</em>' : ''}</button>`;
  const got = L.filter(s => s.st >= 1), n = got.length, rs = s => JZ.has(s.id) ? 'ジャズ アレンジで ひくよ' : 'ラウンジ風に ひくよ';
  const rows = row('', '夜空のピアノ', 'ラウンジの テーマ（ラウンジ版）', true)
    + L.map(s => s.st >= 1 ? row(s.id, s.t, (s.all ? '' : '★' + s.st + '　') + rs(s), true) : row(s.id, '？？？', 'おんがくで ★1 いじょう クリアすると ひけるよ', false)).join('');
  return `<div class="lmOv" data-l="ovx"><div class="lmElev lmReq"><div class="lmElHd">${ico('lm_bird_piano', 'lmElIc')}<b>ピアノ リクエスト</b><button class="lmX" data-l="ovx" aria-label="とじる">✕</button></div>
    <p class="lmNote">おんがく（リズムゲーム）で クリアした 曲を シマエナガが ひいてくれるよ（${n} / ${L.length}きょく）</p><div class="lmReqList">${rows}</div></div></div>`;
}
/* ---------- モクテル（わりあい・計算の 問題） ---------- */
const FRUIT = [
  {k:'lemon',  n:'レモン',   g:'lm_glass_lemon',  f:'lm_fr_lemon'},
  {k:'orange', n:'オレンジ', g:'lm_glass_orange', f:'lm_fr_orange'},
  {k:'berry',  n:'いちご',   g:'lm_glass_berry',  f:'lm_fr_berry'},
  {k:'grape',  n:'ぶどう',   g:'lm_glass_grape',  f:'lm_fr_grape'}
];
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
function opts(ans, cands, unit){
  const set = new Set([ans]); cands.filter(x => x > 0 && x !== ans).forEach(x => { if(set.size < 4) set.add(x); });
  let k = 1; while(set.size < 4){ const x = ans + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (ans >= 100 ? 50 : ans >= 20 ? 10 : 5); if(x > 0) set.add(x); k++; }
  return [...set].sort(() => Math.random() - .5).map(v => ({v, t:v + unit}));
}
function mkQuiz(){
  const A = pick(FRUIT), B = pick(FRUIT.filter(x => x !== A)), type = ri(0, 4);
  if(type === 0){   // 比
    const a = ri(1, 4), b = ri(1, 4), k = pick([20, 40, 50, 60, 100]), T = (a + b) * k, ans = a * k;
    return {A, B, q:`${A.n} と ${B.n} を <b>${a}：${b}</b> で まぜて、ぜんぶで <b>${T}mL</b> つくります。<br>${A.n}は なんmL？`, ans, unit:'mL',
      o:opts(ans, [b * k, T - ans + k, ans + k, Math.round(T / 2)], 'mL'), why:`${a}＋${b}＝${a + b}こぶん。1こぶんは ${T}÷${a + b}＝${k}mL。${A.n}は ${k}×${a}＝${ans}mL`};
  }
  if(type === 1){   // かけ算
    const x = pick([120, 150, 180, 200, 250]), n = ri(2, 6), ans = x * n;
    return {A, B:null, q:`${A.n}の モクテルは 1ぱい <b>${x}mL</b>。<br><b>${n}にんぶん</b> つくると ぜんぶで なんmL？`, ans, unit:'mL',
      o:opts(ans, [x * (n - 1), x * (n + 1), x + n * 10], 'mL'), why:`${x}mL × ${n}ぱい ＝ ${ans}mL`};
  }
  if(type === 2){   // わり算
    const x = pick([80, 120, 150, 160, 200, 250]), n = ri(2, 6), T = x * n;
    return {A, B:null, q:`${A.n}ジュースが <b>${T}mL</b> あります。<br><b>${n}にん</b>で おなじ りょうずつ わけると 1にん なんmL？`, ans:x, unit:'mL',
      o:opts(x, [x + 20, x - 20, Math.round(T / (n + 1) / 10) * 10], 'mL'), why:`${T}mL ÷ ${n}にん ＝ ${x}mL`};
  }
  if(type === 3){   // わりあい（％）
    const pr = pick([[1, 4], [1, 3], [2, 3], [3, 2], [1, 1], [3, 1], [4, 1], [2, 8], [1, 9]]), k = pick([50, 100]);
    const a = pr[0] * k, b = pr[1] * k, ans = Math.round(a / (a + b) * 100);
    return {A, B, q:`${A.n} <b>${a}mL</b> と ${B.n} <b>${b}mL</b> を まぜました。<br>${A.n}は ぜんたいの なん％？`, ans, unit:'%',
      o:opts(ans, [100 - ans, Math.round(a / b * 100) > 0 && Math.round(a / b * 100) <= 400 ? Math.round(a / b * 100) : ans + 10, ans + 10], '%'),
      why:`ぜんたいは ${a}＋${b}＝${a + b}mL。${a}÷${a + b}＝${(a / (a + b)).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')} → ${ans}％`};
  }
  const x = pick([150, 180, 200, 250]), n = ri(2, 4), T = pick([1000, 1200, 1500]), ans = T - x * n;   // のこり
  return {A, B:null, q:`ポットに ${A.n}ジュースが <b>${T}mL</b>。<br><b>${x}mL</b> の グラスに <b>${n}ぱい</b> そそぐと、のこりは なんmL？`, ans, unit:'mL',
    o:opts(ans, [x * n, ans + x, ans - x], 'mL'), why:`${x}×${n}＝${x * n}mL つかう。${T}−${x * n}＝${ans}mL`};
}
function vMk(){
  const P = V.mk; if(!P) return '';
  const r = save.town.res.find(x => x.id === P.rid), Q = P.q;
  const head = `<div class="lmElHd">${ico('ic_lm_shaker', 'lmElIc')}<b>モクテルの ちゅうもん</b><button class="lmX" data-l="mkx" aria-label="とじる">✕</button></div>`;
  const who = r ? `<div class="lmMkWho"><span class="lmMkPic">${resPic(r)}</span><div class="lmMkBub"><b>${esc(r.name)}</b>${esc(speak(r, `${Q.A.n}の モクテルを ください！`))}</div>${ico(Q.A.g, 'lmMkGlass')}</div>` : '';
  const fr = `<div class="lmMkFr">${ico(Q.A.f, 'lmMkF')}${Q.B ? `<i>＋</i>${ico(Q.B.f, 'lmMkF')}` : ''}${ico('lm_cup', 'lmMkF')}</div>`;
  if(P.res){
    const ok = P.res === 'ok';
    return `<div class="lmOv"><div class="lmElev lmMk">${head}${who}
      <div class="lmMkRes ${ok ? 'ok' : 'ng'}">${ico(ok ? Q.A.g : 'lm_cup', 'lmMkBig')}<b>${ok ? 'せいかい！ おいしい モクテルが できたよ' : 'おしい！'}</b>
      <p>こたえ：<b>${Q.ans}${Q.unit}</b><br><small>${Q.why}</small></p>
      ${ok ? `<em><span class="coin sm">P</span> +60　なかよし度 +1</em>` : `<em><span class="coin sm">P</span> +10（ちょうせん）</em>`}</div>
      <button class="lmB gold wide" data-l="mkx">${ico('ic_lm_shaker')}<span>OK</span></button></div></div>`;
  }
  return `<div class="lmOv"><div class="lmElev lmMk">${head}${who}${fr}<p class="lmMkQ">${Q.q}</p>
    <div class="lmMkOpts">${Q.o.map((o, i) => `<button class="lmMkO" data-l="mka:${i}">${esc(o.t)}</button>`).join('')}</div>
    <p class="lmNote">きょう あと ${MK_MAX - D().mk}かい（せいかいで 60pt・なかよし度 +1）</p></div></div>`;
}
/* ====================================================================
   展望デッキ（★2）
   ==================================================================== */
const HUNT_SEC = 60, HUNT_Q = 3, SHOT_MAX = 3, WISH_MAX = 3, ALBUM_MAX = 60;
/* まちの 絵（lm_townview・2:3）の 上の 場所（％） */
const SPOTS = [
  {n:'えき',         x:22, y:22}, {n:'かんらんしゃ', x:66, y:15}, {n:'池の はし',   x:66, y:27},
  {n:'びょういん',   x:86, y:31}, {n:'がっこう',     x:47, y:41}, {n:'ゆうびんきょく', x:82, y:52},
  {n:'パンやさん',   x:17, y:58}, {n:'ふんすい',     x:51, y:67}, {n:'はなやさん', x:84, y:65},
  {n:'カフェ',       x:30, y:92}, {n:'としょかん',   x:72, y:89}, {n:'こうえんの ベンチ', x:38, y:71}
];
const isNight = () => tod() === 'ngt' || tod() === 'eve';
function vDeck(){
  const L = isL(), d = D();
  const stars = isNight() && d.wish < WISH_MAX ? '<div class="lmSkyFx" id="lmSkyFx"></div>' : '';
  const stage = `<div class="lmStage deck t-${tod()}"><img class="lmBg" src="${esc(im('lm_deck'))}" alt="" draggable="false"><i class="lmSky"></i>${stars}
    <img class="lmDeckBird" src="${esc(im('lm_bird_scope'))}" alt="" data-l="hunt"></div>`;
  const huntLeft = d.hunt ? 0 : 1, shotLeft = SHOT_MAX - d.shot, wishLeft = WISH_MAX - d.wish;
  const say = !d.hunt ? '双眼鏡で まちを のぞいて、住民を さがしてみませんか？'
    : isNight() ? (wishLeft > 0 ? '夜空を 見ていてね。流れ星が 来たら すぐ タッチ！' : 'きょうは たくさん ねがいごとが できましたね。')
    : '夜（ゆうがた〜あさ）に 来ると、流れ星が 見られるかも しれませんよ。';
  const card = (ic, t, sub, l, on, cls = '') => `<button class="lmDkCard ${on ? 'on' : 'off'} ${cls}" data-l="${l}">${ico(ic)}<span><b>${t}</b><small>${sub}</small></span></button>`;
  const info = `<div class="lmInfo"><div class="lmInfoHd">${ico('lm_bird_scope', 'lmInfoBird')}<p id="lmSay">${say}</p></div>
    <div class="lmDkCards">
      ${card('ic_lm_scope', '双眼鏡で まちさがし', huntLeft ? `${HUNT_SEC}びょうで ${HUNT_Q}もん・1日1かい` : 'きょうは おしまい（また あした）', 'hunt', huntLeft)}
      ${card('ic_lm_camera', '夜景フォト', `パシャ！ きょう あと ${Math.max(0, shotLeft)}まい`, 'shoot', shotLeft > 0)}
      ${card('ic_lm_album', 'アルバム', `${d.album.length}まい あつめたよ`, 'album', true)}
      ${card('lm_shootstar', '流れ星', isNight() ? `ねがいごと あと ${Math.max(0, wishLeft)}かい` : '夜だけ 見られるよ', 'wishInfo', isNight() && wishLeft > 0, 'star')}
    </div>
    <div class="lmBtns"><button class="lmB" data-l="music">${ico('ic_lm_music')}<span>${M.on ? 'BGM オン' : 'BGM オフ'}</span></button>
      <button class="lmB" data-l="elev">${ico('ic_lm_elev')}<span>エレベーター</span></button></div></div>`;
  return bar('展望デッキ', true) + `<div class="lmBody ${L ? 'lobL' : 'lobP'} dck">${stage}${info}</div>`;
}
/* ---------- 流れ星 ---------- */
let starT = 0;
function starLoop(){
  clearTimeout(starT);
  if(!V || V.view !== 'deck' || !isNight() || D().wish >= WISH_MAX) return;
  starT = setTimeout(() => {
    const fx = document.getElementById('lmSkyFx'); if(!fx || V.huntOn || V.wishOn) return starLoop();
    if(Math.random() < .6){
      const b = document.createElement('button'); b.className = 'lmStarFall'; b.dataset.l = 'wish';
      b.style.left = (40 + Math.random() * 45) + '%'; b.style.top = (4 + Math.random() * 22) + '%';
      b.innerHTML = `<img src="${esc(im('lm_shootstar'))}" alt="流れ星">`;
      fx.appendChild(b); setTimeout(() => b.remove(), 3200);
    }
    starLoop();
  }, 5000 + Math.random() * 7000);
}
async function wish(){
  const d = D(); if(d.wish >= WISH_MAX) return;
  document.querySelectorAll('.lmStarFall').forEach(e => e.remove());
  d.wish++; V.wishOn = true; const pt = 30 + Math.round(Math.random() * 7) * 10;
  givePts(pt, '展望デッキで 流れ星に ねがいごと'); persist();
  try{ sound('fan'); confetti(1200); }catch(e){}
  const W = ['あした いい てんきに なりますように','みんなが なかよく くらせますように','テストで 100てん とれますように','まちが もっと すてきに なりますように','おいしい パンが たべられますように'];
  await dialog(`<div class="lmWishDlg"><img src="${esc(im('lm_bird_wish'))}" alt=""><h2 class="dlgT">流れ星に ねがいごと</h2>
    <p class="dlgP">「${esc(pick(W))}」<br><span class="coin sm">P</span> <b>+${pt}</b></p><small>きょう あと ${WISH_MAX - d.wish}かい</small></div>`, [{label:'かなうと いいな', cls:'gold', v:1}], 'gold');
  V.wishOn = false; render(); starLoop();
}
/* ---------- 夜景フォト・アルバム ---------- */
const TOD_N = {mor:'あさ', day:'ひる', eve:'ゆうがた', ngt:'よる'};
function photoHTML(p, big){
  const pos = `${p.px}% ${p.py}%`;
  return `<span class="lmPhoto ${big ? 'big' : ''}"><img class="lmPolF" src="${esc(im('lm_polaroid'))}" alt=""><span class="lmPhIn t-${p.t}" style="background-image:url('${esc(im(p.v === 'town' ? 'lm_townview' : 'lm_deck'))}');background-position:${pos};background-size:${p.z}% auto">${p.s ? `<img class="lmPhStar" src="${esc(im('lm_shootstar'))}" alt="">` : ''}</span>
    <small>${esc(p.d)}　${TOD_N[p.t] || ''}</small></span>`;
}
async function shoot(){
  const d = D(); if(d.shot >= SHOT_MAX){ toast('きょうの フォトは おしまい。また あした！'); return; }
  const t = tod(), v = Math.random() < .35 ? 'town' : 'deck';
  const p = {at:now(), d:dayKey().slice(5).replace('-', '/'), t, v, px:Math.round(v === 'town' ? Math.random() * 100 : 20 + Math.random() * 60), py:Math.round(v === 'town' ? Math.random() * 100 : 30 + Math.random() * 40), z:v === 'town' ? 260 : 200, s:isNight() && Math.random() < .3};
  d.shot++; d.album.unshift(p); if(d.album.length > ALBUM_MAX) d.album.length = ALBUM_MAX; persist();
  const el = document.getElementById('lm'); if(el){ el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  try{ sound('ok'); }catch(e){}
  await dialog(`<div class="lmShotDlg">${photoHTML(p, true)}<h2 class="dlgT">パシャ！</h2><p class="dlgP">アルバムに 入れたよ（${d.album.length}まい）<br><small>きょう あと ${SHOT_MAX - d.shot}まい</small></p></div>`, [{label:'すてき！', cls:'gold', v:1}], 'gold');
  render();
}
function vAlbum(){
  const A = D().album;
  return `<div class="lmOv" data-l="ovx"><div class="lmElev lmAlb"><div class="lmElHd">${ico('ic_lm_album', 'lmElIc')}<b>夜景アルバム</b><button class="lmX" data-l="ovx" aria-label="とじる">✕</button></div>
    ${A.length ? `<div class="lmAlbGrid">${A.map(p => photoHTML(p)).join('')}</div>` : `<div class="lmAlbEmpty">${ico('lm_bird_cam')}<p>まだ しゃしんが ないよ。<br>「夜景フォト」で パシャ！</p></div>`}
    <p class="lmNote">あさ・ひる・ゆうがた・よるで 色が かわるよ。夜は 流れ星が うつることも！（ブティックで 限定品と こうかん できるように なる予定）</p></div></div>`;
}
/* ---------- 双眼鏡で まちさがし ---------- */
function huntStart(){
  const d = D(); if(d.hunt){ toast('まちさがしは 1日1かい。また あした！'); return; }
  const rs = nonHuman(); if(rs.length < 2){ toast('住民が 2人いじょう いると あそべるよ'); return; }
  const qs = [];
  const sp = SPOTS.slice().sort(() => Math.random() - .5);
  for(let i = 0; i < HUNT_Q; i++){
    const who = rs.slice().sort(() => Math.random() - .5).slice(0, Math.min(5, rs.length));
    const places = sp.slice().sort(() => Math.random() - .5).slice(0, who.length);
    qs.push({tg:0, ppl:who.map((r, j) => ({id:r.id, x:places[j].x, y:places[j].y, n:places[j].n}))});
  }
  V.hunt = {qs, i:0, ok:0, t0:now(), lx:50, ly:50, done:false}; V.huntOn = true;
  try{ sound('tap'); }catch(e){} render(); huntTick();
}
let huntTimer = 0;
function huntTick(){
  clearInterval(huntTimer);
  huntTimer = setInterval(() => {
    const H = V && V.hunt; if(!H || H.done){ clearInterval(huntTimer); return; }
    const left = Math.max(0, HUNT_SEC - (now() - H.t0) / 1000);
    const b = document.querySelector('.lmHuntTime b'), i = document.querySelector('.lmHuntTime i');
    if(b) b.textContent = Math.ceil(left); if(i) i.style.width = (left / HUNT_SEC * 100) + '%';
    if(left <= 0) huntEnd();
  }, 250);
}
function vHunt(){
  const H = V.hunt; if(!H) return '';
  if(H.done) return '';
  const Q = H.qs[H.i], tg = Q.ppl[Q.tg], r = save.town.res.find(x => x.id === tg.id) || {};
  const ppl = Q.ppl.map((p, j) => { const rr = save.town.res.find(x => x.id === p.id); return rr ? `<button class="lmHuntP" data-l="hp:${j}" style="left:${p.x}%;top:${p.y}%">${resPic(rr)}</button>` : ''; }).join('');
  return `<div class="lmOv lmHuntOv"><div class="lmHunt">
    <div class="lmHuntHd">${ico('ic_lm_scope', 'lmElIc')}<div class="lmHuntQ"><small>もんだい ${H.i + 1} / ${HUNT_Q}</small><b>「${esc(tg.n)}」の ちかくに いる <em>${esc(r.name || '')}</em> を さがせ！</b></div>
      <span class="lmHuntWho">${r.id ? resPic(r) : ''}</span></div>
    <div class="lmHuntTime"><i></i><b>${HUNT_SEC}</b></div>
    <div class="lmHuntMap" id="lmHuntMap" style="--x:${H.lx}%;--y:${H.ly}%"><img src="${esc(im('lm_townview'))}" alt="" draggable="false">${ppl}<i class="lmLens"></i></div>
    <p class="lmNote">ゆびで うごかして 双眼鏡で のぞいてね。見つけたら タッチ！</p>
    <button class="lmB wide" data-l="huntx">やめる</button></div></div>`;
}
function huntMove(e){
  const H = V && V.hunt; if(!H || H.done) return;
  const m = document.getElementById('lmHuntMap'); if(!m) return;
  const r = m.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
  H.lx = Math.max(0, Math.min(100, (p.clientX - r.left) / r.width * 100)); H.ly = Math.max(0, Math.min(100, (p.clientY - r.top) / r.height * 100));
  m.style.setProperty('--x', H.lx + '%'); m.style.setProperty('--y', H.ly + '%');
}
function inLens(px, py){
  const m = document.getElementById('lmHuntMap'); if(!m) return true;
  const r = m.getBoundingClientRect(), H = V.hunt, R = Math.min(r.width, r.height) * .2;
  const dx = (px - H.lx) / 100 * r.width, dy = (py - H.ly) / 100 * r.height;
  return Math.hypot(dx, dy) <= R * 1.1;
}
function huntPick(j){
  const H = V.hunt; if(!H || H.done) return; const Q = H.qs[H.i], p = Q.ppl[j];
  if(!inLens(p.x, p.y)){ toast('双眼鏡で のぞいてから タッチしてね'); return; }
  if(j === Q.tg){ H.ok++; try{ sound('ok'); }catch(e){} toast('みつけた！');
    const rr = save.town.res.find(x => x.id === p.id); if(rr) rr.fr = (rr.fr || 0) + 1;
    H.i++; if(H.i >= HUNT_Q) return huntEnd(); H.lx = 50; H.ly = 50; render(); }
  else { try{ sound('ng'); }catch(e){} const rr = save.town.res.find(x => x.id === p.id); toast(`それは ${rr ? rr.name : 'ちがう 住民'}だよ`); }
}
async function huntEnd(){
  const H = V.hunt; if(!H || H.done) return; H.done = true; clearInterval(huntTimer);
  const d = D(); d.hunt = 1; const all = H.ok >= HUNT_Q, pt = all ? 200 : H.ok * 50;
  if(pt) givePts(pt, '展望デッキで まちさがし');
  let ph = null;
  if(all){ ph = {at:now(), d:dayKey().slice(5).replace('-', '/'), t:tod(), v:'town', px:Math.round(Math.random() * 100), py:Math.round(Math.random() * 100), z:240, s:false};
    d.album.unshift(ph); if(d.album.length > ALBUM_MAX) d.album.length = ALBUM_MAX; }
  persist(); V.hunt = null; V.huntOn = false; render();
  try{ sound(all ? 'fan' : 'ok'); if(all) confetti(1600); }catch(e){}
  await dialog(`<div class="lmShotDlg">${ph ? photoHTML(ph, true) : ico('lm_bird_scope', 'lmHuntEndI')}<h2 class="dlgT">${all ? 'ぜんぶ みつけた！' : `${H.ok}にん みつけたよ`}</h2>
    <p class="dlgP">${pt ? `<span class="coin sm">P</span> <b>+${pt}</b>` : 'また あした ちょうせん してね'}${all ? '<br>夜景フォトも アルバムに 入ったよ' : ''}<br><small>見つけた 住民と なかよし度 +1</small></p></div>`, [{label:'OK', cls:'gold', v:1}], 'gold');
  render();
}
/* ====================================================================
   ブティック（★0）
   ==================================================================== */
function vBoutique(){
  const L = isL(), d = D(), tab = V.btab || 'fur';
  const stage = `<div class="lmStage bout ${lit() ? 'lit s-' + SEASON() : ''}"><img class="lmBg" src="${esc(im('lm_boutique'))}" alt="" draggable="false">
    <img class="btDisp" src="${esc(im('bt_moonlamp'))}" style="left:13.5%;top:33.6%;height:9%" alt="">
    <img class="btDisp" src="${esc(im('bt_nightart'))}" style="left:13.5%;top:48.2%;height:8%" alt="">
    <img class="btDisp" src="${esc(im('bt_snowglobe'))}" style="left:86.5%;top:33.6%;height:8%" alt="">
    <img class="btDisp" src="${esc(im('bt_towermini'))}" style="left:86.5%;top:48.2%;height:9%" alt="">
    <img class="btDisp" src="${esc(im('bt_minipiano'))}" style="left:50%;top:84%;height:15%" alt="">
    <img class="btDisp" src="${esc(im('bt_starsofa'))}" style="left:19%;top:80%;height:9%" alt="">
    <img class="btClerk" src="${esc(im('lm_fox_clerk'))}" alt="" data-l="clerk"></div>`;
  const tabs = [['fur', 'bt_starsofa', '家具'], ['wear', 'ic_lm_hanger', '衣装'], ['ex', 'ic_lm_ticket', 'こうかん']]
    .map(([k, ic, n]) => `<button class="btTab ${tab === k ? 'on' : ''}" data-l="btab:${k}">${ico(ic)}<span>${n}</span></button>`).join('');
  let list = '';
  if(tab === 'fur') list = BT_FUR.map(f => { const n = furN(f.id), can = save.points.bal >= f.p;
    return `<div class="btCard">${ico(f.art, 'btPic')}<div class="btTx"><b>${f.n}</b><small>${f.d}</small><small>もっている：${n}</small></div>
      <button class="lmB ${can ? 'gold' : ''} btBuy" data-l="buyf:${f.id}"><span class="coin sm">P</span><span>${nf(f.p)}</span></button></div>`; }).join('')
    + `<p class="lmNote">買った 家具は「わたしの家」の もようがえで おけるよ</p>`;
  if(tab === 'wear') list = BT_WEAR.map(w => { const have = d.wInv[w.id] || 0, on = Object.values(d.wear).filter(x => x === w.id).length, can = save.points.bal >= w.p;
    return `<div class="btCard">${ico(w.art, 'btPic')}<div class="btTx"><b>${w.n}</b><small>${w.d}</small><small>もっている：${have}　きている 住民：${on}</small></div>
      <div class="btBtns"><button class="lmB ${can ? 'gold' : ''} btBuy" data-l="buyw:${w.id}"><span class="coin sm">P</span><span>${nf(w.p)}</span></button>
      <button class="lmB pink btBuy" data-l="wearpick:${w.id}" ${have ? '' : 'disabled'}><span>着せる</span></button></div></div>`; }).join('')
    + `<button class="lmB wide" data-l="wearpick:">${ico('ic_lm_hanger')}<span>着ている 住民を 見る・ぬがせる</span></button>`;
  if(tab === 'ex') list = `<div class="btExHd">${ico('ic_lm_album', 'btExI')}<span><b>夜景フォト ${d.album.length}まい</b><small>${EX_N}まいで 限定品 1つと こうかん（ふるい しゃしんから つかうよ）</small></span></div>`
    + BT_EX.map(x => { const n = x.k === 'fur' ? furN(x.id) : decoN(x.id), can = d.album.length >= EX_N;
      return `<div class="btCard">${ico(x.art, 'btPic')}<div class="btTx"><b>${x.n}</b><small>${x.d}</small><small>もっている：${n}</small></div>
        <button class="lmB ${can ? 'gold' : ''} btBuy" data-l="exch:${x.id}" ${can ? '' : 'disabled'}>${ico('ic_lm_ticket')}<span>${EX_N}まい</span></button></div>`; }).join('')
    + (grade() < 2 ? '<p class="lmNote">夜景フォトは 展望デッキ（★2）で とれるよ</p>' : '');
  const say = tab === 'ex' ? 'すてきな 夜景フォトを 5まい あつめると、ここでしか 手に はいらない 品と こうかん できますよ。'
    : tab === 'wear' ? '住民の みなさんに 着せてあげると、まちでも その すがたで あるきますよ。' : 'いらっしゃいませ。タワーでしか 買えない 品を そろえております。';
  const info = `<div class="lmInfo btInfo"><div class="lmInfoHd">${ico('lm_fox_clerk', 'lmInfoBird')}<p id="lmSay">${say}</p></div>
    <div class="btTabs">${tabs}</div><div class="btList">${list}</div>
    <div class="lmBtns"><button class="lmB" data-l="music">${ico('ic_lm_music')}<span>${M.on ? 'BGM オン' : 'BGM オフ'}</span></button>
      <button class="lmB" data-l="elev">${ico('ic_lm_elev')}<span>エレベーター</span></button></div></div>`;
  return bar('ブティック', true) + `<div class="lmBody ${L ? 'lobL' : 'lobP'} btq">${stage}${info}</div>`;
}
function vWear(){
  const d = D(), w = V.wearOv, rs = nonHuman();
  const W = BT_WEAR.find(x => x.id === w);
  const rows = rs.map(r => { const cur = d.wear[r.id], cw = BT_WEAR.find(x => x.id === cur);
    return `<div class="btWr"><span class="btWrPic">${resPic(r)}</span><span class="btWrTx"><b>${esc(r.name)}</b><small>${cw ? cw.n + 'を きているよ' : 'なにも きていないよ'}</small></span>
      ${W && cur !== w ? `<button class="lmB gold" data-l="wearon:${r.id}" ${(d.wInv[w] || 0) ? '' : 'disabled'}><span>着せる</span></button>` : ''}
      ${cur ? `<button class="lmB" data-l="wearoff:${r.id}"><span>ぬぐ</span></button>` : ''}</div>`; }).join('');
  return `<div class="lmOv" data-l="ovx"><div class="lmElev btWear"><div class="lmElHd">${ico(W ? W.art : 'ic_lm_hanger', 'lmElIc')}<b>${W ? W.n + 'を 着せる' : '衣装'}</b><button class="lmX" data-l="ovx" aria-label="とじる">✕</button></div>
    <p class="lmNote">${W ? `のこり ${d.wInv[w] || 0}着。ぬぐと もちものに もどるよ` : '着ている 衣装を ぬがせると もちものに もどるよ'}</p>
    <div class="lmReqList">${rows || '<p class="lmNote">住民が まだ いないよ</p>'}</div></div></div>`;
}
function buyFur(id){
  const f = BT_FUR.find(x => x.id === id); if(!f) return;
  if(save.points.bal < f.p){ toast('ポイントが たりないよ'); return; }
  givePts(-f.p, `ブティックで ${f.n}`); const H = ensureHome(); H.inv[id] = (H.inv[id] || 0) + 1; persist();
  try{ sound('ok'); confetti(900); checkBadges(); }catch(e){}
  toast(`${f.n}を 買ったよ！「わたしの家」の もようがえで おけるよ`); render();
}
function buyWear(id){
  const w = BT_WEAR.find(x => x.id === id); if(!w) return; const d = D();
  if(save.points.bal < w.p){ toast('ポイントが たりないよ'); return; }
  givePts(-w.p, `ブティックで ${w.n}`); d.wInv[id] = (d.wInv[id] || 0) + 1; persist();
  try{ sound('ok'); }catch(e){} toast(`${w.n}を 買ったよ！「着せる」で 住民に 着せてね`); render();
}
function wearOn(rid){
  const d = D(), w = V.wearOv; if(!w || !(d.wInv[w] > 0)) return;
  const old = d.wear[rid]; if(old) d.wInv[old] = (d.wInv[old] || 0) + 1;
  d.wear[rid] = w; d.wInv[w]--; const r = save.town.res.find(x => x.id === rid); if(r) r.fr = (r.fr || 0) + 1; persist();
  try{ sound('fan'); }catch(e){} toast(`${r ? r.name : ''}が ${BT_WEAR.find(x => x.id === w).n}を 着たよ！（なかよし +1）`); render();
}
function wearOff(rid){
  const d = D(), old = d.wear[rid]; if(!old) return;
  delete d.wear[rid]; d.wInv[old] = (d.wInv[old] || 0) + 1; persist(); try{ sound('tap'); }catch(e){} render();
}
async function exch(id){
  const x = BT_EX.find(y => y.id === id), d = D(); if(!x) return;
  if(d.album.length < EX_N){ toast(`夜景フォトが ${EX_N}まい いるよ`); return; }
  d.album.splice(d.album.length - EX_N, EX_N); d.exN++;
  if(x.k === 'fur'){ const H = ensureHome(); H.inv[id] = (H.inv[id] || 0) + 1; }
  else { const t = save.town; t.inv[id] = (t.inv[id] || 0) + 1; try{ discover(id); }catch(e){} }
  persist(); try{ sound('fan'); confetti(1600); checkBadges(); }catch(e){}
  await dialog(`<div class="lmGiftDlg"><img src="${esc(im(x.art))}" alt=""><h2 class="dlgT">こうかん できたよ！</h2>
    <p class="dlgP">${x.n}<br><small>${x.k === 'fur' ? '「わたしの家」の もようがえで おけるよ' : 'まちの もようがえで おけるよ'}</small></p></div>`, [{label:'やったー！', cls:'gold', v:1}], 'gold');
  render();
}
/* ---------- まちの タワー：★3 の 夜は ライトアップ ---------- */
function townGlow(){
  try{
    if(typeof curScreen === 'undefined' || curScreen !== 'town' || !save.town) return;
    document.querySelectorAll('#townMap .lmTownLit').forEach(e => e.remove());
    if(!lit() || tod() === 'day' || tod() === 'mor') return;
    cellsOf().forEach(k => { const [x, y] = k.split(','); const c = document.querySelector(`#townMap .cell[data-x="${x}"][data-y="${y}"]`);
      if(c) c.insertAdjacentHTML('beforeend', `<i class="lmTownLit s-${SEASON()}"></i>`); });
  }catch(e){}
}
try{ const _rm = renderMap; renderMap = function(){ const o = _rm.apply(this, arguments); townGlow(); return o; }; }catch(e){}
setInterval(() => { if(!document.hidden) townGlow(); }, 60000);
/* ---------- エレベーター ---------- */
function vElev(){
  const g = grade(), cur = ['lobby', 'lounge', 'deck', 'boutique'].includes(V.view) ? V.view : '';
  const rows = FLOORS.map(f => { const lock = f.g > g, soon = !lock && f.step > 1;
    return `<button class="lmEl ${lock ? 'lk' : soon ? 'soon' : 'on'} ${cur === f.id ? 'cur' : ''}" data-l="go:${f.id}" ${lock || soon ? 'aria-disabled="true"' : ''}>
      <i class="lmElN">${f.s}</i><span><b>${f.n}</b><small>${lock ? `タワーを ★${f.g} に すると ひらくよ` : soon ? `STEP${f.step}で オープン予定` : esc(f.d)}</small></span>
      ${lock ? ico('ic_lm_lock', 'lmElLock') : cur === f.id ? '<em>いま ここ</em>' : soon ? '<em class="soon">じゅんび中</em>' : '<em>いく</em>'}</button>`; }).join('');
  return `<div class="lmOv" data-l="ovx"><div class="lmElev"><div class="lmElHd">${ico('ic_lm_elev', 'lmElIc')}<b>エレベーター</b><button class="lmX" data-l="ovx" aria-label="とじる">✕</button></div>
    ${rows}<p class="lmNote">タワーの ★は まちの「もようがえ」→ たてものを タッチ →「グレードアップ」で あがるよ（いま ${stars()}）</p>
    <button class="lmB wide" data-l="grade">⬆ グレードアップ</button></div></div>`;
}
function render(){
  if(!V) return; const el = root();
  el.className = 'show ' + (isL() ? 'lL' : 'lP');
  el.innerHTML = (V.view === 'lobby' ? vLobby() : V.view === 'lounge' ? vLounge() : V.view === 'deck' ? vDeck() : V.view === 'boutique' ? vBoutique() : vTop()) + (V.elev ? vElev() : V.reqOv ? vReq() : V.mk ? vMk() : V.hunt ? vHunt() : V.alb ? vAlbum() : V.wearOv != null ? vWear() : '');
  if(V.view === 'deck' && !V.hunt) starLoop();
  if(V.hunt){ const m = document.getElementById('lmHuntMap'); if(m){ const fit = () => { const r = m.getBoundingClientRect(); m.style.setProperty('--r', Math.round(Math.min(r.width, r.height) * .2) + 'px'); }; fit(); requestAnimationFrame(fit); } }
  document.body.classList.add('lmOpen');
}
function paintMusic(){ if(!V) return; const el = document.getElementById('lm'); if(!el) return;
  el.querySelectorAll('[data-l="music"]').forEach(b => { b.classList.toggle('on', M.on); const s = b.querySelector('span'); if(s && b.classList.contains('lmDk')) s.textContent = M.on ? 'BGM オン' : 'BGM オフ'; });
  const pb = el.querySelector('.lmPB'); if(pb) pb.innerHTML = M.on ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>';
  const eq = el.querySelector('.lmEq'); if(eq) eq.classList.toggle('on', M.on); }
function go(view, o){ V = Object.assign({}, V, o || {}, {view}); render(); syncBgm(); }
function open(key){
  D(); V = {view:'top', key, elev:false}; render(); try{ sound('ok'); }catch(e){}
  bgmStart();
}
function close(){ bgmStop(); clearTimeout(starT); clearInterval(huntTimer); const el = root(); el.className = ''; el.innerHTML = ''; V = null; document.body.classList.remove('lmOpen'); try{ renderCurrent(); }catch(e){} }

/* ---------- できごと ---------- */
async function giveGift(){
  const d = D(); if(d.gift){ toast('きょうの ごほうびは もう もらったよ'); return; }
  d.gift = true; d.got++; const pt = 100 + 20 * grade(); givePts(pt, 'ランドマークタワーの きょうの ごほうび'); persist();
  try{ sound('fan'); confetti(1400); }catch(e){}
  await dialog(`<div class="lmGiftDlg"><img src="${esc(im('lm_bird_gift'))}" alt=""><h2 class="dlgT">きょうの ごほうび</h2>
    <p class="dlgP">コンシェルジュから プレゼント！<br><span class="coin sm">P</span> <b>+${pt}</b></p><small>★が あがると ふえるよ（★1つで +20pt）</small></div>`, [{label:'ありがとう！', cls:'gold', v:1}], 'gold');
  render();
}
async function talk(rid){
  const r = save.town.res.find(x => x.id === rid); if(!r) return;
  const d = D(), first = !d.talk[rid];
  if(first){ d.talk[rid] = 1; r.fr = (r.fr || 0) + 1; persist(); try{ sound('ok'); }catch(e){} }
  let line = ''; try{ line = talkLine(r, {}); }catch(e){ line = 'タワーの ロビーって すてきだね！'; }
  const extra = ['タワーの ロビーって ちょっと おとなの きぶん！','ここから エレベーターで 上の 階へ 行けるんだって。','夜景が きれいだから また 来たいな。'];
  await dialog(`<div class="dlgArt big">${resPic(r)}</div><div class="talkBubble"><b>${esc(r.name)}</b>${esc(speak(r, first ? choice(extra) : line))}</div>
    ${first ? '<p class="dlgP">なかよし度 💗+1</p>' : '<p class="dlgP facNote">きょうは もう いっぱい おはなし したね</p>'}`, [{label:'またね', cls:'gold', v:1}], 'wide');
  render();
}
async function talkL(rid){
  const r = save.town.res.find(x => x.id === rid); if(!r) return;
  const d = D(), first = !d.talkL[rid];
  if(first){ d.talkL[rid] = 1; r.fr = (r.fr || 0) + 1; persist(); try{ sound('ok'); }catch(e){} }
  const L = ['ピアノの 音って こころが ふわっと するね。','ここから 見る 夜景、さいこう！','モクテル、おいしいんだよ。','きょうは ちょっと おしゃれして きたんだ。','シマエナガさんの ピアノ、だいすき！'];
  let line = ''; try{ line = talkLine(r, {}); }catch(e){ line = L[0]; }
  await dialog(`<div class="dlgArt big">${resPic(r)}</div><div class="talkBubble"><b>${esc(r.name)}</b>${esc(speak(r, first ? pick(L) : line))}</div>
    ${first ? '<p class="dlgP">なかよし度 💗+1</p>' : '<p class="dlgP facNote">きょうは もう いっぱい おはなし したね</p>'}`, [{label:'またね', cls:'gold', v:1}], 'wide');
  render();
}
function mkStart(){
  const d = D(), rs = loungeRes();
  if(!rs.length){ toast('いまは ラウンジに おきゃくさんが いないよ'); return; }
  if(d.mk >= MK_MAX){ toast('きょうの モクテルは おしまい。また あした！'); return; }
  V.mk = {rid:rs[d.mk % rs.length].id, q:mkQuiz(), res:null}; V.elev = false; V.reqOv = false;
  try{ sound('tap'); }catch(e){} render();
}
function mkAnswer(i){
  const P = V.mk; if(!P || P.res) return; const o = P.q.o[i]; if(!o) return;
  const d = D(), r = save.town.res.find(x => x.id === P.rid), ok = o.v === P.q.ans;
  d.mk++; P.res = ok ? 'ok' : 'ng';
  if(ok){ d.mkOk++; givePts(60, 'スカイラウンジで モクテルを つくった'); if(r) r.fr = (r.fr || 0) + 1; try{ sound('fan'); confetti(1200); }catch(e){} }
  else { givePts(10, 'スカイラウンジで モクテルに ちょうせん'); try{ sound('ng'); }catch(e){} }
  try{ window.recAns && recAns(ok, {src:'lounge'}); }catch(e){}
  persist(); render();
}
function floor(id){
  const f = FL(id), g = grade();
  if(f.g > g){ try{ sound('ng'); }catch(e){} toast(`🔒 ${f.n}は タワーを ★${f.g} に すると ひらくよ`); return; }
  if(f.step > 1){ toast(`✨ ${f.n}は もうすぐ オープン！（じゅんび中）`); return; }
  if(id === 'lobby'){ try{ sound('tap'); }catch(e){} V.elev = false; go('lobby'); }
  if(id === 'lounge'){ try{ sound('tap'); }catch(e){} V.elev = false; go('lounge'); }
  if(id === 'deck'){ try{ sound('tap'); }catch(e){} V.elev = false; go('deck'); }
  if(id === 'boutique'){ try{ sound('tap'); }catch(e){} V.elev = false; go('boutique'); }
}
function onClick(e){
  const b = e.target.closest('[data-l]'); if(!b || !V) return;
  const [a, v] = b.dataset.l.split(':');
  if(a === 'ovx' && e.target !== b && b.classList.contains('lmOv')) return;   // パネルの 中の タッチは とじない
  switch(a){
    case 'close': return close();
    case 'top': V.elev = false; return go('top');
    case 'floor': return floor(v);
    case 'elev': V.elev = true; try{ sound('tap'); }catch(e){} return render();
    case 'ovx': V.elev = false; V.reqOv = false; V.alb = false; V.wearOv = null; return render();
    case 'btab': V.btab = v; try{ sound('tap'); }catch(e){} return render();
    case 'buyf': return buyFur(v);
    case 'buyw': return buyWear(v);
    case 'wearpick': V.wearOv = v || ''; try{ sound('tap'); }catch(e){} return render();
    case 'wearon': return wearOn(v);
    case 'wearoff': return wearOff(v);
    case 'exch': return exch(v);
    case 'clerk': { const s = document.getElementById('lmSay'); if(s){ s.textContent = pick(['いらっしゃいませ。ごゆっくり ご覧ください。','夜景フォトの こうかんも うけたまわっております。','タキシード、とても よく おにあいですよ。']); s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); } try{ sound('tap'); }catch(e){} return; }
    case 'go': V.elev = false; return floor(v);
    case 'grade': { const k = V.key; close(); try{ openBuilding(k); }catch(e){} return; }
    case 'music': { const d = D(); if(M.on){ d.mute = true; bgmStop(); } else { d.mute = false; persist(); if(save.settings && save.settings.bgm === false){ toast('せっていで BGM が オフに なっているよ'); return; } bgmStart(); } persist(); if(V && V.view === 'lounge') render(); return; }
    case 'camera': if(grade() < 2){ toast('夜景フォトは 展望デッキ（★2）で とれるよ'); return; } V.elev = false; go('deck'); return shoot();
    case 'shoot': return shoot();
    case 'album': V.alb = true; try{ sound('tap'); }catch(e){} return render();
    case 'hunt': return huntStart();
    case 'hp': return huntPick(+v);
    case 'huntx': if(V.hunt){ return huntEnd(); } return;
    case 'wish': return wish();
    case 'wishInfo': toast(isNight() ? '夜空を 見ていてね。流れ星が 来たら タッチ！' : '流れ星は 夜（ゆうがた〜あさ）だけ 見られるよ'); return;
    case 'gift': return giveGift();
    case 'say': { const s = document.getElementById('lmSay'); if(s){ s.textContent = sayLine(); s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); } try{ sound('tap'); }catch(e){} return; }
    case 'talk': return talk(v);
    case 'talkL': return talkL(v);
    case 'req': V.reqOv = true; V.elev = false; try{ sound('tap'); }catch(e){} return render();
    case 'reqlk': toast('おんがく（リズムゲーム）で この 曲を ★1いじょう クリアすると ひけるよ'); return;
    case 'play': { V.req = v || ''; V.reqOv = false; persist(); render();
      if(!M.on){ D().mute = false; bgmStart(); } else syncBgm();
      if(!M.on && save.settings && save.settings.bgm === false) toast('せっていで BGM が オフに なっているよ');
      else toast(`🎹 「${(v ? (songList().find(s => s.id === v) || {}).t : '夜空のピアノ') || ''}」を ひくよ`); return; }
    case 'mk': return mkStart();
    case 'mka': return mkAnswer(+v);
    case 'mkx': V.mk = null; return render();
  }
}

/* ---------- まちの タワーを タッチ ---------- */
window.addEventListener('click', async e => {
  if(typeof curScreen === 'undefined' || curScreen !== 'town' || (typeof townEdit !== 'undefined' && townEdit) || !save.town) return;
  const c = e.target.closest('#townMap .cell'); if(!c) return;
  const key = `${c.dataset.x},${c.dataset.y}`; if(save.town.cells[key] !== ID) return;
  e.stopImmediatePropagation(); e.preventDefault();
  try{ if(typeof tryScene === 'function' && await tryScene(ID)) return; }catch(err){}
  open(key);
}, true);
/* ショップの せつめい */
try{ const _ie = itemEffect; itemEffect = function(it){ const s = _ie.apply(this, arguments); return it && it.id === ID ? `${s}${s ? '・' : ''}🗼 タッチで タワーの 中へ（ロビー・ブティック・★1 スカイラウンジ・★2 展望デッキ・★3 ライトアップ）` : s; }; }catch(e){}

window.__lm30 = {open, close, grade, bgmStart, bgmStop, FLOORS, mkQuiz, trackOf, shoot, huntStart, BT_FUR, BT_WEAR, BT_EX};
})();


/* =====================================================================
   まなびタウン v35.0
   ① 漢字テスト：おなじ 漢字を いろいろな つかい方で 出す（例：真 → 写真・真っすぐ）
   ② べんきょう ガレージ：勉強で せいかいするほど 車が もらえる・まちの うりあげも アップ
   ※ セーブは save.kv35 / save.sb35 に 追加するだけ
   ===================================================================== */
(function(){
'use strict';
const KV_RAW = {3:`悪|天気が [悪]い。|わる
悪|[悪口]を 言わない。|わるぐち
安|[安心]して ねむる。|あんしん
安|みんなの [安全]を まもる。|あんぜん
暗|[暗算]で 計算する。|あんざん
暗|九九を [暗記]する。|あんき
医|[医学]の 本を 読む。|いがく
医|[医院]へ 行く。|いいん
委|図書[委員]に なった。|いいん
委|クラスの [委員長]を きめる。|いいんちょう
意|[意味]を しらべる。|いみ
意|[注意]して 道を わたる。|ちゅうい
育|[体育]の じゅぎょう。|たいいく
育|ひまわりが すくすく [育]つ。|そだ
員|クラスの [全員]で 歌う。|ぜんいん
員|[会員]カードを 作る。|かいいん
院|友だちが [入院]した。|にゅういん
院|おばあちゃんが [退院]した。|たいいん
飲|[飲]み物を 買う。|の
飲|[飲食店]が ならぶ。|いんしょくてん
運|[運動]会が ある。|うんどう
運|にもつを [運]ぶ。|はこ
泳|[水泳]を ならう。|すいえい
泳|魚が 川を [泳]ぐ。|およ
駅|[駅長]さんに 会う。|えきちょう
駅|[駅前]の 店で 買い物を する。|えきまえ
央|ひろばの [中央]に ふん水が ある。|ちゅうおう
横|道を [横]切る。|よこ
横|[横断]歩道を わたる。|おうだん
屋|[屋根]に 雪が つもる。|やね
屋|[屋上]から 町を 見る。|おくじょう
温|[温度]を はかる。|おんど
温|[気温]が 上がる。|きおん
化|きつねが 人に [化]ける。|ば
化|天気の [変化]を 記ろくする。|へんか
荷|[荷台]に にもつを のせる。|にだい
荷|[出荷]の じゅんびを する。|しゅっか
界|[世界]の 国々。|せかい
界|町の [境界]線。|きょうかい
開|花が [開]く。|ひら
開|運動会を [開会]する。|かいかい
階|二[階]に 上がる。|かい
階|[階]だんを おりる。|かい
寒|[寒]い 日が つづく。|さむ
寒|[寒気]が する。|さむけ
感|[感動]する 話。|かんどう
感|[感想]文を 書く。|かんそう
漢|[漢和]じてんを ひく。|かんわ
漢|[漢文]を 読む。|かんぶん
館|[旅館]に とまる。|りょかん
館|[水族館]で イルカを 見る。|すいぞくかん
岸|[海岸]を 歩く。|かいがん
岸|川の [岸]に 立つ。|きし
起|朝 父を [起]こす。|お
起|[起立]して あいさつする。|きりつ
期|[期待]に むねを ふくらませる。|きたい
期|[学期]末の テスト。|がっき
客|[客室]に あんないする。|きゃくしつ
客|[乗客]が 電車を おりる。|じょうきゃく
究|[研究]所を 見学する。|けんきゅう
究|なぞを [究]める。|きわ
急|[急]な 坂を のぼる。|きゅう
急|[特急]列車に 乗る。|とっきゅう
級|[上級]生に 教わる。|じょうきゅう
級|[同級]生と あそぶ。|どうきゅう
宮|[王宮]を 見学する。|おうきゅう
宮|[神宮]に おまいりする。|じんぐう
球|[野球]を する。|やきゅう
球|[電球]を とりかえる。|でんきゅう
去|ごみを 取り[去]る。|さ
去|[過去]の 話を 聞く。|かこ
橋|[鉄橋]を 電車が わたる。|てっきょう
橋|[石橋]を わたる。|いしばし
業|[授業]が 始まる。|じゅぎょう
業|[卒業]式に 出る。|そつぎょう
曲|道が 左に [曲]がる。|ま
曲|[作曲]を する。|さっきょく
局|テレビ[局]を 見学する。|きょく
局|[薬局]で くすりを もらう。|やっきょく
銀|[銀行]に 行く。|ぎんこう
銀|[銀]メダルを とった。|ぎん
区|[区]切りを つける。|く
区|[区役所]に 行く。|くやくしょ
苦|[苦]しい トレーニング。|くる
苦|算数が [苦手]だ。|にがて
具|[具]だくさんの みそしる。|ぐ
具|[道具]を かたづける。|どうぐ
君|[君]の 名前は 何？|きみ
君|山田[君]が 発表する。|くん
係|[係]の 人に たずねる。|かかり
係|二人の [関係]。|かんけい
軽|[軽]く 体そうを する。|かる
軽|[軽食]を とる。|けいしょく
血|[血]が 止まる。|ち
血|[血液]が 体を めぐる。|けつえき
決|[決心]が かたい。|けっしん
決|ルールを [決]める。|き
研|ほう丁を [研]ぐ。|と
研|先生が [研修]に 行く。|けんしゅう
県|[県道]を 車で 走る。|けんどう
県|[県]の 大会に 出る。|けん
庫|[車庫]に 車を 入れる。|しゃこ
庫|[金庫]に しまう。|きんこ
湖|[湖面]が 光る。|こめん
湖|[湖]の まわりを 歩く。|みずうみ
向|風[向]きが かわる。|む
向|[方向]を まちがえる。|ほうこう
幸|[幸]い けがは なかった。|さいわ
幸|[幸福]な 毎日。|こうふく
港|[空港]で ひこうきを 見る。|くうこう
港|[港町]を 歩く。|みなとまち
号|[信号]が 青に なる。|しんごう
号|三[号]車に 乗る。|ごう
根|[大根]を 切る。|だいこん
根|木の [根]が 広がる。|ね
祭|[祭]りの たいこ。|まつ
祭|学校の [文化祭]。|ぶんかさい
皿|[大皿]に もりつける。|おおざら
皿|小[皿]を ならべる。|ざら
仕|[仕]組みを しらべる。|し
仕|一日の [仕事]が おわる。|しごと
死|[必死]に 走る。|ひっし
死|[死角]に 気を つける。|しかく
使|[使用]中の トイレ。|しよう
使|[大使]館を 見学する。|たいし
始|[始発]電車に 乗る。|しはつ
始|一年の [始]め。|はじ
指|[指]さして 教える。|ゆび
指|行き先を [指]す。|さ
歯|[虫歯]を なおす。|むしば
歯|[歯科]に 行く。|しか
詩|[詩人]の 本。|しじん
詩|みんなで [詩]を 作る。|し
次|[次回]の 予定。|じかい
次|[目次]を 見る。|もくじ
事|[火事]に 気を つける。|かじ
事|[食事]の じゅんびを する。|しょくじ
持|[気持]ちを つたえる。|きも
持|[持参]する もの。|じさん
式|[式]の 計算を する。|しき
式|[正式]な ルール。|せいしき
実|[実]は ひみつが ある。|じつ
実|夢が [実]る。|みの
写|ノートに [写]す。|うつ
写|[写生]大会に 出る。|しゃせい
者|[作者]の 名前。|さくしゃ
者|[若者]が あつまる。|わかもの
主|[主]な 理由。|おも
主|[主人]公の 気持ち。|しゅじん
守|家の [留守]を たのまれる。|るす
守|[守]りを かためる。|まも
取|本を 手に [取]る。|と
取|[取材]を うける。|しゅざい
酒|[酒屋]さん。|さかや
酒|[日本酒]を 作る。|にほんしゅ
受|[受話器]を とる。|じゅわき
受|手紙を [受]け取る。|う
州|[本州]と 九州。|ほんしゅう
州|川の 中[州]。|す
拾|[拾]った さいふを とどける。|ひろ
拾|[拾得]物。|しゅうとく
終|[終点]で おりる。|しゅうてん
終|[終]わりの 会。|お
習|[習字]を ならう。|しゅうじ
習|[学習]の 時間。|がくしゅう
集|[集合]場所。|しゅうごう
集|人が [集]まる。|あつ
住|[住所]を 書く。|じゅうしょ
住|[住民]の 話を 聞く。|じゅうみん
重|[重要]な お知らせ。|じゅうよう
重|本を [重]ねる。|かさ
宿|[宿]に とまる。|やど
宿|[合宿]に 行く。|がっしゅく
所|名[所]を めぐる。|しょ
所|[近所]の 公園。|きんじょ
暑|[暑中]見まい。|しょちゅう
暑|[残暑]が きびしい。|ざんしょ
助|[助手]を つとめる。|じょしゅ
助|[助]けを よぶ。|たす
昭|[昭和]の 時代。|しょうわ
商|[商人]の 話。|しょうにん
商|[商品]を ならべる。|しょうひん
章|[文章]を 書く。|ぶんしょう
章|第三[章]を 読む。|しょう
勝|[勝負]を する。|しょうぶ
勝|しあいに [勝]つ。|か
乗|[乗車]けんを 買う。|じょうしゃ
乗|ひこうきの [乗客]。|じょうきゃく
植|[植物]を かんさつする。|しょくぶつ
植|木を [植]える。|う
申|しあいに [申]しこむ。|もう
申|[申告]する。|しんこく
身|[身]を 守る。|み
身|[自身]の 力で やる。|じしん
神|[神社]に 行く。|じんじゃ
神|[神様]に おねがいする。|かみさま
真|[写真]を かざる。|しゃしん
真|[真]っすぐ 歩く。|ま
深|[深]い 森。|ふか
深|[深夜]の ニュース。|しんや
進|前に [進]む。|すす
進|[前進]する。|ぜんしん
世|[世]の 中の 出来事。|よ
世|[世界]一 高い 山。|せかい
整|かみを [整]える。|ととの
整|[整列]して ならぶ。|せいれつ
昔|[昔話]を 聞く。|むかしばなし
昔|[今昔]物語。|こんじゃく
全|[全]て おわった。|すべ
全|[全力]で 走る。|ぜんりょく
相|[相手]を さがす。|あいて
相|[首相]の 話。|しゅしょう
送|手紙を [送]る。|おく
送|[放送]を 聞く。|ほうそう
想|[想像]する。|そうぞう
想|[感想]を 言う。|かんそう
息|[休息]を とる。|きゅうそく
息|[息子]と 母。|むすこ
速|[速度]を 落とす。|そくど
速|[高速]道路。|こうそく
族|[民族]いしょう。|みんぞく
族|[水族館]へ 行く。|すいぞくかん
他|[他人]の もの。|たにん
他|その[他]。|た
打|[打者]が バットを ふる。|だしゃ
打|くぎを [打]つ。|う
対|[対話]を する。|たいわ
対|[反対]の 意見。|はんたい
待|[期待]に こたえる。|きたい
待|[待合室]で まつ。|まちあいしつ
代|[時代]げきを 見る。|じだい
代|電気[代]を はらう。|だい
第|[第一]位に なる。|だいいち
第|[次第]に 明るく なる。|しだい
題|[題名]を 考える。|だいめい
題|[宿題]を わすれない。|しゅくだい
炭|[木炭]を 作る。|もくたん
炭|[炭火]で やく。|すみび
短|[短所]を なおす。|たんしょ
短|[短歌]を 作る。|たんか
談|[会談]が ひらかれる。|かいだん
談|[相談]に のる。|そうだん
着|駅に [着]く。|つ
着|[到着]する。|とうちゃく
注|[注文]を する。|ちゅうもん
注|水を [注]ぐ。|そそ
柱|[柱]に せいくらべの あと。|はしら
柱|[電柱]に とまる 鳥。|でんちゅう
丁|[包丁]で 切る。|ほうちょう
丁|三[丁目]に すむ。|ちょうめ
帳|[手帳]に 書く。|てちょう
帳|[通帳]を 作る。|つうちょう
調|体の [調子]が いい。|ちょうし
調|[調理]じっしゅう。|ちょうり
追|[追加]で たのむ。|ついか
追|前の 人に [追]いつく。|お
定|[定]まった 時こく。|さだ
定|[定休]日。|ていきゅう
庭|[校庭]で 遊ぶ。|こうてい
庭|[家庭]科の じゅぎょう。|かてい
笛|[汽笛]が なる。|きてき
笛|口[笛]を ふく。|ぶえ
鉄|[鉄道]が すき。|てつどう
鉄|[地下鉄]に 乗る。|ちかてつ
転|[自転車]に 乗る。|じてんしゃ
転|ボールが [転]がる。|ころ
都|[都合]が いい 日。|つごう
都|[京都]へ 行く。|きょうと
度|[温度]計を 見る。|おんど
度|お[支度]を する。|したく
投|[投手]が 投げる。|とうしゅ
投|ボールを [投]げる。|な
豆|[豆電球]を つける。|まめでんきゅう
豆|[大豆]から とうふを 作る。|だいず
島|[半島]の 先。|はんとう
島|[島国]の 日本。|しまぐに
湯|[湯気]が 出る。|ゆげ
湯|[銭湯]に 行く。|せんとう
登|[登山]を する。|とざん
登|[登校]する。|とうこう
等|[平等]に 分ける。|びょうどう
等|一[等]しょうを とる。|とう
動|[動]く おもちゃ。|うご
動|[運動]場で 走る。|うんどう
童|[童話]の 世界。|どうわ
童|[児童]会の 集まり。|じどう
農|[農業]を 学ぶ。|のうぎょう
農|[農薬]を へらす。|のうやく
波|[電波]が とどく。|でんぱ
波|[波]が よせる。|なみ
配|[心配]を かける。|しんぱい
配|[配達]の 人。|はいたつ
倍|三[倍]の 数。|ばい
倍|[倍率]が 高い。|ばいりつ
箱|[本箱]に しまう。|ほんばこ
箱|[筆箱]を わすれた。|ふでばこ
畑|[田畑]が 広がる。|たはた
畑|むぎ[畑]。|ばたけ
発|[発見]する。|はっけん
発|[発表]会に 出る。|はっぴょう
反|[反省]する。|はんせい
反|体を [反]らす。|そ
坂|[坂道]を のぼる。|さかみち
坂|上り[坂]。|ざか
板|[鉄板]で やく。|てっぱん
板|[黒板]に 書く。|こくばん
皮|[皮]ふを 大切に する。|ひ
皮|[毛皮]の コート。|けがわ
悲|[悲鳴]を 上げる。|ひめい
悲|[悲]しみを のりこえる。|かな
美|[美術]かん。|びじゅつ
美|[美]しい 花。|うつく
鼻|[鼻水]が 出る。|はなみず
鼻|[鼻歌]を うたう。|はなうた
筆|[鉛筆]で 書く。|えんぴつ
筆|[筆者]の 考え。|ひっしゃ
氷|[氷水]を 飲む。|こおりみず
氷|[氷山]の 一角。|ひょうざん
表|本の [表紙]を かく。|ひょうし
表|気持ちを [表]す。|あらわ
秒|[秒読み]を する。|びょうよみ
秒|[秒速]十メートル。|びょうそく
病|[病院]に 行く。|びょういん
病|[病人]を 見まう。|びょうにん
品|[品物]を えらぶ。|しなもの
品|[上品]な 人。|じょうひん
負|[勝負]が つく。|しょうぶ
負|しあいに [負]ける。|ま
部|[全部]で 十人。|ぜんぶ
部|サッカー[部]に 入る。|ぶ
服|[制服]を 着る。|せいふく
服|[洋服]を たたむ。|ようふく
福|[福]引きで 当たる。|ふく
福|[幸福]な 気持ち。|こうふく
物|[物]を 大切に する。|もの
物|[動物]を かう。|どうぶつ
平|[平和]を ねがう。|へいわ
平|[平]たい 石。|ひら
返|[返事]を する。|へんじ
返|本を [返]す。|かえ
勉|[勉学]に はげむ。|べんがく
勉|[勤勉]な 人。|きんべん
放|[放課後]に 遊ぶ。|ほうかご
放|鳥を [放]す。|はな
味|[味方]に なる。|みかた
味|[意味]が わかる。|いみ
命|[命令]を 聞く。|めいれい
命|[生命]の ふしぎ。|せいめい
面|[面]白い 本。|おも
面|[地面]に 絵を かく。|じめん
問|[問題]を とく。|もんだい
問|家を [訪問]する。|ほうもん
役|[役所]に 行く。|やくしょ
役|[主役]を えんじる。|しゅやく
薬|[目薬]を さす。|めぐすり
薬|[薬局]で 買う。|やっきょく
由|[理由]を 話す。|りゆう
由|[自由]な 時間。|じゆう
油|[石油]を 運ぶ 船。|せきゆ
油|[油]で あげる。|あぶら
有|[有名]な 人。|ゆうめい
有|[有料]の ちゅう車場。|ゆうりょう
遊|[遊園地]へ 行く。|ゆうえんち
遊|公園で [遊]ぶ。|あそ
予|[予定]を 立てる。|よてい
予|[予習]を する。|よしゅう
羊|[羊毛]の セーター。|ようもう
羊|子[羊]が 生まれた。|ひつじ
洋|[太平洋]を わたる。|たいへいよう
洋|[洋食]を 食べる。|ようしょく
葉|[言葉]を おぼえる。|ことば
葉|[落葉]の きせつ。|らくよう
陽|[陽気]な 人。|ようき
陽|[太陽]の 光。|たいよう
様|[様子]を 見る。|ようす
様|いろいろな [模様]。|もよう
落|[落]とし物を とどける。|お
落|[落語]を 聞く。|らくご
流|[流行]の ふく。|りゅうこう
流|水を [流]す。|なが
旅|[旅行]に 行く。|りょこう
旅|[旅人]の 話。|たびびと
両|[両親]と 出かける。|りょうしん
両|[両手]を 広げる。|りょうて
緑|[緑茶]を 飲む。|りょくちゃ
緑|[新緑]の きせつ。|しんりょく
礼|[礼]を して すわる。|れい
礼|[失礼]しました。|しつれい
列|[行列]が できる 店。|ぎょうれつ
列|[列車]に 乗る。|れっしゃ
練|作戦を [練]る。|ね
練|[練習]を つづける。|れんしゅう
路|[線路]に 近づかない。|せんろ
路|[道路]を わたる。|どうろ
和|[和室]で ねる。|わしつ
和|[和]やかな 時間。|なご`, 4:`愛|ペットを [愛]する。|あい
案|[案内]係を する。|あんない
以|十さい[以上]。|いじょう
衣|[衣服]を たたむ。|いふく
位|[位置]に つく。|いち
茨|[茨城]県の 名産。|いばらき
印|[目印]を つける。|めじるし
英|[英語]を ならう。|えいご
栄|[栄養]を とる。|えいよう
媛|[愛媛]県の みかん。|えひめ
塩|[塩水]に つける。|しおみず
岡|[静岡]県の お茶。|しずおか
億|一[億]円。|おく
加|なかまに [加]わる。|くわ
果|[結果]を 知らせる。|けっか
貨|[貨物]列車が 走る。|かもつ
課|[課題]を 出す。|かだい
芽|[新芽]が 出る。|しんめ
賀|[年賀]じょうを 書く。|ねんが
改|[改]めて 考える。|あらた
械|[機械]を うごかす。|きかい
害|[害虫]を ふせぐ。|がいちゅう
街|[街]の あかり。|まち
各|[各地]の 天気。|かくち
覚|[目覚]まし時計。|めざ
潟|[新潟]県の お米。|にいがた
完|[完成]を いわう。|かんせい
官|[警官]が 立っている。|けいかん
管|[水道管]を なおす。|すいどうかん
関|[関心]を もつ。|かんしん
観|[観光]地を めぐる。|かんこう
願|[願]いが かなう。|ねが
岐|[岐阜]県の 川。|ぎふ
希|[希望]を もつ。|きぼう
季|[季節]が かわる。|きせつ
旗|[国旗]を あげる。|こっき
器|[楽器]を えんそうする。|がっき
機|[機会]を まつ。|きかい
議|[会議]を ひらく。|かいぎ
求|助けを [求]める。|もと
泣|[泣]き声が 聞こえる。|な
給|[給食]の じかん。|きゅうしょく
挙|手を [挙]げる。|あ
漁|[漁船]が 帰る。|ぎょせん
共|[共]に 歩む。|とも
協|[協力]して 作る。|きょうりょく
鏡|[手鏡]を 見る。|てかがみ
競|[競争]を する。|きょうそう
極|[北極]の 氷。|ほっきょく
熊|[熊本]県の お城。|くまもと
訓|[訓練]を つむ。|くんれん
軍|[軍手]を はめる。|ぐんて
郡|[郡部]の 小学校。|ぐんぶ
群|鳥の [群]れ。|む
径|[直径]を はかる。|ちょっけい
景|[景色]が きれい。|けしき
芸|[芸術]を 楽しむ。|げいじゅつ
欠|[欠席]の 連らく。|けっせき
結|ひもを [結]ぶ。|むす
建|家を [建]てる。|た
健|[健康]に 気を つける。|けんこう
験|[実験]を する。|じっけん
固|[固]い パン。|かた
功|[成功]を いのる。|せいこう
好|[好物]は カレー。|こうぶつ
香|[香]りの よい 花。|かお
候|[天候]が わるい。|てんこう
康|[健康]しんだん。|けんこう
佐|[補佐]を する。|ほさ
差|かさを [差]す。|さ
菜|[野菜]を 食べる。|やさい
最|[最後]まで がんばる。|さいご
埼|[埼玉]県に すむ。|さいたま
材|[材料]を そろえる。|ざいりょう
崎|[長崎]県の 港。|ながさき
昨|[昨夜]の 雨。|さくや
札|[名札]を つける。|なふだ
刷|[印刷]を する。|いんさつ
察|[観察]日記。|かんさつ
参|[参加]する。|さんか
産|[産]まれたての ひよこ。|う
散|[散歩]に 出かける。|さんぽ
残|[残]りの おかし。|のこ
氏|[氏名]を 書く。|しめい
司|[司会]を する。|しかい
試|[試合]に 出る。|しあい
児|[園児]が 遊ぶ。|えんじ
治|けがが [治]る。|なお
滋|[滋賀]県の 湖。|しが
辞|[辞書]を ひく。|じしょ
鹿|[鹿児島]県の 火山。|かごしま
失|[失]った 時間。|うしな
借|本を [借]りる。|か
種|[種]を まく。|たね
周|池の [周]りを 歩く。|まわ
祝|[祝日]は 休み。|しゅくじつ
順|[順番]を まつ。|じゅんばん
初|[初]めての 旅。|はじ
松|[松竹梅]。|しょうちくばい
笑|[笑顔]が すてき。|えがお
唱|[合唱]コンクール。|がっしょう
焼|パンを [焼]く。|や
照|日が [照]る。|て
城|[城下]町を 歩く。|じょうか
縄|[縄]とびを する。|なわ
臣|[大臣]の 話。|だいじん
信|[自信]を もつ。|じしん
井|[井戸]の 水。|いど
成|[成長]する。|せいちょう
省|むだを [省]く。|はぶ
清|[清]らかな 水。|きよ
静|[静]かな 夜。|しず
席|[客席]が うまる。|きゃくせき
積|雪が [積]もる。|つ
折|紙を [折]る。|お
節|[節分]の 豆まき。|せつぶん
説|[説明]を 聞く。|せつめい
浅|[浅]い 川。|あさ
戦|[作戦]を 立てる。|さくせん
選|[選手]に えらばれる。|せんしゅ
然|[自然]を 守る。|しぜん
争|[争]いを やめる。|あらそ
倉|[倉庫]に しまう。|そうこ
巣|[巣箱]を かける。|すばこ
束|花[束]を おくる。|たば
側|[両側]に 木が ある。|りょうがわ
続|[続]きを 読む。|つづ
卒|[卒業]する。|そつぎょう
孫|[子孫]に つたえる。|しそん
帯|[包帯]を まく。|ほうたい
隊|[隊長]に なる。|たいちょう
達|[配達]する。|はいたつ
単|[単語]を おぼえる。|たんご
置|本を [置]く。|お
仲|[仲]が いい。|なか
沖|[沖]に 船が 見える。|おき
兆|一[兆]円。|ちょう
低|[低]い 山。|ひく
底|海の [底]。|そこ
的|[目的]地に つく。|もくてき
典|[辞典]で しらべる。|じてん
伝|気持ちを [伝]える。|つた
徒|[生徒]会。|せいと
努|[努力]を つづける。|どりょく
灯|[電灯]を つける。|でんとう
働|工場で [働]く。|はたら
特|[特別]な 日。|とくべつ
徳|[道徳]の じゅぎょう。|どうとく
栃|[栃木]県の いちご。|とちぎ
奈|[奈良]の 大仏。|なら
梨|[山梨]県の ぶどう。|やまなし
熱|[熱]い お茶。|あつ
念|[記念]日。|きねん
敗|[失敗]から 学ぶ。|しっぱい
梅|[梅]の 花が さく。|うめ
博|[博物館]へ 行く。|はくぶつかん
阪|[大阪]の まち。|おおさか
飯|[夕飯]を 食べる。|ゆうはん
飛|ひこうきが [飛]ぶ。|と
必|[必]ず 来てね。|かなら
票|[投票]する。|とうひょう
標|[目標]を 決める。|もくひょう
不|[不安]な 気持ち。|ふあん
夫|[工夫]して 作る。|くふう
付|名前を [付]ける。|つ
府|[京都府]の お寺。|きょうとふ
阜|[岐阜]県の 山。|ぎふ
富|[富士山]に のぼる。|ふじさん
副|[副会長]に なる。|ふくかいちょう
兵|[兵庫]県の 港。|ひょうご
別|[別]れの あいさつ。|わか
辺|この [辺]りは しずか。|あた
変|天気が [変]わる。|か
便|[便利]な 道具。|べんり
包|プレゼントを [包]む。|つつ
法|[方法]を 考える。|ほうほう
望|[望遠鏡]で 見る。|ぼうえんきょう
牧|[牧場]の 牛。|ぼくじょう
末|[月末]の 予定。|げつまつ
満|[満月]の 夜。|まんげつ
未|[未来]の ゆめ。|みらい
民|[市民]の 広場。|しみん
無|[無理]を しない。|むり
約|[約束]を 守る。|やくそく
勇|[勇]ましい すがた。|いさ
要|[必要]な もの。|ひつよう
養|[養]分を とる。|よう
浴|[海水浴]に 行く。|かいすいよく
利|[利用]する。|りよう
陸|[大陸]を わたる。|たいりく
良|[良]い 天気。|よ
料|[料理]を する。|りょうり
量|[分量]を はかる。|ぶんりょう
輪|[車輪]が 回る。|しゃりん
類|[分類]する。|ぶんるい
令|[命令]に したがう。|めいれい
冷|[冷]たい 水。|つめ
例|[例]えば こんな 話。|たと
連|[連休]に 出かける。|れんきゅう
老|[老人]ホーム。|ろうじん
労|[苦労]して 作る。|くろう
録|[記録]を つける。|きろく`, 5:`圧|[気圧]が 下がる。|きあつ
囲|テーブルを [囲]む。|かこ
移|[移動]教室。|いどう
因|[原因]を しらべる。|げんいん
永|[永]い ねむり。|なが
営|お店を [営]む。|いとな
衛|[衛生]に 気を つける。|えいせい
易|[容易]な 問題。|ようい
益|[利益]が 出る。|りえき
液|[液体]の くすり。|えきたい
演|[演]じる 役。|えん
応|[応]える。|こた
往|[往復]の きっぷ。|おうふく
桜|[桜]の 花が さく。|さくら
可|[可能]な かぎり。|かのう
仮|[仮]の 名前。|かり
価|[価]が 高い。|あたい
河|[運河]を 船が 進む。|うんが
過|[過]ぎた 時間。|す
快|[快]い 風。|こころよ
解|問題を [解]く。|と
格|[合格]を めざす。|ごうかく
確|[確]かめる。|たし
額|[金額]を 計算する。|きんがく
刊|[朝刊]を 読む。|ちょうかん
幹|木の [幹]。|みき
慣|[慣]れた 道。|な
眼|[眼科]に 行く。|がんか
紀|[世紀]の 大発見。|せいき
基|[基本]を 学ぶ。|きほん
寄|友だちの 家に [寄]る。|よ
規|[規約]を 読む。|きやく
喜|[喜]びの 声。|よろこ
技|[技]を みがく。|わざ
義|[正義]の 味方。|せいぎ
逆|[逆]さまに する。|さか
久|[久]しぶりに 会う。|ひさ
旧|[旧友]に 会う。|きゅうゆう
救|人を [救]う。|すく
居|ここに [居]る。|い
許|[許]して ください。|ゆる
境|[国境]を こえる。|こっきょう
均|[平均]点を 出す。|へいきん
禁|[禁止]の マーク。|きんし
句|[俳句]を 作る。|はいく
型|[大型]の バス。|おおがた
経|[経験]を いかす。|けいけん
潔|[潔]い たいど。|いさぎよ
件|[事件]が おきる。|じけん
険|[険]しい 山道。|けわ
検|[点検]を する。|てんけん
限|[限]りが ある。|かぎ
現|[現]れる。|あらわ
減|体重が [減]る。|へ
故|[故障]した 車。|こしょう
個|[個人]の 意見。|こじん
護|[保護]する。|ほご
効|くすりが [効]く。|き
厚|[厚]い 本。|あつ
耕|畑を [耕]す。|たがや
航|[航海]に 出る。|こうかい
鉱|[鉱山]で ほる。|こうざん
構|[構]える。|かま
興|[興味]を もつ。|きょうみ
講|[講演]を 聞く。|こうえん
告|[報告]する。|ほうこく
混|色を [混]ぜる。|ま
査|[調査]を する。|ちょうさ
再|[再]び 会う。|ふたた
災|[災]いを ふせぐ。|わざわ
妻|夫と [妻]。|つま
採|虫を [採]る。|と
際|[国際]こうりゅう。|こくさい
在|[現在]の 時こく。|げんざい
財|[財産]を 守る。|ざいさん
罪|[罪]を つぐなう。|つみ
殺|[殺風景]な へや。|さっぷうけい
雑|[雑音]が 入る。|ざつおん
酸|[酸素]を すう。|さんそ
賛|[賛成]の 人。|さんせい
士|[消防士]に なりたい。|しょうぼうし
支|[支]えあう。|ささ
史|[歴史]を 学ぶ。|れきし
志|[志]を 立てる。|こころざし
枝|木の [枝]。|えだ
師|[教師]に なる。|きょうし
資|[資料]を 集める。|しりょう
飼|犬を [飼]う。|か
示|[示]す。|しめ
似|母に [似]る。|に
識|[知識]を ふやす。|ちしき
質|[質問]が ある。|しつもん
舎|[校舎]の まど。|こうしゃ
謝|[感謝]の 手紙。|かんしゃ
授|[授業]を うける。|じゅぎょう
修|[修理]を たのむ。|しゅうり
述|意見を [述]べる。|の
術|[手術]を うける。|しゅじゅつ
準|[準備]を する。|じゅんび
序|[順序]よく ならぶ。|じゅんじょ
招|友だちを [招]く。|まね
証|[証明]する。|しょうめい
象|[印象]に のこる。|いんしょう
賞|[賞品]を もらう。|しょうひん
条|[条件]を 決める。|じょうけん
状|[年賀状]を 書く。|ねんがじょう
常|[常]に 前を 向く。|つね
情|[友情]を 大切に する。|ゆうじょう
織|[織]物を 作る。|おり
職|[職業]を えらぶ。|しょくぎょう
制|[制服]を 着る。|せいふく
性|[性格]が いい。|せいかく
政|[政治]の 話。|せいじ
勢|[勢]いよく 走る。|いきお
精|[精神]を 集中する。|せいしん
製|[製品]を 作る。|せいひん
税|[消費税]を はらう。|しょうひぜい
責|[責任]を もつ。|せきにん
績|[成績]が 上がる。|せいせき
接|[接近]する 台風。|せっきん
設|テントを [設]ける。|もう
絶|[絶]えず 流れる。|た
祖|[祖母]の 家。|そぼ
素|[素直]な 子。|すなお
総|[総合]学習。|そうごう
造|船を [造]る。|つく
像|[想像]する。|そうぞう
増|人数が [増]える。|ふ
則|[規則]正しい 生活。|きそく
測|長さを [測]る。|はか
属|[金属]の 板。|きんぞく
率|[率]いる。|ひき
損|[損]を する。|そん
貸|本を [貸]す。|か
態|[態度]が いい。|たいど
団|[団体]で 行く。|だんたい
断|[断]る。|ことわ
築|城を [築]く。|きず
貯|[貯金]を する。|ちょきん
張|ロープを [張]る。|は
停|[停電]に なる。|ていでん
提|[提出]する。|ていしゅつ
程|[程度]を 考える。|ていど
適|[適当]な 大きさ。|てきとう
統|[伝統]を 守る。|でんとう
堂|[食堂]で 食べる。|しょくどう
銅|[銅]メダル。|どう
導|[指導]を うける。|しどう
得|[得意]な 科目。|とくい
毒|[毒]の ある きのこ。|どく
独|[独]り言。|ひと
任|[任]せて ください。|まか
燃|木が [燃]える。|も
能|[能力]を のばす。|のうりょく
破|紙を [破]る。|やぶ
犯|[犯人]を さがす。|はんにん
判|[判断]する。|はんだん
版|[出版]する。|しゅっぱん
比|[比]べる。|くら
肥|[肥料]を まく。|ひりょう
非|[非常]口。|ひじょう
費|[費用]を 出す。|ひよう
備|[備]える。|そな
評|[評判]の 店。|ひょうばん
貧|[貧]しい くらし。|まず
布|[毛布]を かける。|もうふ
婦|[夫婦]で 歩く。|ふうふ
武|[武士]の 時代。|ぶし
復|[復習]を する。|ふくしゅう
複|[複雑]な 形。|ふくざつ
仏|[仏様]に 手を あわせる。|ほとけさま
粉|小麦[粉]で パンを 作る。|こ
編|セーターを [編]む。|あ
弁|[弁当]を 食べる。|べんとう
保|[保]つ。|たも
墓|[墓]まいり。|はか
報|[天気予報]を 見る。|てんきよほう
豊|[豊]かな 自然。|ゆた
防|[防]ぐ。|ふせ
貿|[貿易]の 仕事。|ぼうえき
暴|[暴風]雨。|ぼうふう
脈|[山脈]が つづく。|さんみゃく
務|[任務]を はたす。|にんむ
夢|[夢]を 見る。|ゆめ
迷|道に [迷]う。|まよ
綿|[綿]あめ。|わた
輸|[輸入]する。|ゆにゅう
余|[余]った おかし。|あま
容|[内容]を まとめる。|ないよう
略|[省略]する。|しょうりゃく
留|[留学]する。|りゅうがく
領|[領土]を 守る。|りょうど
歴|[学歴]と 職歴。|がくれき`, 6:`胃|[胃腸]が じょうぶ。|いちょう
異|[異]なる 意見。|こと
遺|[遺産]を 守る。|いさん
域|[地域]の 行事。|ちいき
宇|[宇宙]飛行士。|うちゅう
映|水に [映]る 月。|うつ
延|時間を [延]ばす。|の
沿|川に [沿]って 歩く。|そ
恩|[恩人]に お礼を 言う。|おんじん
我|[我]が家の ルール。|わ
灰|[灰色]の 空。|はいいろ
拡|[拡大]する。|かくだい
革|[革]の くつ。|かわ
閣|[内閣]の 会議。|ないかく
割|皿が [割]れる。|わ
株|木の [株]。|かぶ
干|ふとんを [干]す。|ほ
巻|糸を [巻]く。|ま
看|[看病]する。|かんびょう
簡|[簡単]な 問題。|かんたん
危|[危]ない 道。|あぶ
机|[机]の 上を かたづける。|つくえ
揮|[指揮]者。|しきしゃ
貴|[貴重]な 体験。|きちょう
疑|[疑問]に 思う。|ぎもん
吸|息を [吸]う。|す
供|[子供]たちが 遊ぶ。|こども
胸|[胸]を はる。|むね
郷|[故郷]に 帰る。|こきょう
勤|会社に [勤]める。|つと
筋|[筋肉]を きたえる。|きんにく
系|[太陽系]の わく星。|たいようけい
敬|[敬語]を つかう。|けいご
警|[警察]しょ。|けいさつ
劇|[劇場]へ 行く。|げきじょう
激|[激]しい 雨。|はげ
穴|[穴]を ほる。|あな
券|[入場券]を 買う。|にゅうじょうけん
絹|[絹]の ハンカチ。|きぬ
権|[権利]を 守る。|けんり
憲|[憲法]を 学ぶ。|けんぽう
源|川の [源]。|みなもと
厳|[厳]しい 寒さ。|きび
己|[自己]しょうかい。|じこ
呼|名前を [呼]ぶ。|よ
誤|[誤]りを 直す。|あやま
后|[皇后]さま。|こうごう
孝|親[孝行]を する。|こうこう
皇|[天皇]の お話。|てんのう
紅|[紅白]の もち。|こうはく
降|雨が [降]る。|ふ
鋼|[鉄鋼]の 工場。|てっこう
刻|[時刻]を たしかめる。|じこく
穀|[穀物]を 育てる。|こくもつ
骨|魚の [骨]。|ほね
困|[困]った 顔。|こま
砂|[砂場]で 遊ぶ。|すなば
座|いすに [座]る。|すわ
済|宿題が [済]む。|す
裁|[裁判]所。|さいばんしょ
策|[対策]を 立てる。|たいさく
冊|三[冊]の 本。|さつ
蚕|[蚕]が まゆを 作る。|かいこ
至|[冬至]の 日。|とうじ
私|[私]の 夢。|わたし
姿|[姿]を 見せる。|すがた
視|[視力]けんさ。|しりょく
詞|[作詞]を する。|さくし
誌|[雑誌]を 読む。|ざっし
磁|[磁石]で くっつける。|じしゃく
射|[注射]を する。|ちゅうしゃ
捨|ごみを [捨]てる。|す
尺|[尺]八を ふく。|しゃく
若|[若]い 木。|わか
樹|[樹木]を 守る。|じゅもく
収|[収]める。|おさ
宗|[宗教]の 本。|しゅうきょう
就|[就職]する。|しゅうしょく
衆|[公衆]電話。|こうしゅう
従|[従]う。|したが
縦|[縦]に ならぶ。|たて
縮|服が [縮]む。|ちぢ
熟|[熟]した かき。|じゅく
純|[単純]な しくみ。|たんじゅん
処|[処理]する。|しょり
署|[消防署]を 見学する。|しょうぼうしょ
諸|[諸国]を めぐる。|しょこく
除|[除]く。|のぞ
承|[承知]しました。|しょうち
将|[将来]の 夢。|しょうらい
傷|[傷口]を あらう。|きずぐち
障|[故障]する。|こしょう
蒸|[蒸]し暑い 日。|む
針|[針]に 糸を 通す。|はり
仁|[仁王]像。|におう
垂|水が [垂]れる。|た
推|[推理]小説。|すいり
寸|[寸法]を はかる。|すんぽう
盛|ご飯を [盛]る。|も
聖|[聖火]ランナー。|せいか
誠|[誠実]な 人。|せいじつ
舌|[舌]を 出す。|した
宣|[宣言]する。|せんげん
専|[専門]家。|せんもん
泉|[泉]が わく。|いずみ
洗|手を [洗]う。|あら
染|布を [染]める。|そ
銭|[銭湯]に 行く。|せんとう
善|[善]い おこない。|よ
奏|[演奏]会。|えんそう
窓|[窓]を 開ける。|まど
創|[創作]ダンス。|そうさく
装|[服装]を ととのえる。|ふくそう
層|[地層]を 調べる。|ちそう
操|[体操]を する。|たいそう
蔵|[冷蔵庫]に 入れる。|れいぞうこ
臓|[心臓]が ドキドキ。|しんぞう
存|[存在]する。|そんざい
尊|[尊敬]する 人。|そんけい
退|[退場]する。|たいじょう
宅|[帰宅]する。|きたく
担|[担任]の 先生。|たんにん
探|宝を [探]す。|さが
誕|[誕生]日。|たんじょうび
段|[階段]を のぼる。|かいだん
暖|[暖]かい へや。|あたた
値|[値段]を 見る。|ねだん
宙|[宙]に うく。|ちゅう
忠|[忠実]な 犬。|ちゅうじつ
著|[著者]の 名前。|ちょしゃ
庁|[県庁]所在地。|けんちょう
頂|山の [頂]上。|ちょう
腸|[大腸]の はたらき。|だいちょう
潮|[潮]が 満ちる。|しお
賃|[運賃]を はらう。|うんちん
痛|おなかが [痛]い。|いた
敵|[敵]に 立ち向かう。|てき
展|[展覧会]に 行く。|てんらんかい
討|[討論]会。|とうろん
党|[政党]の 話。|せいとう
糖|[砂糖]を 入れる。|さとう
届|荷物が [届]く。|とど
難|[難]しい 問題。|むずか
乳|[牛乳]を 飲む。|ぎゅうにゅう
認|[認]める。|みと
納|[納得]する。|なっとく
脳|[頭脳]を つかう。|ずのう
派|[立派]な 家。|りっぱ
拝|[参拝]する。|さんぱい
背|[背]が のびる。|せ
肺|[肺]活量を はかる。|はい
俳|[俳優]に なる。|はいゆう
班|[班長]に なる。|はんちょう
晩|[晩]ごはん。|ばん
否|[否定]する。|ひてい
批|[批評]する。|ひひょう
秘|[秘密]の 話。|ひみつ
俵|米[俵]を かつぐ。|だわら
腹|[腹]が へる。|はら
奮|[興奮]する。|こうふん
並|一列に [並]ぶ。|なら
陛|天皇[陛下]。|へいか
閉|ドアを [閉]める。|し
片|[片]づける。|かた
補|[補]う。|おぎな
暮|日が [暮]れる。|く
宝|[宝]さがし。|たから
訪|友だちを [訪]ねる。|たず
亡|[亡]くなる。|な
忘|[忘]れ物。|わす
棒|[鉄棒]で 遊ぶ。|てつぼう
枚|二[枚]の 紙。|まい
幕|[幕]が 上がる。|まく
密|[密]かな 計画。|ひそ
盟|[同盟]を むすぶ。|どうめい
模|[模型]を 作る。|もけい
訳|[通訳]を する。|つうやく
郵|[郵便]局。|ゆうびん
優|[優]しい 人。|やさ
預|荷物を [預]ける。|あず
幼|[幼]い 弟。|おさな
欲|おもちゃが [欲]しい。|ほ
翌|[翌日]の 予定。|よくじつ
乱|[乱]れた かみ。|みだ
卵|[卵]焼き。|たまご
覧|[回覧]板。|かいらん
裏|紙の [裏]。|うら
律|[法律]を 守る。|ほうりつ
臨|[臨時]休校。|りんじ
朗|[朗読]する。|ろうどく
論|[討論]を する。|とうろん`};

/* ---------- ① 漢字の いろいろな つかい方 ---------- */
let KVAR = [];
try{
  const have = new Set(BUILTIN.map(q => qKey(q.text, q.reading)));
  Object.keys(KV_RAW).forEach(g => {
    KV_RAW[g].trim().split('\n').forEach((line, i) => {
      const [k, t, r] = line.split('|'); if(!k || !t || !r) return;
      if(have.has(qKey(t, r))) return; have.add(qKey(t, r));
      const q = buildQ({id:`KV${g}-${String(i + 1).padStart(3, '0')}`, grade:+g, kanji:k, text:t, reading:r, type:'両方'});
      if(q && q.word.includes(k)) KVAR.push(q);
    });
  });
}catch(e){ console.warn('kv35 data', e); }
window.__kv35 = KVAR;
const KVS = () => save.kv35 || (save.kv35 = {per:2});
/* その 漢字の つかい方（もとの 問題 ＋ ついかの 問題 ＋ ほかの 漢字の 問題で その字を つかう ことば） */
function usesOf(k, kind){
  const own = tselMap.get(k) || [];
  const ok = q => q.type === 'both' || q.type === kind;
  const extra = KVAR.filter(q => q.kanji === k && ok(q));
  const cross = poolFor(kind, 'all').filter(q => q.kanji !== k && q.word.includes(k));
  const seen = new Set(), out = [];
  own.concat(extra, cross).forEach(q => { const w = qKey(q.text, q.reading); if(seen.has(w)) return; seen.add(w); out.push(q); });
  return out;
}
const solved = (q, kind) => { const s = save.stats[q.id]; return s ? s[kind === 'write' ? 'w' : 'r'][0] > 0 : false; };
function pickUses(k, kind, n){
  const L = usesOf(k, kind); if(!L.length) return [];
  const sc = q => (solved(q, kind) ? 10 : 0) + Math.random();
  const sorted = L.slice().sort((a, b) => sc(a) - sc(b)), out = [], words = new Set();
  for(const q of sorted){ if(out.length >= n) break; const u = q.word + (q.post || '').slice(0, 2); if(words.has(u)) continue; words.add(u); out.push(q); }
  return out;
}
const testCount = () => [...tsel].reduce((a, k) => a + Math.min(KVS().per, usesOf(k, save.menu.kind).length), 0);
try{
  $('#btnTestStart').onclick = () => {
    const kind = save.menu.kind, per = KVS().per, list = [];
    [...tsel].forEach(k => pickUses(k, kind, per).forEach(q => list.push(q)));
    if(list.length) startSession('test', kind, shuffle(list));
  };
  const _rt35 = renderTsel;
  renderTsel = function(){
    const o = _rt35.apply(this, arguments);
    try{
      const head = $('#scr-tsel .tselHead');
      if(head && !$('#kvPer35')){
        const d = document.createElement('div'); d.id = 'kvPer35'; d.className = 'miniSeg'; d.title = '1字ごとの もんだいの かず';
        d.innerHTML = [1, 2, 3].map(n => `<button data-kv="${n}">1字 ${n}もん</button>`).join('');
        d.addEventListener('click', e => { const b = e.target.closest('[data-kv]'); if(!b) return; KVS().per = +b.dataset.kv; persist(); renderTsel(); });
        head.appendChild(d);
      }
      $$('#kvPer35 button').forEach(b => b.classList.toggle('on', +b.dataset.kv === KVS().per));
      const n = tsel.size, b = $('#btnTestStart');
      if(n && b) b.textContent = `この ${n}字（${testCount()}もん）で テストを はじめる！`;
    }catch(e){}
    return o;
  };
}catch(e){ console.warn('kv35 test', e); }

/* ---------- ② べんきょう ガレージ ---------- */
const SB = () => { const s = save.sb35 || (save.sb35 = {c:0, lastD:Date.now(), got:[]}); s.got = s.got || []; return s; };
SB(); try{ persist(); }catch(e){}
const NOCAR = new Set(['bicycle', 'kart', 'carriage']);
const CARS = () => TOWN_ITEMS.filter(i => i.type === 'veh' && i.art && !i.ship && !i.air && !i.ev && (i.price || 0) > 0 && !(typeof SHOP_ONLY !== 'undefined' && SHOP_ONLY[i.id]) && !/^(sci_|rc_|race)/.test(i.id) && !NOCAR.has(i.id))
  .sort((a, b) => (a.lv || 1) - (b.lv || 1) || (a.price || 0) - (b.price || 0));
const need = i => 10 + i * 15 + Math.floor(i * i * 1.5);          // i台目（0から）に ひつような せいかい数
const BOOST_PER = 3, BOOST_MAX = 60;                                // 1台ごとに まちの うりあげ +3%（さいだい +60%）
const boost = () => Math.min(BOOST_MAX, SB().got.length * BOOST_PER);
function nextCar(){ const L = CARS(), s = SB(); return L.find(c => !s.got.includes(c.id)); }
/* 勉強の きろく（save.history）から せいかい数を かぞえる（まちの クイズは のぞく） */
function syncStudy(){
  const s = SB(); let add = 0, mx = s.lastD;
  (save.history || []).forEach(h => { if(!h || !(h.d > s.lastD) || h.mode === 'fac' || h.kind === 'fac') return; add += h.c || 0; if(h.d > mx) mx = h.d; });
  if(mx !== s.lastD){ s.lastD = mx; s.c += add; persist(); }
  return add;
}
let busy = false;
async function award(){
  if(busy) return; busy = true;
  try{
    const s = SB();
    while(true){
      const car = nextCar(); if(!car || s.c < need(s.got.length)) break;
      if($('#dlg')?.classList.contains('show') || $('#loader')){ setTimeout(award, 1500); break; }
      s.got.push(car.id);
      const t = save.town; let where = 'まちを はしりだしたよ！';
      if(t){ try{ if((t.veh || (t.veh = [])).length < townCalc().vehCap) t.veh.push(car.id); else { garage().push(car.id); where = 'しゃこに 入ったよ（まちの 台数が いっぱい）'; } }catch(e){} try{ discover(car.id); }catch(e){} }
      const pt = 50 + 10 * s.got.length; try{ givePts(pt, 'べんきょう ガレージ'); }catch(e){}
      persist(); try{ sound('fan'); confetti(2200); }catch(e){}
      const nx = nextCar();
      await dialog(`<div class="dlgArt big pop">${picHTML(car)}</div><h2 class="dlgT">🚗 べんきょう ごほうび！</h2>
        <p class="dlgP">いっぱい べんきょう したから<br>「<b>${esc(car.name)}</b>」を ゲット！<br><small>${where}</small></p>
        <div class="skillBox"><div>🪙 ボーナス <b>+${pt}pt</b></div><div>🏪 まちの うりあげ <b>+${boost()}%</b>（くるま 1だいごとに +${BOOST_PER}%）</div>
        ${nx ? `<div>つぎの くるままで あと <b>${need(s.got.length) - s.c}もん</b> せいかい</div>` : '<div>ぜんぶ あつめたよ！ すごい！</div>'}</div>`,
        [{label:'やったー！', cls:'gold', v:1}], 'gold');
    }
  }finally{ busy = false; try{ renderCard(); }catch(e){} }
}
function check(){ const a = syncStudy(); if(a > 0){ const s = SB(), nx = nextCar(); if(nx && s.c < need(s.got.length)) setTimeout(() => toast(`🚗 つぎの くるままで あと ${need(s.got.length) - s.c}もん！`), 900); } award(); }
/* 教科えらびの 画面に ガレージの カード */
function renderCard(){
  const wrap = $('#scr-subject .subjWrap'); if(!wrap) return;
  let el = $('#sbCard35');
  if(!el){ el = document.createElement('button'); el.id = 'sbCard35'; el.className = 'sbCard35'; el.addEventListener('click', openGarage);
    const g = wrap.querySelector('.subjGrid'); wrap.insertBefore(el, g); }
  const s = SB(), L = CARS(), nx = nextCar(), i = s.got.length, lo = i ? need(i - 1) : 0, hi = need(i);
  const p = nx ? Math.max(0, Math.min(100, Math.round((s.c - lo) / (hi - lo) * 100))) : 100;
  el.innerHTML = `<span class="sbPic35">${nx ? `<span class="sbSil35">${picHTML(nx)}</span>` : '🏆'}</span>
    <span class="sbTx35"><b>🚗 べんきょう ガレージ <small>${i} / ${L.length}だい</small></b>
    <small>${nx ? `せいかい あと <b>${Math.max(0, hi - s.c)}もん</b>で つぎの くるま！` : 'ぜんぶ あつめたよ！'}　まちの うりあげ +${boost()}%</small>
    <i class="sbBar35"><i style="width:${p}%"></i></i></span>`;
}
async function openGarage(){
  const s = SB(), L = CARS();
  const grid = L.map((c, i) => { const got = s.got.includes(c.id);
    return `<div class="sbIt35 ${got ? 'got' : ''}"><span>${picHTML(c)}</span><b>${got ? esc(c.name) : '？？？'}</b><small>${got ? 'ゲット！' : `${need(i)}もん`}</small></div>`; }).join('');
  await dialog(`<h2 class="dlgT">🚗 べんきょう ガレージ</h2>
    <p class="dlgP">べんきょうで せいかいすると くるまが もらえるよ！<br><small>いままでの せいかい：<b>${s.c}もん</b>　まちの うりあげ：<b>+${boost()}%</b></small></p>
    <div class="sbGrid35">${grid}</div>`, [{label:'とじる', cls:'white', v:1}], 'wide');
}
try{
  const _tc35 = townCalc;
  townCalc = function(){ const c = _tc35.apply(this, arguments); try{ const b = boost(); if(b && c.harvest) c.harvest = Math.round(c.harvest * (1 + b / 100)); c.sb35 = b; }catch(e){} return c; };
  const _sh35 = show;
  show = function(name){ const o = _sh35.apply(this, arguments); setTimeout(() => { try{ check(); if(name === 'subject') renderCard(); }catch(e){} }, 300); return o; };
}catch(e){ console.warn('sb35', e); }
const st = document.createElement('style');
st.textContent = `.sbCard35{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 12px;text-align:left;border:3px solid #F2B91E;border-radius:20px;padding:8px 14px;background:linear-gradient(90deg,#FFF6D6,#fff);box-shadow:var(--shadow)}
.sbPic35{flex:none;width:86px;height:64px;display:flex;align-items:center;justify-content:center;font-size:40px}
.sbPic35 img{max-width:86px;max-height:64px;object-fit:contain}.sbSil35 img{filter:brightness(0) opacity(.35)}
.sbTx35{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.sbTx35 b{font-size:17px}.sbTx35 b small{font-size:12px;color:var(--sub)}
.sbTx35>small{font-size:12px;font-weight:800;color:var(--sub)}.sbTx35>small b{color:#C66F0A}
.sbBar35{display:block;height:10px;border-radius:99px;background:#F1E9DC;overflow:hidden}.sbBar35 i{display:block;height:100%;background:linear-gradient(90deg,#FFD36B,#F28F1C)}
.sbGrid35{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:52vh;overflow:auto;padding:2px}
.sbIt35{display:flex;flex-direction:column;align-items:center;gap:1px;background:#F3ECE1;border-radius:14px;padding:6px 4px}
.sbIt35 span{height:52px;display:flex;align-items:center}.sbIt35 img{max-height:52px;max-width:84px;object-fit:contain;filter:brightness(0) opacity(.25)}
.sbIt35.got{background:linear-gradient(180deg,#FFF6D6,#fff);border:2px solid #F2B91E}.sbIt35.got img{filter:none}
.sbIt35 b{font-size:11px;text-align:center;line-height:1.25}.sbIt35 small{font-size:10px;color:var(--sub);font-weight:800}
#kvPer35 button{font-size:14px;padding:6px 12px}`;
document.head.appendChild(st);
window.__sb35 = {SB, CARS, need, check, openGarage, boost};
})();

/* =====================================================================
   まなびタウン v36.0
   ① こくご：ローマ字（ヘボン式）… れんしゅう 10もん／テスト 20もん（90点いじょうで トミカ こうにゅうけん）
   ② えいご：インタビュー … 1日1回 クリアで チケット。冬休み（12/24〜1/6）に チケットを あつめて
      「ほんばん インタビュー」に すぐ こたえられたら トミカ／プラレール こうにゅうけん
   ③ ごほうび券（こうにゅうけん）… 教科えらびの 画面から 見られる。おうちの人が「つかった」に する
   ※ 画像は assets/images/v36/ 。セーブは save.rm36 / save.iv36 / save.rw36 に 追加するだけ
   ===================================================================== */
(function(){
'use strict';
const VI = './assets/images/v36/';
['iv_ticket','rw_coupon','rm_icon','iv_mic','iv_bag','iv_umbrella','iv_hat','iv_trumpet','iv_ball','iv_desk','iv_box','iv_bed','iv_winter','iv_box_c']
  .forEach(k => { if(!DEFAULT_ART[k]) DEFAULT_ART[k] = VI + k + '.webp'; });
const img = (k, cls = '') => { const s = artSrc(k); return s ? `<img class="${cls}" src="${esc(s)}" alt="" draggable="false">` : ''; };
const shuf = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const snd = t => { try{ sound(t); }catch(e){} };
const save36 = () => { try{ persist(); }catch(e){} };

/* ====================== ごほうび券（こうにゅうけん） ====================== */
const RW = () => { const r = save.rw36 || (save.rw36 = {list:[]}); r.list = r.list || []; return r; };
const RW_N = {tomica:'トミカ こうにゅうけん', tp:'トミカ／プラレール こうにゅうけん'};
function giveCoupon(k, why){
  const r = RW(); r.list.push({id:Date.now().toString(36), k, why, d:dkey(), used:0}); save36(); try{ renderRwCard(); }catch(e){}
}
async function couponDialog(k, why){
  snd('fan'); try{ confetti(3000); }catch(e){}
  await dialog(`<div class="dlgArt big pop">${img('rw_coupon')}</div><h2 class="dlgT">🎁 ${RW_N[k]} ゲット！</h2>
    <p class="dlgP">${esc(why)}<br><b>おうちの人に 見せて かってもらおう！</b><br><small>「ごほうび券」は 教科えらびの 画面で 見られるよ</small></p>`,
    [{label:'やったー！', cls:'gold', v:1}], 'gold');
}
function renderRwCard(){
  const wrap = $('#scr-subject .subjWrap'); if(!wrap) return;
  let el = $('#rwCard36');
  if(!el){ el = document.createElement('button'); el.type = 'button'; el.id = 'rwCard36'; el.className = 'rwCard36'; el.addEventListener('click', openRw);
    wrap.insertBefore(el, wrap.querySelector('.subjGrid')); }
  const L = RW().list, n = L.filter(x => !x.used).length;
  el.innerHTML = `${img('rw_coupon', 'rwPic36')}<span><b>ごほうび券 <small>${n ? `つかえる券 ${n}まい` : 'まだ ないよ'}</small></b>
    <small>ローマ字テスト 90点／冬休みの えいご インタビューで もらえる</small></span>`;
  el.classList.toggle('has', n > 0);
}
async function openRw(){
  snd('tap');
  const L = RW().list.slice().reverse();
  const rows = L.length ? L.map(x => `<div class="rwIt36 ${x.used ? 'used' : ''}">${img('rw_coupon')}<span><b>${RW_N[x.k] || x.k}</b><small>${esc(x.why)}（${x.d}）</small>
      <small>${x.used ? `✅ つかった（${x.used}）` : '🟢 まだ つかっていない'}</small></span>${x.used ? '' : `<button type="button" class="btn" data-rw="${x.id}">おうちの人：つかった</button>`}</div>`).join('')
    : '<p class="dlgP">まだ 券は ないよ。<br>ローマ字テストで 90点いじょう、<br>冬休みの えいご インタビューに ちょうせん しよう！</p>';
  const p = dialog(`<h2 class="dlgT">🎁 ごほうび券</h2><div class="rwList36">${rows}</div>`, [{label:'とじる', cls:'white', v:0}], 'wide');
  $('#dlgBody').onclick = async e => {
    const b = e.target.closest('[data-rw]'); if(!b) return;
    const it = RW().list.find(x => x.id === b.dataset.rw); if(!it) return;
    if(!confirm(`「${RW_N[it.k]}」を つかった ことに しますか？（おうちの人が おしてね）`)) return;
    it.used = dkey(); save36(); b.closest('.rwIt36').classList.add('used'); b.remove(); renderRwCard();
  };
  await p; $('#dlgBody').onclick = null;
}

/* ====================== 画面（オーバーレイ #v36） ====================== */
let V = null;
function root(){
  let el = document.getElementById('v36');
  if(!el){ el = document.createElement('div'); el.id = 'v36'; document.body.appendChild(el);
    el.addEventListener('click', onClick); el.addEventListener('keydown', onKey); }
  return el;
}
function openV(o){ V = o; const el = root(); el.classList.add('show'); document.body.classList.add('v36Open'); render(); }
function closeV(){ stopTimer(); try{ speechSynthesis.cancel(); }catch(e){} V = null; const el = root(); el.classList.remove('show'); el.innerHTML = ''; document.body.classList.remove('v36Open');
  try{ renderIvCard(); renderRmBtn(); renderRwCard(); }catch(e){} }
const bar = (t, back) => `<div class="v36Bar"><button type="button" class="v36Btn" data-v="${back ? back : 'close'}">${back ? '‹ もどる' : '✕ とじる'}</button><b>${t}</b><span></span></div>`;
function render(){ const el = root(); if(!V) return; el.innerHTML = `<div class="v36Card">${V.app === 'rm' ? rmView() : ivView()}</div>`;
  const inp = el.querySelector('#rmIn36'); if(inp) setTimeout(() => { try{ inp.focus(); }catch(e){} }, 50); }
function onKey(e){ if(e.key === 'Enter' && e.target.id === 'rmIn36'){ e.preventDefault(); rmAnswer(); } }

/* ====================== ① ローマ字（ヘボン式） ====================== */
/* 表示|よみ|こたえ（, で べつの こたえ）|とくべつ(1) */
const RM_RAW = `くるま|くるま|kuruma|0
さくら|さくら|sakura|0
ねこ|ねこ|neko|0
いぬ|いぬ|inu|0
たまご|たまご|tamago|0
みかん|みかん|mikan|0
うみ|うみ|umi|0
やま|やま|yama|0
かばん|かばん|kaban|0
めがね|めがね|megane|0
さかな|さかな|sakana|0
たぬき|たぬき|tanuki|0
はなび|はなび|hanabi|0
かえる|かえる|kaeru|0
ゆきだるま|ゆきだるま|yukidaruma|0
ぶどう|ぶどう|budō|1
ちず|ちず|chizu|1
くち|くち|kuchi|1
いちご|いちご|ichigo|1
ともだち|ともだち|tomodachi|1
つくえ|つくえ|tsukue|1
なつ|なつ|natsu|1
くつ|くつ|kutsu|1
つき|つき|tsuki|1
しか|しか|shika|1
すし|すし|sushi|1
あし|あし|ashi|1
ふね|ふね|fune|1
ふく|ふく|fuku|1
さいふ|さいふ|saifu|1
にじ|にじ|niji|1
もみじ|もみじ|momiji|1
じかん|じかん|jikan|1
つづく|つづく|tsuzuku|1
写真|しゃしん|shashin|1
会社|かいしゃ|kaisha|1
宿題|しゅくだい|shukudai|1
辞書|じしょ|jisho|1
おもちゃ|おもちゃ|omocha|1
ちょきん|ちょきん|chokin|1
きんちゃく|きんちゃく|kinchaku|1
じゃんけん|じゃんけん|janken|1
じゅんばん|じゅんばん|junban|1
きゃべつ|きゃべつ|kyabetsu|1
百|ひゃく|hyaku|1
こんにゃく|こんにゃく|konnyaku|1
きって|きって|kitte|1
ざっし|ざっし|zasshi|1
いっぱい|いっぱい|ippai|1
ねっこ|ねっこ|nekko|1
まっちゃ|まっちゃ|matcha|1
教室|きょうしつ|kyōshitsu|1
学校|がっこう|gakkō|1
東京|とうきょう|tōkyō|1
おかあさん|おかあさん|okāsan|1
おとうさん|おとうさん|otōsan|1
おにいさん|おにいさん|onīsan|1
くうき|くうき|kūki|1
牛にゅう|ぎゅうにゅう|gyūnyū|1
きゅうり|きゅうり|kyūri|1
りょこう|りょこう|ryokō|1
ゆうびん|ゆうびん|yūbin|1
じょうず|じょうず|jōzu|1
ひこうき|ひこうき|hikōki|1
でんしゃ|でんしゃ|densha|1
ちゅうしゃ|ちゅうしゃ|chūsha|1`;
const RM = RM_RAW.trim().split('\n').map((l, i) => { const [w, r, a, sp] = l.split('|'); return {i, w, r, ans:a.split(','), sp:sp === '1'}; });
const RMS = () => { const s = save.rm36 || (save.rm36 = {best:0, tries:0, got:0, miss:{}}); s.miss = s.miss || {}; return s; };
const macronless = s => s.replace(/ā/g, 'a').replace(/ī/g, 'i').replace(/ū/g, 'u').replace(/ē/g, 'e').replace(/ō/g, 'o');
const normRm = s => String(s || '').normalize('NFC').toLowerCase().replace(/[\s\-ー'’]/g, '')
  .replace(/[ａ-ｚ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
const ruby = q => q.w === q.r ? `<span class="rmW">${esc(q.w)}</span>` : `<ruby class="rmW">${esc(q.w)}<rt>${esc(q.r)}</rt></ruby>`;
function rmMake(n){
  const sp = shuf(RM.filter(q => q.sp)), nm = shuf(RM.filter(q => !q.sp)), miss = RMS().miss;
  sp.sort((a, b) => (miss[b.i] || 0) - (miss[a.i] || 0) + (Math.random() - 0.5) * 2);
  const nSp = Math.round(n * 0.7);   // とくべつな ローマ字を 7わり
  return shuf(sp.slice(0, nSp).concat(nm.slice(0, n - nSp)));
}
function openRm(){ snd('tap'); openV({app:'rm', view:'top'}); }
function rmStart(mode){ const n = mode === 'test' ? 20 : 10; V = {app:'rm', view:'q', mode, list:rmMake(n), i:0, ok:0, res:[], fb:null}; snd('tap'); render(); }
function rmView(){
  const s = RMS();
  if(V.view === 'top') return bar('🔤 ローマ字（ヘボン式）') + `<div class="v36Body">
    <div class="rmHero">${img('rm_icon', 'rmIco')}<div><b>ローマ字で 書いてみよう！</b>
    <small>ち→<b>chi</b>　つ→<b>tsu</b>　し→<b>shi</b>　ふ→<b>fu</b>　じ→<b>ji</b>　しょ→<b>sho</b><br>
    のばす 音は バー：きょうしつ→<b>kyōshitsu</b>　小さい っ→ つぎの 字を 2こ（kitte）</small></div></div>
    <div class="v36Grid2"><button type="button" class="v36Big blue" data-v="rm:prac"><b>れんしゅう</b><small>10もん・まちがえたら こたえが 出る</small></button>
    <button type="button" class="v36Big gold" data-v="rm:test"><b>ローマ字テスト（20もん）</b><small>90点いじょうで 🎁 トミカ こうにゅうけん${s.got ? '（もう もらったよ）' : ''}</small></button></div>
    <p class="v36Note">さいこう：<b>${s.best}点</b>　ちょうせん：${s.tries}回</p></div>`;
  if(V.view === 'q'){
    const q = V.list[V.i], fb = V.fb;
    return bar(V.mode === 'test' ? '📝 ローマ字テスト' : '🔤 ローマ字れんしゅう', 'rm:top') + `<div class="v36Body">
      <div class="v36Prog"><span>${V.i + 1} / ${V.list.length}もん</span><i><i style="width:${V.i / V.list.length * 100}%"></i></i></div>
      <div class="rmQ">${ruby(q)}<small>ローマ字で 書こう</small></div>
      <input id="rmIn36" class="rmIn" type="text" inputmode="latin" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" value="${esc(V.typed || '')}" ${fb ? 'disabled' : ''}>
      <div class="rmKeys">${['ā','ī','ū','ē','ō'].map(c => `<button type="button" class="rmK" data-v="rk:${c}" ${fb ? 'disabled' : ''}>${c}</button>`).join('')}<button type="button" class="rmK bs" data-v="rk:bs" ${fb ? 'disabled' : ''}>⌫</button></div>
      ${fb ? `<div class="rmFb ${fb.ok ? 'ok' : 'ng'}">${fb.ok ? '⭕ せいかい！' : `❌ こたえ：<b>${esc(q.ans[0])}</b>`}${fb.near ? '<br><small>おしい！ のばす 音には バー（ō など）を つけよう</small>' : ''}</div>
        <button type="button" class="v36Go" data-v="rm:next">${V.i + 1 < V.list.length ? 'つぎへ ▶' : 'けっかを 見る'}</button>`
      : `<button type="button" class="v36Go" data-v="rm:ans">こたえる</button>`}</div>`;
  }
  const sc = V.mode === 'test' ? V.ok * 5 : Math.round(V.ok / V.list.length * 100);
  const ng = V.res.filter(r => !r.ok);
  return bar('🔤 けっか', 'rm:top') + `<div class="v36Body"><div class="rmScore ${sc >= 90 ? 'hi' : ''}"><b>${sc}</b>点<small>${V.ok} / ${V.list.length}もん せいかい</small></div>
    ${ng.length ? `<div class="rmNg"><b>まちがえた もんだい</b>${ng.map(r => `<div>${ruby(r.q)} → <b>${esc(r.q.ans[0])}</b> <small>（きみ：${esc(r.a || '—')}）</small></div>`).join('')}</div>` : '<p class="v36Note">ぜんぶ せいかい！ すごい！</p>'}
    <div class="v36Grid2"><button type="button" class="v36Big blue" data-v="rm:prac">れんしゅう</button><button type="button" class="v36Big gold" data-v="rm:test">もう一度 テスト</button></div></div>`;
}
function rmAnswer(){
  if(!V || V.view !== 'q' || V.fb) return;
  const inp = $('#rmIn36'); const a = normRm(inp ? inp.value : ''); if(!a){ toast('ローマ字を 入れてね'); return; }
  const q = V.list[V.i], ok = q.ans.some(x => normRm(x) === a);
  const near = !ok && q.ans.some(x => macronless(normRm(x)) === macronless(a));
  V.typed = inp.value; V.fb = {ok, near}; if(ok) V.ok++; V.res.push({q, a:inp.value, ok});
  const m = RMS().miss; if(!ok) m[q.i] = (m[q.i] || 0) + 1; else if(m[q.i]) m[q.i]--;
  snd(ok ? 'ok' : 'ng'); render();
}
async function rmFinish(){
  const s = RMS(); V.view = 'end';
  if(V.mode === 'test'){
    const sc = V.ok * 5; s.tries++; s.best = Math.max(s.best, sc);
    try{ save.history = save.history || []; save.history.push({d:Date.now(), mode:'rm36', kind:'romaji', c:V.ok, n:V.list.length}); }catch(e){}
    save36(); render();
    if(sc >= 90 && !s.got){ s.got = 1; giveCoupon('tomica', `ローマ字テスト ${sc}点`); await couponDialog('tomica', `ローマ字テストで ${sc}点！`); }
    else if(sc >= 90){ snd('fan'); try{ confetti(1500); }catch(e){} }
  } else { save36(); render(); }
}

/* ====================== ② えいご インタビュー ====================== */
const IVS = () => { const s = save.iv36 || (save.iv36 = {prof:null, tk:[], got:{}, best:0}); s.tk = s.tk || []; s.got = s.got || {}; return s; };
const WIN_NEED = 10, DAY_PASS = 8, FINAL_PASS = 9, FINAL_SEC = 8;
/* 冬休み（12/24〜1/6）… 12月なら その年、1月なら 前の年 を キーにする */
function winKey(d = new Date()){ const m = d.getMonth() + 1, dd = d.getDate(); if(m === 12 && dd >= 24) return d.getFullYear(); if(m === 1 && dd <= 6) return d.getFullYear() - 1; return 0; }
const winOfKey = k => { const [y, m, d] = k.split('-').map(Number); return winKey(new Date(y, m - 1, d)); };
function winInfo(){
  const now = new Date(), k = winKey(now), s = IVS();
  const y = k || now.getFullYear();
  const n = s.tk.filter(t => winOfKey(t) === (k || y)).length;
  return {on:!!k, y:k || y, n, done:!!s.got[k || y]};
}
const FOODS = [['curry and rice','カレーライス'],['sushi','おすし'],['ramen','ラーメン'],['pizza','ピザ'],['hamburgers','ハンバーグ'],['spaghetti','スパゲッティ'],['fried chicken','からあげ'],['ice cream','アイスクリーム'],['strawberries','いちご'],['apples','りんご'],['cake','ケーキ'],['rice balls','おにぎり']];
const SUBJ = [['math','さんすう'],['English','えいご'],['Japanese','こくご'],['science','りか'],['social studies','しゃかい'],['P.E.','たいいく'],['music','おんがく'],['arts and crafts','ずこう']];
const OWN = [{n:'Ken', sp:'dog'},{n:'Emi', sp:'rabbit'},{n:'Tom', sp:'cat'},{n:'Lucy', sp:'bear'},{n:'Mike', sp:'fox'},{n:'Saki', sp:'penguin'}];
const ITEMS = [{k:'bag', a:'iv_bag', ja:'かばん'},{k:'umbrella', a:'iv_umbrella', ja:'かさ'},{k:'hat', a:'iv_hat', ja:'ぼうし'},{k:'ball', a:'iv_ball', ja:'ボール'},{k:'trumpet', a:'iv_trumpet', ja:'トランペット'}];
const PLACES = {desk:{a:'iv_desk', ja:'つくえ', pr:['on','under']}, box:{a:'iv_box', ja:'はこ', pr:['on','in']}, bed:{a:'iv_bed', ja:'ベッド', pr:['on']}};
const PR_JA = {on:'の上', in:'の中', under:'の下'};
const CROPS = [['veg_tomato','tomatoes','トマト','summer'],['veg_corn','corn','とうもろこし','summer'],['veg_watermelon','watermelons','すいか','summer'],['veg_eggplant','eggplants','なす','summer'],
  ['veg_pumpkin','pumpkins','かぼちゃ','fall'],['veg_grapes','grapes','ぶどう','fall'],['veg_apple','apples','りんご','fall'],['veg_daikon','daikon radishes','だいこん','winter'],['veg_strawberry','strawberries','いちご','spring']];
const SEA_JA = {spring:'はる', summer:'なつ', fall:'あき', winter:'ふゆ'};
const YN_DO = [['Yes, I do.', 'No, I don\'t.'], ['Yes, I can.', 'No, I can\'t.', 'Yes, I am.', 'No, I\'m not.']];
const YN_CAN = [['Yes, I can.', 'No, I can\'t.'], ['Yes, I do.', 'No, I don\'t.', 'Yes, I am.']];
const YN_BE = [['Yes, I am.', 'No, I\'m not.'], ['Yes, I do.', 'No, I can\'t.', 'Yes, I can.']];
const LIFE = [
  ['Do you watch the news?', 'ニュースを 見ますか？', YN_DO], ['Do you like soccer?', 'サッカーは すきですか？', YN_DO], ['Do you have a pet?', 'ペットを かっていますか？', YN_DO],
  ['Do you get up early?', '朝 はやく おきますか？', YN_DO], ['Do you help your family?', 'いえの 手つだいを しますか？', YN_DO],
  ['Can you swim?', 'およげますか？', YN_CAN], ['Can you cook?', 'りょうりが できますか？', YN_CAN], ['Can you ride a unicycle?', '一りん車に のれますか？', YN_CAN], ['Can you play the piano?', 'ピアノが ひけますか？', YN_CAN],
  ['Are you hungry?', 'おなかが すいていますか？', YN_BE], ['Are you sleepy?', 'ねむいですか？', YN_BE],
  ['What do you do after dinner?', '夕食の あと 何を しますか？', [['I take a bath.', 'I watch TV.', 'I do my homework.', 'I read books.'], ['Yes, I do.', 'I\'m fine.', 'It\'s seven.']]],
  ['What do you do on Sundays?', '日曜日は 何を しますか？', [['I play soccer.', 'I go shopping.', 'I play video games.', 'I go to the park.'], ['Yes, I can.', 'It\'s Sunday.', 'I\'m ten.']]],
  ['What time do you get up?', '何時に おきますか？', [['I get up at six thirty.', 'I get up at seven.'], ['It\'s Monday.', 'Yes, I do.', 'I\'m fine.']]],
  ['How are you?', 'ちょうしは どう？', [['I\'m fine, thank you.', 'I\'m good.', 'I\'m sleepy.'], ['I\'m nine years old.', 'Yes, I am.', 'It\'s sunny.']]],
  ['What sport do you like?', 'どんな スポーツが すき？', [['I like soccer.', 'I like swimming.', 'I like baseball.'], ['Yes, I like.', 'I\'m soccer.', 'I can soccer.']]],
  ['What color do you like?', '何色が すき？', [['I like blue.', 'I like red.', 'I like green.'], ['It\'s a pen.', 'Yes, I do.']]],
  ['When is your birthday?', 'たんじょう日は いつ？', [['My birthday is May 5th.', 'It\'s in July.'], ['I\'m nine years old.', 'Yes, it is.', 'It\'s my bag.']]]
];
const ch = (t, ok) => ({t, ok});
function mixChoices(oks, ngs, nOk = 1, total = 4){ return shuf(shuf(oks).slice(0, nOk).map(t => ch(t, 1)).concat(shuf(ngs).slice(0, total - nOk).map(t => ch(t, 0)))); }
function selfQ(kind){
  const p = IVS().prof, N = p.name, A = p.age, F = FOODS[p.food][0], S = SUBJ[p.subj][0];
  const oF = pick(FOODS.filter((x, i) => i !== p.food))[0], oS = pick(SUBJ.filter((x, i) => i !== p.subj))[0];
  const st = {
    name:{label:'なまえ', q:'What\'s your name?', ja:'お名前は？', c:[ch(`My name is ${N}.`, 1), ch(`I'm ${A} years old.`, 0), ch(`I like ${N}.`, 0)]},
    age:{label:'ねんれい', q:'How old are you?', ja:'何さいですか？', c:[ch(`I'm ${A} years old.`, 1), ch(`I'm ${A + 2} years old.`, 0), ch(`I have ${A} years.`, 0)]},
    food:{label:'すきな たべもの', q:'What food do you like?', ja:'どんな たべものが すき？', c:[ch(`I like ${F}.`, 1), ch(`I like ${oF}.`, 0), ch(`I'm ${F}.`, 0)]},
    subj:{label:'すきな 科目', q:'What subject do you like?', ja:'どの 科目が すき？', c:[ch(`I like ${S}.`, 1), ch(`I like ${oS}.`, 0), ch(`I'm ${S}.`, 0)]}
  };
  if(kind === 'intro') return {q:'Please introduce yourself.', ja:'じこしょうかいを してください。', pic:img('iv_mic', 'ivMic'),
    steps:['name', 'age', 'food', 'subj'].map(k => ({label:`${['①','②','③','④'][['name','age','food','subj'].indexOf(k)]} ${st[k].label}`, c:shuf(st[k].c)}))};
  const x = st[kind]; return {q:x.q, ja:x.ja, pic:img('iv_mic', 'ivMic'), steps:[{c:shuf(x.c)}]};
}
function whoseQ(){
  const ow = shuf(OWN).slice(0, 3), it = shuf(ITEMS).slice(0, 3), t = Math.floor(Math.random() * 3), I = it[t];
  const cards = ow.map((o, i) => `<div class="ivOwn"><span class="ivRes">${img(SP(o.sp).art)}</span>${img(it[i].a, 'ivOwnIt')}<b>${o.n}</b></div>`).join('');
  const pic = `<div class="ivWhose"><div class="ivOwns">${cards}</div><div class="ivThis">${img(I.a)}<b>this</b></div></div>`;
  const c = ow.map((o, i) => ch(`It's ${o.n}'s.`, i === t ? 1 : 0)); c.push(ch(`It's ${ow[t].n}.`, 0));
  return {q:`Whose ${I.k} is this?`, ja:`これは だれの ${I.ja}？`, pic, steps:[{c:shuf(c)}]};
}
function whereQ(){
  const pk = pick(Object.keys(PLACES)), P = PLACES[pk], pr = pick(P.pr);
  const itm = pick(ITEMS.concat([{k:'cat', a:SP('cat').art, ja:'ネコ'}]).filter(x => !(pr === 'under' && pk === 'bed' && x.k === 'umbrella')));
  const pa = pk === 'box' && pr === 'on' ? 'iv_box_c' : P.a;   // うえに のせる ときは ふたの しまった はこ
  const front = pr === 'in' ? `<img class="ivFront" src="${esc(artSrc(P.a))}" alt="">` : '';
  const pic = `<div class="ivScene p-${pk} r-${pr}">${img(pa, 'ivPlace')}<span class="ivItem i-${itm.k}">${img(itm.a)}</span>${front}</div>`;
  const all = []; Object.keys(PLACES).forEach(k => PLACES[k].pr.forEach(p => all.push([p, k])));
  const ng = shuf(all.filter(([p, k]) => !(p === pr && k === pk))).slice(0, 2).map(([p, k]) => ch(`It's ${p} the ${k}.`, 0));
  if(!ng.some(x => x.t.includes(pk))) ng[1] = ch(`It's ${P.pr.find(p => p !== pr)} the ${pk}.`, 0);
  return {q:`Where is the ${itm.k}?`, ja:`${itm.ja}は どこ？`, pic, steps:[{c:shuf([ch(`It's ${pr} the ${pk}.`, 1)].concat(ng))}], tip:`${P.ja}${PR_JA[pr]}`};
}
function seasonQ(){
  const [a, en, ja, s] = pick(CROPS);
  const pic = `<div class="ivCrop">${img(a)}</div>`;
  return {q:`When is the harvest season for ${en}?`, ja:`${ja}の しゅうかくの きせつは いつ？`, pic,
    steps:[{c:shuf(['spring', 'summer', 'fall', 'winter'].map(x => ch(x === 'fall' ? 'Fall. (Autumn.)' : x[0].toUpperCase() + x.slice(1) + '.', x === s ? 1 : 0)))}], tip:SEA_JA[s]};
}
function lifeQ(){
  const [q, ja, [oks, ngs]] = pick(LIFE), nOk = oks.length >= 2 ? 2 : 1;
  return {q, ja, pic:img('iv_mic', 'ivMic'), steps:[{c:mixChoices(oks, ngs, nOk, 4)}], life:1};
}
function ivMake(n){
  const ks = shuf(['name', 'age', 'food', 'subj']);
  const base = ['intro', ks[0], 'whose', 'whose', 'where', 'where', 'season', 'season', 'life', 'life'];
  while(base.length < n) base.push(pick(['whose', 'where', 'season', 'life', ks[1]]));
  const L = shuf(base.slice(0, n)).map(k => k === 'whose' ? whoseQ() : k === 'where' ? whereQ() : k === 'season' ? seasonQ() : k === 'life' ? lifeQ() : selfQ(k));
  const seen = new Set(); return L.filter(q => { if(seen.has(q.q) && !q.pic.includes('ivWhose')) return false; seen.add(q.q); return true; }).concat([]).slice(0, n);
}
function openIv(){ snd('tap'); openV({app:'iv', view:IVS().prof ? 'top' : 'prof'}); }
let TM = null;
function stopTimer(){ if(TM){ clearInterval(TM); TM = null; } }
function ivStart(final){
  let L = ivMake(10); while(L.length < 10) L = L.concat(ivMake(10 - L.length));
  V = {app:'iv', view:'q', final:!!final, list:L, i:0, st:0, ok:0, fast:0, picks:[], stepOk:true, fb:null, t0:Date.now(), spk:0, spokeAll:true, rev:false};
  snd('tap'); render(); askNow();
}
function askNow(){
  const q = V.list[V.i]; setTimeout(() => { try{ sayEn(q.q); }catch(e){} }, 250);
  V.t0 = Date.now(); stopTimer();
  if(V.final){ TM = setInterval(() => { if(!V || V.view !== 'q' || V.fb){ stopTimer(); return; }
    const left = FINAL_SEC - (Date.now() - V.t0) / 1000, b = $('#ivTm36 i'); if(b) b.style.width = Math.max(0, left / FINAL_SEC * 100) + '%';
    if(left <= 0){ stopTimer(); ivPick(-1); } }, 100); }
}
function ivView(){
  const s = IVS(), w = winInfo();
  if(V.view === 'prof'){
    const p = s.prof || {name:'', age:9, food:0, subj:0};
    return bar('🎤 じぶんの こと（えいごで こたえる ため）', s.prof ? 'iv:top' : '') + `<div class="v36Body ivProf">
      <label>なまえ（ローマ字で）<input id="ivName36" class="rmIn" type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" value="${esc(p.name)}" placeholder="Hana"></label>
      <label>ねんれい<select id="ivAge36">${[5,6,7,8,9,10,11,12,13].map(a => `<option value="${a}" ${a === p.age ? 'selected' : ''}>${a}さい</option>`).join('')}</select></label>
      <label>すきな たべもの<select id="ivFood36">${FOODS.map((f, i) => `<option value="${i}" ${i === p.food ? 'selected' : ''}>${f[1]}（${f[0]}）</option>`).join('')}</select></label>
      <label>すきな 科目<select id="ivSubj36">${SUBJ.map((f, i) => `<option value="${i}" ${i === p.subj ? 'selected' : ''}>${f[1]}（${f[0]}）</option>`).join('')}</select></label>
      <button type="button" class="v36Go" data-v="iv:saveprof">これで OK！</button></div>`;
  }
  if(V.view === 'top'){
    const today = s.tk.includes(dkey()), p = s.prof;
    const canFinal = w.on && w.n >= WIN_NEED && !w.done;
    const dots = Array.from({length:WIN_NEED}, (_, i) => `<i class="${i < w.n ? 'on' : ''}">${i < w.n ? img('iv_ticket') : ''}</i>`).join('');
    return bar('🎤 えいご インタビュー') + `<div class="v36Body">
      <div class="ivHead">${img('iv_mic', 'ivHeadI')}<div><b>Hello, ${esc(p.name)}!</b><small>えいごの しつもんに こたえよう。まいにち 1回 クリア（10もん中 ${DAY_PASS}もん いじょう）で 🎫 チケット！</small></div></div>
      <button type="button" class="v36Big gold" data-v="iv:day"><b>きょうの インタビュー（10もん）</b><small>${today ? '✅ きょうの チケットは もらったよ（れんしゅうは なんどでも）' : '🎫 クリアで きょうの チケット'}</small></button>
      <div class="ivWin">${img('iv_winter', 'ivWinI')}<div><b>冬休み チャレンジ（12/24〜1/6）</b>
        <small>${w.on ? `冬休み中！ チケット ${w.n} / ${WIN_NEED}まい` : `冬休みに あつめた チケットが ${WIN_NEED}まいで ほんばんに ちょうせん（今は れんしゅう期間）`}</small>
        <div class="ivDots">${dots}</div>
        <small>ほんばん：10もんを 1もん ${FINAL_SEC}びょう いないに こたえて ${FINAL_PASS}もん いじょう せいかいで 🎁 トミカ／プラレール こうにゅうけん</small></div></div>
      <button type="button" class="v36Big ${canFinal ? 'red' : 'off'}" data-v="iv:final" ${canFinal ? '' : 'disabled'}><b>🔥 ほんばん インタビュー</b><small>${w.done ? 'この冬は もう クリアしたよ！' : canFinal ? 'すぐに こたえられるかな？' : `冬休みに チケットを ${WIN_NEED}まい あつめよう`}</small></button>
      <button type="button" class="ivPmTog ${pmOn() ? 'on' : ''}" data-v="iv:pm"><b>👪 おうちの人と いっしょ モード：${pmOn() ? 'ON' : 'OFF'}</b><small>${pmOn() ? 'まず 声に出して こたえる → おうちの人が きいて 👍。えらんだ あとも 声に出して れんしゅう' : 'えらぶ だけで こたえる（ひとりで れんしゅう）'}</small></button>
      <p class="v36Note">もらった チケット（ぜんぶ）：${s.tk.length}まい　<button type="button" class="v36Link" data-v="iv:prof">じぶんの ことを なおす</button></p></div>`;
  }
  if(V.view === 'q'){
    const q = V.list[V.i], step = q.steps[V.st], fb = V.fb;
    const stepsHTML = q.steps.length > 1 ? `<div class="ivSteps">${q.steps.map((x, k) => `<span class="${k < V.st ? 'done' : k === V.st ? 'now' : ''}">${x.label}</span>`).join('')}</div>` : '';
    return bar(V.final ? '🔥 ほんばん インタビュー' : '🎤 インタビュー', 'iv:top') + `<div class="v36Body ivQB">
      <div class="v36Prog"><span>${V.i + 1} / ${V.list.length}もん</span><i><i style="width:${V.i / V.list.length * 100}%"></i></i></div>
      ${V.final ? '<div class="ivTm" id="ivTm36"><i></i></div>' : ''}
      <div class="ivQ"><div class="ivPic">${q.pic}</div><div class="ivAsk"><b>${esc(q.q)}</b><button type="button" class="ivSay" data-v="iv:say">🔊</button><small>${esc(q.ja)}</small></div></div>
      ${stepsHTML}
      ${pmOn() && !fb && !V.rev ? `<div class="ivPm"><b>🗣️ まずは じぶんの ことばで こたえてみよう！</b><small>えらぶ前に 声に出して いってね。おうちの人が きいて、いえたら 👍 を おしてね</small>
        <div class="ivPmB"><button type="button" class="ivPmOk" data-v="iv:pok">👍 いえた！<small>（おうちの人）</small></button><button type="button" class="ivPmRev" data-v="iv:rev">🤔 えらんで こたえる</button></div></div>` : `
      <div class="ivCh">${step.c.map((c, k) => { const cls = fb ? (c.ok ? 'ok' : fb.k === k ? 'ng' : 'dim') : '';
        return `<button type="button" class="ivC ${cls}" data-v="iv:c:${k}" ${fb ? 'disabled' : ''}>${esc(c.t)}</button>`; }).join('')}</div>`}
      ${fb && pmOn() && !fb.spoken ? `<div class="ivPm"><b>🗣️ こえに 出して いってみよう</b><div class="ivModel">${esc(modelOf(step, fb))}<button type="button" class="ivSay" data-v="iv:model">🔊</button></div>
        <div class="ivPmB"><button type="button" class="ivPmOk" data-v="iv:sok">👍 いえた！<small>（おうちの人）</small></button></div></div>` : ''}
      ${fb && fb.spoken ? `<div class="ivSpoke">🗣️ 声に出して いえたね！${fb.k === -2 ? `<small>れい：${esc(step.c.filter(c => c.ok).map(c => c.t).join(' ／ '))}</small>` : ''}</div>` : ''}
      ${fb ? `<div class="rmFb ${fb.ok ? 'ok' : 'ng'}">${fb.to ? '⏰ じかん ぎれ！' : fb.k === -2 ? (fb.fast ? '⚡ はやい！ じぶんの ことばで こたえられた！' : '⭕ じぶんの ことばで こたえられた！') : fb.ok ? (fb.fast ? '⚡ はやい！ せいかい！' : '⭕ せいかい！') : '❌ ざんねん'}${q.tip && !fb.ok ? `<br><small>ヒント：${esc(q.tip)}</small>` : ''}${q.life && fb.ok ? '<br><small>じぶんの ことで こたえれば どれでも OK！</small>' : ''}</div>
        <button type="button" class="v36Go" data-v="iv:next">${V.st + 1 < q.steps.length && fb.ok ? 'つぎの ぶん ▶' : V.i + 1 < V.list.length ? 'つぎへ ▶' : 'けっかを 見る'}</button>` : ''}</div>`;
  }
  /* けっか */
  const pass = V.final ? V.ok >= FINAL_PASS : V.ok >= DAY_PASS;
  return bar('🎤 けっか', 'iv:top') + `<div class="v36Body"><div class="rmScore ${pass ? 'hi' : ''}"><b>${V.ok}</b> / ${V.list.length}もん<small>⚡ はやく こたえた：${V.fast}もん${pmOn() ? `　🗣️ 声に出して いえた：${V.spk}もん` : ''}</small></div>
    <p class="v36Note">${V.final ? (pass ? 'ほんばん クリア！ すごい！' : `あと すこし！ ${FINAL_PASS}もん いじょうで クリアだよ`) : (pass ? (V.newTk ? '🎫 きょうの チケット ゲット！' : 'クリア！（きょうの チケットは もう もらっているよ）') : `${DAY_PASS}もん いじょうで チケットだよ。もう一度 やってみよう！`)}</p>
    ${V.newTk ? `<div class="ivTk">${img('iv_ticket')}</div>` : ''}
    <div class="v36Grid2"><button type="button" class="v36Big blue" data-v="iv:top">もどる</button><button type="button" class="v36Big gold" data-v="${V.final ? 'iv:final' : 'iv:day'}">もう一度</button></div></div>`;
}
const pmOn = () => IVS().pm !== false;   // おうちの人と いっしょ モード（はじめは ON）
const modelOf = (step, fb) => { const c = fb.k >= 0 && step.c[fb.k] && step.c[fb.k].ok ? step.c[fb.k] : step.c.find(x => x.ok); return c ? c.t : ''; };
function ivSpokenOK(){
  if(!V || V.view !== 'q') return; const step = V.list[V.i].steps[V.st];
  if(!V.fb){ stopTimer(); const sec = (Date.now() - V.t0) / 1000; V.fb = {k:-2, ok:true, fast:sec <= 5}; }
  V.fb.spoken = true; snd('ok'); render(); try{ sayEn(modelOf(step, V.fb)); }catch(e){}
}
function ivPick(k){
  if(!V || V.view !== 'q' || V.fb) return; stopTimer();
  const q = V.list[V.i], step = q.steps[V.st], c = k >= 0 ? step.c[k] : null, ok = !!(c && c.ok), sec = (Date.now() - V.t0) / 1000;
  V.fb = {k, ok, to:k < 0, fast:ok && sec <= 5};
  if(!ok) V.stepOk = false;
  snd(ok ? 'ok' : 'ng'); render();
  try{ sayEn(ok ? c.t : (step.c.find(x => x.ok) || {}).t || ''); }catch(e){}
}
function ivNext(){
  const q = V.list[V.i];
  if(!(V.fb && V.fb.spoken)) V.spokeAll = false;
  if(V.fb && V.fb.ok && V.st + 1 < q.steps.length){ V.st++; V.fb = null; V.rev = false; render(); askStep(); return; }
  if(V.spokeAll !== false) V.spk = (V.spk || 0) + 1; V.spokeAll = true; V.rev = false;
  if(V.stepOk){ V.ok++; if(V.fb && V.fb.fast) V.fast++; }
  V.i++; V.st = 0; V.stepOk = true; V.fb = null;
  if(V.i >= V.list.length){ ivFinish(); return; }
  render(); askNow();
}
function askStep(){ V.t0 = Date.now(); if(V.final){ stopTimer(); askNow(); } }
async function ivFinish(){
  stopTimer(); V.view = 'end'; const s = IVS();
  try{ save.history = save.history || []; save.history.push({d:Date.now(), mode:'iv36', kind:'interview', c:V.ok, n:V.list.length}); }catch(e){}
  if(!V.final && V.ok >= DAY_PASS && !s.tk.includes(dkey())){ s.tk.push(dkey()); V.newTk = 1; }
  save36(); render();
  if(V.newTk){ snd('fan'); try{ confetti(1500); }catch(e){} const w = winInfo(); toast(w.on ? `🎫 チケット ゲット！ 冬休み ${w.n} / ${WIN_NEED}まい` : '🎫 チケット ゲット！'); }
  if(V.final && V.ok >= FINAL_PASS){ const w = winInfo(); if(w.on && !s.got[w.y]){ s.got[w.y] = dkey(); save36(); giveCoupon('tp', `${w.y}年 冬休みの えいご インタビュー`); render();
    await couponDialog('tp', '冬休みの えいご インタビュー ほんばん クリア！'); } }
}

/* ====================== クリック ====================== */
function onClick(e){
  const b = e.target.closest('[data-v]'); if(!b || !V) return;
  const v = b.dataset.v;
  if(v === 'close'){ closeV(); return; }
  if(v.startsWith('rk:')){ const inp = $('#rmIn36'); if(!inp) return; const c = v.slice(3);
    if(c === 'bs'){ const p = inp.selectionStart ?? inp.value.length; if(p > 0){ inp.value = inp.value.slice(0, p - 1) + inp.value.slice(p); inp.setSelectionRange(p - 1, p - 1); } }
    else { const p = inp.selectionStart ?? inp.value.length; inp.value = inp.value.slice(0, p) + c + inp.value.slice(inp.selectionEnd ?? p); inp.setSelectionRange(p + 1, p + 1); }
    inp.focus(); return; }
  switch(v){
    case 'rm:top': V = {app:'rm', view:'top'}; render(); break;
    case 'rm:prac': rmStart('prac'); break;
    case 'rm:test': rmStart('test'); break;
    case 'rm:ans': rmAnswer(); break;
    case 'rm:next': V.i++; V.fb = null; V.typed = ''; if(V.i >= V.list.length) rmFinish(); else render(); break;
    case 'iv:top': stopTimer(); V = {app:'iv', view:'top'}; render(); break;
    case 'iv:prof': V = {app:'iv', view:'prof'}; render(); break;
    case 'iv:saveprof': {
      const nm = ($('#ivName36').value || '').replace(/[^A-Za-z .'-]/g, '').trim();
      if(!nm){ toast('なまえを ローマ字（えいご の 字）で 入れてね'); return; }
      IVS().prof = {name:nm[0].toUpperCase() + nm.slice(1), age:+$('#ivAge36').value, food:+$('#ivFood36').value, subj:+$('#ivSubj36').value};
      save36(); snd('ok'); V = {app:'iv', view:'top'}; render(); break; }
    case 'iv:day': ivStart(false); break;
    case 'iv:final': { const w = winInfo(); if(w.on && w.n >= WIN_NEED) ivStart(true); break; }
    case 'iv:say': { const q = V.list && V.list[V.i]; if(q) try{ sayEn(q.q); }catch(e){} break; }
    case 'iv:next': ivNext(); break;
    case 'iv:pok': case 'iv:sok': ivSpokenOK(); break;
    case 'iv:rev': V.rev = true; render(); break;
    case 'iv:model': { const st = V.list[V.i].steps[V.st]; try{ sayEn(modelOf(st, V.fb || {k:-1})); }catch(e){} break; }
    case 'iv:pm': IVS().pm = !pmOn(); save36(); snd('tap'); render(); break;
    default: if(v.startsWith('iv:c:')) ivPick(+v.slice(5));
  }
}

/* ====================== 入口 ====================== */
function renderRmBtn(){
  const g = $('#scr-kmode .modeBtns'); if(!g || $('#rmBtn36')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'modeBtn blue'; b.id = 'rmBtn36';
  b.innerHTML = `${img('rm_icon')}<div><b>ローマ字</b><span>ヘボン式・テスト 20もん（90点で 🎁）</span></div>`;
  b.addEventListener('click', openRm); g.appendChild(b);
  try{ const li = $('#subjKanji ul'); if(li && !li.querySelector('.rm36')) li.insertAdjacentHTML('beforeend', '<li class="rm36">ローマ字</li>'); }catch(e){}
}
function renderIvCard(){
  const card = $('#scr-ekid .card'); if(!card) return;
  let el = $('#ivCard36');
  if(!el){ el = document.createElement('button'); el.type = 'button'; el.id = 'ivCard36'; el.className = 'ivCard36'; el.addEventListener('click', openIv);
    const top = card.querySelector('.mTop'); top ? top.after(el) : card.prepend(el); }
  const s = IVS(), w = winInfo(), today = s.tk.includes(dkey());
  el.innerHTML = `${img('iv_mic', 'ivCardI')}<span><b>🎤 えいご インタビュー ${today ? '<em>✅ きょうの チケット</em>' : '<em class="new">🎫 きょうは まだ</em>'}</b>
    <small>${w.on ? `冬休み チャレンジ中！ チケット ${w.n} / ${WIN_NEED}まい${w.done ? '（クリア！）' : ''}` : '冬休み（12/24〜1/6）に チケットを あつめると 🎁 トミカ／プラレール こうにゅうけん'}</small></span>${img('iv_ticket', 'ivCardT')}`;
}
try{
  const _sh36 = show;
  show = function(name){ const o = _sh36.apply(this, arguments);
    try{ if(name === 'subject') renderRwCard(); if(name === 'kmode') renderRmBtn(); if(name === 'ekid') renderIvCard(); }catch(e){ console.warn('v36 entry', e); }
    if(V) closeV(); return o; };
  renderRmBtn(); renderIvCard(); renderRwCard();
}catch(e){ console.warn('v36', e); }

const st = document.createElement('style');
st.textContent = `
/* v36.0：運動会 たまいれ … features.css の .rv（レース画面）が あいての 位置を こわしていたので もどす */
.udToss .udThrower.rv,.udToss .udBasket.rv,.udToss .udTb.rv,.udTag.rv{position:absolute;overflow:visible;flex:none;min-height:0;order:0}
.udVs .udSide.rv{position:relative;overflow:visible;flex:none;min-height:0;order:0}
#v36{position:fixed;inset:0;z-index:66;display:none;background:linear-gradient(180deg,#E9F6FF,#FFF6E6);overflow:auto;-webkit-overflow-scrolling:touch}
#v36.show{display:block}
.v36Card{max-width:820px;margin:0 auto;min-height:100%;padding:max(8px,env(safe-area-inset-top)) 12px 24px;display:flex;flex-direction:column}
.v36Bar{display:flex;align-items:center;gap:8px;padding:6px 0 10px}.v36Bar b{flex:1;text-align:center;font-size:19px}.v36Bar span{width:86px}
.v36Btn{border:0;border-radius:999px;background:#fff;padding:8px 14px;font-weight:900;box-shadow:var(--shadow);width:86px;font-size:14px;white-space:nowrap}
.v36Body{display:flex;flex-direction:column;gap:12px}
.v36Grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.v36Big{border:0;border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center;font-size:18px;font-weight:900;color:#fff;box-shadow:0 5px 0 rgba(0,0,0,.18);text-align:center}
.v36Big small{font-size:12px;font-weight:800;opacity:.95}
.v36Big.blue{background:#3E8EDE}.v36Big.gold{background:linear-gradient(180deg,#FFC93C,#F29A1C)}.v36Big.red{background:linear-gradient(180deg,#FF6B6B,#E0393E)}.v36Big.off{background:#C9C1B6}
.v36Go{border:0;border-radius:999px;background:#8E44D8;color:#fff;font-size:20px;font-weight:900;padding:12px;box-shadow:0 5px 0 #6B2FB0}
.v36Note{text-align:center;font-size:13px;font-weight:800;color:var(--sub)}.v36Link{border:0;background:none;color:#3E8EDE;font-weight:900;text-decoration:underline;font-size:13px}
.v36Prog{display:flex;align-items:center;gap:10px;font-weight:900;font-size:14px}.v36Prog>i{flex:1;height:10px;background:#E8E0D4;border-radius:99px;overflow:hidden}.v36Prog>i>i{display:block;height:100%;background:#8E44D8}
.rmHero,.ivHead,.ivWin{display:flex;gap:12px;align-items:center;background:#fff;border-radius:18px;padding:10px 14px;box-shadow:var(--shadow)}
.rmHero b,.ivHead b,.ivWin b{font-size:17px;display:block}.rmHero small,.ivHead small,.ivWin small{font-size:12.5px;font-weight:700;line-height:1.6;display:block;color:#5a4a3a}
.rmIco,.ivHeadI,.ivWinI{width:76px;height:76px;object-fit:contain;flex:none}
.rmQ{background:#fff;border-radius:20px;padding:18px 10px 10px;text-align:center;box-shadow:var(--shadow);display:flex;flex-direction:column;align-items:center;gap:6px}
.rmW{font-size:46px;font-weight:900;line-height:1.5}.rmW rt{font-size:15px}.rmQ small{font-size:13px;font-weight:800;color:var(--sub)}
.rmIn{width:100%;font-size:30px;font-weight:900;text-align:center;border:3px solid #CDBFAE;border-radius:16px;padding:8px;background:#fff;font-family:inherit}
.rmIn:focus{outline:none;border-color:#8E44D8}
.rmKeys{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.rmK{border:0;border-radius:12px;background:#fff;font-size:24px;font-weight:900;min-width:52px;padding:6px 10px;box-shadow:0 3px 0 #CDBFAE}.rmK.bs{background:#F3ECE1}
.rmFb{text-align:center;font-size:20px;font-weight:900;border-radius:14px;padding:8px}.rmFb.ok{background:#E3F7E6;color:#1E8A3A}.rmFb.ng{background:#FDE6E6;color:#C2343A}.rmFb small{font-size:13px}
.rmScore{text-align:center;background:#fff;border-radius:20px;padding:14px;box-shadow:var(--shadow);font-weight:900;font-size:20px}.rmScore b{font-size:56px;color:#3E8EDE}.rmScore.hi b{color:#E0393E}.rmScore small{display:block;font-size:13px;color:var(--sub)}
.rmNg{background:#fff;border-radius:16px;padding:10px 14px;display:flex;flex-direction:column;gap:4px;font-size:16px}.rmNg .rmW{font-size:18px}.rmNg small{color:var(--sub)}
.ivProf label{display:flex;flex-direction:column;gap:4px;font-weight:900}.ivProf select{font-size:18px;padding:8px;border-radius:12px;border:2px solid #CDBFAE;font-family:inherit;background:#fff}
.ivWin{flex-wrap:wrap}.ivWin>div{flex:1;min-width:200px}.ivDots{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0}.ivDots i{width:30px;height:30px;border-radius:8px;background:#F1E9DC;display:flex;align-items:center;justify-content:center}.ivDots i.on{background:#FFF1C2}.ivDots img{width:28px;height:28px;object-fit:contain}
.ivQ{display:flex;gap:12px;background:#fff;border-radius:20px;padding:12px;box-shadow:var(--shadow);align-items:center}
.ivPic{flex:0 0 46%;display:flex;justify-content:center;align-items:center;min-height:150px}
.ivAsk{flex:1;display:flex;flex-direction:column;gap:6px}.ivAsk b{font-size:24px;line-height:1.3;font-family:system-ui,-apple-system,sans-serif}.ivAsk small{font-size:13px;font-weight:800;color:var(--sub)}
.ivSay{align-self:flex-start;border:0;background:#EAF3FF;border-radius:999px;font-size:20px;padding:4px 14px}
.ivMic{width:120px;height:120px;object-fit:contain}
.ivSteps{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.ivSteps span{font-size:12px;font-weight:900;padding:3px 10px;border-radius:99px;background:#EEE6DA;color:#8b7b69}.ivSteps .now{background:#8E44D8;color:#fff}.ivSteps .done{background:#C9EFD0;color:#1E8A3A}
.ivCh{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ivC{border:3px solid #D9CCBC;background:#fff;border-radius:16px;padding:12px 8px;font-size:19px;font-weight:800;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 3px 0 #D9CCBC;color:#3a2e24}
.ivC.ok{border-color:#2DB55D;background:#E3F7E6}.ivC.ng{border-color:#E0393E;background:#FDE6E6}.ivC.dim{opacity:.5}
.ivTm{height:12px;border-radius:99px;background:#FDE6E6;overflow:hidden}.ivTm i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#FF6B6B,#FFC93C)}
.ivWhose{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%}.ivOwns{display:flex;gap:4px;justify-content:center;width:100%}
.ivOwn{flex:1;max-width:96px;display:flex;flex-direction:column;align-items:center;position:relative;background:#FFF8EC;border-radius:12px;padding:4px 2px}
.ivRes img{height:62px;width:auto;object-fit:contain}.ivOwnIt{position:absolute;right:0;top:30px;width:34px;height:34px;object-fit:contain}.ivOwn b{font-family:system-ui,sans-serif;font-size:15px}
.ivThis{display:flex;align-items:center;gap:6px;background:#FFF1C2;border:3px dashed #F2B91E;border-radius:14px;padding:4px 12px}.ivThis img{width:64px;height:64px;object-fit:contain}.ivThis b{font-family:system-ui,sans-serif;font-size:18px;color:#C66F0A}
.ivScene{position:relative;width:230px;height:170px}.ivScene>.ivPlace,.ivScene>.ivFront{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:200px;height:auto}
.ivScene .ivItem{position:absolute;left:50%;transform:translateX(-50%);display:block}.ivScene .ivItem img{width:100%;height:auto;display:block}
.ivScene.p-desk.r-on .ivItem{bottom:118px;width:70px}.ivScene.p-desk.r-under .ivItem{bottom:4px;width:58px}
.ivScene.p-bed .ivPlace{width:220px}.ivScene.p-bed.r-on .ivItem{bottom:74px;width:62px;left:60%}
.ivScene.p-box.r-on .ivItem{bottom:112px;width:62px}.ivScene.p-box.r-on .ivPlace{width:150px}.ivScene.p-box.r-on{height:200px}.ivScene.p-box.r-in .ivItem{bottom:52px;width:66px}
.ivScene.p-box .ivPlace,.ivScene.p-box .ivFront{width:170px}.ivScene .ivFront{clip-path:inset(52% 0 0 0);z-index:2}
.ivPm{background:#FFF8E1;border:3px solid #F2B91E;border-radius:18px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;text-align:center}
.ivPm>b{font-size:18px}.ivPm>small{font-size:12.5px;font-weight:700;color:#6b5a48}
.ivPmB{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.ivPmOk,.ivPmRev{border:0;border-radius:16px;padding:10px 18px;font-size:19px;font-weight:900;display:flex;flex-direction:column;align-items:center;min-width:150px}
.ivPmOk{background:#2DB55D;color:#fff;box-shadow:0 4px 0 #1E8A3A}.ivPmOk small{font-size:11px}.ivPmRev{background:#fff;color:#3a2e24;box-shadow:0 4px 0 #D9CCBC;border:2px solid #D9CCBC}
.ivModel{display:flex;align-items:center;justify-content:center;gap:8px;font-size:24px;font-weight:800;font-family:system-ui,-apple-system,sans-serif}
.ivSpoke{text-align:center;font-weight:900;color:#1E8A3A;background:#E3F7E6;border-radius:14px;padding:6px}.ivSpoke small{display:block;font-size:13px;color:#3a2e24;font-family:system-ui,sans-serif}
.ivPmTog{border:3px solid #CDBFAE;background:#fff;border-radius:16px;padding:8px 12px;display:flex;flex-direction:column;gap:2px;text-align:left}.ivPmTog.on{border-color:#2DB55D;background:#F0FBF2}.ivPmTog b{font-size:15px}.ivPmTog small{font-size:12px;font-weight:700;color:#6b5a48}
.ivCrop img{width:130px;height:130px;object-fit:contain}
.ivTk img{display:block;margin:0 auto;width:150px;animation:pop .6s}
.ivCard36,.rwCard36{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 12px;text-align:left;border:3px solid #8E44D8;border-radius:20px;padding:8px 14px;background:linear-gradient(90deg,#F3EAFF,#fff);box-shadow:var(--shadow)}
.ivCard36>span,.rwCard36>span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.ivCard36 b,.rwCard36 b{font-size:17px}.ivCard36 small,.rwCard36 small{font-size:12px;font-weight:800;color:var(--sub)}
.ivCard36 em{font-style:normal;font-size:12px;background:#E3F7E6;color:#1E8A3A;border-radius:99px;padding:1px 8px;margin-left:4px}.ivCard36 em.new{background:#FFF1C2;color:#C66F0A}
.ivCardI{width:60px;height:60px;object-fit:contain;flex:none}.ivCardT{width:54px;height:54px;object-fit:contain;flex:none}
.rwCard36{border-color:#F2557E;background:linear-gradient(90deg,#FFE9F0,#fff)}.rwCard36 b small{color:#F2557E;margin-left:6px}.rwCard36.has{animation:bump 1.6s infinite}
.rwPic36{width:70px;height:54px;object-fit:contain;flex:none}
.rwList36{display:flex;flex-direction:column;gap:8px;max-height:56vh;overflow:auto}
.rwIt36{display:flex;align-items:center;gap:10px;background:#FFF6F9;border:2px solid #F7B6C9;border-radius:14px;padding:8px}.rwIt36 img{width:70px;flex:none}
.rwIt36 span{flex:1;display:flex;flex-direction:column;text-align:left}.rwIt36 small{font-size:12px;color:var(--sub);font-weight:700}.rwIt36.used{opacity:.55;filter:grayscale(.6)}.rwIt36 .btn{font-size:13px;padding:6px 10px}
#rmBtn36 img{object-fit:contain}
@media (max-width:600px){.ivQ{flex-direction:column}.ivPic{flex:none;width:100%}.ivAsk b{font-size:21px}.ivC{font-size:16px}.rmW{font-size:38px}.v36Grid2{grid-template-columns:1fr}}
@media (orientation:landscape) and (min-width:700px){.ivCh{grid-template-columns:1fr 1fr}.ivPic{min-height:190px}.ivScene{transform:scale(1.12)}}
`;
document.head.appendChild(st);
window.__v36 = {RM, IVS, RW, winInfo, ivMake, openRm, openIv, giveCoupon};
})();
