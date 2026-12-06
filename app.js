(() => {
  'use strict';
  const cfg = window.NODARA_CONFIG || {};
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Año actual
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // Menú móvil accesible
  const nav = $('#mainNav');
  const navToggle = $('#navToggle');
  const setMenu = (open) => {
    if (!nav || !navToggle) return;
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('menu-open', open);
  };
  navToggle?.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') !== 'true'));
  $$('#mainNav a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // Animaciones discretas al entrar en pantalla
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -35px 0px' });
    revealEls.forEach(el => observer.observe(el));
  } else revealEls.forEach(el => el.classList.add('is-visible'));

  // Los accesos directos desde una tarjeta seleccionan el servicio en el formulario.
  $$('[data-service]').forEach(link => link.addEventListener('click', () => {
    const target = $(`input[name="service"][value="${CSS.escape(link.dataset.service)}"]`);
    if (target) target.checked = true;
  }));

  // Cotizador breve: prepara un mensaje, no calcula precios ni promete un alcance automático.
  const form = $('#quoteForm');
  const pages = $$('.form-page');
  const formTitle = $('#formTitle');
  const formStep = $('#formStep');
  const progressFill = $('#progressFill');
  const nextButton = $('#nextButton');
  const backButton = $('#backButton');
  const submitButton = $('#submitButton');
  const formError = $('#formError');
  const formSuccess = $('#formSuccess');
  const restartButton = $('#restartButton');
  const formCard = $('.form-card');
  let currentPage = 1;
  const titles = ['¿En qué podemos ayudarte?', 'Cuéntanos de tu empresa.', '¿Cuándo necesitas ayuda?', 'Deja tus datos.'];

  function showPage(page) {
    currentPage = page;
    pages.forEach(section => section.classList.toggle('is-active', Number(section.dataset.page) === page));
    if (formTitle) formTitle.textContent = titles[page - 1];
    if (formStep) formStep.innerHTML = `0${page} <i>/ 04</i>`;
    if (progressFill) progressFill.style.width = `${page * 25}%`;
    if (backButton) backButton.hidden = page === 1;
    if (nextButton) nextButton.hidden = page === 4;
    if (submitButton) submitButton.hidden = page !== 4;
    if (formError) formError.textContent = '';
  }

  function checked(name) { return $(`input[name="${name}"]:checked`, form)?.value || ''; }
  function validatePage(page) {
    if (page === 1 && !checked('service')) return 'Selecciona el servicio que más se acerca a tu necesidad.';
    if (page === 2 && !checked('teamSize')) return 'Selecciona cuántas personas trabajan en tu empresa.';
    if (page === 3 && (!checked('urgency') || !checked('contactMode'))) return 'Selecciona cuándo necesitas ayuda y cómo prefieres conversar.';
    if (page === 4) {
      const name = form.elements.name.value.trim();
      const phone = form.elements.phone.value.trim();
      if (!name || !phone) return 'Completa tu nombre y número de celular.';
      if (phone.replace(/\D/g, '').length < 7) return 'Revisa el número de celular. Parece incompleto.';
      if (!form.elements.consent.checked) return 'Necesitamos tu autorización para usar estos datos y responder tu solicitud.';
    }
    return '';
  }

  nextButton?.addEventListener('click', () => {
    const error = validatePage(currentPage);
    if (error) { formError.textContent = error; return; }
    showPage(Math.min(4, currentPage + 1));
  });
  backButton?.addEventListener('click', () => showPage(Math.max(1, currentPage - 1)));
  form?.addEventListener('change', () => { if (formError) formError.textContent = ''; });

  function openWhatsApp(message) {
    const phone = String(cfg.whatsappNumber || '').replace(/\D/g, '');
    if (!phone || phone.length < 10) {
      const error = 'El WhatsApp de NODARA aún no está configurado. Completa whatsappNumber en config.js antes de publicar el formulario.';
      formError.textContent = error;
      console.warn(error);
      return false;
    }
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) window.location.href = url;
    return true;
  }

  form?.addEventListener('submit', event => {
    event.preventDefault();
    const error = validatePage(4);
    if (error) { formError.textContent = error; return; }
    const data = {
      service: checked('service'),
      teamSize: checked('teamSize'),
      platform: form.elements.platform.value,
      urgency: checked('urgency'),
      contactMode: checked('contactMode'),
      name: form.elements.name.value.trim(),
      company: form.elements.company.value.trim() || 'No indicado',
      phone: form.elements.phone.value.trim(),
      problem: form.elements.problem.value.trim() || 'No indicó detalles adicionales.'
    };
    const message = [
      'Hola, NODARA. Quiero solicitar una conversación inicial.',
      '',
      `Servicio: ${data.service}`,
      `Personas en la empresa: ${data.teamSize}`,
      `Tecnología: ${data.platform}`,
      `Cuándo necesito ayuda: ${data.urgency}`,
      `Prefiero contacto por: ${data.contactMode}`,
      '',
      `Nombre: ${data.name}`,
      `Empresa: ${data.company}`,
      `Celular: ${data.phone}`,
      `Necesidad: ${data.problem}`,
      '',
      'Entiendo que esta solicitud no es una cotización definitiva ni autoriza cambios en mis sistemas.'
    ].join('\n');
    if (openWhatsApp(message)) {
      if (form) form.hidden = true;
      if (formSuccess) formSuccess.hidden = false;
    }
  });

  restartButton?.addEventListener('click', () => {
    form?.reset();
    if (form) form.hidden = false;
    if (formSuccess) formSuccess.hidden = true;
    showPage(1);
  });

  // CTA flotante en móvil se oculta mientras el formulario está visible.
  const mobileCta = $('#mobileCta');
  const quoteSection = $('#cotizar');
  if (mobileCta && quoteSection && 'IntersectionObserver' in window) {
    const ctaObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => mobileCta.classList.toggle('is-hidden', entry.isIntersecting));
    }, { threshold: 0.1 });
    ctaObserver.observe(quoteSection);
  }
})();
