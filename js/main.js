/* ==========================================================================
   Summit Adventures – Main JavaScript
   Structure: Utilities → Navbar → Mobile Menu → Scroll Animations → Forms
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  initNavbar();
  initMobileMenu();
  initScrollAnimations();
  initContactForm();
  initBookingForm();

});

/* --------------------------------------------------------------------------
   1. Navbar – Transparent → Solid on Scroll
   How it works:
   We listen for the 'scroll' event on the window. When the user has
   scrolled more than 80px (past most of the hero), we add the class
   'navbar--scrolled' to the header. CSS does the rest.
   -------------------------------------------------------------------------- */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  const SCROLL_THRESHOLD = 80; // pixels scrolled before navbar changes

  function handleScroll() {
    if (window.scrollY > SCROLL_THRESHOLD) {
      navbar.classList.add('navbar--scrolled');
    } else {
      navbar.classList.remove('navbar--scrolled');
    }
  }

  // Run once on load in case the page is already scrolled (e.g. after refresh)
  handleScroll();

  window.addEventListener('scroll', handleScroll, { passive: true });
  // passive: true is a performance hint — tells the browser this listener
  // will never call preventDefault(), so it can scroll more smoothly.
}

/* --------------------------------------------------------------------------
   2. Mobile Menu – Hamburger Toggle
   How it works:
   The hamburger button toggles the class 'is-open' on the nav links list
   and updates aria-expanded for accessibility.
   Clicking any nav link also closes the menu.
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const hamburger = document.querySelector('.navbar__hamburger');
  const navLinks  = document.querySelector('.navbar__links');
  if (!hamburger || !navLinks) return;

  function toggleMenu() {
    const isOpen = navLinks.classList.toggle('is-open');
    hamburger.setAttribute('aria-expanded', isOpen);
  }

  hamburger.addEventListener('click', toggleMenu);

  // Close menu when any link is clicked (smooth scroll takes over)
  navLinks.querySelectorAll('.navbar__link').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('is-open');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });
}

/* --------------------------------------------------------------------------
   3. Scroll Animations – Fade In on Scroll
   How it works:
   IntersectionObserver watches elements with class 'reveal'.
   When an element enters the viewport (threshold: 15% visible),
   we add 'is-visible' which CSS uses to fade/slide it in.

   Why IntersectionObserver over scroll events?
   It's far more performant — the browser handles the detection natively
   instead of us running calculations on every scroll tick.
   -------------------------------------------------------------------------- */
function initScrollAnimations() {
  // Add 'reveal' to the elements we want to animate
  const revealSelectors = [
    '.about__inner',
    '.package-card',
    '.why-us__item',
    '.testimonial-card',
    '.contact__inner',
    '.section__header',
  ];

  revealSelectors.forEach(selector => {
    document.querySelectorAll(selector).forEach(el => {
      el.classList.add('reveal');

      // Grid children get stagger class for cascading animation
      if (
        el.closest('.packages__grid') ||
        el.closest('.why-us__grid') ||
        el.closest('.testimonials__grid')
      ) {
        el.classList.add('reveal-child');
      }
    });
  });

  // Create the observer
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          // Stop watching once animated – no need to re-observe
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 } // Trigger when 15% of the element is visible
  );

  // Observe every element we marked
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

/* --------------------------------------------------------------------------
   4. Contact Form – Client-Side Validation
   How it works:
   We intercept the form's submit event, check each required field,
   and either show error messages or show a success message.
   novalidate on the form stops the browser's default ugly popups.
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault(); // Stop the form from actually submitting to a server

    // Clear previous errors and success message
    clearErrors();

    const name    = form.querySelector('#name');
    const email   = form.querySelector('#email');
    const message = form.querySelector('#message');
    const success = document.getElementById('form-success');

    let isValid = true;

    // Validate name
    if (name.value.trim().length < 2) {
      showError('name-error', 'Please enter your full name.');
      isValid = false;
    }

    // Validate email – simple regex test
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.value.trim())) {
      showError('email-error', 'Please enter a valid email address.');
      isValid = false;
    }

    // Validate message
    if (message.value.trim().length < 10) {
      showError('message-error', 'Please write a message (at least 10 characters).');
      isValid = false;
    }

    // If all valid, show success and reset the form
    if (isValid) {
      success.textContent = '✓ Your message has been sent! We\'ll be in touch within 24 hours.';
      form.reset();

      // Clear the success message after 6 seconds
      setTimeout(() => {
        success.textContent = '';
      }, 6000);
    }
  });
}

/* --------------------------------------------------------------------------
   Utility helpers for the form
   -------------------------------------------------------------------------- */
