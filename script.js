/* ============================================================
   Hedda & Yoni — JavaScript
   ============================================================ */

'use strict';

/* ── Helpers ─────────────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ── Footer year ─────────────────────────────────────────────── */
const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ── Smooth scroll for all anchor links ──────────────────────── */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const target = document.querySelector(a.getAttribute('href'));
  if (!target) return;
  e.preventDefault();
  const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
  const top = target.getBoundingClientRect().top + window.scrollY - navH;
  window.scrollTo({ top, behavior: 'smooth' });
});

/* ── Nav: scroll shadow + mobile hamburger ───────────────────── */
const nav         = $('#nav');
const hamburger   = $('#hamburger');
const navLinks    = $('#navLinks');

window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

hamburger.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  hamburger.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
});

// Close mobile menu when a nav link is clicked
navLinks.addEventListener('click', e => {
  if (e.target.closest('.nav__link')) {
    navLinks.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
});

/* ── Scroll reveal (IntersectionObserver) ────────────────────── */
const revealObserver = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);

$$('.reveal').forEach((el, i) => {
  // Stagger children inside the same parent
  el.style.transitionDelay = `${(i % 4) * 0.08}s`;
  revealObserver.observe(el);
});

/* ── FAQ Accordion ───────────────────────────────────────────── */
$$('.accordion__trigger').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const isOpen   = trigger.getAttribute('aria-expanded') === 'true';
    const body     = trigger.nextElementSibling;
    const item     = trigger.closest('.accordion__item');

    // Close all
    $$('.accordion__trigger').forEach(t => {
      t.setAttribute('aria-expanded', 'false');
      const b = t.nextElementSibling;
      b.classList.remove('open');
    });

    // Open clicked (if it was closed)
    if (!isOpen) {
      trigger.setAttribute('aria-expanded', 'true');
      body.classList.add('open');
    }
  });
});

/* ── Activity card "Book" buttons ────────────────────────────── */
$$('.activity-card__cta').forEach(btn => {
  btn.addEventListener('click', () => {
    const activity = btn.dataset.activity;
    preSelectActivity(activity);
    scrollToBooking();
  });
});

function preSelectActivity(value) {
  const radio = $(`input[name="activity"][value="${value}"]`);
  if (radio) {
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function scrollToBooking() {
  const section  = $('#booking');
  const navH     = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
  const top      = section.getBoundingClientRect().top + window.scrollY - navH;
  window.scrollTo({ top, behavior: 'smooth' });
}

/* ── Booking Form ────────────────────────────────────────────── */
const form         = $('#bookingForm');
const progressFill = $('#progressFill');
const progressSteps = $$('.progress-step');

let currentStep    = 1;
const TOTAL_STEPS  = 4;

// State
const state = {
  activity : '',
  date     : '',
  time     : '',
  firstName: '',
  lastName : '',
  email    : '',
  phone    : '',
  guests   : '',
  requests : '',
};

/* Disable past dates */
const dateInput = $('#bookingDate');
if (dateInput) {
  const today = new Date().toISOString().split('T')[0];
  dateInput.setAttribute('min', today);
}

/* Update progress bar */
function updateProgress(step) {
  const pct = ((step - 1) / (TOTAL_STEPS - 1)) * 100;
  progressFill.style.width = `${pct}%`;

  progressSteps.forEach((el, i) => {
    const s = i + 1;
    el.classList.toggle('done',   s < step);
    el.classList.toggle('active', s === step);
  });

  document.getElementById('progressBar').setAttribute('aria-valuenow', step);
}

/* Show a step */
function showStep(n) {
  $$('.form-step').forEach(s => s.classList.remove('active'));
  $(`#step${n}`).classList.add('active');
  currentStep = n;
  updateProgress(n);

  // Populate summary when reaching step 4
  if (n === 4) populateSummary();
}

/* ── Validation ─────────────────────────────────────────────── */
function setError(id, msg) {
  const el = $(`#error-${id}`);
  if (!el) return;
  el.textContent = msg;
  if (msg) {
    const input = $(`#${id}`) || $(`input[name="${id}"]`) || $(`select#${id}`);
    if (input) input.classList.add('error');
  } else {
    const input = $(`#${id}`) || $(`input[name="${id}"]`) || $(`select#${id}`);
    if (input) input.classList.remove('error');
  }
}

function clearErrors(...ids) {
  ids.forEach(id => setError(id, ''));
}

function validateStep1() {
  const checked = $('input[name="activity"]:checked');
  if (!checked) {
    setError('activity', 'Please choose an activity to continue.');
    return false;
  }
  clearErrors('activity');
  state.activity = checked.value;
  return true;
}

function validateStep2() {
  let valid = true;
  const date = $('#bookingDate').value;
  const time = state.time;

  if (!date) {
    setError('date', 'Please pick a date for your session.');
    valid = false;
  } else {
    clearErrors('date');
    state.date = date;
  }

  if (!time) {
    setError('time', 'Please select a time slot.');
    valid = false;
  } else {
    clearErrors('time');
  }
  return valid;
}

function validateStep3() {
  let valid = true;

  const fields = [
    { id: 'firstName', label: 'First name',    test: v => v.trim().length >= 2 },
    { id: 'lastName',  label: 'Last name',     test: v => v.trim().length >= 2 },
    { id: 'email',     label: 'Email address', test: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
    { id: 'phone',     label: 'Phone number',  test: v => v.trim().length >= 7 },
    { id: 'guests',    label: 'Guest count',   test: v => v !== '' },
  ];

  fields.forEach(({ id, label, test }) => {
    const el  = $(`#${id}`);
    const val = el ? el.value : '';
    if (!test(val)) {
      setError(id, id === 'email'
        ? 'Please enter a valid email address.'
        : id === 'guests'
          ? 'Please select the number of guests.'
          : `${label} must be at least 2 characters.`);
      valid = false;
    } else {
      setError(id, '');
      state[id] = val.trim();
    }
  });

  state.requests = $('#requests').value.trim();
  return valid;
}

/* ── Step navigation buttons ─────────────────────────────────── */
$('#next1').addEventListener('click', () => {
  if (validateStep1()) showStep(2);
});

$('#back2').addEventListener('click', () => showStep(1));
$('#next2').addEventListener('click', () => {
  if (validateStep2()) showStep(3);
});

$('#back3').addEventListener('click', () => showStep(2));
$('#next3').addEventListener('click', () => {
  if (validateStep3()) showStep(4);
});

$('#back4').addEventListener('click', () => showStep(3));

/* ── Time slots ──────────────────────────────────────────────── */
$$('.time-slot').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.time-slot').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    state.time = btn.dataset.time;
    clearErrors('time');
  });
});

