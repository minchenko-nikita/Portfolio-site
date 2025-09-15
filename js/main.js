/* ===== FIXED HEADER: высота для отступа main и якорей ===== */
function applyHeaderHeight() {
	const header = document.querySelector('.header');
	if (!header) return;
	const h = header.offsetHeight;
	document.documentElement.style.setProperty('--header-h', `${h}px`);
}
window.addEventListener('load', applyHeaderHeight);
window.addEventListener('resize', applyHeaderHeight);

/* ===== REVEAL ===== */
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
	const io = new IntersectionObserver((entries, obs) => {
		entries.forEach(en => {
			if (en.isIntersecting) { en.target.classList.add('active'); obs.unobserve(en.target); }
		});
	}, { threshold: 0.1 });
	reveals.forEach(el => io.observe(el));
} else { reveals.forEach(el => el.classList.add('active')); }

/* ===== SMOOTH ANCHOR SCROLL (учёт высоты хедера) ===== */
function smoothScroll(targetId) {
	const el = document.querySelector(targetId);
	if (!el) return;
	const headerH = document.querySelector('.header')?.offsetHeight || 0;
	const y = el.getBoundingClientRect().top + window.scrollY - headerH;
	window.scrollTo({ top: y, behavior: 'smooth' });
}
document.addEventListener('click', (e) => {
	const link = e.target.closest('a[href^="#"]');
	if (!link) return;
	const href = link.getAttribute('href');
	if (href && href.length > 1) { e.preventDefault(); smoothScroll(href); }
});

/* ===== BACK TO TOP ===== */
const toTopBtn = document.querySelector('.to-top');
if (toTopBtn) {
	const toggleTop = () => (window.scrollY > 400 ? toTopBtn.classList.add('show') : toTopBtn.classList.remove('show'));
	window.addEventListener('scroll', toggleTop); toggleTop();
	toTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ===== ALBUM DATA (замени пути на свои локальные изображения) ===== */
const albumData = {
	portraits: [
		{ src: './image/portrait/1.jpg', alt: 'Портрет 1' },
		{ src: './image/portrait/2.jpg', alt: 'Портрет 2' },
		{ src: './image/portrait/3.jpg', alt: 'Портрет 3' },
		{ src: './image/portrait/4.jpg', alt: 'Портрет 4' },
	],
	studio: [
		{ src: './image/studio/1.jpg', alt: 'Студия 1' },
		{ src: './image/studio/2.jpg', alt: 'Студия 2' },
		{ src: './image/studio/3.jpg', alt: 'Студия 3' },
		{ src: './image/studio/4.jpg', alt: 'Студия 4' },
	],
	wedding: [
		{ src: './image/wedding/1.jpg', alt: 'Свадьба 1' },
		{ src: './image/wedding/2.jpg', alt: 'Свадьба 2' },
		{ src: './image/wedding/3.jpg', alt: 'Свадьба 3' },
		{ src: './image/wedding/4.jpg', alt: 'Свадьба 4' },
	]
};

/* ===== LIGHTBOX (3 видимых превью, стрелки, wheel-scroll, клавиатура, drag) ===== */
const lightbox = document.getElementById('lightbox');
const lightboxImg = lightbox?.querySelector('.lightbox__img');
const closeBtn = lightbox?.querySelector('.lightbox__close');
const prevBtn = lightbox?.querySelector('.lightbox__prev');
const nextBtn = lightbox?.querySelector('.lightbox__next');
const thumbsWrap = lightbox?.querySelector('.lightbox__thumbs');
const thumbsPrev = lightbox?.querySelector('.thumbs-prev');
const thumbsNext = lightbox?.querySelector('.thumbs-next');

let currentAlbum = [];
let currentIndex = 0;

function openLightboxFromAlbum(key, index = 0) {
	currentAlbum = albumData[key] || [];
	if (!currentAlbum.length || !lightboxImg) return;

	currentIndex = Math.max(0, Math.min(index, currentAlbum.length - 1));
	renderThumbs();
	setImageInstant(currentIndex);
	lightbox.classList.add('show');
	updateThumbsNavState();
}

function renderThumbs() {
	if (!thumbsWrap) return;
	thumbsWrap.innerHTML = '';
	currentAlbum.forEach((item, i) => {
		const btn = document.createElement('button');
		btn.className = 'lb-thumb';
		btn.type = 'button';
		btn.setAttribute('aria-label', `Открыть фото ${i + 1}`);
		btn.innerHTML = `<img src="${item.src}" alt="">`;
		btn.addEventListener('click', () => jumpTo(i));
		thumbsWrap.appendChild(btn);
	});
	updateActiveThumb();
	requestAnimationFrame(() => scrollActiveThumbIntoView({ instant: true }));
}

function updateActiveThumb() {
	if (!thumbsWrap) return;
	const nodes = thumbsWrap.querySelectorAll('.lb-thumb');
	nodes.forEach((n, i) => n.classList.toggle('is-active', i === currentIndex));
}

function getThumbStep() {
	const a = thumbsWrap?.children[0];
	const b = thumbsWrap?.children[1];
	if (a && b) return b.offsetLeft - a.offsetLeft;
	if (a) return a.getBoundingClientRect().width + 10; // fallback: 72 + gap
	return 82;
}

function scrollThumbsBy(steps) {
	if (!thumbsWrap) return;
	const stepPx = getThumbStep();
	thumbsWrap.scrollTo({ left: thumbsWrap.scrollLeft + steps * stepPx, behavior: 'smooth' });
	setTimeout(updateThumbsNavState, 180);
}

function updateThumbsNavState() {
	if (!thumbsWrap) return;
	const maxScroll = thumbsWrap.scrollWidth - thumbsWrap.clientWidth - 1;
	const atStart = thumbsWrap.scrollLeft <= 0;
	const atEnd = thumbsWrap.scrollLeft >= maxScroll;
	if (thumbsPrev) thumbsPrev.disabled = atStart;
	if (thumbsNext) thumbsNext.disabled = atEnd;
}

function scrollActiveThumbIntoView({ instant = false } = {}) {
	if (!thumbsWrap) return;
	const active = thumbsWrap.querySelector('.lb-thumb.is-active');
	if (!active) return;

	const wrapRect = thumbsWrap.getBoundingClientRect();
	const activeRect = active.getBoundingClientRect();
	const overRight = activeRect.right - wrapRect.right;
	const overLeft = wrapRect.left - activeRect.left;
	const behavior = instant ? 'auto' : 'smooth';

	if (overRight > 0) thumbsWrap.scrollTo({ left: thumbsWrap.scrollLeft + overRight + 2, behavior });
	else if (overLeft > 0) thumbsWrap.scrollTo({ left: thumbsWrap.scrollLeft - overLeft - 2, behavior });

	setTimeout(updateThumbsNavState, instant ? 0 : 180);
}

function setImageInstant(i) {
	currentIndex = i;
	const { src, alt } = currentAlbum[currentIndex];
	lightboxImg.src = src;
	lightboxImg.alt = alt || '';
	updateActiveThumb();
	scrollActiveThumbIntoView({ instant: true });
}

function animateTo(newIndex, dir) {
	const outClass = dir > 0 ? 'lb-out-left' : 'lb-out-right';
	const inStartClass = dir > 0 ? 'lb-in-right-start' : 'lb-in-left-start';

	const onOutEnd = () => {
		lightboxImg.removeEventListener('transitionend', onOutEnd);
		currentIndex = (newIndex + currentAlbum.length) % currentAlbum.length;

		const { src, alt } = currentAlbum[currentIndex];
		lightboxImg.src = src;
		lightboxImg.alt = alt || '';

		lightboxImg.classList.remove(outClass);
		lightboxImg.classList.add(inStartClass);
		void lightboxImg.offsetWidth; // reflow
		lightboxImg.classList.remove(inStartClass);

		updateActiveThumb();
		scrollActiveThumbIntoView();
	};

	lightboxImg.addEventListener('transitionend', onOutEnd);
	lightboxImg.classList.add(outClass);
}

function jumpTo(i) { if (i !== currentIndex) animateTo(i, i > currentIndex ? +1 : -1); }
function prevImage() { animateTo(currentIndex - 1, -1); }
function nextImage() { animateTo(currentIndex + 1, +1); }

function closeLightbox() {
	lightbox.classList.remove('show');
	currentAlbum = [];
	if (thumbsWrap) { thumbsWrap.innerHTML = ''; thumbsWrap.scrollLeft = 0; }
	updateThumbsNavState();
}

/* Кнопки лайтбокса */
closeBtn?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
prevBtn?.addEventListener('click', prevImage);
nextBtn?.addEventListener('click', nextImage);

/* Стрелки миниатюр */
thumbsPrev?.addEventListener('click', () => scrollThumbsBy(-1));
thumbsNext?.addEventListener('click', () => scrollThumbsBy(+1));

/* Горизонтальный скролл миниатюр колесом */
thumbsWrap?.addEventListener('wheel', (e) => {
	if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
		e.preventDefault();
		thumbsWrap.scrollLeft += e.deltaY;
		updateThumbsNavState();
	}
}, { passive: false });

