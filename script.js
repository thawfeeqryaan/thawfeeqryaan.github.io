// The page works from a file as well as from a web server.
const hero = document.querySelector('.hero');
const menu = document.querySelector('.menu-button');
const navigation = document.querySelector('#navigation');
const toggle = document.querySelector('.switch');
const wall = document.querySelector('.wall');
const bands = document.querySelector('.bands');
const returnHint = document.querySelector('.wall-hint');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobileMenu = matchMedia('(max-width: 800px)');

// The original words remain an accessible label even when the letters move.
const headline = document.querySelector('h1');
headline.setAttribute('aria-label', headline.textContent.trim().replace(/\s+/g, ' '));
let number = 0;
for (const line of headline.children) {
  const words = line.textContent.trim().split(' ');
  line.replaceChildren();
  line.setAttribute('aria-hidden', 'true');
  words.forEach((text, index) => {
    const word = document.createElement('span');
    word.className = 'word';
    for (const character of text) {
      const letter = document.createElement('span');
      letter.className = character === '.' ? 'letter period' : 'letter';
      letter.style.setProperty('--n', number++);
      letter.textContent = character;
      word.append(letter);
    }
    if (index) line.append(' ');
    line.append(word);
  });
}

// Use the same six items as the visible skills list, even after an edit.
const labels = [...document.querySelectorAll('.skill-list li')].map(item => item.textContent);
function makeBands() {
  for (let i = 0; i < 11; i++) {
    const row = document.createElement('div');
    row.className = 'ticker';
    row.style.setProperty('--offset', -(i * 9 + 2) + 's');
    const group = document.createElement('div');
    group.className = 'ticker-group';
    labels.forEach((label, index) => {
      const term = document.createElement('span');
      term.textContent = labels[(index + i) % labels.length];
      group.append(term);
    });
    row.append(group, group.cloneNode(true));
    bands.append(row);
  }
}
function setSkills(open) {
  if (open && !bands.children.length) makeBands();
  hero.classList.toggle('is-on', open);
  toggle.setAttribute('aria-checked', String(open));
  wall.hidden = !open;
  wall.classList.toggle('shown', open);
  returnHint.hidden = !open;
}
toggle.addEventListener('click', () => setSkills(!hero.classList.contains('is-on')));

// Keyboard, tap and click controls for the small-screen navigation.
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  navigation.classList.toggle('open', open);
}
menu.addEventListener('click', event => {
  const open = !navigation.classList.contains('open');
  setMenu(open);
  if (open && event.detail === 0) navigation.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
  if (event.target.closest('a[href^="#"]')) setSkills(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  } else if (!wall.hidden) {
    setSkills(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.masthead')) setMenu(false);
});
mobileMenu.addEventListener('change', () => setMenu(false));
hero.classList.add('ready');
document.querySelector('.no-js-link').hidden = true;
toggle.hidden = false;

// A gentle reveal on scroll. The content remains visible without JavaScript.
if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.replace('waiting', 'seen');
      observer.unobserve(entry.target);
    }
  }, {rootMargin: '0px 0px 5% 0px'});
  for (const element of document.querySelectorAll('.reveal')) {
    element.classList.add('waiting');
    observer.observe(element);
  }
}
const flower = document.querySelector('.flower');
const artwork = document.querySelector('.project-art');
let pending = false;
function paintScroll() {
  pending = false;
  if (reduceMotion.matches) {
    flower.style.removeProperty('--spin');
    artwork.style.removeProperty('--zoom');
    return;
  }
  const petals = flower.getBoundingClientRect();
  const box = artwork.getBoundingClientRect();
  const travel = (innerHeight - petals.top) / (innerHeight + petals.height);
  const progress = Math.max(0, Math.min(1, (innerHeight - box.top) / innerHeight));
  flower.style.setProperty('--spin', (travel * 155 - 42) + 'deg');
  artwork.style.setProperty('--zoom', 1.09 - .09 * progress);
}
function askForPaint() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(paintScroll);
  }
}
window.addEventListener('scroll', askForPaint, {passive: true});
window.addEventListener('resize', askForPaint);
reduceMotion.addEventListener('change', askForPaint);
paintScroll();

// In browsers that block copying, select the address for manual copying.
const copy = document.querySelector('.copy');
const email = document.querySelector('#email');
const notice = document.querySelector('.copy-status');
let clearNotice;
copy.hidden = false;
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email.textContent.trim());
    notice.textContent = 'Email address copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    notice.textContent = 'Address selected. Use Copy to save it.';
  }
  clearTimeout(clearNotice);
  clearNotice = setTimeout(() => { notice.textContent = ''; }, 3500);
});
