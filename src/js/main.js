import '../styles/main.css';
import Swiper from 'swiper';
import { Pagination, Navigation } from 'swiper/modules';
import { Fancybox } from '@fancyapps/ui';
import map from 'lodash/map';
import template from 'lodash/template';

// Загрузка header и footer из отдельных HTML, затем инициализация и скрытие прелоадера
const PARTIALS_BASE = '/partials';
function loadPartials() {
  const headerEl = document.getElementById('header-placeholder');
  const footerEl = document.getElementById('footer-placeholder');
  if (!headerEl && !footerEl) return Promise.resolve();
  const promises = [];
  if (headerEl) promises.push(fetch(`${PARTIALS_BASE}/header.html`).then((r) => r.text()).then((html) => { headerEl.outerHTML = html; }));
  if (footerEl) promises.push(fetch(`${PARTIALS_BASE}/footer.html`).then((r) => r.text()).then((html) => { footerEl.outerHTML = html; }));
  return Promise.all(promises).then(() => {
    if (document.body.classList.contains('page-privacy')) {
      const footer = document.querySelector('.footer');
      if (footer) footer.classList.add('footer_sticky', 'mt-auto');
    }
  }).catch(() => {});
}
function hidePreloader() {
  const preloader = document.getElementById('preloader');
  if (preloader) preloader.classList.add('is-hidden');
}
function initPage() {
  initSwiper();
  initFancybox();
}
function initSwiper() {
  const reviewsData = getReviewsData();
  const reviewsSlidesHtml = map(reviewsData, (r) => reviewSlideTpl(r)).join('');
  const reviewsWrapper = document.querySelector('.reviews__slider .swiper-wrapper');
  if (reviewsWrapper) reviewsWrapper.innerHTML = reviewsSlidesHtml;
  const reviewsSlider = document.querySelector('.reviews__slider');
  if (reviewsSlider) {
    const swiper = new Swiper(reviewsSlider, {
      modules: [Pagination, Navigation],
      slidesPerView: 1.15,
      spaceBetween: 16,
      loop: true,
      autoHeight: true,
      observer: true,
      observeParents: true,
      pagination: { el: '.reviews__pagination', clickable: true },
      navigation: { nextEl: '.reviews__button-next', prevEl: '.reviews__button-prev' },
      breakpoints: { 640: { slidesPerView: 2, spaceBetween: 24 }, 1024: { slidesPerView: 3, spaceBetween: 24 } },
    });
    requestAnimationFrame(() => swiper.update());
  }
}
const FANCYBOX_OPTS = {
  dragToClose: false,
  autoFocus: false,
  trapFocus: true,
  placeFocusBack: true,
  Carousel: { Toolbar: { display: { left: [], middle: [], right: [] } } },
  on: {
    close: () => (document.body.style.overflow = ''),
    open: () => (document.body.style.overflow = 'hidden'),
    afterShow: () => { setTimeout(syncFormRequestSubmitButton, 50); },
  },
};
function initFancybox() {
  Fancybox.bind('[data-fancybox]', FANCYBOX_OPTS);
}
function openResultPopup(result) {
  const src = result === 'success' ? '/dialogs/success.html' : '/dialogs/error.html';
  Fancybox.show([{ src, type: 'ajax' }], FANCYBOX_OPTS);
}
function checkFormResultInUrl() {
  const params = new URLSearchParams(window.location.search);
  const result = params.get('form_result');
  if (result !== 'success' && result !== 'error') return;
  const url = window.location.pathname + window.location.hash || '';
  window.history.replaceState(null, '', url);
  setTimeout(() => openResultPopup(result), 100);
}
function bootstrap() {
  loadPartials().then(() => {
    initPage();
    hidePreloader();
    checkFormResultInUrl();
  });
}

// Данные отзывов по умолчанию (используются, если нет data-reviews). Бекенд передаёт массив через data-reviews на блоке .reviews.
const DEFAULT_REVIEWS_DATA = [
  { name: 'Лидия Петровна', date: '24 июля 2025', avatar: 'img/png/Reviews/Image-1.png', text: 'Впервые решила продать свою рассаду томатов, боялась, что все сложно. Но интерфейс платформы очень понятный! Заполнила карточку за 15 минут, сделала фото. И уже через два дня забронировали 20 кустиков! Очень вдохновляет, что мое хобби может приносить пользу другим и небольшие деньги. Спасибо!' },
  { name: 'Алексей', date: '18 июля 2025', avatar: 'img/png/Reviews/Image-1.png', text: 'Наконец-то нашел адекватную площадку для своей ниши! Здесь есть понимающие покупатели, которые ищут не просто «фикус», а конкретный сорт Ficus elastica \'Tineke\'. Система фильтров по видам и сортам — просто сказка. Комиссия выше, чем на общих площадках, но она отсеивает случайных людей. Моя целевая аудитория именно тут.' },
  { name: 'Сергей', date: '10 июля 2025', avatar: 'img/png/Reviews/Image-1.png', text: 'Работаем с платформой полгода. Главный плюс — мы перестали быть «привязаны» только к своему городу. Теперь отправляем саженцы плодовых культур почтой по всей стране. Встроенный калькулятор логистики и готовые этикетки очень экономят время. Заказов стало на 40% больше, особенно в межсезонье, когда свой питомник закрыт.' },
  { name: 'Анна', date: '5 июля 2025', avatar: 'img/png/Reviews/Image-1.png', text: 'Платформа помогла выйти на новых покупателей. Удобное приложение, без скрытых комиссий. Рекомендую производителям рассады и саженцев.' },
  { name: 'Дмитрий', date: '28 июня 2025', avatar: 'img/png/Reviews/Image-1.png', text: 'Работаем с ВСЕГДА СЕЗОН уже полгода. Подключение заняло один день. Клиенты приходят сами, мы только отгружаем и обновляем каталог.' },
];
function getReviewsData() {
  const el = document.querySelector('.reviews');
  const raw = el?.getAttribute('data-reviews');
  if (!raw) return DEFAULT_REVIEWS_DATA;
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data) && data.length ? data : DEFAULT_REVIEWS_DATA;
  } catch (_) {
    return DEFAULT_REVIEWS_DATA;
  }
}

