/*
 * Google Analytics 4 with a PDPA consent banner.
 * GA is NOT loaded and sets no cookies until the visitor clicks "Accept".
 * The choice is remembered in localStorage ("ga-consent": "granted" | "denied").
 * Any element with the attribute data-cookie-settings reopens the banner, so a visitor can change their mind.
 *
 * Usage: <script src="/js/consent-ga.js" data-ga="G-XXXXXXXXXX" defer></script>
 * Optional: data-lang="th" or "en" (default: the page's <html lang>).
 */
(function () {
  var me = document.currentScript;
  var ID = me && me.getAttribute('data-ga');
  if (!ID || !/^G-[A-Z0-9]+$/.test(ID)) return;

  var KEY = 'ga-consent';
  var lang = (me.getAttribute('data-lang') || document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
  var TEXT = {
    th: {
      msg: 'เว็บไซต์นี้ใช้คุกกี้ของ Google Analytics เพื่อนับจำนวนผู้เข้าชมและนำไปปรับปรุงเว็บไซต์ เราจะเริ่มเก็บข้อมูลก็ต่อเมื่อคุณกดยอมรับเท่านั้น',
      ok: 'ยอมรับ',
      no: 'ไม่ยอมรับ'
    },
    en: {
      msg: 'We use Google Analytics cookies to count visits and improve this website. Nothing is collected unless you accept.',
      ok: 'Accept',
      no: 'Decline'
    }
  };
  var T = TEXT[lang] || TEXT.en;

  function getChoice() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setChoice(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function loadGA() {
    window['ga-disable-' + ID] = false;
    if (window.__gaLoaded) return;
    window.__gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(s);
  }

  function stopGA() {
    window['ga-disable-' + ID] = true;
    // Remove GA cookies (_ga, _ga_XXXX) for this host and its parent domains.
    var parts = location.hostname.split('.');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) return;
      for (var i = 0; i < parts.length - 1; i++) {
        var d = parts.slice(i).join('.');
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.' + d;
      }
      document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    });
  }

  function addStyle() {
    if (document.getElementById('cc-style')) return;
    var st = document.createElement('style');
    st.id = 'cc-style';
    st.textContent =
      '.cc-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483000;max-width:720px;margin:0 auto;' +
      'background:#16181d;color:#f4f4f4;border-radius:12px;padding:14px 16px;box-shadow:0 8px 30px rgba(0,0,0,.35);' +
      'display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;font:inherit;font-size:14px;line-height:1.5}' +
      '.cc-bar p{margin:0;flex:1 1 300px}' +
      '.cc-bar .cc-btns{display:flex;gap:8px;margin-left:auto}' +
      '.cc-bar button{font:inherit;font-size:14px;border-radius:8px;padding:8px 16px;cursor:pointer;border:1px solid #f4f4f4}' +
      '.cc-bar .cc-ok{background:#f4f4f4;color:#16181d;font-weight:600}' +
      '.cc-bar .cc-no{background:transparent;color:#f4f4f4}' +
      '.cc-bar button:focus-visible{outline:2px solid #8ab4f8;outline-offset:2px}';
    document.head.appendChild(st);
  }

  function showBanner() {
    if (document.querySelector('.cc-bar')) return;
    addStyle();
    var bar = document.createElement('div');
    bar.className = 'cc-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie consent');
    var p = document.createElement('p');
    p.textContent = T.msg;
    var btns = document.createElement('div');
    btns.className = 'cc-btns';
    var no = document.createElement('button');
    no.type = 'button'; no.className = 'cc-no'; no.textContent = T.no;
    var ok = document.createElement('button');
    ok.type = 'button'; ok.className = 'cc-ok'; ok.textContent = T.ok;
    no.addEventListener('click', function () { setChoice('denied'); stopGA(); bar.remove(); });
    ok.addEventListener('click', function () { setChoice('granted'); loadGA(); bar.remove(); });
    btns.appendChild(no); btns.appendChild(ok);
    bar.appendChild(p); bar.appendChild(btns);
    document.body.appendChild(bar);
  }

  function init() {
    var choice = getChoice();
    if (choice === 'granted') loadGA();
    else if (choice !== 'denied') showBanner();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cookie-settings]');
      if (t) { e.preventDefault(); showBanner(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
