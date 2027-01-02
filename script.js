/* ==========================================================================
   DEEP — site script
   - KR / EN language toggle (default: Korean, ?lang=en supported, saved in localStorage)
   - fixed header scroll state + scroll-spy nav highlight
   - mobile menu toggle
   - IntersectionObserver reveal animations
   No dependencies.
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_KEY = 'deep-language';

  /* ------------------------------------------------------------------------
     Translations
     HTML elements use data-i18n="key" (text) and data-i18n-aria-label="key".
     Add or edit copy here; keep ko and en keys in sync.
     ------------------------------------------------------------------------ */
  const translations = {
    ko: {
      docTitle: 'DEEP — 붕괴된 세상, 살아남기 위한 세 사람의 이야기.',
      metaDescription: '바이러스로 붕괴한 세상에서 살아남기 위한 세 사람의 이야기. 서바이벌 호러 게임 DEEP의 세계관과 주요 인물, 다운로드 소식을 전합니다.',
      skipLink: '본문으로 건너뛰기',
      navLabel: '주요 메뉴',
      navWorld: '세계관',
      navCharacters: '인물',
      navDownload: '게임 다운로드',
      langLabel: '언어 선택',
      menuLabel: '메뉴',
      // Non-breaking spaces keep "세 사람의 이야기." and "알 수 없는" together when wrapping.
      heroCopy: '붕괴된 세상, 살아남기 위한 세\u00a0사람의\u00a0이야기.',
      heroCtaPrimary: '게임 다운로드',
      heroCtaSecondary: '세계관 살펴보기',
      scrollLabel: '아래로 스크롤',
      worldTitle: '세계관',
      worldP1: '평범하고 평화로웠던 세상. 어느 날, 원인을 알\u00a0수\u00a0없는 바이러스 테러가 발생하면서 모든 것이 달라졌다.',
      worldP2: '사람들은 갑작스러운 혼란에 빠졌고, 도시는 순식간에 위험한 공간으로 변해갔다. 거리에는 감염자들이 나타나기 시작했으며, 평범했던 일상은 더 이상 찾아볼 수 없게 되었다.',
      worldP3: '법과 질서가 무너지고, 사람들은 각자의 방식으로 살아남기 위해 노력한다.',
      worldEmphasis: '살아남는 것',
      charactersTitle: '주요 인물',
      charName1: '정은율',
      charDesc1: '바이러스 사태 속에서 살아남기 위해 움직이는 세 명의 주요 생존자 중 한 명.',
      charName2: '윤지원',
      charDesc2: '정은율, 손준영과 함께 생존을 위한 여정을 이어가는 주요 인물.',
      charName3: '손준영',
      charDesc3: '정은율, 윤지원과 함께 바이러스로 붕괴한 세계를 헤쳐 나가는 주요 인물.',
      downloadTitle: '게임 다운로드',
      downloadNote: 'Windows용 빌드는 현재 준비 중입니다. 빌드가 공개되면 이 페이지에서 안내합니다.',
      downloadBadge: '빌드 준비 중',
      footerTagline: '세상은 무너졌다. 이제 살아남아야 한다.'
    },
    en: {
      docTitle: 'DEEP — Three people fight to survive in a collapsed world.',
      metaDescription: 'Three people fight to survive in a world shattered by a virus. Explore the world, the survivors, and download news for DEEP, a survival horror game.',
      skipLink: 'Skip to content',
      navLabel: 'Main menu',
      navWorld: 'World',
      navCharacters: 'Characters',
      navDownload: 'Download',
      langLabel: 'Select language',
      menuLabel: 'Menu',
      heroCopy: 'Three people fight to survive in a collapsed world.',
      heroCtaPrimary: 'Download',
      heroCtaSecondary: 'Explore the World',
      scrollLabel: 'Scroll down',
      worldTitle: 'World',
      worldP1: 'The world was ordinary and peaceful. Then one day, an unexplained viral attack changed everything.',
      worldP2: 'People were thrown into sudden chaos, and the city turned into a dangerous place in an instant. The infected began to appear in the streets, and ordinary life was nowhere to be found.',
      worldP3: 'With law and order collapsed, people try to survive, each in their own way.',
      worldEmphasis: 'Survival',
      charactersTitle: 'Characters',
      charName1: 'Eun-yul Jeong',
      charDesc1: 'One of the three main survivors fighting to stay alive through the viral outbreak.',
      charName2: 'Ji-won Yoon',
      charDesc2: 'A key figure who carries on the journey of survival alongside Eun-yul Jeong and Jun-young Son.',
      charName3: 'Jun-young Son',
      charDesc3: 'A key figure who navigates the world shattered by the virus alongside Eun-yul Jeong and Ji-won Yoon.',
      downloadTitle: 'Download',
      downloadNote: 'The Windows build is in preparation. Once it is released, it will be announced on this page.',
      downloadBadge: 'In preparation',
      footerTagline: 'The world has fallen. Now, you must survive.'
    }
  };

  const root = document.documentElement;

  const header = document.getElementById('site-header');
  const nav = document.getElementById('site-nav');
  const navToggle = document.getElementById('nav-toggle');
  const langButtons = Array.from(document.querySelectorAll('.lang-btn'));
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const navSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  /* ------------------------------------------------------------------------
     Language
     ------------------------------------------------------------------------ */
  function readStoredLanguage() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function storeLanguage(language) {
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch (error) {
      /* Private mode or storage disabled — the toggle still works for this visit. */
    }
  }

  function setMeta(selector, value) {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', value);
  }

  function applyLanguage(language, persist) {
    const lang = language === 'en' ? 'en' : 'ko';
    const dict = translations[lang];

    root.lang = lang;
    root.setAttribute('data-lang', lang);

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (Object.prototype.hasOwnProperty.call(dict, key)) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria-label');
      if (Object.prototype.hasOwnProperty.call(dict, key)) {
        el.setAttribute('aria-label', dict[key]);
      }
    });

    document.title = dict.docTitle;
    setMeta('meta[name="description"]', dict.metaDescription);
    setMeta('meta[property="og:title"]', dict.docTitle);
    setMeta('meta[property="og:description"]', dict.metaDescription);

    langButtons.forEach((btn) => {
      const isActive = btn.getAttribute('data-lang') === lang;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    if (persist) storeLanguage(lang);
  }

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.getAttribute('data-lang'), true);
    });
  });

  const queryLanguage = new URLSearchParams(window.location.search).get('lang');
  const hasQueryLanguage = queryLanguage === 'ko' || queryLanguage === 'en';
  const initialLanguage = hasQueryLanguage
    ? queryLanguage
    : (readStoredLanguage() === 'en' ? 'en' : 'ko');
  applyLanguage(initialLanguage, hasQueryLanguage);

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  function isMenuOpen() {
    return Boolean(nav && nav.classList.contains('is-open'));
  }

  function setMenu(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (header) header.classList.toggle('is-menu-open', open);
  }

  if (nav && navToggle) {
    navToggle.addEventListener('click', () => setMenu(!isMenuOpen()));

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isMenuOpen()) {
        setMenu(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (isMenuOpen() && !nav.contains(event.target) && !navToggle.contains(event.target)) {
        setMenu(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900 && isMenuOpen()) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------------
     Header state + scroll-spy
     ------------------------------------------------------------------------ */
  let ticking = false;

  function updateScrollState() {
    const y = window.scrollY || window.pageYOffset || 0;

    if (header) header.classList.toggle('is-scrolled', y > 24);

    const headerHeight = header ? header.offsetHeight : 0;
    const probe = y + headerHeight + window.innerHeight * 0.35;
    let currentId = '';

    navSections.forEach((section) => {
      const top = section.getBoundingClientRect().top + y;
      if (top <= probe) currentId = section.id;
    });

    // At the very bottom, always mark the last section.
    const docHeight = document.documentElement.scrollHeight;
    if (navSections.length && window.innerHeight + y >= docHeight - 2) {
      currentId = navSections[navSections.length - 1].id;
    }

    navLinks.forEach((link) => {
      const isActive = link.getAttribute('href') === '#' + currentId;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    ticking = false;
  }

  function requestScrollUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScrollState);
    }
  }

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  updateScrollState();

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */
  const revealElements = Array.from(document.querySelectorAll('.reveal'));

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -8% 0px'
    });

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  }
})();