function showError(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) el.textContent = message;
}

function clearErrors() {
  ['name-error', 'email-error', 'message-error'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

/* --------------------------------------------------------------------------
   5. Booking Form – Two-Step Flow + Payment Selection + Modal
   -------------------------------------------------------------------------- */
function initBookingForm() {
  const form      = document.getElementById('booking-form');
  if (!form) return;

  const step1     = document.getElementById('booking-step-1');
  const step2     = document.getElementById('booking-step-2');
  const nextBtn   = document.getElementById('booking-next');
  const backBtn   = document.getElementById('booking-back');
  const modal     = document.getElementById('booking-modal');
  const modalClose  = document.getElementById('modal-close');
  const backdrop    = modal.querySelector('.modal__backdrop');
  const summaryText = document.getElementById('booking-summary-text');
  const modalDetail = document.getElementById('modal-detail');

  // Step indicators
  const indicators = document.querySelectorAll('.booking__step-indicator');
  const progressLine = document.querySelector('.booking__progress-line');

  // ── Payment card selection ─────────────────────────────────────────────
  // We manually handle the selected state so we can style the whole card,
  // not just the hidden radio input.
  const paymentCards = document.querySelectorAll('.payment__card');

  paymentCards.forEach(card => {
    card.addEventListener('click', () => {
      // Remove selected state from all cards
      paymentCards.forEach(c => c.classList.remove('payment__card--selected'));
      // Add to the clicked one
      card.classList.add('payment__card--selected');
      // Clear any payment error
      clearBookingError('booking-payment-error');
    });
  });

  // ── "View Trip" buttons on package cards pre-fill the booking form ─────
  // When a visitor clicks "View Trip" we scroll to booking AND pre-select
  // the trip in the dropdown. Small detail, big UX improvement.
  document.querySelectorAll('.package-card .btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const cardTitle = btn
        .closest('.package-card')
        .querySelector('.package-card__title')
        .textContent.toLowerCase();

      const tripSelect = document.getElementById('booking-trip');
      if (!tripSelect) return;

      if (cardTitle.includes('annapurna'))    tripSelect.value = 'annapurna';
      else if (cardTitle.includes('patagonia')) tripSelect.value = 'patagonia';
      else if (cardTitle.includes('kilimanjaro')) tripSelect.value = 'kilimanjaro';

      // Smooth scroll to booking section
      document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Set minimum date to today so past dates are greyed out in the picker
  const dateInput = document.getElementById('booking-date');
  if (dateInput) {
    dateInput.min = new Date().toISOString().split('T')[0];
  }

  // ── Step 1 → Step 2 ────────────────────────────────────────────────────
  nextBtn.addEventListener('click', () => {
    if (!validateStep1()) return;

    // Build summary string for step 2
    const tripLabel = document.getElementById('booking-trip')
      .options[document.getElementById('booking-trip').selectedIndex].text;
    const date        = document.getElementById('booking-date').value;
    const travellers  = document.getElementById('booking-travellers')
      .options[document.getElementById('booking-travellers').selectedIndex].text;
    const name        = document.getElementById('booking-name').value.trim();

    summaryText.textContent =
      `${tripLabel} · ${formatDate(date)} · ${travellers} · ${name}`;

    // Transition panels
    step1.classList.add('booking__panel--hidden');
    step2.classList.remove('booking__panel--hidden');

    // Update progress indicators
    indicators[0].classList.remove('booking__step-indicator--active');
    indicators[0].classList.add('booking__step-indicator--complete');
    indicators[0].querySelector('.step-indicator__number').textContent = '✓';
    indicators[0].removeAttribute('aria-current');
    indicators[1].classList.add('booking__step-indicator--active');
    indicators[1].setAttribute('aria-current', 'step');
    progressLine.classList.add('booking__progress-line--complete');

    // Scroll to top of form so step 2 is visible
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ── Step 2 → Step 1 (Back) ─────────────────────────────────────────────
  backBtn.addEventListener('click', () => {
    step2.classList.add('booking__panel--hidden');
    step1.classList.remove('booking__panel--hidden');

    // Reset progress indicators
    indicators[0].classList.add('booking__step-indicator--active');
    indicators[0].classList.remove('booking__step-indicator--complete');
    indicators[0].querySelector('.step-indicator__number').textContent = '1';
    indicators[0].setAttribute('aria-current', 'step');
    indicators[1].classList.remove('booking__step-indicator--active');
    indicators[1].removeAttribute('aria-current');
    progressLine.classList.remove('booking__progress-line--complete');

    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ── Form submission ────────────────────────────────────────────────────
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateStep2()) return;

    // Build detail block for the modal
    const tripLabel   = document.getElementById('booking-trip')
      .options[document.getElementById('booking-trip').selectedIndex].text;
    const date        = document.getElementById('booking-date').value;
    const travellers  = document.getElementById('booking-travellers')
      .options[document.getElementById('booking-travellers').selectedIndex].text;
    const name        = document.getElementById('booking-name').value.trim();
    const email       = document.getElementById('booking-email').value.trim();
    const payMethod   = document.querySelector('.payment__card--selected input').value;

    const payLabels = {
      stripe:    'Stripe (Credit / Debit card)',
      paypal:    'PayPal',
      googlepay: 'Google Pay',
    };

    modalDetail.innerHTML =
      `<strong>Expedition:</strong> ${sanitise(tripLabel)}<br>` +
      `<strong>Date:</strong> ${sanitise(formatDate(date))}<br>` +
      `<strong>Travellers:</strong> ${sanitise(travellers)}<br>` +
      `<strong>Name:</strong> ${sanitise(name)}<br>` +
      `<strong>Email:</strong> ${sanitise(email)}<br>` +
      `<strong>Payment via:</strong> ${sanitise(payLabels[payMethod])}`;

    openModal();
    form.reset();
    resetBookingForm();
  });

  // ── Modal open / close ─────────────────────────────────────────────────
  function openModal() {
    modal.removeAttribute('hidden');
    // Re-trigger the CSS entrance animation by forcing a reflow
    const box = modal.querySelector('.modal__box');
    box.style.animation = 'none';
    box.offsetHeight;   // force reflow — this is intentional
    box.style.animation = '';
    // Move focus to the modal for accessibility
    modal.querySelector('.modal__close').focus();
    document.body.style.overflow = 'hidden'; // Prevent background scroll
    // Trap focus inside modal
    trapFocus(modal);
  }

  function closeModal() {
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
    releaseFocusTrap();
  }

  modalClose.addEventListener('click', closeModal);
  backdrop.addEventListener('click', closeModal);

  // Close on Escape key — stored so we can remove it on cleanup
  const escHandler = (e) => {
    if (e.key === 'Escape' && !modal.hasAttribute('hidden')) closeModal();
  };
  document.addEventListener('keydown', escHandler);

  // ── Focus trap helpers ─────────────────────────────────────────────────
  let focusTrapCleanup = null;

  function trapFocus(container) {
    const focusable = Array.from(
      container.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
    ).filter(el => !el.disabled && el.offsetParent !== null);

    const first = focusable[0];
    const last  = focusable[focusable.length - 1];

    const handler = (e) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    container.addEventListener('keydown', handler);
    focusTrapCleanup = () => container.removeEventListener('keydown', handler);
  }

  function releaseFocusTrap() {
    if (focusTrapCleanup) {
      focusTrapCleanup();
      focusTrapCleanup = null;
    }
  }

  // ── Validation helpers ─────────────────────────────────────────────────
  function validateStep1() {
    let valid = true;
    clearAllBookingErrors();

    const trip       = document.getElementById('booking-trip').value;
    const date       = document.getElementById('booking-date').value;
    const travellers = document.getElementById('booking-travellers').value;
    const name       = document.getElementById('booking-name').value.trim();
    const email      = document.getElementById('booking-email').value.trim();

    if (!trip) {
      showBookingError('booking-trip-error', 'Please select an expedition.');
      valid = false;
    }

    if (!date) {
      showBookingError('booking-date-error', 'Please choose a travel date.');
      valid = false;
    } else {
      // Date must be in the future
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (new Date(date) <= today) {
        showBookingError('booking-date-error', 'Please choose a future date.');
        valid = false;
      }
    }

    if (!travellers) {
      showBookingError('booking-travellers-error', 'Please select number of travellers.');
      valid = false;
    }

    if (name.length < 2) {
      showBookingError('booking-name-error', 'Please enter your full name.');
      valid = false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      showBookingError('booking-email-error', 'Please enter a valid email address.');
      valid = false;
    }

    return valid;
  }

  function validateStep2() {
    const selected = document.querySelector('.payment__card--selected');
    if (!selected) {
      showBookingError('booking-payment-error', 'Please select a payment method.');
      return false;
    }
    return true;
  }

  // ── Reset form to step 1 after submission ──────────────────────────────
  function resetBookingForm() {
    step2.classList.add('booking__panel--hidden');
    step1.classList.remove('booking__panel--hidden');
    paymentCards.forEach(c => c.classList.remove('payment__card--selected'));
    indicators[0].classList.add('booking__step-indicator--active');
    indicators[0].classList.remove('booking__step-indicator--complete');
    indicators[0].querySelector('.step-indicator__number').textContent = '1';
    indicators[0].setAttribute('aria-current', 'step');
    indicators[1].classList.remove('booking__step-indicator--active');
    indicators[1].removeAttribute('aria-current');
    progressLine.classList.remove('booking__progress-line--complete');
  }
}

/* --------------------------------------------------------------------------
   Booking form error helpers
   -------------------------------------------------------------------------- */
function showBookingError(id, message) {
  const el = document.getElementById(id);
  if (el) el.textContent = message;
}

function clearBookingError(id) {
  const el = document.getElementById(id);
  if (el) el.textContent = '';
}

function clearAllBookingErrors() {
  [
    'booking-trip-error',
    'booking-date-error',
    'booking-travellers-error',
    'booking-name-error',
    'booking-email-error',
    'booking-payment-error',
  ].forEach(clearBookingError);
}

/* --------------------------------------------------------------------------
   Date formatter – turns "2026-08-15" into "15 August 2026"
   -------------------------------------------------------------------------- */
function formatDate(dateString) {
  if (!dateString) return '—';
  try {
    const [year, month, day] = dateString.split('-');
    const months = [
      'January','February','March','April','May','June',
      'July','August','September','October','November','December'
    ];
    const m = parseInt(month, 10) - 1;
    if (m < 0 || m > 11) return dateString;
    return `${parseInt(day, 10)} ${months[m]} ${year}`;
  } catch {
    return dateString;
  }
}

/* --------------------------------------------------------------------------
   HTML sanitiser – escapes special chars before injecting user input
   into innerHTML. Prevents XSS.
   -------------------------------------------------------------------------- */
function sanitise(str) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
  return String(str).replace(/[&<>"']/g, char => map[char]);
}

/* --------------------------------------------------------------------------
   No-JS reveal fallback – if IntersectionObserver isn't supported (very
   old browsers), make all reveal elements visible immediately.
   -------------------------------------------------------------------------- */
if (!('IntersectionObserver' in window)) {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
}
