
/**
 * Blanc Modal — Lightweight modal manager.
 *
 * Exposes the `BlancModal` class on `window.BlancModal` and auto-initializes
 * an instance at `window.blancModal` on DOMContentLoaded. Supports four trigger
 * types (page_load, scroll, exit_intent, floating), gallery navigation with
 * optional Embla Carousel, frequency control, and lifecycle callbacks.
 *
 * @module BlancModal
 * @package blanc-modals
 */
(() => {
    /**
     * BlancModal: lightweight modal manager using data attributes and BEM classes.
     * Triggers: [data-blanc-modal-open="id"], Close: [data-blanc-modal-close], Overlay click
     * Supports: Regular popup, Exit intent popup, Floating form
     */
    class BlancModal {
        /**
         * Create a new BlancModal instance.
         *
         * @param {Object} options Configuration overrides merged with defaults.
         * @param {boolean} [options.closeOnBgClick=true]  Close modal on overlay click.
         * @param {boolean} [options.enableEscapeKey=true]  Close modal on Escape key.
         * @param {number}  [options.fadeDuration=200]      Fade animation duration in ms.
         * @param {Object}  [options.gallery]               Gallery/carousel configuration.
         * @param {Object}  [options.callbacks]             Lifecycle callback functions.
         */
        constructor(options = {}) {
            const defaults = {
                closeOnBgClick: true,
                closeOnContentClick: false,
                enableEscapeKey: true,
                fixedContentPos: false,
                alignTop: false,
                focus: null,
                removalDelay: 0,
                preloader: false,
                fadeDuration: 200,
                gallery: {
                    enabled: false,
                    selector: '[data-blanc-modal-gallery]',
                    useEmbla: false,
                    emblaViewport: '.embla',
                    emblaOptions: {},
                },
                callbacks: {
                    beforeOpen: null,
                    afterOpen: null,
                    beforeClose: null,
                    afterClose: null,
                    change: null,
                }
            };

            this.opts = this._merge(defaults, options);
            this.activeModal = null;
            this.galleryIndex = -1;
            this.galleryGroup = null;
            this._exitIntentBound = false;
            this._exitIntentModals = [];

            this.bindEvents();
        }

        /**
         * Open a modal by ID string or DOM element reference.
         *
         * @param {string|HTMLElement} idOrEl Modal identifier or element.
         * @param {Object}             [ctx]  Context object (e.g. { trigger }).
         */
        open(idOrEl, ctx = {}) {
            const modal = typeof idOrEl === 'string'
                ? document.querySelector(`[data-blanc-modal="${idOrEl}"]`)
                : idOrEl;

            if (!modal) return;

            this._callback('beforeOpen', { id: this._getId(modal), modal, ...ctx });

            if (!this.opts.fixedContentPos) {
                // Don't lock body scroll for floating modals
                if (!modal.classList.contains('blancModal--floating')) {
                    document.body.style.overflow = 'hidden';
                }
            }

            modal.classList.toggle('is-align-top', !!this.opts.alignTop);
            modal.classList.add('is-open', 'fade-in');
            modal.setAttribute('aria-hidden', 'false');
            this.activeModal = modal;

            setTimeout(() => {
                modal.classList.remove('fade-in');
            }, this.opts.fadeDuration);

            if (this.opts.focus) {
                const focusEl = modal.querySelector(this.opts.focus);
                if (focusEl) focusEl.focus({ preventScroll: true });
            } else {
                const firstInteractive = modal.querySelector('[data-blanc-modal-close], button, a, input, select, textarea, [tabindex]:not([tabindex="-1"])');
                if (firstInteractive) firstInteractive.focus({ preventScroll: true });
            }

            if (this.opts.preloader) {
                modal.classList.add('is-loading');
                setTimeout(() => modal.classList.remove('is-loading'), 100);
            }

            if (this.opts.gallery?.enabled) {
                const trigger = ctx.trigger || null;
                if (trigger) {
                    const group = this._getGalleryGroup(trigger);
                    const items = this._getGalleryItems(group);
                    this.galleryGroup = group;
                    this.galleryIndex = items.findIndex(el => el.dataset.blancModalOpen === this._getId(modal));
                }

                if (this.opts.gallery.useEmbla && window.EmblaCarousel) {
                    this._initEmbla(modal);
                    if (this.galleryIndex >= 0 && modal._embla) {
                        modal._embla.scrollTo(this.galleryIndex, true);
                    }
                }
            }

            this._callback('afterOpen', { id: this._getId(modal), modal, ...ctx });
        }

        /**
         * Close a modal element with optional fade-out animation.
         *
         * @param {HTMLElement} modal The modal DOM element to close.
         * @param {Object}      [ctx] Context object (e.g. { trigger }).
         */
        close(modal, ctx = {}) {
            if (!modal) return;

            this._callback('beforeClose', { id: this._getId(modal), modal, ...ctx });

            modal.classList.add('fade-out', 'is-removing');

            const performClose = () => {
                modal.classList.remove('is-open', 'is-removing', 'is-align-top', 'fade-out');
                modal.setAttribute('aria-hidden', 'true');
                if (!this.opts.fixedContentPos && !modal.classList.contains('blancModal--floating')) {
                    document.body.style.overflow = '';
                }
                if (this.activeModal === modal) {
                    this.activeModal = null;
                }
                this._callback('afterClose', { id: this._getId(modal), modal, ...ctx });
            };

            if (this.opts.removalDelay > 0) {
                setTimeout(performClose, this.opts.removalDelay);
            } else {
                performClose();
            }
        }

        /** Navigate to the next item in the gallery. */
        next() {
            if (!this.opts.gallery?.enabled) return;
            if (this.activeModal && this.opts.gallery.useEmbla && this.activeModal._embla) {
                this.activeModal._embla.scrollNext();
                return;
            }
            if (this.galleryGroup == null) return;
            const items = this._getGalleryItems(this.galleryGroup);
            if (items.length === 0) return;
            this.galleryIndex = (this.galleryIndex + 1) % items.length;
            const nextId = items[this.galleryIndex].dataset.blancModalOpen;
            this._changeTo(nextId, { trigger: items[this.galleryIndex], direction: 'next' });
        }

        /** Navigate to the previous item in the gallery. */
        prev() {
            if (!this.opts.gallery?.enabled) return;
            if (this.activeModal && this.opts.gallery.useEmbla && this.activeModal._embla) {
                this.activeModal._embla.scrollPrev();
                return;
            }
            if (this.galleryGroup == null) return;
            const items = this._getGalleryItems(this.galleryGroup);
            if (items.length === 0) return;
            this.galleryIndex = (this.galleryIndex - 1 + items.length) % items.length;
            const prevId = items[this.galleryIndex].dataset.blancModalOpen;
            this._changeTo(prevId, { trigger: items[this.galleryIndex], direction: 'prev' });
        }

        /* ── Auto-trigger system for WordPress-rendered modals ── */

        /**
         * Initialize auto-trigger handlers from WordPress-rendered modal configs.
         *
         * Each config object should have: { id, postId, type, frequency, delay?, scroll?, position? }.
         *
         * @param {Object[]} configs Array of modal configuration objects from `window.BlancModalConfigs`.
         */
        initAutoTriggers(configs) {
            if (!configs || !configs.length) return;

            configs.forEach(cfg => {
                if (this._shouldSkip(cfg)) return;

                switch (cfg.type) {
                    case 'page_load':
                        this._triggerPageLoad(cfg);
                        break;
                    case 'scroll':
                        this._triggerScroll(cfg);
                        break;
                    case 'exit_intent':
                        this._triggerExitIntent(cfg);
                        break;
                    case 'floating':
                        this._triggerFloating(cfg);
                        break;
                }
            });
        }

        /** @private Trigger a page_load modal after the configured delay. */
        _triggerPageLoad(cfg) {
            const delay = (cfg.delay || 0) * 1000;
            setTimeout(() => {
                if (this._shouldSkip(cfg)) return;
                this.open(cfg.id);
                this._markShown(cfg);
            }, delay);
        }

        /** @private Trigger a scroll modal when the user scrolls past the threshold %. */
        _triggerScroll(cfg) {
            const threshold = cfg.scroll || 50;
            let triggered = false;

            const handler = () => {
                if (triggered) return;
                const scrollTop = window.scrollY || document.documentElement.scrollTop;
                const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
                if (docHeight <= 0) return;
                const percent = (scrollTop / docHeight) * 100;

                if (percent >= threshold) {
                    triggered = true;
                    if (this._shouldSkip(cfg)) {
                        window.removeEventListener('scroll', handler);
                        return;
                    }
                    this.open(cfg.id);
                    this._markShown(cfg);
                    window.removeEventListener('scroll', handler);
                }
            };

            window.addEventListener('scroll', handler, { passive: true });
        }

        /** @private Trigger an exit-intent modal when the cursor leaves the viewport top. */
        _triggerExitIntent(cfg) {
            const handler = (e) => {
                if (e.clientY > 10) return;
                if (this._shouldSkip(cfg)) return;

                const delay = (cfg.delay || 0) * 1000;
                if (delay > 0) {
                    setTimeout(() => {
                        this.open(cfg.id);
                        this._markShown(cfg);
                    }, delay);
                } else {
                    this.open(cfg.id);
                    this._markShown(cfg);
                }
                document.removeEventListener('mouseout', handler);
            };

            document.addEventListener('mouseout', handler);
            this._exitIntentModals.push({ cfg, handler });
        }

        /** @private Reveal a floating modal immediately (no overlay). */
        _triggerFloating(cfg) {
            // Floating forms show immediately (no overlay), just reveal
            this.open(cfg.id);
            this._markShown(cfg);
        }

        /**
         * Check whether the modal should be skipped based on its frequency setting.
         *
         * @private
         * @param {Object} cfg Modal config with `frequency` and `postId`.
         * @returns {boolean} True if the modal should NOT be shown.
         */
        _shouldSkip(cfg) {
            if (cfg.frequency === 'always') return false;

            const key = 'blanc_modal_' + cfg.postId;

            if (cfg.frequency === 'once') {
                return sessionStorage.getItem(key) === '1';
            }

            if (cfg.frequency === 'daily') {
                const stored = localStorage.getItem(key);
                if (!stored) return false;
                const diff = Date.now() - parseInt(stored, 10);
                return diff < 86400000; // 24h
            }

            return false;
        }

        /** @private Record that a modal was shown (session/localStorage). */
        _markShown(cfg) {
            const key = 'blanc_modal_' + cfg.postId;

            if (cfg.frequency === 'once') {
                sessionStorage.setItem(key, '1');
            } else if (cfg.frequency === 'daily') {
                localStorage.setItem(key, String(Date.now()));
            }
        }

        /* ── Internal helpers ── */

        /** @private Initialize Embla Carousel on a modal's viewport element. */
        _initEmbla(modal) {
            try {
                if (!modal || modal._embla) return;
                const viewport = modal.querySelector(this.opts.gallery.emblaViewport);
                if (!viewport) return;
                const embla = window.EmblaCarousel(viewport, this.opts.gallery.emblaOptions || {});
                modal._embla = embla;
            } catch (err) {
                console.warn('Embla initialization failed:', err);
            }
        }

        /** @private Bind global click and keyboard event listeners. */
        bindEvents = () => {
            document.addEventListener('click', e => {
                const openBtn = e.target.closest('[data-blanc-modal-open]');
                if (openBtn) {
                    const id = openBtn.dataset.blancModalOpen;
                    this.open(id, { trigger: openBtn });
                    e.preventDefault();
                    return;
                }

                const closeBtn = e.target.closest('[data-blanc-modal-close]');
                if (closeBtn) {
                    const modal = closeBtn.closest('.blancModal');
                    this.close(modal, { trigger: closeBtn });
                    e.preventDefault();
                    return;
                }

                // Click outside content on overlay area closes popup/exit modals
                const modalRoot = e.target.closest('.blancModal.is-open');
                if (modalRoot && !e.target.closest('.blancModal__content') && this.opts.closeOnBgClick) {
                    // Don't auto-close floating forms on bg click
                    if (!modalRoot.classList.contains('blancModal--floating')) {
                        this.close(modalRoot, { trigger: 'overlay' });
                        e.preventDefault();
                        return;
                    }
                }
            });

            document.addEventListener('keydown', e => {
                if (this.opts.enableEscapeKey && e.key === 'Escape') {
                    document.querySelectorAll('.blancModal.is-open')
                        .forEach(p => {
                            if (!p.classList.contains('blancModal--floating')) {
                                this.close(p, { trigger: 'escape' });
                            }
                        });
                }

                if (this.opts.gallery?.enabled && this.activeModal) {
                    if (e.key === 'ArrowRight') this.next();
                    if (e.key === 'ArrowLeft') this.prev();
                }
            });
        }

        /** @private Switch to a different modal (gallery navigation). */
        _changeTo(id, ctx = {}) {
            const current = this.activeModal;
            const nextModal = document.querySelector(`[data-blanc-modal="${id}"]`);
            if (!nextModal) return;

            if (current && current !== nextModal) {
                this._callback('change', { from: this._getId(current), to: id, modal: nextModal, ...ctx });
                current.classList.add('fade-out');
                nextModal.classList.remove('fade-out');
                this.close(current);
            }
            this.open(nextModal, ctx);
        }

        /** @private Get the `data-blanc-modal` identifier from a modal element. */
        _getId(modalEl) {
            return modalEl?.dataset?.blancModal || null;
        }

        /** @private Get the gallery group name from a trigger element. */
        _getGalleryGroup(el) {
            return el?.getAttribute('data-blanc-modal-gallery') || null;
        }

        /** @private Get all trigger elements belonging to a gallery group. */
        _getGalleryItems(group) {
            if (!group) return [];
            return Array.from(document.querySelectorAll(`${this.opts.gallery.selector}[data-blanc-modal-gallery="${group}"][data-blanc-modal-open]`));
        }

        /** @private Invoke a named lifecycle callback safely. */
        _callback(name, payload) {
            const cb = this.opts.callbacks?.[name];
            if (typeof cb === 'function') {
                try { cb(payload); } catch (err) { console.error(`BlancModal callback "${name}" error:`, err); }
            }
        }

        /** @private Deep-merge two objects (non-array objects are recursed). */
        _merge(target, src) {
            const out = { ...target };
            for (const k in src) {
                const v = src[k];
                if (v && typeof v === 'object' && !Array.isArray(v)) {
                    out[k] = this._merge(out[k] || {}, v);
                } else {
                    out[k] = v;
                }
            }
            return out;
        }
    }

    /** Expose the class globally for manual instantiation. */
    window.BlancModal = BlancModal;

    /**
     * Auto-initialize a BlancModal instance on DOMContentLoaded.
     *
     * Reads optional `window.BlancModalOptions` for custom config and
     * `window.BlancModalConfigs` (set by FrontendController) for auto-triggers.
     * Set `window.BlancModalAutoInit = false` before DOMContentLoaded to prevent.
     */
    const autoInit = () => {
        if (window.BlancModalAutoInit === false) return;
        const opts = typeof window.BlancModalOptions === 'object' ? window.BlancModalOptions : {};
        const instance = new BlancModal(opts);
        window.blancModal = instance;

        // Auto-trigger modals from WordPress config
        if (window.BlancModalConfigs) {
            instance.initAutoTriggers(window.BlancModalConfigs);
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', autoInit, { once: true });
    } else {
        autoInit();
    }
})();
