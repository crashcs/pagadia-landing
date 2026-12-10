(() => {
  'use strict';

  /* =========================================================================
     1. Cashflow chart in the dashboard mock (mirrors the app's Inicio)
     ========================================================================= */
  // December, in thousands of CLP. Index 21 (22 dic) is "today":
  // before it only collected amounts, after it only open promises.
  const TODAY_INDEX = 21;
  const PAID = [
    0, 480, 0, 620, 350, 0, 0, 890, 410, 0,
    560, 730, 0, 0, 380, 640, 520, 0, 910, 450,
    0, 480, 0, 0, 0, 0, 0, 0, 0, 0
  ];
  const PROMISED = [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 2140, 0, 450, 0, 560, 0, 0, 0, 0
  ];
  const WEEKDAYS = ['mar', 'mié', 'jue', 'vie', 'sáb', 'dom', 'lun'];
  const Y_MAX = 3000; // $3M, matches the y-axis labels
  const STEP = 18;
  const BAR_W = 10;

  function formatCLP(n) {
    return '$' + n.toLocaleString('es-CL');
  }

  function initDotChart() {
    const plot = document.getElementById('dot-matrix');
    const tooltip = document.getElementById('dot-chart-tooltip');
    const elDate = document.getElementById('tooltip-date');
    const elRows = document.getElementById('tooltip-rows');
    const xaxis = document.getElementById('mk-xaxis');
    if (!plot || !tooltip || !elDate || !elRows) return;

    const plotH = plot.clientHeight || 128;
    const px = (value) => Math.max(3, Math.round((value / Y_MAX) * plotH));
    const cols = [];

    function tooltipRow(kind, label, value) {
      const row = document.createElement('div');
      row.className = 'mk-tooltip__row';
      const sw = document.createElement('i');
      sw.className = `mk-sw mk-sw--${kind}`;
      const name = document.createElement('span');
      name.textContent = label;
      const amount = document.createElement('b');
      amount.textContent = formatCLP(value * 1000);
      row.append(sw, name, amount);
      return row;
    }

    function selectDay(idx) {
      cols.forEach((c, i) => c.classList.toggle('is-active', i === idx));
      elDate.textContent = `${WEEKDAYS[idx % 7]} ${idx + 1} dic${idx === TODAY_INDEX ? ' · hoy' : ''}`;
      elRows.textContent = '';
      if (PAID[idx]) elRows.appendChild(tooltipRow('green', 'Cobrado', PAID[idx]));
      if (PROMISED[idx]) elRows.appendChild(tooltipRow('amber', 'Prometido', PROMISED[idx]));
      if (!PAID[idx] && !PROMISED[idx]) {
        const empty = document.createElement('div');
        empty.className = 'mk-tooltip__row';
        empty.textContent = 'Sin movimientos';
        elRows.appendChild(empty);
      }
      const x = plot.offsetLeft + idx * STEP + BAR_W / 2;
      const w = tooltip.offsetWidth || 160;
      tooltip.style.left = `${x > 280 ? x - w - 12 : x + 12}px`;
    }

    PAID.forEach((paid, idx) => {
      const promised = PROMISED[idx];
      const col = document.createElement('div');
      col.className = 'dot-col mk-col';
      col.style.left = `${idx * STEP}px`;
      col.setAttribute('aria-label', `${idx + 1} de diciembre`);

      let base = 0;
      if (paid) {
        const bar = document.createElement('span');
        bar.className = 'mk-bar mk-bar--paid';
        bar.style.height = `${px(paid)}px`;
        col.appendChild(bar);
        base = px(paid) + 2;
      }
      if (promised) {
        const bar = document.createElement('span');
        bar.className = 'mk-bar mk-bar--promised';
        bar.style.height = `${px(promised)}px`;
        bar.style.bottom = `${base}px`;
        col.appendChild(bar);
      }

      col.addEventListener('mouseenter', () => selectDay(idx));
      col.addEventListener('click', () => selectDay(idx));
      plot.appendChild(col);
      cols.push(col);
    });

    const today = document.createElement('div');
    today.className = 'mk-today-line';
    today.style.left = `${TODAY_INDEX * STEP + BAR_W / 2}px`;
    const todayLabel = document.createElement('span');
    todayLabel.textContent = 'Hoy';
    today.appendChild(todayLabel);
    plot.appendChild(today);

    if (xaxis) {
      [0, 7, 14, 21, 28].forEach((i) => {
        const tick = document.createElement('span');
        tick.textContent = `${i + 1} dic`;
        tick.style.left = `${plot.offsetLeft + i * STEP + BAR_W / 2}px`;
        xaxis.appendChild(tick);
      });
    }

    const sum = (list) => list.reduce((a, b) => a + b, 0) * 1000;
    const paidTotal = document.getElementById('mk-paid-total');
    const promisedTotal = document.getElementById('mk-promised-total');
    if (paidTotal) paidTotal.textContent = formatCLP(sum(PAID));
    if (promisedTotal) promisedTotal.textContent = formatCLP(sum(PROMISED));

    plot.addEventListener('mouseleave', () => selectDay(TODAY_INDEX));
    selectDay(TODAY_INDEX);
  }

  /* =========================================================================
     2. Dashboard Sidebar & AI Quick Prompts Interaction
     ========================================================================= */
  function initDashboardControls() {
    const breadcrumb = document.getElementById('dash-breadcrumb');
    const title = document.getElementById('dash-title');
    const meta = document.getElementById('dash-meta');
    const aiSummary = document.getElementById('ai-summary');

    const VIEWS = {
      inicio: ['Centro de mando', 'Buenos días, Ana', 'Tienes 3 promesas de pago por cumplir por $2.140.000.'],
      facturas: ['Facturas', 'Facturas emitidas', '42 facturas activas · 3 vencidas · 5 con promesa'],
      conversaciones: ['Conversaciones', 'Conversaciones WhatsApp', '8 conversaciones abiertas'],
      clientes: ['Clientes', 'Directorio de clientes', '31 empresas activas · 94% al día'],
      alertas: ['Alertas', 'Alertas que requieren revisión', '3 facturas con más de 15 días de atraso']
    };

    const navButtons = document.querySelectorAll('[data-dash-view]');
    navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.dashView;
        const data = VIEWS[key];
        if (!data) return;
        navButtons.forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        if (breadcrumb) breadcrumb.textContent = data[0];
        if (title) title.textContent = data[1];
        if (meta) meta.textContent = data[2];
      });
    });

    const AI_RESPONSES = {
      promesas: '3 clientes prometieron pagar hoy, por $2.140.000 en total. Te aviso si alguno no llega.',
      reenviar: 'Listo: reenvié el PDF de la factura N° 1029 ($640.000) a Transportes Ruta Sur por WhatsApp.',
      contador: 'Resumen listo: $8.420.000 cobrados, $3.150.000 prometidos y $1.980.000 vencidos en diciembre.'
    };

    const aiBtns = document.querySelectorAll('[data-ai-prompt]');
    aiBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        aiBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        if (aiSummary && AI_RESPONSES[btn.dataset.aiPrompt]) {
          aiSummary.textContent = AI_RESPONSES[btn.dataset.aiPrompt];
        }
      });
    });
  }

  /* =========================================================================
     3. Floating Scrolled Nav & Section Scroll-Spy (50:805)
     ========================================================================= */
  function initNavigation() {
    const header = document.getElementById('site-header');
    const floatingNav = document.getElementById('floating-nav');
    const sectionIds = ['producto', 'como-funciona', 'precios', 'preguntas'];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    const navLinks = document.querySelectorAll('[data-nav-target]');

    function setActiveSection(id) {
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.navTarget === id);
      });
    }

    function onScroll() {
      const y = window.scrollY || window.pageYOffset;
      const threshold = header ? header.offsetTop + header.offsetHeight + 160 : 280;
      const showFloating = y > threshold;
      if (floatingNav) {
        floatingNav.classList.toggle('is-visible', showFloating);
        floatingNav.setAttribute('aria-hidden', showFloating ? 'false' : 'true');
        floatingNav.inert = !showFloating;
      }

      // Scroll-spy: determine which section has reached the upper viewport band
      const triggerY = Math.min(260, window.innerHeight * 0.35);
      let current = sectionIds[0];
      for (const sec of sections) {
        if (sec.getBoundingClientRect().top <= triggerY) {
          current = sec.id;
        }
      }
      if (window.innerHeight + y >= document.documentElement.scrollHeight - 40) {
        current = sectionIds[sectionIds.length - 1];
      }
      setActiveSection(current);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* =========================================================================
     4. How It Works Accordion & Interactive Timing Chips
     ========================================================================= */
  function initHowItWorks() {
    const items = document.querySelectorAll('#steps-accordion .step-item');
    items.forEach((item) => {
      const trigger = item.querySelector('.step-trigger');
      if (!trigger) return;
      trigger.addEventListener('click', () => {
        items.forEach((other) => {
          const open = other === item;
          other.classList.toggle('is-open', open);
          const otherBtn = other.querySelector('.step-trigger');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
      });
    });

    const TIMING_SCENARIOS = {
      '-3': {
        day: 'Martes',
        reminder: 'Hola Marcela, te adelantamos que la factura N° 1043 por $1.250.000 vence este viernes 11.',
        reply: 'Gracias, la programo para el viernes',
        aiPill: 'en programación · vie 11',
        confirm: '¡Súper, Marcela! Quedamos atentos al pago del viernes 11. ¡Gracias!'
      },
      '0': {
        day: 'Hoy',
        reminder: 'Hola Marcela, te recordamos que la factura N° 1043 por $1.250.000 vence hoy, viernes 11.',
        reply: 'La pagamos el lunes 14 sin falta',
        aiPill: 'promesa de pago · lun 14',
        confirm: 'Perfecto, Marcela. Dejamos anotado el pago para el lunes 14. ¡Gracias!'
      },
      '+3': {
        day: 'Lunes',
        reminder: 'Hola Marcela, vemos pendiente la factura N° 1043 por $1.250.000 vencida hace 3 días. ¿Pudieron transferir?',
        reply: 'Sí, hoy en la tarde sale la transferencia',
        aiPill: 'promesa de pago · hoy PM',
        confirm: 'Excelente, Marcela. Apenas recibamos el comprobante actualizamos el estado.'
      },
      '+7': {
        day: 'Viernes',
        reminder: 'Hola Marcela, la factura N° 1043 por $1.250.000 lleva 7 días vencida. ¿Necesitas que reenviemos el PDF?',
        reply: 'Por favor reenvíala para cursarla hoy',
        aiPill: 'reenvío de factura · enviado',
        confirm: 'Te acabo de adjuntar el PDF de la factura N° 1043. ¡Quedamos atentos!'
      },
      '+15': {
        day: 'Día +15',
        reminder: 'Hola Marcela, la factura N° 1043 ($1.250.000) cumple 15 días vencida. ¿Con quién podemos coordinar el pago?',
        reply: 'Te copio al área de pagos para cerrarla',
        aiPill: 'escalado a dueña · alerta',
        confirm: 'Gracias Marcela. Avisamos a Ana de Aseo Integral para coordinar directo contigo.'
      }
    };

    const elDay = document.getElementById('wa-day-pill');
    const elReminder = document.getElementById('wa-reminder-text');
    const elReply = document.getElementById('wa-client-reply');
    const elPill = document.getElementById('wa-ai-pill-text');
    const elConfirm = document.getElementById('wa-confirm-text');

    const chips = document.querySelectorAll('.timing-chip');
    chips.forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = chip.dataset.day;
        const sc = TIMING_SCENARIOS[key];
        if (!sc) return;
        chips.forEach((c) => c.classList.toggle('is-active', c === chip));
        if (elDay) elDay.textContent = sc.day;
        if (elReminder) elReminder.textContent = sc.reminder;
        if (elReply) elReply.textContent = sc.reply;
        if (elPill) elPill.textContent = sc.aiPill;
        if (elConfirm) elConfirm.textContent = sc.confirm;
      });
    });
  }

  /* =========================================================================
     5. FAQ Accordion (18:1169)
     ========================================================================= */
  function initFaq() {
    const faqItems = document.querySelectorAll('#faq-list .faq-item');
    faqItems.forEach((item) => {
      const btn = item.querySelector('.faq-trigger');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        faqItems.forEach((other) => {
          const isOpen = other === item ? willOpen : false;
          other.classList.toggle('is-open', isOpen);
          const otherBtn = other.querySelector('.faq-trigger');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
      });
    });
  }

  /* =========================================================================
     6. Pilot Request Modal & WhatsApp Contact Links
     ========================================================================= */

  // Cloudflare Turnstile site key. Empty = off: no script, no widget, no token sent.
  const TURNSTILE_SITE_KEY = '0x4AAAAAAGoz9-04Re09DqVN';
  const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

  /** Renders a managed Turnstile widget before `anchor` and reports tokens; no-op while the key is empty. */
  function initTurnstile(anchor, onToken) {
    if (!TURNSTILE_SITE_KEY || !anchor) return { reset() {} };
    const box = document.createElement('div');
    box.className = 'pilot-turnstile';
    anchor.parentNode.insertBefore(box, anchor);
    let widgetId = null;
    const render = () => {
      if (!window.turnstile || widgetId !== null) return;
      widgetId = window.turnstile.render(box, {
        sitekey: TURNSTILE_SITE_KEY,
        // Hidden unless Cloudflare needs the visitor to do something.
        appearance: 'interaction-only',
        callback: (t) => onToken(t),
        'expired-callback': () => onToken(''),
        'error-callback': () => onToken(''),
      });
    };
    if (window.turnstile) {
      render();
    } else {
      const script = document.createElement('script');
      script.src = TURNSTILE_SRC;
      script.async = true;
      script.addEventListener('load', render);
      document.head.appendChild(script);
    }
    return {
      // Tokens are single-use: get a fresh one after every submit that reached the server.
      reset() {
        onToken('');
        if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
      },
    };
  }

  function initModal() {
    const modal = document.getElementById('pilot-modal');
    const closeBtn = document.getElementById('pilot-modal-close');
    const form = document.getElementById('pilot-form');
    const successBox = document.getElementById('pilot-success');
    const successMsg = document.getElementById('pilot-success-msg');
    const doneBtn = document.getElementById('pilot-success-done');
    const planSub = document.getElementById('pilot-modal-plan');

    if (!modal || !form) return;

    let selectedPlan = '';
    let turnstileToken = '';
    const turnstile = initTurnstile(form.querySelector('button[type="submit"]'), (t) => {
      turnstileToken = t;
    });

    function openModal(planLabel) {
      selectedPlan = planLabel || '';
      form.hidden = false;
      if (successBox) successBox.hidden = true;
      if (planSub) {
        planSub.textContent = planLabel
          ? `${planLabel}. Sin tarjeta.`
          : '2 semanas, sin tarjeta.';
      }
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      const firstInput = form.querySelector('input');
      if (firstInput) setTimeout(() => firstInput.focus(), 40);
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
    }

    document.querySelectorAll('[data-open-pilot]').forEach((el) => {
      el.addEventListener('click', () => openModal(el.dataset.plan || ''));
    });

    document.querySelectorAll('[data-open-whatsapp]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        openModal('Contacto directo por WhatsApp');
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (doneBtn) doneBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const nombre = (fd.get('nombre') || '').toString().trim();
      const empresa = (fd.get('empresa') || '').toString().trim();
      const whatsapp = (fd.get('whatsapp') || '').toString().trim();
      const volumen = (fd.get('volumen') || '').toString().trim();

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      const apiBase =
        window.PAGADIA_API_URL ||
        (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
          ? 'http://127.0.0.1:8787'
          : 'https://api.pagadia.cl');

      let errorBox = form.querySelector('.pilot-form__error');
      if (errorBox) errorBox.hidden = true;

      // Only confirm when the request was really stored: a lost lead must never look like a success.
      let saved = false;
      let failure = 'No pudimos registrar tu solicitud. Revisa tu conexión e intenta de nuevo en unos minutos.';
      try {
        const payload = { nombre, empresa, whatsapp, volumen, plan: selectedPlan };
        // The widget is invisible unless Cloudflare needs a click: give its token a few seconds to arrive.
        for (let i = 0; i < 25 && !turnstileToken && window.turnstile; i++) {
          await new Promise((r) => setTimeout(r, 200));
        }
        if (turnstileToken) payload.turnstileToken = turnstileToken;
        const res = await fetch(`${apiBase}/api/pilot-leads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        saved = res.ok;
        if (!saved) {
          const data = await res.json().catch(() => ({}));
          if (data && data.code === 'turnstile_failed') {
            failure = 'No pudimos verificar que eres una persona. Completa la verificación que aparece e intenta de nuevo.';
          } else if (res.status === 429) {
            failure =
              data && typeof data.error === 'string' && data.error
                ? data.error
                : 'Recibimos demasiadas solicitudes seguidas. Espera unos segundos e intenta de nuevo.';
          }
        }
        turnstile.reset();
      } catch {
        // Network failure, or a burst blocked at the edge (answered without CORS headers).
        saved = false;
        failure = 'No pudimos conectar. Espera unos segundos e intenta de nuevo.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }

      if (!saved) {
        if (!errorBox) {
          errorBox = document.createElement('p');
          errorBox.className = 'pilot-form__error';
          errorBox.setAttribute('role', 'alert');
          form.appendChild(errorBox);
        }
        errorBox.textContent = failure;
        errorBox.hidden = false;
        return;
      }

      form.hidden = true;
      if (successBox) successBox.hidden = false;
      if (successMsg) {
        successMsg.textContent = `Gracias, ${nombre}. Guardamos el cupo de ${empresa} y te escribiremos por WhatsApp para coordinar la configuración de 20 minutos.`;
      }
      form.reset();
    });
  }

  /* Boot */
  document.addEventListener('DOMContentLoaded', () => {
    initDotChart();
    initDashboardControls();
    initNavigation();
    initHowItWorks();
    initFaq();
    initModal();
  });
  /* =========================================================================
     Scroll reveals: content slides in from the sides or rises as it enters view
     ========================================================================= */
  function initReveals() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;

    // [selector, direction, stagger between siblings in ms]
    const groups = [
      ['.showcase-panel', 'rise', 0],
      ['.tools-cell--intro', 'left', 0],
      ['.tools-cell:not(.tools-cell--intro)', 'up', 70],
      ['.how__header', 'up', 0],
      ['.steps-accordion', 'left', 0],
      ['.wa-showcase', 'right', 0],
      ['.problem-panel', 'rise', 0],
      ['.pricing__copy', 'left', 0],
      ['.price-card', 'right', 120],
      ['.faq__copy', 'left', 0],
      ['.faq-item', 'right', 80],
      ['.cta-panel', 'rise', 0],
    ];

    const done = (el) => {
      // Drop the classes once shown so each element gets its own transitions back.
      el.classList.remove('reveal', 'reveal--up', 'reveal--left', 'reveal--right', 'reveal--rise', 'is-in');
      el.style.transitionDelay = '';
    };

    const show = (el) => {
      el.classList.add('is-in');
      const wait = (parseFloat(el.style.transitionDelay) || 0) * 1000 + 900;
      window.setTimeout(() => done(el), wait);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          observer.unobserve(el);
          show(el);
        });
      },
      // The tall top margin counts everything above the fold line as seen, so a fast scroll or a jump
      // to an anchor never leaves content hidden behind you.
      { threshold: 0, rootMargin: '100000px 0px -12% 0px' }
    );

    groups.forEach(([selector, direction, stagger]) => {
      document.querySelectorAll(selector).forEach((el, i) => {
        // What is already on screen at load comes in right after the hero intro.
        const onScreen = el.getBoundingClientRect().top < window.innerHeight;
        const delay = (onScreen ? 500 : 0) + i * stagger;
        el.classList.add('reveal', `reveal--${direction}`);
        if (delay) el.style.transitionDelay = `${delay / 1000}s`;
        if (onScreen) {
          // Two frames so the hidden state is painted before the transition starts.
          requestAnimationFrame(() => requestAnimationFrame(() => show(el)));
        } else {
          observer.observe(el);
        }
      });
    });
  }

  initReveals();
})();