// Шаблон одного слайда отзыва (Lodash). Каждый элемент: { name, date, avatar, text }
const reviewSlideTpl = template(
  '<div class="swiper-slide">' +
    '<div class="reviews__card rounded-[32px] sm:rounded-[48px] p-4 sm:p-8 justify-stretch border border-[#E1E1E1]">' +
      '<div class="reviews__card-header flex items-start gap-4 mb-4">' +
        '<img src="<%= avatar %>" alt="" class="reviews__avatar w-14 h-14 rounded-full object-cover shrink-0" width="56" height="56" loading="lazy" decoding="async">' +
        '<div>' +
          '<p class="reviews__name font-bold text-[#070304] mb-0.5"><%= name %></p>' +
          '<p class="reviews__date text-sm text-[#070304]/60"><%= date %></p>' +
        '</div>' +
      '</div>' +
      '<p class="reviews__text text-[#070304] text-sm sm:text-base leading-relaxed"><%= text %></p>' +
    '</div>' +
  '</div>'
);

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootstrap);
else bootstrap();

// Снять подсветку ошибки согласия при установке галочки
// Синхронизация кнопки «Отправить» с галочкой согласия: кнопка неактивна, если галочки нет
function syncFormRequestSubmitButton() {
  const form = document.getElementById('form-request');
  if (!form) return;
  const consentCheckbox = form.querySelector('input[name="consent_personal"]');
  const submitBtn = form.querySelector('.popup__submit');
  if (submitBtn && consentCheckbox) {
    submitBtn.disabled = !consentCheckbox.checked;
  }
}
document.addEventListener('change', (e) => {
  if (e.target.name === 'consent_personal' && e.target.form?.id === 'form-request') {
    e.target.closest('.popup__checkbox')?.classList.remove('popup__checkbox_error');
    syncFormRequestSubmitButton();
  }
});

// Маска русского номера: +7 (XXX) XXX-XX-XX (делегирование для AJAX-попапа)
document.addEventListener('input', (e) => {
  const input = e.target;
  if (input.name !== 'number' || !input.form || input.form.id !== 'form-request') return;
  const raw = input.value.replace(/\D/g, '');
  let digits = '';
  if (raw.startsWith('7')) digits = raw.slice(0, 11);
  else if (raw.startsWith('8')) digits = '7' + raw.slice(1, 11);
  else digits = '7' + raw.slice(0, 10);
  let formatted = '';
  if (digits.length > 0) formatted = '+7';
  if (digits.length > 1) formatted += ' (' + digits.slice(1, 4);
  if (digits.length >= 4) formatted += ') ' + digits.slice(4, 7);
  if (digits.length >= 7) formatted += '-' + digits.slice(7, 9);
  if (digits.length >= 9) formatted += '-' + digits.slice(9, 11);
  input.value = formatted;
});

// Кнопка закрытия попапа (внутри popup.html) — делегирование для AJAX
document.addEventListener('click', (e) => {
  if (e.target.closest?.('.popup__close')) {
    e.preventDefault();
    Fancybox.close();
  }
});

// Ссылки «подробнее» в попапе заявки — открывают соглашение/рассылку. Capture + stopImmediatePropagation, чтобы Fancybox не обработал тот же клик и не открыл второй попап.
document.addEventListener('click', (e) => {
  const link = e.target.closest?.('.popup__doc-link');
  if (!link) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const src = link.getAttribute('data-src');
  if (src) Fancybox.show([{ src, type: 'ajax' }], FANCYBOX_OPTS);
}, true);

// Клик по области кнопки при отключённой кнопке — показать, что нужно поставить галочку
document.addEventListener('click', (e) => {
  const wrap = e.target.closest?.('.popup__submit-wrap');
  if (!wrap) return;
  const form = document.getElementById('form-request');
  if (!form || !wrap.contains(form.querySelector('.popup__submit'))) return;
  const submitBtn = form.querySelector('.popup__submit');
  if (!submitBtn?.disabled) return;
  e.preventDefault();
  e.stopPropagation();
  const consentCheckbox = form.querySelector('input[name="consent_personal"]');
  const consentLabel = consentCheckbox?.closest('.popup__checkbox');
  consentLabel?.classList.add('popup__checkbox_error');
  consentCheckbox?.focus();
});

// Форма заявки (в popup.html): при наличии action форма уходит на бекенд, иначе — демо (показ success).
// Кнопка блокируется через disabled при отсутствии галочки (см. syncFormRequestSubmitButton и клик по .popup__submit-wrap).
// Бекенд: задать форме action и method; после обработки редирект на ?form_result=success или ?form_result=error — откроется нужный попап.
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'form-request') return;
  const form = e.target;
  const consentCheckbox = form.querySelector('input[name="consent_personal"]');
  const consentLabel = consentCheckbox?.closest('.popup__checkbox');
  if (!consentCheckbox?.checked) {
    e.preventDefault();
    consentLabel?.classList.add('popup__checkbox_error');
    consentCheckbox?.focus();
    return;
  }
  consentLabel?.classList.remove('popup__checkbox_error');
  const formAction = (form.getAttribute('action') || '').trim();
  if (formAction) {
    return;
  }
  e.preventDefault();
  Fancybox.close();
  openResultPopup('success');
  form.reset();
});

