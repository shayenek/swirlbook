// Główne kategorie przepisów.
const categoryTabs = [...document.querySelectorAll('.category-tab')];
if (categoryTabs.length) {
  const icePanel = document.querySelector('#panel-lody');
  const otherPanel = document.querySelector('#panel-inne-przepisy');
  const iceNav = document.querySelector('.topnav');
  const selectCategory = () => {
    const other = window.location.hash === '#inne-przepisy';
    icePanel.hidden = other;
    otherPanel.hidden = !other;
    iceNav.hidden = other;
    categoryTabs.forEach((tab) => {
      const selected = tab.dataset.category === (other ? 'inne-przepisy' : 'lody');
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
  };
  categoryTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => { window.location.hash = tab.dataset.category; selectCategory(); });
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const next = categoryTabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + categoryTabs.length) % categoryTabs.length];
      next.focus();
      next.click();
    });
  });
  window.addEventListener('hashchange', selectCategory);
  selectCategory();
}

// Filtry i wyszukiwarka na stronie głównej. Szukanie ignoruje polskie znaki
// ("rosol" znajdzie "rosół") i obejmuje obie zakładki.
const fold = (text) => text.toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
const grid = document.querySelector('#recipe-grid');
if (grid) {
  const cards = [...document.querySelectorAll('.recipe-card')];
  const filters = [...document.querySelectorAll('.filter')];
  const searches = [...document.querySelectorAll('.search input')];
  const iceEmpty = document.querySelector('#empty');
  const otherEmpty = document.querySelector('#empty-other');
  let active = 'all';

  const update = () => {
    const q = fold(searches[0].value.trim());
    const visible = { ice: 0, other: 0 };
    for (const card of cards) {
      const isIce = grid.contains(card);
      const typeOk = !isIce || active === 'all' || card.dataset.type === active;
      const show = typeOk && fold(card.dataset.name).includes(q);
      card.hidden = !show;
      if (show) visible[isIce ? 'ice' : 'other'] += 1;
    }
    iceEmpty.hidden = visible.ice !== 0;
    if (otherEmpty) otherEmpty.hidden = visible.other !== 0;
  };

  filters.forEach((btn) => btn.addEventListener('click', () => {
    filters.forEach((b) => b.classList.toggle('is-active', b === btn));
    active = btn.dataset.filter;
    update();
  }));
  searches.forEach((input) => input.addEventListener('input', () => {
    searches.forEach((other) => { if (other !== input) other.value = input.value; });
    update();
  }));
}

// Odhaczanie składników i kroków. Stan zostaje w przeglądarce po odświeżeniu strony.
const tickables = [...document.querySelectorAll('[data-tick]')];
if (tickables.length) {
  const key = `przepisomania:ticks:${window.location.pathname}`;
  const resetBtn = document.querySelector('[data-reset-ticks]');
  const read = () => {
    try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch { return new Set(); }
  };
  const save = () => {
    const done = tickables.flatMap((el, i) => (el.classList.contains('is-done') ? [i] : []));
    try {
      if (done.length) localStorage.setItem(key, JSON.stringify(done));
      else localStorage.removeItem(key);
    } catch { /* tryb prywatny lub brak miejsca: odhaczenia działają bez zapisu */ }
    if (resetBtn) resetBtn.hidden = done.length === 0;
  };
  const saved = read();
  tickables.forEach((el, i) => {
    const initial = saved.has(i);
    el.classList.toggle('is-done', initial);
    el.setAttribute('role', 'checkbox');
    el.setAttribute('aria-checked', String(initial));
    el.tabIndex = 0;
    const toggle = () => {
      const done = el.classList.toggle('is-done');
      el.setAttribute('aria-checked', String(done));
      save();
    };
    el.addEventListener('click', toggle);
    el.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); }
    });
  });
  if (resetBtn) {
    resetBtn.hidden = saved.size === 0;
    resetBtn.addEventListener('click', () => {
      tickables.forEach((el) => { el.classList.remove('is-done'); el.setAttribute('aria-checked', 'false'); });
      save();
    });
  }
}

// Druk.
document.querySelectorAll('[data-print]').forEach((btn) => btn.addEventListener('click', () => window.print()));

// Ekran nie gaśnie, gdy ręce są w kakao. Przeglądarka zwalnia blokadę po
// przełączeniu karty, więc po powrocie odnawiamy ją, jeśli była włączona.
const wakeBtn = document.querySelector('[data-wake]');
if (wakeBtn && 'wakeLock' in navigator) {
  let lock = null;
  let wanted = false;
  wakeBtn.hidden = false;
  wakeBtn.setAttribute('aria-pressed', 'false');
  const setState = (on) => {
    wakeBtn.setAttribute('aria-pressed', String(on));
    wakeBtn.textContent = on ? 'Ekran nie zgaśnie ✓' : 'Nie wygaszaj ekranu';
  };
  const acquire = async () => {
    try {
      lock = await navigator.wakeLock.request('screen');
      setState(true);
      lock.addEventListener('release', () => {
        lock = null;
        if (!wanted) setState(false);
      });
    } catch {
      wanted = false;
      setState(false);
    }
  };
  wakeBtn.addEventListener('click', async () => {
    if (wanted) {
      wanted = false;
      setState(false);
      if (lock) await lock.release();
      return;
    }
    wanted = true;
    await acquire();
  });
  document.addEventListener('visibilitychange', () => {
    if (wanted && !lock && document.visibilityState === 'visible') acquire();
  });
}
