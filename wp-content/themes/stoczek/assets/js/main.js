// Stoczek 1929 - skrypt motywu (moduł ES). GSAP, ScrollTrigger, SplitText i Lenis ładowane wcześniej z assets/js/vendor.
const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.replace('no-js', 'js');
if (reduce) root.classList.add('no-motion');

/* Drawer menu (tablet i telefon): wjazd z prawej, pułapka fokusu, Esc, klik w tło lub link zamyka,
   blokada przewijania, hidden dopiero po animacji, fokus wraca na przycisk menu */
const Szuflada = {
	init() {
		const box = document.querySelector('[data-szuflada]');
		const open = document.querySelector('[data-szuflada-otworz]');
		if (!box || !open) return;
		const panel = box.querySelector('.szuflada__panel');
		const FOKUS = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';
		let timer = 0;
		const pulapka = (e) => {
			if (e.key === 'Escape') { zamknij(); return; }
			if (e.key !== 'Tab') return;
			const el = [...panel.querySelectorAll(FOKUS)];
			const first = el[0];
			const last = el[el.length - 1];
			if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
			else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
		};
		const otworz = () => {
			clearTimeout(timer);
			box.hidden = false;
			requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-open')));
			document.body.classList.add('menu-open');
			window.stoczekLenis?.stop();
			open.setAttribute('aria-expanded', 'true');
			document.addEventListener('keydown', pulapka);
			panel.querySelector(FOKUS)?.focus({ preventScroll: true });
		};
		const zamknij = () => {
			if (box.hidden) return;
			box.classList.remove('is-open');
			document.body.classList.remove('menu-open');
			window.stoczekLenis?.start();
			open.setAttribute('aria-expanded', 'false');
			document.removeEventListener('keydown', pulapka);
			timer = setTimeout(() => { box.hidden = true; }, reduce ? 200 : 480);
			open.focus({ preventScroll: true });
		};
		open.addEventListener('click', otworz);
		box.querySelectorAll('[data-szuflada-zamknij]').forEach((b) => b.addEventListener('click', zamknij));
		panel.querySelectorAll('a').forEach((a) => a.addEventListener('click', zamknij));
		/* Po powiększeniu okna do pełnego menu drawer znika */
		matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) zamknij(); });
	},
};

/* Karuzela pokoi: strzałki przesuwają o jedną kartę, licznik pokazuje widoczne karty, na krańcach strzałka gaśnie */
const Karuzela = {
	init() {
		const track = document.querySelector('[data-karuzela]');
		if (!track) return;
		const cards = [...track.children];
		const licznik = document.querySelector('[data-kar-licznik]');
		const wstecz = document.querySelector('[data-kar="-1"]');
		const dalej = document.querySelector('[data-kar="1"]');
		const krok = () => cards[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || '0');
		const ustaw = () => {
			const max = track.scrollWidth - track.clientWidth;
			const start = track.scrollLeft <= 2;
			const koniec = track.scrollLeft >= max - 2;
			/* Ostatnia widoczna karta: na końcu toru zawsze ostatnia, wcześniej pierwsza widoczna + liczba mieszczących się kart */
			const widac = Math.max(1, Math.floor((track.clientWidth + 2) / krok()));
			const od = koniec ? cards.length - widac + 1 : Math.round(track.scrollLeft / krok()) + 1;
			const doK = koniec ? cards.length : Math.min(cards.length, od + widac - 1);
			if (licznik) licznik.textContent = widac > 1 ? `${od}-${doK} / ${cards.length}` : `${od} / ${cards.length}`;
			if (wstecz) wstecz.disabled = start;
			if (dalej) dalej.disabled = koniec;
		};
		document.querySelectorAll('[data-kar]').forEach((b) => b.addEventListener('click', () => track.scrollBy({ left: Number(b.dataset.kar) * krok(), behavior: 'smooth' })));
		track.addEventListener('scroll', ustaw, { passive: true });
		/* Tab: karta z fokusem wjeżdża na ekran (inaczej fokus ląduje poza widokiem) */
		track.addEventListener('focusin', (e) => {
			const card = e.target.closest('[data-karuzela] > *');
			if (!card) return;
			const t = track.getBoundingClientRect();
			const c = card.getBoundingClientRect();
			if (c.left < t.left || c.right > t.right) track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
		});
		window.addEventListener('resize', ustaw, { passive: true });
		track.addEventListener('keydown', (e) => {
			if (e.key === 'ArrowRight') track.scrollBy({ left: krok(), behavior: 'smooth' });
			if (e.key === 'ArrowLeft') track.scrollBy({ left: -krok(), behavior: 'smooth' });
		});
		ustaw();
	},
};