/* Клавиатура */
document.addEventListener('keydown', (e) => {
	if (!lightbox.classList.contains('show')) return;
	if (e.key === 'ArrowLeft') prevImage();
	if (e.key === 'ArrowRight') nextImage();
	if (e.key === 'Escape') closeLightbox();
});

/* Drag / Swipe на большом фото */
let startX = 0, dragging = false;
function onPointerDown(x) { startX = x; dragging = true; }
function onPointerUp(x) {
	if (!dragging) return;
	dragging = false;
	const diff = x - startX;
	if (Math.abs(diff) > 50) (diff > 0 ? prevImage() : nextImage());
}
lightboxImg?.addEventListener('mousedown', (e) => onPointerDown(e.clientX));
window.addEventListener('mouseup', (e) => onPointerUp(e.clientX));
lightboxImg?.addEventListener('touchstart', (e) => onPointerDown(e.touches[0].clientX), { passive: true });
lightboxImg?.addEventListener('touchend', (e) => onPointerUp(e.changedTouches[0].clientX));

/* ===== КЛИК ПО ОБЛОЖКАМ АЛЬБОМОВ ===== */
document.querySelectorAll('.album').forEach(album => {
	const group = album.getAttribute('data-group');
	album.querySelector('.album__cover')?.addEventListener('click', () => openLightboxFromAlbum(group, 0));
});

/* ===== БУРГЕР-МЕНЮ (sidebar справа) ===== */
const burger = document.querySelector('.burger');
const nav = document.querySelector('.nav');

if (burger && nav) {
	burger.addEventListener('click', () => {
		burger.classList.toggle('active');
		nav.classList.toggle('open');
	});

	// Закрыть меню при клике на ссылку
	nav.querySelectorAll('a').forEach(link => {
		link.addEventListener('click', () => {
			burger.classList.remove('active');
			nav.classList.remove('open');
		});
	});
}