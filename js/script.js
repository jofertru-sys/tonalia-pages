const siteRoot = new URL('../', document.currentScript.src);

function resolveSiteComponentLinks(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    for (const attribute of ['href', 'src']) {
        for (const element of template.content.querySelectorAll(`[${attribute}^="/"]:not([${attribute}^="//"])`)) {
            const path = element.getAttribute(attribute).slice(1);
            element.setAttribute(attribute, new URL(path || './', siteRoot).href);
        }
    }
    return template.innerHTML;
}

// Physics of Interface: cubic-bezier(0.16, 1, 0.3, 1) for "organic and heavy" movement.

// The Contrast: Scroll-triggered animation
window.addEventListener('scroll', () => {
    const contrastSection = document.querySelector('.contrast-section');
    if (!contrastSection) return;
    const sectionTop = contrastSection.getBoundingClientRect().top;
    const viewportHeight = window.innerHeight;

    if (sectionTop < viewportHeight / 1.5) {
        contrastSection.classList.add('revealed');
    } else {
        contrastSection.classList.remove('revealed');
    }
});

// The Methodology: Vertical timeline with connecting lines that illuminate on scroll
window.addEventListener('scroll', () => {
    const timelineItems = document.querySelectorAll('.timeline-item');
    const viewportHeight = window.innerHeight;

    timelineItems.forEach(item => {
        const itemTop = item.getBoundingClientRect().top;
        if (itemTop < viewportHeight / 1.5) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
});

// Superpower cards hover effect
document.querySelectorAll('.superpower-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x / rect.width * 100}%`);
        card.style.setProperty('--mouse-y', `${y / rect.height * 100}%`);
    });
});

// Function to initialize navbar scroll state (moved from index.html)
function initNavbarScrollState() {
  const navbarContainer = document.querySelector('#navbar-container');
  if (!navbarContainer) return;
  if (navbarContainer.dataset.scrollStateInitialized === 'true') {
    navbarContainer.classList.toggle('is-scrolled', window.scrollY > 8);
    return;
  }

  const handleScroll = () => {
    navbarContainer.classList.toggle('is-scrolled', window.scrollY > 8);
  };

  navbarContainer.dataset.scrollStateInitialized = 'true';
  handleScroll(); // Set initial state
  window.addEventListener('scroll', handleScroll, { passive: true });
}

function closeNavbarMobileMenu() {
  const navbarContainer = document.querySelector('#navbar-container');
  const toggle = navbarContainer ? navbarContainer.querySelector('.mobile-menu-toggle') : null;
  const menu = navbarContainer ? navbarContainer.querySelector('#mobile-menu') : null;
  if (!toggle || !menu) return;

  toggle.setAttribute('aria-expanded', 'false');
  menu.hidden = true;
  menu.classList.remove('is-open');
}

function initNavbarDisclosures(navbarContainer) {
  const disclosures = [...navbarContainer.querySelectorAll('.tonalia-nav-disclosure')];
  const closeOthers = (except = null) => disclosures.forEach(item => { if (item !== except) item.open = false; });
  disclosures.forEach(item => item.addEventListener('toggle', () => {
    if (item.open) closeOthers(item);
  }));
  navbarContainer.addEventListener('click', event => {
    if (event.target.closest('.tonalia-nav-panel a')) closeOthers();
    if (event.target.closest('.mobile-menu-toggle')) closeOthers();
  });
  document.addEventListener('click', event => {
    if (!navbarContainer.contains(event.target)) closeOthers();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = disclosures.find(item => item.open);
    if (open) { open.open = false; open.querySelector('summary').focus(); }
  });
  const field = navbarContainer.querySelector('#tonalia-nav-search-input');
  if (field) {
    const entries = [...navbarContainer.querySelectorAll('.tonalia-nav-search-results li')];
    const empty = navbarContainer.querySelector('.tonalia-nav-search-empty');
    const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    field.addEventListener('input', () => {
      const q = normalize(field.value.trim());
      let count = 0;
      entries.forEach(item => {
        item.hidden = !normalize(item.textContent).includes(q);
        if (!item.hidden) count++;
      });
      empty.hidden = count > 0;
    });
  }
}

function initMobileNavbarMenu() {
  const navbarContainer = document.querySelector('#navbar-container');
  if (!navbarContainer || navbarContainer.dataset.mobileMenuInitialized === 'true') return;

  const toggle = navbarContainer.querySelector('.mobile-menu-toggle');
  const menu = navbarContainer.querySelector('#mobile-menu');
  if (!toggle || !menu) return;

  navbarContainer.dataset.mobileMenuInitialized = 'true';
  initNavbarDisclosures(navbarContainer);

  menu.hidden = true;
  toggle.setAttribute('aria-expanded', 'false');

  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    if (isOpen) {
      closeNavbarMobileMenu();
      return;
    }

    toggle.setAttribute('aria-expanded', 'true');
    menu.hidden = false;
    menu.classList.add('is-open');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeNavbarMobileMenu();
    }
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      closeNavbarMobileMenu();
    });
  });
}