/* Telefon w rogu: schowany, dopóki pasek dat w hero jest na ekranie */
const FabTel = {
	init() {
		const rez = document.querySelector('.hero .rez');
		if (!rez || !('IntersectionObserver' in window)) return;
		new IntersectionObserver(([en]) => document.body.classList.toggle('fab-schowany', en.isIntersecting)).observe(rez);
	},
};

/* Okno CookieYes (wtyczka): etykieta zamknięcia, rola okna dialogowego, fokus po otwarciu i Esc - poprawki dostępności */
const OknoZgod = {
	init() {
		const popraw = () => {
			document.querySelectorAll('[aria-label^="[cky_"]').forEach((el) => el.setAttribute('aria-label', 'Zamknij'));
			const okno = document.querySelector('.cky-preference-center');
			if (okno && !okno.hasAttribute('role')) {
				okno.setAttribute('role', 'dialog');
				okno.setAttribute('aria-modal', 'true');
				okno.setAttribute('aria-label', 'Ustawienia plików cookie');
			}
			const baner = document.querySelector('.cky-consent-bar');
			if (baner && !baner.hasAttribute('role')) {
				baner.setAttribute('role', 'region');
				baner.setAttribute('aria-label', 'Zgoda na pliki cookie');
			}
		};
		new MutationObserver(() => {
			popraw();
			const modal = document.querySelector('.cky-modal.cky-modal-open');
			if (modal && !modal.dataset.fokus) {
				modal.dataset.fokus = '1';
				modal.querySelector('.cky-preference-center')?.setAttribute('tabindex', '-1');
				requestAnimationFrame(() => modal.querySelector('button, [href]')?.focus());
			}
			if (!modal) document.querySelectorAll('.cky-modal[data-fokus]').forEach((m) => delete m.dataset.fokus);
		}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
		document.addEventListener('keydown', (e) => {
			if (e.key !== 'Escape') return;
			document.querySelector('.cky-modal.cky-modal-open .cky-btn-close')?.click();
		});
		popraw();
	},
};

/* Karta restauracji: podświetlenie bieżącej kategorii, wybór kategorii na telefonie */
const KartaNav = {
	init() {
		const nav = document.querySelector('[data-karta-nav]');
		if (!nav) return;
		const links = [...nav.querySelectorAll('a[href^="#"]')];
		let wstrzymaj = 0;
		const aktywna = (hash) => {
			links.forEach((a) => a.classList.toggle('is-active', a.hash === hash));
			nav.querySelector('a.is-active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		};
		/* Kliknięta kategoria od razu aktywna; obserwator wstrzymany na czas przewijania */
		links.forEach((a) => a.addEventListener('click', () => { aktywna(a.hash); wstrzymaj = Date.now() + 1200; }));
		const navH = (document.querySelector('[data-nav]')?.offsetHeight || 72) + nav.offsetHeight;
		const io = new IntersectionObserver((entries) => {
			if (Date.now() < wstrzymaj) return;
			entries.forEach((en) => { if (en.isIntersecting) aktywna(`#${en.target.id}`); });
		}, { rootMargin: `-${navH + 8}px 0px -55% 0px` });
		links.forEach((a) => { const t = document.querySelector(a.hash); if (t) io.observe(t); });
		nav.querySelector('[data-karta-wybor]')?.addEventListener('change', (e) => {
			const t = e.target.value && document.querySelector(e.target.value);
			if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
		});
	},
};

/* Kariera: „Aplikuj” przy ofercie ustawia stanowisko w formularzu */
const Aplikuj = {
	init() {
		document.querySelectorAll('[data-stanowisko]').forEach((a) => a.addEventListener('click', () => {
			const select = document.querySelector('#formularz select[name="topic"]');
			const opt = select && [...select.options].find((o) => o.text.startsWith(a.dataset.stanowisko));
			if (opt) select.value = opt.value;
		}));
	},
};

/* Pasek dat: wyjazd zawsze co najmniej dzień po przyjeździe */
const Terminy = {
	init() {
		document.querySelectorAll('form').forEach((form) => {
			const od = form.querySelector('input[type="date"][name="przyjazd"]');
			const doD = form.querySelector('input[type="date"][name="wyjazd"]');
			if (!od || !doD) return;
			const dzienPo = (v) => {
				const d = new Date(`${v}T12:00:00`);
				d.setDate(d.getDate() + 1);
				return d.toISOString().slice(0, 10);
			};
			od.addEventListener('change', () => {
				if (!od.value) return;
				const min = dzienPo(od.value);
				doD.min = min;
				if (!doD.value || doD.value < min) doD.value = min;
			});
		});
	},
};

/*
 * Analityka: zdarzenia do dataLayer. Nic nie wysyła samo - GTM (zgody.js) ładuje się dopiero po zgodzie
 * i wtedy przetwarza kolejkę. W parametrach tylko typy i miejsca, nigdy dane osobowe.
 * phone_click, email_click, phone_copy, email_copy, form_start, generate_lead (+ contact), job_application, booking_click, select_dates, room_view.
 */
const Analityka = {
	track(event, params = {}) {
		window.dataLayer = window.dataLayer || [];
		window.dataLayer.push({ event, ...params });
	},
	miejsce(el) {
		const nazwy = [
			['.szuflada', 'menu'], ['.nav', 'naglowek'], ['.fab-tel', 'przycisk_plywajacy'], ['.stopka', 'stopka'],
			['.cta-pas', 'pas_kontaktu'], ['.pokoj__rez', 'rezerwacja_pokoju'], ['.pokoj-k', 'karta_pokoju'],
			['.zapytanie', 'formularz'], ['.rez', 'pasek_dat'], ['.hero', 'hero'], ['.naglowek', 'naglowek_strony'],
		];
		for (const [sel, nazwa] of nazwy) if (el.closest(sel)) return nazwa;
		const sekcja = el.closest('section');
		return sekcja?.id || sekcja?.classList[0] || 'tresc';
	},
	init() {
		const hotel = document.querySelector('.fab-tel')?.getAttribute('href');
		const rodzajTel = (href) => (href === hotel ? 'noclegi' : 'restauracja');
		const formularz = (form) => form?.getAttribute('name') || 'formularz';

		document.addEventListener('click', (e) => {
			const a = e.target.closest('a[href]');
			if (!a) return;
			const href = a.getAttribute('href');
			if (href.startsWith('tel:')) this.track('phone_click', { link_location: this.miejsce(a), contact_type: rodzajTel(href) });
			else if (href.startsWith('mailto:')) this.track('email_click', { link_location: this.miejsce(a) });
			else if (a.classList.contains('btn') && (href.includes('#rezerwacja') || /\/noclegi\/?(\?|$)/.test(href))) this.track('booking_click', { link_location: this.miejsce(a) });
		});

		/* Skopiowany numer albo adres e-mail: porównanie zaznaczenia z linkami tel:/mailto: na stronie */
		document.addEventListener('copy', () => {
			const sel = window.getSelection();
			const tekst = String(sel || '').replace(/\s+/g, '');
			if (tekst.length < 6) return;
			const cyfry = tekst.replace(/\D/g, '');
			const pasuje = (a) => {
				const href = a.getAttribute('href');
				if (href.startsWith('tel:')) return cyfry.length >= 9 && href.replace(/\D/g, '').endsWith(cyfry.slice(-9));
				return tekst.toLowerCase().includes(href.slice(7).toLowerCase());
			};
			/* Najpierw link, w którym faktycznie zaznaczono tekst (właściwe miejsce), potem dowolny pasujący */
			const wezel = sel?.anchorNode;
			const wZaznaczeniu = (wezel?.nodeType === 1 ? wezel : wezel?.parentElement)?.closest('a[href^="tel:"], a[href^="mailto:"]');
			const a = wZaznaczeniu && pasuje(wZaznaczeniu) ? wZaznaczeniu : [...document.querySelectorAll('a[href^="tel:"], a[href^="mailto:"]')].find(pasuje);
			if (!a) return;
			const href = a.getAttribute('href');
			if (href.startsWith('tel:')) this.track('phone_copy', { link_location: this.miejsce(a), contact_type: rodzajTel(href) });
			else this.track('email_copy', { link_location: this.miejsce(a) });
		});

		const zaczete = new WeakSet();
		document.addEventListener('focusin', (e) => {
			const form = e.target.closest('.wpcf7 form');
			if (!form || zaczete.has(form)) return;
			zaczete.add(form);
			this.track('form_start', { form_type: formularz(form) });
		});
		/* Lead tylko po faktycznym wysłaniu maila przez Contact Form 7 (nie po samym kliknięciu) */
		document.addEventListener('wpcf7mailsent', (e) => {
			const form_type = formularz(e.target.querySelector('form') || e.target.closest('form') || e.target);
			/* Zgłoszenie o pracę to nie lead sprzedażowy: osobne zdarzenie, bez „contact” (nie zawyża konwersji Ads) */
			if (form_type === 'kariera') {
				this.track('job_application', { form_type });
				return;
			}
			this.track('generate_lead', { form_type });
			/* Zgodność z obecnym kontenerem GTM-NRGKFXGG: formularz_send i konwersja Ads startują na zdarzeniu „contact” */
			this.track('contact', { form_type });
		});

		document.querySelector('.rez')?.addEventListener('submit', (e) => {
			const f = e.currentTarget;
			const od = new Date(f.przyjazd.value);
			const doD = new Date(f.wyjazd.value);
			const noce = Math.round((doD - od) / 86400000);
			this.track('select_dates', { nights: Number.isFinite(noce) ? noce : 0, guests: Number(f.osoby.value) || 0 });
		});

		if (document.body.classList.contains('single-pokoj')) {
			this.track('room_view', { room_name: document.querySelector('h1')?.textContent.trim() || '' });
		}
	},
};

/* Pokaz zdjęć w hero: przenikanie co 6 s, pauza przyciskiem, przy kursie nad paskiem dat i poza ekranem */
const Slider = {
	init() {
		const box = document.querySelector('[data-slider]');
		if (!box) return;
		const slides = [...box.children];
		if (slides.length < 2) return;
		const btn = document.querySelector('[data-slider-pauza]');
		const licznik = document.querySelector('[data-slider-licznik]');
		const pasek = document.querySelector('[data-slider-pasek]');
		const czas = 6000;
		const total = String(slides.length).padStart(2, '0');
		let i = 0;
		let timer = 0;
		let pauza = reduce;
		const pokaz = (n) => {
			/* Wychodzące zdjęcie dalej się przybliża, aż zniknie (bez skoku skali) */
			const stary = slides[i];
			stary.classList.add('is-wychodzi');
			setTimeout(() => stary.classList.remove('is-wychodzi'), 1300);
			stary.classList.remove('is-active');
			i = (n + slides.length) % slides.length;
			const img = slides[i].querySelector('img');
			if (img) img.loading = 'eager';
			slides[i].classList.add('is-active');
			if (licznik) licznik.textContent = `${String(i + 1).padStart(2, '0')} / ${total}`;
			start();
		};
		const start = () => {
			clearTimeout(timer);
			if (pasek) {
				pasek.style.transition = 'none';
				pasek.style.transform = 'scaleX(0)';
			}
			if (pauza || document.hidden) return;
			if (pasek) {
				void pasek.offsetWidth;
				pasek.style.transition = `transform ${czas}ms linear`;
				pasek.style.transform = 'scaleX(1)';
			}
			timer = setTimeout(() => pokaz(i + 1), czas);
		};
		btn?.addEventListener('click', () => {
			pauza = !pauza;
			btn.setAttribute('aria-pressed', String(pauza));
			btn.setAttribute('aria-label', pauza ? 'Wznów pokaz zdjęć' : 'Zatrzymaj pokaz zdjęć');
			box.classList.toggle('is-pauza', pauza);
			start();
		});
		if (reduce && btn) {
			btn.setAttribute('aria-pressed', 'true');
			btn.setAttribute('aria-label', 'Wznów pokaz zdjęć');
		}
		document.addEventListener('visibilitychange', start);
		/* Kolejne zdjęcia dociągamy w tle, gdy strona już stoi */
		window.addEventListener('load', () => slides.forEach((s) => { const img = s.querySelector('img'); if (img) img.loading = 'eager'; }), { once: true });
		start();
	},
};

/* Hotres: kalendarz rezerwacji w kontenerze z data-hotres (skrypt Hotres dołącza motyw tylko tam, gdzie trzeba) */
const Hotres = {
	init() {
		const box = document.querySelector('[data-hotres]');
		if (!box) return;
		const start = () => {
			if (typeof window.createHotres !== 'function') return false;
			box.innerHTML = '';
			window.createHotres({ oid: Number(box.dataset.hotres), lang: box.dataset.hotresLang || 'pl' }, box.id);
			/* Ramka Hotres nie ma tytułu - nadajemy go, gdy się pojawi (czytniki ekranu) */
			const nazwij = () => box.querySelectorAll('iframe:not([title])').forEach((f) => f.setAttribute('title', 'Kalendarz rezerwacji Hotres'));
			nazwij();
			new MutationObserver(nazwij).observe(box, { childList: true, subtree: true });
			return true;
		};
		if (start()) return;
		window.addEventListener('load', start, { once: true });
	},
};

/* Galeria: powiększenie w oknie dialogowym, strzałki i klawiatura */
const Galeria = {
	init() {
		const links = [...document.querySelectorAll('[data-galeria-el]')];
		const dialog = document.querySelector('[data-lightbox]');
		if (!links.length || !dialog) return;
		const img = dialog.querySelector('[data-lightbox-img]');
		const licznik = dialog.querySelector('[data-lightbox-licznik]');
		let i = 0;
		const pokaz = (n) => {
			i = (n + links.length) % links.length;
			img.src = links[i].href;
			img.alt = links[i].querySelector('img')?.alt ?? '';
			if (licznik) licznik.textContent = `${i + 1} / ${links.length}`;
		};
		links.forEach((a, k) => a.addEventListener('click', (e) => {
			e.preventDefault();
			pokaz(k);
			dialog.showModal();
		}));
		dialog.querySelectorAll('[data-lightbox-krok]').forEach((b) => b.addEventListener('click', () => pokaz(i + Number(b.dataset.lightboxKrok))));
		dialog.querySelector('[data-lightbox-zamknij]').addEventListener('click', () => dialog.close());
		dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
		dialog.addEventListener('keydown', (e) => {
			if (e.key === 'ArrowRight') pokaz(i + 1);
			if (e.key === 'ArrowLeft') pokaz(i - 1);
		});
		dialog.addEventListener('close', () => links[i].focus());
	},
};

/* Filmy: zajawka bez dźwięku gra tylko na ekranie (nie przy ograniczonym ruchu ani oszczędzaniu danych), pełny film w oknie */
const Film = {
	pion: window.matchMedia('(orientation: portrait) and (max-width: 760px)'),
	init() {
		const petle = [...document.querySelectorAll('[data-film-petla]')];
		const oszczedzaj = navigator.connection?.saveData === true;
		petle.forEach((v) => {
			if (this.pion.matches && v.dataset.posterPion) v.poster = v.dataset.posterPion;
		});
		if (!reduce && !oszczedzaj && petle.length) {
			const io = new IntersectionObserver((entries) => entries.forEach((en) => {
				const v = en.target;
				if (en.isIntersecting) {
					if (!v.src) v.src = (this.pion.matches && v.dataset.srcPion) || v.dataset.src;
					v.play().catch(() => {});
				} else if (v.src) {
					v.pause();
				}
			}), { threshold: 0.25 });
			petle.forEach((v) => io.observe(v));
		}
		this.okno();
	},
	okno() {
		const dialog = document.querySelector('[data-film-okno]');
		const przyciski = document.querySelectorAll('[data-film-otworz]');
		if (!dialog || !przyciski.length) return;
		const wideo = dialog.querySelector('[data-film-pelny]');
		const tytul = dialog.querySelector('[data-film-tytul]');
		let zrodlo = null;
		let start = false;
		przyciski.forEach((b) => b.addEventListener('click', () => {
			zrodlo = b;
			start = false;
			const pion = this.pion.matches && b.dataset.srcPion;
			dialog.classList.toggle('is-pion', Boolean(pion));
			wideo.poster = b.dataset.poster || '';
			wideo.src = pion ? b.dataset.srcPion : b.dataset.src;
			tytul.textContent = b.dataset.title || '';
			dialog.showModal();
			window.stoczekLenis?.stop();
			wideo.play().catch(() => {});
		}));
		wideo.addEventListener('play', () => {
			if (start) return;
			start = true;
			Analityka.track('video_start', { video_title: zrodlo?.dataset.title ?? '', link_location: zrodlo ? Analityka.miejsce(zrodlo) : '' });
		});
		wideo.addEventListener('ended', () => Analityka.track('video_complete', { video_title: zrodlo?.dataset.title ?? '' }));
		const zamknij = () => dialog.close();
		dialog.querySelector('[data-film-zamknij]').addEventListener('click', zamknij);
		dialog.addEventListener('click', (e) => { if (e.target === dialog) zamknij(); });
		dialog.addEventListener('close', () => {
			wideo.pause();
			wideo.removeAttribute('src');
			wideo.load();
			window.stoczekLenis?.start();
			zrodlo?.focus();
		});
	},
};

/* Wejścia elementów i kadrów (bez JS wszystko widoczne) */
const Wejscia = {
	init() {
		const io = new IntersectionObserver((entries) => {
			entries.forEach((en) => {
				if (!en.isIntersecting) return;
				en.target.classList.add('is-in', 'is-wchodzi');
				setTimeout(() => en.target.classList.remove('is-wchodzi'), 1400);
				io.unobserve(en.target);
			});
		}, { rootMargin: '0px 0px -10% 0px' });
		document.querySelectorAll('.kadr').forEach((el) => io.observe(el));
	},
};

const animacje = () => {
	const { gsap, ScrollTrigger, SplitText } = window;
	const loader = document.querySelector('.loader');
	if (!gsap || !ScrollTrigger || reduce) {
		document.querySelectorAll('.kadr').forEach((el) => el.classList.add('is-in'));
		loader?.remove();
		return;
	}
	Wejscia.init();
	gsap.registerPlugin(ScrollTrigger, SplitText);

	if (window.Lenis) {
		const lenis = new window.Lenis({ lerp: 0.1 });
		window.stoczekLenis = lenis;
		lenis.on('scroll', ScrollTrigger.update);
		gsap.ticker.add((time) => lenis.raf(time * 1000));
		gsap.ticker.lagSmoothing(0);
	}

	const nav = document.querySelector('[data-nav]');
	if (nav && document.body.classList.contains('home')) {
		ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => nav.classList.toggle('is-solid', self.scroll() > 80) });
	}

	/* Jedna reguła wejść na wszystkich stronach: tytuły z maski, bloki i karty łagodnie z dołu (batch) */
	const WEJSCIA = '.naglowek__txt > p, .sekcja__tresc, .sekcja__media, .sekcja__punkty > li, .pokoj-k, .wpis-k, .praca__oferta, .kontakt2__karta, .kontakt2__form, .spa__wstep-tekst, .spa__wstep-foto, .spa__strefa, .karta__wstep-tekst, .karta__grupa, .galeria__grupa h2, .dokument__tresc section, .cta-pas, .zapytanie__ramka, .spa__rez, .kontakt2__dojazd, .termin';
	document.querySelectorAll(WEJSCIA).forEach((el) => { if (!el.closest('[data-wejscie]') && !el.querySelector('[data-wejscie]')) el.setAttribute('data-wejscie', ''); });
	document.querySelectorAll('.naglowek h1').forEach((el) => el.setAttribute('data-linie', ''));
	document.querySelectorAll('[data-linie]').forEach((el) => {
		if (el.closest('.hero')) return;
		const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true, onSplit: (sp) => gsap.from(sp.lines, { yPercent: 100, duration: 0.9, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 90%', once: true } }) });
		return split;
	});
	gsap.set('[data-wejscie]', { autoAlpha: 0, y: 24 });
	ScrollTrigger.batch('[data-wejscie]', {
		start: 'top 92%',
		once: true,
		onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06, overwrite: true }),
	});
	/* Otwarcie „Czytaj dalej” zmienia wysokość strony - przelicz punkty startu */
	document.addEventListener('toggle', (e) => { if (e.target.matches?.('details')) ScrollTrigger.refresh(); }, true);
	document.querySelectorAll('[data-paralaksa]').forEach((box) => {
		const img = box.querySelector('img');
		if (img) gsap.fromTo(img, { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
	});

	if (!loader) return;
	/* Plansza tylko przy pierwszym wejściu w sesji; kolejne wejścia od razu pokazują hero */
	let byl = false;
	try { byl = sessionStorage.getItem('stoczek-intro') === '1'; sessionStorage.setItem('stoczek-intro', '1'); } catch { /* prywatny tryb */ }
	if (byl) {
		loader.remove();
		gsap.from(['.hero__sub', '.rez', '.hero__ster'], { y: 20, autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08 });
		window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
		return;
	}
	const heroLines = SplitText.create('.hero h1', { type: 'lines', mask: 'lines', linesClass: 'split-line' }).lines;
	const szczyt = loader.querySelector('.loader__szczyt path');
	const dl = szczyt.getTotalLength();
	gsap.set(szczyt, { strokeDasharray: dl, strokeDashoffset: dl });
	/* Plansza ok. 1,2 s; treść hero czytelna do ok. 1,6 s; zdjęcie ma jeden ruch (wolne przybliżenie z CSS) */
	gsap.timeline()
		.to(szczyt, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' })
		.from('.loader__logo', { autoAlpha: 0, y: 10, duration: 0.45, ease: 'power3.out' }, 0.15)
		.to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'power3.inOut' }, 0.65)
		.from(heroLines, { yPercent: 100, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 1.0)
		.from(['.hero__sub', '.rez', '.hero__ster'], { y: 20, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, 1.1)
		.set(loader, { display: 'none' });

	window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
};

/* Biblioteki (defer) wykonują się przed DOMContentLoaded; moduł może ruszyć wcześniej, więc czekamy na nie. */
const bibliotekiGotowe = () => new Promise((resolve) => {
	if (window.gsap || document.readyState === 'complete') {
		resolve();
		return;
	}
	document.addEventListener('DOMContentLoaded', () => resolve(), { once: true });
});

Analityka.init();
Szuflada.init();
Karuzela.init();
Terminy.init();
FabTel.init();
KartaNav.init();
Aplikuj.init();
OknoZgod.init();
Slider.init();
Hotres.init();
Galeria.init();
Film.init();
Promise.all([bibliotekiGotowe(), document.fonts.ready]).then(animacje);
