/* Wspólny moduł postępu + tryb offline.
   Dołączany w <head> każdej strony działu:
   <script src="../postep.js" data-dzial="chem2_<dzial>"></script>
   Klucze localStorage: <dzial>_quest_scores, <dzial>_read, <dzial>_topics, <dzial>_test_scores */
(function () {
  var me = document.currentScript;
  var DZIAL = (me && me.getAttribute('data-dzial')) || null;
  var ROOT = me ? new URL('.', me.src).href : './';

  function get(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; }
    catch (e) { return d; }
  }
  function set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function key(d, n) { return (d || DZIAL) + '_' + n; }

  var P = {
    dzial: DZIAL, root: ROOT, get: get, set: set, key: key,

    /* ——— streszczenie: przeczytane rozdziały ——— */
    readList: function (d) { var v = get(key(d, 'read'), []); return Array.isArray(v) ? v : []; },
    isRead: function (sid, d) { return P.readList(d).indexOf(sid) >= 0; },
    setRead: function (sid, on, d) {
      var l = P.readList(d).filter(function (x) { return x !== sid; });
      if (on) l.push(sid);
      set(key(d, 'read'), l);
    },

    /* ——— wyniki w tematach (quiz + sprawdzian) ——— */
    topics: function (d) { var v = get(key(d, 'topics'), {}); return v && typeof v === 'object' ? v : {}; },
    record: function (sid, ok, d) {
      if (!sid) return;
      var t = P.topics(d), e = t[sid] || { ok: 0, all: 0, r: [] };
      e.all++; if (ok) e.ok++;
      e.r = (e.r || []).concat([ok ? 1 : 0]).slice(-10);   // liczy się 10 ostatnich odpowiedzi
      t[sid] = e; set(key(d, 'topics'), t);
    },
    topicPct: function (sid, d) {
      var e = P.topics(d)[sid];
      if (!e || !e.r || !e.r.length) return null;
      var s = 0; e.r.forEach(function (x) { s += x; });
      return Math.round(s / e.r.length * 100);
    },
    /* none | read | weak | mid | good */
    level: function (sid, d) {
      var p = P.topicPct(sid, d), r = P.isRead(sid, d);
      if (p === null) return r ? 'read' : 'none';
      if (p < 50) return 'weak';
      if (p < 80) return 'mid';
      return 'good';
    },

    /* ——— quiz ——— */
    quizScores: function (d) { var v = get(key(d, 'quest_scores'), []); return Array.isArray(v) ? v : []; },
    quizBest: function (d) {
      var best = null;
      P.quizScores(d).forEach(function (s) {
        if (!s || !s.total) return;
        var p = Math.round(s.correct / s.total * 100);
        if (best === null || p > best) best = p;
      });
      return best;
    },

    /* ——— sprawdzian ——— */
    tests: function (d) { var v = get(key(d, 'test_scores'), []); return Array.isArray(v) ? v : []; },
    saveTest: function (entry, d) { var l = P.tests(d); l.unshift(entry); set(key(d, 'test_scores'), l.slice(0, 20)); },
    testBest: function (d) {
      var best = null;
      P.tests(d).forEach(function (t) {
        if (!t || !t.max) return;
        var p = Math.round(t.total / t.max * 100);
        if (best === null || p > best) best = p;
      });
      return best;
    },

    clear: function (d) {
      var pre = (d || DZIAL) + '_', del = [];
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i); if (k && k.indexOf(pre) === 0) del.push(k);
        }
        del.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) {}
    }
  };
  window.Postep = P;

  /* ——— tryb offline ——— */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(ROOT + 'sw.js').catch(function () {});
    });
  }
})();