function initContactModal() {
    const contactModal = document.getElementById('contact-modal');
    const closeModalButton = document.getElementById('close-modal');
    const modalCard = contactModal ? contactModal.querySelector('.glass') : null;
    const modalTriggerSelector = [
        '#schedule-consultation-btn',
        '[data-contact-modal-trigger]'
    ].join(', ');

    if (document.documentElement.dataset.contactModalTriggerInitialized === 'true') return;
    document.documentElement.dataset.contactModalTriggerInitialized = 'true';

    let closeTimer = null;

    const openModal = (event) => {
        if (!contactModal || !modalCard) return;
        if (event) event.preventDefault();
        closeNavbarMobileMenu();
        clearTimeout(closeTimer);

        contactModal.setAttribute('aria-hidden', 'false');
        contactModal.setAttribute('aria-modal', 'true');
        contactModal.classList.remove('hidden');
        contactModal.classList.remove('opacity-0');
        document.body.style.overflow = 'hidden';

        requestAnimationFrame(() => {
            contactModal.classList.add('opacity-100');
            contactModal.style.opacity = '1';
            modalCard.classList.remove('-translate-y-4', 'opacity-0');
            modalCard.style.opacity = '1';
            modalCard.style.transform = 'translateY(0)';
        });
    };

    const closeModal = () => {
        document.body.style.overflow = '';
        if (!contactModal || !modalCard) return;
        if (contactModal.classList.contains('hidden')) return;

        contactModal.classList.remove('opacity-100');
        contactModal.classList.add('opacity-0');
        contactModal.style.opacity = '0';
        modalCard.classList.add('-translate-y-4', 'opacity-0');
        modalCard.style.opacity = '0';
        modalCard.style.transform = 'translateY(-1rem)';

        closeTimer = setTimeout(() => {
            contactModal.classList.add('hidden');
            contactModal.setAttribute('aria-hidden', 'true');
            contactModal.setAttribute('aria-modal', 'false');
            document.body.style.overflow = '';
        }, 300);
    };

    document.addEventListener('click', (event) => {
        const trigger = event.target.closest(modalTriggerSelector);

        if (trigger) {
            openModal(event);
        }
    });

    if (contactModal) {
        contactModal.dataset.initialized = 'true';
    }

    if (closeModalButton) {
        closeModalButton.addEventListener('click', closeModal);
    }

    if (contactModal) {
        contactModal.addEventListener('click', (event) => {
            if (event.target === contactModal) {
                closeModal();
            }
        });
    }

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeModal();
        }
    });
}

function initHeroTitleTypewriter() {
    const title = document.querySelector('.hero-title-typewriter');
    if (!title || title.dataset.typewriterInitialized === 'true') return;

    const segments = Array.from(title.querySelectorAll('[data-hero-typewriter-segment]'));
    if (!segments.length) return;

    title.dataset.typewriterInitialized = 'true';
    const fullText = segments.map((segment) => segment.textContent).join('');
    title.setAttribute('aria-label', fullText);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
        title.classList.add('is-complete');
        return;
    }

    const finalHeight = title.getBoundingClientRect().height;
    if (finalHeight > 0) {
        title.style.setProperty('--hero-title-height', `${finalHeight}px`);
    }

    const segmentText = segments.map((segment) => segment.textContent);
    segments.forEach((segment) => {
        segment.textContent = '';
        segment.setAttribute('aria-hidden', 'true');
    });

    title.classList.add('is-typing');

    const characters = [];
    segmentText.forEach((text, segmentIndex) => {
        Array.from(text).forEach((character) => {
            characters.push({ character, segmentIndex });
        });
    });

    const typeNextCharacter = (index = 0) => {
        if (index >= characters.length) {
            title.classList.remove('is-typing');
            title.classList.add('is-complete');
            segments.forEach((segment) => segment.removeAttribute('aria-hidden'));
            return;
        }

        const { character, segmentIndex } = characters[index];
        segments[segmentIndex].textContent += character;

        const baseDelay = character === ' ' ? 36 : 58;
        const punctuationDelay = /[.]/.test(character) ? 180 : 0;
        window.setTimeout(() => typeNextCharacter(index + 1), baseDelay + punctuationDelay);
    };

    window.setTimeout(() => typeNextCharacter(), 280);
}


document.addEventListener('DOMContentLoaded', () => {
    initHeroTitleTypewriter();
    initContactModal();
});