/* ── Populate booking summary ────────────────────────────────── */
const activityLabels = {
  'sauna'       : '🔥 Sauna',
  'ice-bath'    : '❄️ Ice Bath',
  'axe-throwing': '🪓 Axe Throwing',
};

const timeLabels = {
  morning   : 'Morning (09:00 – 11:00)',
  afternoon : 'Afternoon (13:00 – 15:00)',
  evening   : 'Evening (18:00 – 20:00)',
};

function populateSummary() {
  // Refresh state from DOM (in case user went back)
  const checkedActivity = $('input[name="activity"]:checked');
  if (checkedActivity) state.activity = checkedActivity.value;

  state.date      = $('#bookingDate').value || state.date;
  state.firstName = $('#firstName').value.trim() || state.firstName;
  state.lastName  = $('#lastName').value.trim()  || state.lastName;
  state.email     = $('#email').value.trim()     || state.email;
  state.phone     = $('#phone').value.trim()     || state.phone;
  state.guests    = $('#guests').value           || state.guests;
  state.requests  = $('#requests').value.trim()  || state.requests;

  $('#sum-activity').textContent = activityLabels[state.activity] || state.activity;
  $('#sum-date').textContent     = formatDate(state.date);
  $('#sum-time').textContent     = timeLabels[state.time] || state.time;
  $('#sum-name').textContent     = `${state.firstName} ${state.lastName}`;
  $('#sum-email').textContent    = state.email;
  $('#sum-phone').textContent    = state.phone;
  $('#sum-guests').textContent   = `${state.guests} guest${state.guests === '1' ? '' : 's'}`;

  const reqRow   = $('#sum-requests-row');
  const reqValue = $('#sum-requests');
  if (state.requests) {
    reqValue.textContent    = state.requests;
    reqRow.style.display    = 'flex';
  } else {
    reqRow.style.display    = 'none';
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

/* ── Form submit ─────────────────────────────────────────────── */
form.addEventListener('submit', e => {
  e.preventDefault();

  const submitBtn = $('#submitBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Processing…';

  // Simulate async submission
  setTimeout(() => {
    $('#confirmationScreen').hidden = true;
    const successScreen = $('#successScreen');
    successScreen.hidden = false;
    successScreen.removeAttribute('hidden');
    $('#success-email').textContent = state.email;
    successScreen.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 1200);
});

/* ── Book again ──────────────────────────────────────────────── */
$('#bookAgainBtn').addEventListener('click', () => {
  // Reset all state
  Object.keys(state).forEach(k => (state[k] = ''));

  // Reset form fields
  form.reset();

  // Reset time slot selection
  $$('.time-slot').forEach(b => b.classList.remove('selected'));

  // Reset activity radio
  $$('input[name="activity"]').forEach(r => (r.checked = false));

  // Show confirmation screen, hide success
  $('#confirmationScreen').hidden  = false;
  $('#successScreen').hidden       = true;

  // Re-enable submit button
  const submitBtn = $('#submitBtn');
  submitBtn.disabled    = false;
  submitBtn.textContent = 'Confirm Booking';

  // Clear all errors
  $$('.form-error').forEach(el => (el.textContent = ''));
  $$('.form-control.error').forEach(el => el.classList.remove('error'));

  // Go to step 1
  showStep(1);
  scrollToBooking();
});

/* ── Live clear errors on input ──────────────────────────────── */
$$('.form-control').forEach(input => {
  input.addEventListener('input', () => {
    input.classList.remove('error');
    const errorEl = $(`#error-${input.id}`);
    if (errorEl) errorEl.textContent = '';
  });
});

$$('input[name="activity"]').forEach(radio => {
  radio.addEventListener('change', () => {
    clearErrors('activity');
    state.activity = radio.value;
  });
});

/* ── Init ────────────────────────────────────────────────────── */
updateProgress(1);
