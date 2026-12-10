// Shared study definitions – used by the participant phone and the researcher laptop.

// Vibration patterns (ms on/off). Error types differ in rhythm, not only pulse count.
const PATTERNS = {
  required: { label: 'Required field empty', feel: 'short – short',            ms: [100, 80, 100] },
  format:   { label: 'Wrong format',         feel: 'long – short',             ms: [400, 120, 100] },
  range:    { label: 'Out of range',         feel: 'long – long',              ms: [400, 150, 400] },
  mismatch: { label: 'Does not match',       feel: 'short – long – short',     ms: [100, 100, 400, 100, 100] },
  valid:    { label: 'Field accepted',       feel: 'one tap',                  ms: [50] },
  success:  { label: 'Form submitted',       feel: 'one long',                 ms: [700] }
};
const ERROR_TYPES = ['required', 'format', 'range', 'mismatch'];
const FORM_LIMIT_S = 300;    // 5 minutes per form
const ERROR_LIMIT_S = 120;   // unfixed after 2 minutes = not recovered

// Counterbalancing: group -> [[condition, form], [condition, form]]
const ORDERS = {
  1: [['B', '1'], ['A', '2']],
  2: [['A', '1'], ['B', '2']],
  3: [['B', '2'], ['A', '1']],
  4: [['A', '2'], ['B', '1']]
};
function groupFor(pid) { const n = parseInt((String(pid).match(/\d+/) || ['1'])[0], 10); return ((n - 1) % 4) + 1; }
const CONDITION_NAME = { A: 'A · Standard accessible form (baseline)', B: 'B · A + error-type vibration + replay button' };

const _today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const _isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v));
const _req = (label, how) => ['required', `${label} is required. ${how}`];
const _email = v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const _phone = v => /^\d{10,11}$/.test(v.replace(/\s/g, ''));

// Each form: 6 fields, 5 planted errors (1 required, 2 format, 1 range, 1 mismatch).
// planted = what the form starts with; correct = what the researcher reads out.
const FORMS = {
  '1': {
    title: 'Create an account',
    fields: [
      { id: 'name', label: 'Full name', hint: 'First and last name', type: 'text', auto: 'name', planted: '', correct: 'Ayşe Demir',
        check: v => !v.trim() ? _req('Full name', 'Type your first and last name.') : null },
      { id: 'email', label: 'Email', hint: 'For example name@example.com', type: 'email', auto: 'email', planted: 'ayse.demir.example.com', correct: 'ayse.demir@example.com',
        check: v => !v.trim() ? _req('Email', 'Type your email address.') : !_email(v) ? ['format', 'Email is missing the @ sign or the domain. Type it like name@example.com.'] : null },
      { id: 'phone', label: 'Phone number', hint: '10 or 11 digits', type: 'tel', auto: 'tel', planted: '0532 12a 4567', correct: '05321234567',
        check: v => !v.trim() ? _req('Phone number', 'Type your phone number.') : !_phone(v) ? ['format', 'Phone number can only contain digits, 10 or 11 of them.'] : null },
      { id: 'dob', label: 'Date of birth', hint: 'Year-month-day, for example 1999-04-21', type: 'text', auto: 'bday', planted: '2030-05-01', correct: '1998-05-01',
        check: v => !v.trim() ? _req('Date of birth', 'Type it as year, month, day.') : !_isDate(v) ? ['format', 'Date of birth must be year-month-day, like 1999-04-21.'] : new Date(v) >= _today() ? ['range', 'Date of birth is in the future. Enter a past date.'] : null },
      { id: 'pw', label: 'Password', hint: 'At least 8 characters', type: 'password', auto: 'new-password', planted: 'sunflower22', correct: 'sunflower22',
        check: v => !v ? _req('Password', 'Type at least 8 characters.') : v.length < 8 ? ['range', 'Password is too short. Use at least 8 characters.'] : null },
      { id: 'pw2', label: 'Confirm password', hint: 'Type the same password again', type: 'password', auto: 'new-password', planted: 'sunflower23', correct: 'sunflower22',
        check: (v, all) => !v ? _req('Confirm password', 'Type your password again.') : v !== all.pw ? ['mismatch', 'Passwords do not match. Type the same password again.'] : null }
    ]
  },
  '2': {
    title: 'Book an appointment',
    fields: [
      { id: 'name', label: 'Full name', hint: 'First and last name', type: 'text', auto: 'name', planted: 'Mehmet Kaya', correct: 'Mehmet Kaya',
        check: v => !v.trim() ? _req('Full name', 'Type your first and last name.') : null },
      { id: 'email', label: 'Email', hint: 'For example name@example.com', type: 'email', auto: 'email', planted: 'mehmet.kaya.mail.com', correct: 'mehmet.kaya@mail.com',
        check: v => !v.trim() ? _req('Email', 'Type your email address.') : !_email(v) ? ['format', 'Email is missing the @ sign or the domain. Type it like name@example.com.'] : null },
      { id: 'email2', label: 'Confirm email', hint: 'Type the same email again', type: 'email', auto: 'email', planted: 'mehmet.kaya@mail.co', correct: 'mehmet.kaya@mail.com',
        check: (v, all) => !v.trim() ? _req('Confirm email', 'Type your email again.') : v !== all.email ? ['mismatch', 'Emails do not match. Type the same email again.'] : null },
      { id: 'post', label: 'Postcode', hint: '5 digits', type: 'text', auto: 'postal-code', planted: '34A56', correct: '34956',
        check: v => !v.trim() ? _req('Postcode', 'Type your 5-digit postcode.') : !/^\d{5}$/.test(v) ? ['format', 'Postcode must be exactly 5 digits, like 34956.'] : null },
      { id: 'appt', label: 'Appointment date', hint: 'Year-month-day, a future date', type: 'text', auto: 'off', planted: '2020-01-10', correct: '2027-03-15',
        check: v => !v.trim() ? _req('Appointment date', 'Type it as year, month, day.') : !_isDate(v) ? ['format', 'Appointment date must be year-month-day, like 2027-03-15.'] : new Date(v) < _today() ? ['range', 'Appointment date is in the past. Choose a future date.'] : null },
      { id: 'phone', label: 'Phone number', hint: '10 or 11 digits', type: 'tel', auto: 'tel', planted: '', correct: '05551234567',
        check: v => !v.trim() ? _req('Phone number', 'Type your phone number.') : !_phone(v) ? ['format', 'Phone number can only contain digits, 10 or 11 of them.'] : null }
    ]
  }
};

const SUS = [
  'I think that I would like to use this form often.',
  'I found the form unnecessarily complex.',
  'I thought the form was easy to use.',
  'I think that I would need the support of a technical person to be able to use this form.',
  'I found the various functions in this form were well integrated.',
  'I thought there was too much inconsistency in this form.',
  'I would imagine that most people would learn to use this form very quickly.',
  'I found the form very cumbersome to use.',
  'I felt very confident using the form.',
  'I needed to learn a lot of things before I could get going with this form.'
];
const TLX = [
  ['mental', 'Mental demand', 'How mentally demanding was the task?'],
  ['physical', 'Physical demand', 'How physically demanding was the task?'],
  ['temporal', 'Temporal demand', 'How hurried or rushed was the pace?'],
  ['performance', 'Performance', 'How successful were you? (0 = perfect, 100 = failure)'],
  ['effort', 'Effort', 'How hard did you have to work?'],
  ['frustration', 'Frustration', 'How insecure, irritated or stressed were you?']
];

function wsUrl() { return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host; }
