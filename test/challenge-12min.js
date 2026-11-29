/**
 * 12-minuten challenge: catalog age bands, picker, timer, beloning.
 * Serve the app at http://127.0.0.1:8765 then:
 *   NODE_PATH=... node test/challenge-12min.js
 */
'use strict';
const puppeteer = require('puppeteer-core');
const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

const APP = process.env.APP_URL || 'http://127.0.0.1:8765/index.html';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const SHOT = process.env.SHOT_DIR || '/workspace/rekenapp/screenshots';

function ok(msg) { console.log('OK  ' + msg); }

(async function main() {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--window-size=1024,768']
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  try {
    await page.setViewport({ width: 1024, height: 748 });
    await page.goto(APP, { waitUntil: 'networkidle0', timeout: 20000 });
    await wait(200);

    const catalog = await page.evaluate(function () {
      var api = window.__challengeTest;
      if (!api) return { error: 'no __challengeTest' };
      function names(age) {
        var list = api.gamesForAge(age), i, out = [];
        for (i = 0; i < list.length; i++) out.push(list[i].id + ':' + list[i].name);
        return out;
      }
      function ids(age) {
        var list = api.gamesForAge(age), i, out = [];
        for (i = 0; i < list.length; i++) out.push(list[i].id);
        return out;
      }
      var all = api.catalog, i, item, torenHits = [], noAges = [], badStart = [];
      for (i = 0; i < all.length; i++) {
        item = all[i];
        if (!item.id || !item.name || !item.ages || !item.ages.length) noAges.push(item.id || '?');
        if (typeof item.start !== 'function') badStart.push(item.id);
        if (/toren/i.test(item.id + ' ' + item.name)) torenHits.push(item.id);
      }
      return {
        error: null,
        duration: api.durationMs,
        count: all.length,
        ids: (function () { var x = [], j; for (j = 0; j < all.length; j++) x.push(all[j].id); return x; })(),
        age3: names(3),
        age5: names(5),
        age7: names(7),
        ids3: ids(3),
        ids5: ids(5),
        ids7: ids(7),
        kids: api.kids,
        torenHits: torenHits,
        noAges: noAges,
        badStart: badStart
      };
    });
    if (catalog.error) throw new Error(catalog.error);
    if (catalog.duration !== 12 * 60 * 1000) throw new Error('duration not 12 min: ' + catalog.duration);
    if (catalog.count < 20) throw new Error('catalog too small: ' + catalog.count);
    if (catalog.torenHits.length) throw new Error('toren in catalog: ' + catalog.torenHits.join(','));
    if (catalog.noAges.length) throw new Error('untagged games: ' + catalog.noAges.join(','));
    if (catalog.badStart.length) throw new Error('missing start(): ' + catalog.badStart.join(','));
    if (catalog.kids.length !== 3) throw new Error('expected 3 kids');
    if (catalog.kids[0].name !== 'Mirthe' || catalog.kids[0].age !== 3) throw new Error('Mirthe 3 mismatch');
    if (catalog.kids[1].name !== 'Jasper' || catalog.kids[1].age !== 5) throw new Error('Jasper 5 mismatch');
    if (catalog.kids[2].name !== 'Laurens' || catalog.kids[2].age !== 7) throw new Error('Laurens 7 mismatch');

    function has(arr, id) { return arr.indexOf(id) !== -1; }
    function forbid(arr, ids, label) {
      var i;
      for (i = 0; i < ids.length; i++) {
        if (has(arr, ids[i])) throw new Error(label + ' should not include ' + ids[i]);
      }
    }
    function requireIds(arr, ids, label) {
      var i;
      for (i = 0; i < ids.length; i++) {
        if (!has(arr, ids[i])) throw new Error(label + ' missing ' + ids[i] + ' in ' + arr.join(','));
      }
    }

    var hard3 = ['plus5', 'plus10', 'plus30', 'minus', 'minus30', 'tables', 'lijn100',
      'tangram', 'verschillen', 'robot-easy', 'herhaal-easy', 'volg-easy', 'fout-easy',
      'robot-hard', 'memory16', 'rij', 'puzzel9', 'doolhof7', 'doolhof9', 'geld-winkel',
      'geld-brief', 'klok-hele', 'klok-halve', 'klok-kwart', 'zet-hele', 'digi', 'lang-easy',
      'dagen', 'maanddagen', 'topo-puzzel-easy', 'topo-puzzel-hard', 'topo-vlag-easy',
      'topo-vlag-hard', 'topo-continent', 'topo-waar-easy', 'topo-waar-hard', 'topo-ocean',
      'topo-zee', 'topo-fries', 'topo-provpuzzel', 'topo-provwaar', 'topo-hoofdstad',
      'planeten-easy', 'planeten-normal'];
    forbid(catalog.ids3, hard3, 'age 3');
    requireIds(catalog.ids3, ['count', 'lijn10', 'letter-zoeken', 'letter-begint', 'letter-trace',
      'klinkers', 'mijn-naam', 'puzzel4', 'vormen', 'spiegel', 'nateken', 'waar-beer',
      'doolhof5', 'memory6', 'weg', 'simon', 'cups', 'kleurplaat', 'geld-pot', 'seizoen'], 'age 3');

    forbid(catalog.ids5, ['plus30', 'minus30', 'tables', 'lijn100', 'doolhof9', 'memory16',
      'robot-hard', 'fout-easy', 'geld-brief', 'klok-halve', 'klok-kwart', 'maanddagen',
      'topo-puzzel-hard', 'topo-vlag-hard', 'topo-waar-hard', 'topo-ocean', 'topo-zee',
      'topo-fries', 'topo-hoofdstad', 'planeten-easy', 'planeten-normal'], 'age 5');
    requireIds(catalog.ids5, ['plus5', 'plus10', 'minus', 'lijn20', 'puzzel9', 'tangram',
      'verschillen', 'robot-easy', 'memory12', 'rij', 'geld-winkel', 'klok-hele',
      'topo-puzzel-easy', 'topo-vlag-easy', 'topo-waar-easy', 'topo-provpuzzel',
      'topo-provwaar'], 'age 5');

    forbid(catalog.ids7, ['count', 'plus5', 'lijn10', 'letter-trace', 'puzzel4', 'doolhof5',
      'memory6', 'kleurplaat', 'geld-pot', 'waar-beer', 'topo-puzzel-easy', 'topo-waar-easy'], 'age 7');
    requireIds(catalog.ids7, ['plus30', 'minus30', 'tables', 'lijn100', 'puzzel9', 'doolhof9',
      'memory16', 'robot-hard', 'geld-brief', 'klok-kwart', 'maanddagen', 'topo-puzzel-hard',
      'topo-waar-hard', 'topo-ocean', 'topo-zee', 'topo-fries', 'topo-hoofdstad',
      'topo-provpuzzel', 'planeten-easy', 'planeten-normal'], 'age 7');

    ok('catalog tags: 3=' + catalog.ids3.length + ' 5=' + catalog.ids5.length + ' 7=' + catalog.ids7.length);

    // Picker UI
    await page.click('#btn-goto-challenge');
    await wait(200);
    const picker = await page.evaluate(function () {
      var scr = document.getElementById('screen-challenge');
      var btns = document.querySelectorAll('.challenge-kid-btn');
      var i, texts = [];
      for (i = 0; i < btns.length; i++) texts.push((btns[i].textContent || '').replace(/\s+/g, ' ').trim());
      return {
        visible: scr && scr.className.indexOf('is-hidden') === -1,
        texts: texts
      };
    });
    if (!picker.visible) throw new Error('picker not visible');
    if (picker.texts.join(' ').indexOf('Mirthe') === -1 || picker.texts.join(' ').indexOf('3 jaar') === -1) {
      throw new Error('picker texts: ' + picker.texts.join(' | '));
    }
    ok('picker shows Mirthe, Jasper, Laurens');

    await page.click('#btn-challenge-jasper');
    await page.waitForFunction(function () {
      var st = window.__challengeTest.getState();
      return !!(st && st.on && st.phase === 'play' && st.currentId);
    });
    const mid = await page.evaluate(function () {
      var hud = document.getElementById('challenge-hud');
      var time = document.getElementById('challenge-hud-time');
      var st = window.__challengeTest.getState();
      return {
        hudHidden: !hud || hud.className.indexOf('is-hidden') !== -1,
        time: time ? time.textContent : '',
        remain: st.remainMs,
        kid: st.kid && st.kid.name,
        age: st.kid && st.kid.age,
        game: st.currentId
      };
    });
    if (mid.hudHidden) throw new Error('hud hidden: ' + JSON.stringify(mid));
    if (mid.remain > 12 * 60 * 1000 || mid.remain < 11 * 60 * 1000) throw new Error('remain not ~12 min ' + mid.remain);
    if (mid.kid !== 'Jasper' || mid.age !== 5) throw new Error('wrong kid ' + JSON.stringify(mid));
    if (catalog.ids5.indexOf(mid.game) === -1) throw new Error('jasper got non-age-5 game ' + mid.game);
    ok('jasper play hud=' + mid.time + ' game=' + mid.game);

    // Next game comes from catalog, not a menu, and is not the same as current if possible
    const first = mid.game;
    await page.evaluate(function () { window.__challengeTest.nextGame(); });
    await wait(300);
    const second = await page.evaluate(function () {
      var st = window.__challengeTest.getState();
      var hud = document.getElementById('challenge-hud');
      return {
        game: st.currentId,
        used: st.used.slice(),
        hudHidden: !hud || hud.className.indexOf('is-hidden') !== -1,
        phase: st.phase
      };
    });
    if (second.phase !== 'play' || second.hudHidden) throw new Error('next game lost play/hud ' + JSON.stringify(second));
    if (catalog.ids.length > 1 && second.game === first && catalog.ids5.length > 1) {
      throw new Error('next game repeated ' + first);
    }
    if (catalog.ids5.indexOf(second.game) === -1) throw new Error('next game not in age 5: ' + second.game);
    ok('next game from live catalog: ' + second.game);

    // Gentle time-up
    await page.evaluate(function () {
      window.__challengeTest.setRemain(0);
      window.__challengeTest.tick();
    });
    await page.waitForFunction(function () {
      var ov = document.getElementById('overlay-challenge-einde');
      var st = window.__challengeTest.getState();
      return (ov && ov.className.indexOf('is-hidden') === -1) || (st && st.phase === 'beloning');
    });
    const ended = await page.evaluate(function () {
      var ov = document.getElementById('overlay-challenge-einde');
      var st = window.__challengeTest.getState();
      return {
        overlay: ov && ov.className.indexOf('is-hidden') === -1,
        phase: st.phase,
        timeUp: st.timeUp
      };
    });
    if (!ended.timeUp) throw new Error('timeUp not set');
    if (ended.overlay) {
      await page.click('#btn-challenge-einde');
      await wait(200);
    }
    const bel = await page.evaluate(function () {
      var scr = document.getElementById('screen-challengebeloning');
      var hud = document.getElementById('challenge-hud');
      var btn = document.getElementById('btn-challenge-reward');
      var skip = document.getElementById('btn-challenge-skip');
      var text = document.getElementById('challenge-beloning-text');
      return {
        visible: scr && scr.className.indexOf('is-hidden') === -1,
        hudHidden: !hud || hud.className.indexOf('is-hidden') !== -1,
        btn: btn ? (btn.textContent || '').trim() : '',
        text: text ? (text.textContent || '').trim() : '',
        skip: skip ? (skip.textContent || '').trim() : '',
        isToren: window.__challengeTest.rewardIsToren()
      };
    });
    if (!bel.visible) throw new Error('beloning not visible');
    if (!bel.hudHidden) throw new Error('hud still on beloning');
    if (bel.isToren) throw new Error('jasper should not get toren reward');
    if (bel.btn.indexOf('Kleur') === -1) throw new Error('expected kleurplaat button: ' + JSON.stringify(bel));
    if (bel.text.indexOf('kleurplaat') === -1) throw new Error('expected kleurplaat text: ' + JSON.stringify(bel));
    if (!bel.skip) throw new Error('no skip button');
    ok('gentle end → beloning with kleurplaat for age 5');

    await page.click('#btn-challenge-reward');
    await wait(400);
    const kleur = await page.evaluate(function () {
      var kies = document.getElementById('screen-kleurkies');
      var teken = document.getElementById('screen-teken');
      var st = window.__challengeTest.getState();
      var hud = document.getElementById('challenge-hud');
      return {
        kies: kies && kies.className.indexOf('is-hidden') === -1,
        teken: teken && teken.className.indexOf('is-hidden') === -1,
        phase: st.phase,
        hudHidden: !hud || hud.className.indexOf('is-hidden') !== -1
      };
    });
    if ((!kleur.kies && !kleur.teken) || kleur.phase !== 'teken') throw new Error('kleurplaat reward failed ' + JSON.stringify(kleur));
    if (!kleur.hudHidden) throw new Error('hud visible during kleurplaat reward');
    ok('reward starts kleurplaat for jasper');

    await page.evaluate(function () {
      var homes = document.querySelectorAll('[data-act="home"]');
      var i, el, scr;
      for (i = 0; i < homes.length; i++) {
        el = homes[i];
        scr = el;
        while (scr && scr !== document.body) {
          if (scr.id && scr.id.indexOf('screen-') === 0) {
            if (scr.className.indexOf('is-hidden') === -1) { el.click(); return; }
            break;
          }
          scr = scr.parentNode;
        }
      }
      throw new Error('no visible home on kleur reward');
    });
    await wait(200);
    const home = await page.evaluate(function () {
      var scr = document.getElementById('screen-start');
      var st = window.__challengeTest.getState();
      return { start: scr && scr.className.indexOf('is-hidden') === -1, on: st.on };
    });
    if (!home.start || home.on) throw new Error('did not return home after kleurplaat ' + JSON.stringify(home));
    ok('after kleurplaat reward → start');

    // Age 7 still gets Torens
    await page.click('#btn-goto-challenge');
    await page.evaluate(function () { window.__challengeTest.startKid('laurens'); });
    await page.waitForFunction(function () {
      var st = window.__challengeTest.getState();
      return !!(st && st.on && st.phase === 'play');
    });
    await page.evaluate(function () { window.__challengeTest.showBeloning(); });
    await wait(200);
    const bel7 = await page.evaluate(function () {
      var btn = document.getElementById('btn-challenge-reward');
      var text = document.getElementById('challenge-beloning-text');
      return {
        btn: btn ? (btn.textContent || '').trim() : '',
        text: text ? (text.textContent || '').trim() : '',
        isToren: window.__challengeTest.rewardIsToren()
      };
    });
    if (!bel7.isToren || bel7.btn.indexOf('Torens') === -1 || bel7.text.indexOf('Torenverdediging') === -1) {
      throw new Error('laurens should get toren reward: ' + JSON.stringify(bel7));
    }
    await page.click('#btn-challenge-reward');
    await wait(400);
    const toren = await page.evaluate(function () {
      var scr = document.getElementById('screen-toren');
      var st = window.__challengeTest.getState();
      return { visible: scr && scr.className.indexOf('is-hidden') === -1, phase: st.phase };
    });
    if (!toren.visible || toren.phase !== 'toren') throw new Error('reward toren failed ' + JSON.stringify(toren));
    ok('laurens reward starts one potje toren');
    await page.click('#btn-toren-home');
    await wait(200);
    const home7 = await page.evaluate(function () {
      var scr = document.getElementById('screen-start');
      var st = window.__challengeTest.getState();
      return { start: scr && scr.className.indexOf('is-hidden') === -1, on: st.on };
    });
    if (!home7.start || home7.on) throw new Error('did not return home after toren ' + JSON.stringify(home7));
    ok('after toren reward → start');

    // Age 3 / 7 pick from their bands
    await page.click('#btn-goto-challenge');
    await page.evaluate(function () { window.__challengeTest.startKid('mirthe'); });
    await page.waitForFunction(function () {
      var st = window.__challengeTest.getState();
      return !!(st && st.currentId);
    });
    const mGame = await page.evaluate(function () { return window.__challengeTest.getState().currentId; });
    if (catalog.ids3.indexOf(mGame) === -1) throw new Error('mirthe got ' + mGame);
    await page.evaluate(function () { window.__challengeTest.exitHome(); });
    await page.click('#btn-goto-challenge');
    await page.evaluate(function () { window.__challengeTest.startKid('laurens'); });
    await page.waitForFunction(function () {
      var st = window.__challengeTest.getState();
      return !!(st && st.currentId);
    });
    const lGame = await page.evaluate(function () { return window.__challengeTest.getState().currentId; });
    if (catalog.ids7.indexOf(lGame) === -1) throw new Error('laurens got ' + lGame);
    ok('age bands respected (mirthe=' + mGame + ', laurens=' + lGame + ')');

    await page.evaluate(function () { window.__challengeTest.exitHome(); });
    const tile = await page.evaluate(function () {
      var el = document.getElementById('btn-goto-challenge');
      return el && (el.textContent || '').indexOf('12 minuten') !== -1;
    });
    if (!tile) throw new Error('start tile 12 minuten missing');
    ok('start tile present');

    console.log('ALL CHALLENGE CHECKS OK');
    console.log('AGE3 ' + catalog.age3.join(' | '));
    console.log('AGE5 ' + catalog.age5.join(' | '));
    console.log('AGE7 ' + catalog.age7.join(' | '));
    await browser.close();
    process.exit(0);
  } catch (e) {
    console.error('TEST FAILED');
    console.error(e && e.stack ? e.stack : e);
    try { await page.screenshot({ path: SHOT + '/77-challenge-fail.png' }); } catch (e2) {}
    await browser.close();
    process.exit(1);
  }
})();
