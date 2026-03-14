/**
 * ФРУКТИСИ — script.js
 * Methodology : BEM-модульная архитектура
 * Modules     : FruitCanvas · Header · BurgerMenu · ScrollReveal
 *               SmoothScroll · HoverCards · ContactForm
 */

'use strict';

/* ================================================================
   UTILITY — debounce
================================================================ */
function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

/* ================================================================
   MODULE: FruitCanvas
   Рисует хаотично плавающие фрукты-эмодзи на <canvas>.
   Canvas покрывает весь viewport (fixed), создавая фон
   под хедером, мейном и футером одновременно.
================================================================ */
const FruitCanvas = (() => {

  /* Полный список фруктов и овощей */
  const POOL = [
    '🍎','🍊','🍋','🍇','🍓','🥭','🍍','🥝','🍉','🍌',
    '🍑','🍈','🫐','🍒','🍐','🥥','🍏','🍅','🍆','🫒',
    '🥑','🌽','🥕','🍠','🫑','🥦','🧅','🧄','🌶️','🫚',
  ];

  let canvas, ctx, W, H, particles = [];

  /* Создаёт одну частицу-фрукт */
  function mkParticle(randomY = false) {
    const size = 14 + Math.random() * 32;
    return {
      emoji  : POOL[Math.floor(Math.random() * POOL.length)],
      x      : Math.random() * W,
      y      : randomY ? Math.random() * H : H + 70,
      size,
      vx     : (Math.random() - 0.5) * 0.28,
      vy     : -(0.08 + Math.random() * 0.22),
      rot    : Math.random() * Math.PI * 2,
      rotV   : (Math.random() - 0.5) * 0.006,
      alpha  : 0.04 + Math.random() * 0.09,
    };
  }

  /* Заполняет массив частиц в зависимости от площади экрана */
  function populate() {
    const count = Math.max(28, Math.floor((W * H) / 19000));
    particles = Array.from({ length: count }, () => mkParticle(true));
  }

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    populate();
  }

  function tick() {
    ctx.clearRect(0, 0, W, H);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.font = `${p.size}px serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.emoji, 0, 0);
      ctx.restore();

      p.x   += p.vx;
      p.y   += p.vy;
      p.rot += p.rotV;

      /* Пересоздать частицу, когда уйдёт за верхний край */
      if (p.y < -80) {
        particles[i]   = mkParticle(false);
        particles[i].x = Math.random() * W;
      }
      /* Горизонтальный wrap-around */
      if (p.x < -80)    p.x = W + 60;
      if (p.x > W + 80) p.x = -60;
    }

    requestAnimationFrame(tick);
  }

  function init() {
    canvas = document.getElementById('fruitCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    tick();
    window.addEventListener('resize', debounce(resize, 250));
  }

  return { init };
})();

/* ================================================================
   MODULE: Header
   Добавляет modifier --scrolled при прокрутке страницы
================================================================ */
const Header = (() => {
  let header;

  function onScroll() {
    header.classList.toggle('header--scrolled', window.scrollY > 60);
  }

  function init() {
    header = document.getElementById('header');
    if (!header) return;
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  return { init };
})();

/* ================================================================
   MODULE: BurgerMenu
   Открытие / закрытие мобильного меню
================================================================ */
const BurgerMenu = (() => {
  let btn, menu;

  function open() {
    btn.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    btn.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function init() {
    btn  = document.getElementById('burgerBtn');
    menu = document.getElementById('mobileMenu');
    if (!btn || !menu) return;

    btn.addEventListener('click', () =>
      menu.classList.contains('is-open') ? close() : open()
    );

    /* Закрыть по клику на ссылку */
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', close));

    /* Закрыть по Escape */
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }

  return { init };
})();

/* ================================================================
   MODULE: ScrollReveal
   IntersectionObserver — добавляет .is-visible к .reveal
================================================================ */
const ScrollReveal = (() => {
  function init() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;

    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.13, rootMargin: '0px 0px -30px 0px' });

    els.forEach(el => obs.observe(el));
  }

  return { init };
})();

/* ================================================================
   MODULE: SmoothScroll
   Плавная прокрутка к секциям с учётом высоты хедера
================================================================ */
const SmoothScroll = (() => {
  function init() {
    const hdr = document.getElementById('header');

    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const id  = a.getAttribute('href');
        if (id === '#') return;
        const tgt = document.querySelector(id);
        if (!tgt) return;
        e.preventDefault();
        const offset = hdr ? hdr.offsetHeight : 72;
        const top    = tgt.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      });
    });
  }

  return { init };
})();

/* ================================================================
   MODULE: HoverCards
   Лёгкий 3D-tilt эффект на карточках вкусов (только desktop)
================================================================ */
const HoverCards = (() => {
  function tilt(card, e) {
    const r  = card.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width  / 2)) / (r.width  / 2);
    const dy = (e.clientY - (r.top  + r.height / 2)) / (r.height / 2);
    card.style.transform = `translateY(-10px) scale(1.02) rotateX(${-dy * 7}deg) rotateY(${dx * 7}deg)`;
  }

  function reset(card) {
    card.style.transform  = '';
    card.style.transition = 'transform 0.5s cubic-bezier(0.16,1,0.3,1)';
  }

  function init() {
    if (window.matchMedia('(hover: none)').matches) return;

    document.querySelectorAll('.flavour-card').forEach(card => {
      card.style.transformStyle = 'preserve-3d';
      card.style.willChange     = 'transform';
      card.addEventListener('mousemove',  e => tilt(card, e));
      card.addEventListener('mouseleave', ()  => reset(card));
    });
  }

  return { init };
})();

/* ================================================================
   MODULE: ContactForm
   Валидация + имитация отправки формы
================================================================ */
const ContactForm = (() => {
  /* Показать/убрать сообщение под формой */
  function showMsg(form, type, text) {
    form.querySelector('.form-message')?.remove();
    const p = document.createElement('p');
    p.className  = 'form-message';
    p.textContent = text;
    p.style.cssText = [
      'margin-top:.6rem',
      'font-size:.82rem',
      'font-weight:600',
      `color:${type === 'ok' ? 'var(--c-lime)' : 'var(--c-orange)'}`,
      'line-height:1.4',
    ].join(';');
    form.appendChild(p);
    setTimeout(() => p.remove(), 6000);
  }

  function validate(name, email, msg, consent) {
    if (!name.trim())           return 'Пожалуйста, укажите ваше имя.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
                                return 'Укажите корректный e-mail адрес.';
    if (!msg.trim())            return 'Напишите ваше сообщение.';
    if (!consent)               return 'Необходимо согласие с политикой конфиденциальности.';
    return null;
  }

  function init() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', e => {
      e.preventDefault();

      const name    = form.querySelector('#nameField')?.value    || '';
      const email   = form.querySelector('#emailField')?.value   || '';
      const msg     = form.querySelector('#msgField')?.value     || '';
      const consent = form.querySelector('#consentCheck')?.checked || false;

      const err = validate(name, email, msg, consent);
      if (err) { showMsg(form, 'err', err); return; }

      const btn  = form.querySelector('.form-submit');
      const orig = btn.innerHTML;
      btn.disabled  = true;
      btn.innerHTML = '⏳ Отправка...';

      /* Имитация запроса */
      setTimeout(() => {
        showMsg(form, 'ok', '✅ Сообщение отправлено! Ответим в течение одного рабочего дня.');
        form.reset();
        btn.disabled  = false;
        btn.innerHTML = orig;
      }, 1400);
    });
  }

  return { init };
})();

/* ================================================================
   MODULE: CountUp
   Анимированный счётчик для цифр в .stat__num
================================================================ */
const CountUp = (() => {
  const NUMS = [
    { el: null, target: 0,  suffix: '%',  decimals: 0 },
    { el: null, target: 12, suffix: '+',  decimals: 0 },
    { el: null, target: 1,  suffix: '',   decimals: 0 },
  ];

  function animate(item) {
    if (!item.el) return;
    const duration = 1200;
    const start    = performance.now();
    function step(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const val   = (item.target * eased).toFixed(item.decimals);
      item.el.textContent = val + item.suffix;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function init() {
    const statEls = document.querySelectorAll('.stat__num');
    statEls.forEach((el, i) => {
      if (NUMS[i]) NUMS[i].el = el;
    });

    /* Запустить когда карточка видна */
    const card = document.querySelector('.about__card');
    if (!card) return;

    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        NUMS.forEach(animate);
        obs.disconnect();
      }
    }, { threshold: 0.4 });
    obs.observe(card);
  }

  return { init };
})();

/* ================================================================
   BOOT
================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  FruitCanvas.init();
  Header.init();
  BurgerMenu.init();
  ScrollReveal.init();
  SmoothScroll.init();
  HoverCards.init();
  ContactForm.init();
  CountUp.init();
});