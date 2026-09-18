// Bed builder: step accordion, fabric type filter, a section re-render per selection, swatch samples,
// and the pinned gallery (fixed carousel on mobile, CSS sticky on tablet/desktop).
if (!customElements.get("ua-bed-builder")) {
  class UaBedBuilder extends HTMLElement {
    connectedCallback() {
      this.sectionId = this.dataset.section;
      this.url = this.dataset.url;
      this.optionsSize = parseInt(this.dataset.optionsSize, 10) || 0;
      this.steps = Array.from(this.querySelectorAll("collapsible-content"));
      this.fabricStep = this.querySelector(".bed-builder__step--fabric");
      this.typeButtons = Array.from(this.querySelectorAll("[data-fabric-type]"));
      this.summaryBox = this.querySelector("[data-bed-summary]");
      this.currentVariant = null;

      this.addEventListener("change", this.onOptionChange.bind(this));
      this.addEventListener("click", this.onSampleClick.bind(this));
      this.typeButtons.forEach((button) => button.addEventListener("click", this.onTypeClick.bind(this)));

      this.initFabricFilter();
      this.steps.forEach((step) => this.updateSwatchSample(step));

      if (this.isComplete()) {
        this.currentVariant = this.readVariantJson(this);
        this.applyCompleteState(document);
      } else {
        this.disableAtc();
      }

      this.initCarousel();
      this.initPinning();
      this.initSampleClearance();
    }

    disconnectedCallback() {
      window.removeEventListener("scroll", this.onPinFrame);
      window.removeEventListener("resize", this.onPinFrame);
      this.pinObserver?.disconnect();
      this.clearanceObserver?.disconnect();
    }

    publish(event, payload) {
      if (typeof publish === "function" && typeof PUB_SUB_EVENTS !== "undefined") publish(PUB_SUB_EVENTS[event], payload);
    }

    /* ---------- selection state ---------- */

    checkedInputs() {
      return Array.from(this.querySelectorAll("fieldset input:checked"));
    }

    isComplete() {
      return this.checkedInputs().length === this.optionsSize;
    }

    activeTypeHandle() {
      const active = this.typeButtons.find((button) => button.classList.contains("active"));
      return active ? active.dataset.fabricType : null;
    }

    /* ---------- fabric type filter ---------- */

    initFabricFilter() {
      if (!this.fabricStep || !this.typeButtons.length) return;
      // No type is chosen on load, so no colours show - unless a ?variant= link already checked one.
      const checkedColour = this.fabricStep.querySelector("fieldset input:checked");
      const types = checkedColour?.closest("[data-fabric-types]")?.dataset.fabricTypes.split(/\s+/) || [];
      this.applyFabricFilter(types[0] || null);
    }

    onTypeClick(event) {
      this.applyFabricFilter(event.currentTarget.dataset.fabricType);
    }

    applyFabricFilter(typeHandle) {
      this.typeButtons.forEach((button) => button.classList.toggle("active", button.dataset.fabricType === typeHandle));

      // Colours not mapped to any type show under every type, so they can always be picked.
      this.fabricStep?.querySelectorAll("[data-fabric-types]").forEach((wrapper) => {
        const types = wrapper.dataset.fabricTypes.split(/\s+/).filter(Boolean);
        wrapper.classList.toggle("hidden", !typeHandle || (types.length > 0 && !types.includes(typeHandle)));
      });

      // A colour from the previous type is no longer valid: clear it and keep the step open.
      const checkedColour = this.fabricStep?.querySelector("fieldset input:checked");
      if (checkedColour?.closest("[data-fabric-types]").classList.contains("hidden")) {
        this.clearColourSelection(checkedColour);
      }
      this.updateSwatchSample(this.fabricStep);
    }

    clearColourSelection(input) {
      input.checked = false;
      input.classList.remove("input-checked");
      const step = input.closest("collapsible-content");
      step.querySelector("[data-step-summary]").textContent = "";
      step.open?.();
      this.updateSummaryRow(step.dataset.optionName, "");
      this.updateSwatchSample(step);
      this.currentVariant = null;
      this.disableAtc();
    }

    /* ---------- option changes ---------- */

    onOptionChange(event) {
      const input = event.target;
      if (!input.matches('fieldset input[type="radio"]')) return;

      input.closest("fieldset").querySelectorAll("input").forEach((sibling) => sibling.classList.remove("input-checked"));
      input.classList.add("input-checked");

      const step = input.closest("collapsible-content");
      step.querySelector("[data-step-summary]").textContent = input.value;
      this.updateSummaryRow(step.dataset.optionName, input.value);
      this.advanceFromStep(step);
      this.updateSwatchSample(step);

      if (!this.isComplete()) this.disableAtc();
      this.refresh(input.id);
    }

    advanceFromStep(step) {
      // Bed size collapses once chosen; colour and finish stay open. Every step still unchosen opens.
      if (!step.classList.contains("bed-builder__step--stay-open")) step.close?.();
      this.steps.forEach((candidate) => {
        if (candidate !== step && !candidate.querySelector("fieldset input:checked")) candidate.open?.();
      });
    }

    updateSummaryRow(optionName, value) {
      const name = this.summaryBox?.querySelector(`[data-summary-option-name="${CSS.escape(optionName)}"]`);
      const row = name?.closest(".variant-selects__summary--option");
      if (!row) return;
      row.querySelector("[data-selected-value]").textContent = value;
      row.classList.toggle("hidden", !value);
    }

    /* ---------- section re-render ---------- */

    refresh(focusTargetId) {
      const ids = this.checkedInputs().map((input) => input.dataset.optionValueId);
      if (!ids.length) return;

      this.abortController?.abort();
      this.abortController = new AbortController();
      fetch(`${this.url}?section_id=${this.sectionId}&option_values=${ids.join(",")}`, { signal: this.abortController.signal })
        .then((response) => response.text())
        .then((text) => {
          this.handleSectionRefresh(new DOMParser().parseFromString(text, "text/html"));
          // Keep focus on the clicked option without scrolling the page.
          document.getElementById(focusTargetId)?.focus({ preventScroll: true });
        })
        .catch((error) => {
          if (error.name !== "AbortError") console.error(error); // eslint-disable-line no-console
        });
    }

    handleSectionRefresh(html) {
      const newBuilder = html.querySelector("ua-bed-builder");

      // Swap the main image only once a colour or finish is chosen - size alone doesn't change the look.
      const appearanceChosen = this.steps.some(
        (step) => step.classList.contains("bed-builder__step--stay-open") && step.querySelector("fieldset input:checked")
      );
      if (appearanceChosen) {
        this.swapById(html, `BedHero-${this.sectionId}`);
        this.swapById(html, `BedHeroThumb-${this.sectionId}`);
        const track = document.querySelector("[data-bed-hero-track]");
        if (track?.scrollLeft > 0) track.scrollTo({ left: 0, behavior: "smooth" });
      }

      const priceSource = html.getElementById(`price-${this.sectionId}`);
      this.swapById(html, `price-${this.sectionId}`);
      const stickyPrice = document.querySelector("sticky-atc .sticky-atc-price");
      if (stickyPrice && priceSource) stickyPrice.innerHTML = priceSource.innerHTML;

      if (newBuilder) {
        // Fresh availability from the server, then re-apply the customer's own selection:
        // Shopify marks a whole first-available variant as checked, which would un-gate Add to Cart.
        const checkedIds = this.checkedInputs().map((input) => input.dataset.optionValueId);
        this.querySelectorAll("fieldset[data-fieldset-id]").forEach((fieldset) => {
          const source = newBuilder.querySelector(`fieldset[data-fieldset-id="${fieldset.dataset.fieldsetId}"]`);
          if (source) fieldset.innerHTML = source.innerHTML;
        });
        this.querySelectorAll("fieldset[data-fieldset-id] input").forEach((input) => {
          const checked = checkedIds.includes(input.dataset.optionValueId);
          input.checked = checked;
          input.classList.toggle("input-checked", checked);
        });
        this.applyFabricFilter(this.activeTypeHandle());
        this.steps.forEach((step) => this.updateSwatchSample(step));
      }

      if (!this.isComplete()) {
        this.disableAtc();
        return;
      }
      const variant = newBuilder ? this.readVariantJson(newBuilder) : null;
      if (variant && this.variantMatchesSelection(variant)) {
        this.currentVariant = variant;
        this.applyCompleteState(html);
        this.publish("variantChange", { data: { sectionId: this.sectionId, html, variant } });
      } else {
        this.currentVariant = null;
        this.toggleAtc(true, window.variantStrings?.unavailable);
      }
    }

    swapById(html, id) {
      const destination = document.getElementById(id);
      const source = html.getElementById(id);
      if (destination && source) destination.innerHTML = source.innerHTML;
    }

    readVariantJson(root) {
      try {
        return JSON.parse(root.querySelector("[data-bed-builder-variant]").textContent);
      } catch (error) {
        return null;
      }
    }

    variantMatchesSelection(variant) {
      return this.steps.every((step) => {
        const checked = step.querySelector("fieldset input:checked");
        return checked && variant[`option${step.dataset.optionPosition}`] === checked.value;
      });
    }

    applyCompleteState(html) {
      const variant = this.currentVariant;
      if (!variant) return;

      document
        .querySelectorAll(`#product-form-${this.sectionId}, #product-form-installment-${this.sectionId}`)
        .forEach((form) => {
          const input = form.querySelector('input[name="id"]');
          if (!input) return;
          input.value = variant.id;
          input.removeAttribute("disabled");
          input.dispatchEvent(new Event("change", { bubbles: true }));
        });

      // The server-rendered button knows about stock and pre-order.
      const serverButton = html.getElementById(`ProductSubmitButton-${this.sectionId}`);
      if (serverButton ? serverButton.hasAttribute("disabled") : !variant.available) {
        this.toggleAtc(true, window.variantStrings?.soldOut);
      } else if (serverButton?.hasAttribute("data-is-preorder")) {
        this.toggleAtc(false, window.variantStrings?.addToCartPreorder, true);
      } else {
        this.toggleAtc(false, window.variantStrings?.addToCart);
      }
      window.history.replaceState({}, "", `${this.url}?variant=${variant.id}`);
    }

    /* ---------- add to cart buttons (main + sticky bar) ---------- */

    disableAtc() {
      // Until every option is chosen the button is disabled but keeps its normal label.
      this.toggleAtc(true, window.variantStrings?.addToCart);
    }

    toggleAtc(disable, label, preorder = false) {
      const stickyButton = document.querySelector("[data-sticky-atc-btn]");
      const buttons = [document.getElementById(`product-form-${this.sectionId}`)?.querySelector('[name="add"]'), stickyButton];
      buttons.filter(Boolean).forEach((button) => {
        button.toggleAttribute("disabled", disable);
        button.toggleAttribute("data-is-preorder", !disable && preorder);
        const text = button.querySelector(":scope > span");
        if (label && text) text.textContent = label;
      });
      // The sticky bar only styles a "disabled" class (as the bundle builder uses), not the attribute.
      if (stickyButton) {
        stickyButton.classList.toggle("disabled", disable);
        if (disable) stickyButton.setAttribute("aria-disabled", "true");
        else stickyButton.removeAttribute("aria-disabled");
      }
    }

    /* ---------- swatch samples ("Add Swatch to Cart") ---------- */

    updateSwatchSample(step) {
      const sample = step?.querySelector("[data-swatch-sample]");
      if (!sample) return;

      // Show the chosen swatch's sample; before a choice, preview the first visible swatch that has one.
      const checked = step.querySelector("fieldset input:checked");
      const wrapper = checked
        ? checked.closest(".bed-builder__swatch")
        : Array.from(step.querySelectorAll(".bed-builder__swatch")).find(
            (swatch) => !swatch.classList.contains("hidden") && swatch.dataset.swatchAvailable === "true"
          );
      if (!wrapper?.dataset.swatchVariantId || wrapper.dataset.swatchAvailable !== "true") {
        sample.hidden = true;
        delete sample.dataset.variantId;
        return;
      }
      sample.querySelector("[data-sample-chip]").setAttribute("style", wrapper.querySelector("label .swatch")?.getAttribute("style") || "");
      sample.dataset.variantId = wrapper.dataset.swatchVariantId;
      sample.hidden = false;
    }

    onSampleClick(event) {
      const button = event.target.closest("[data-add-swatch-to-cart]");
      const variantId = button?.closest("[data-swatch-sample]").dataset.variantId;
      if (!variantId || button.classList.contains("loading")) return;
      this.addSwatchToCart(button, variantId);
    }

    addSwatchToCart(button, variantId) {
      // The swatch is its own product, so this is a plain cart add that leaves the builder untouched.
      const cart = document.querySelector("cart-drawer") || document.querySelector("cart-notification");
      const config = fetchConfig("javascript");
      config.headers["X-Requested-With"] = "XMLHttpRequest";
      delete config.headers["Content-Type"];

      const formData = new FormData();
      formData.append("id", variantId);
      formData.append("quantity", "1");
      if (cart?.getSectionsToRender) {
        formData.append("sections", cart.getSectionsToRender().map((section) => section.id));
        formData.append("sections_url", window.location.pathname);
        cart.setActiveElement?.(document.activeElement);
      }
      config.body = formData;

      button.classList.add("loading");
      fetch(`${routes.cart_add_url}`, config)
        .then((response) => response.json())
        .then((response) => {
          if (response.status) {
            this.publish("cartError", { source: "bed-builder-swatch", productVariantId: variantId, errors: response.description, message: response.message });
            return;
          }
          this.publish("cartUpdate", { source: "bed-builder-swatch", productVariantId: variantId });
          if (cart?.renderContents) {
            cart.classList.remove("is-empty");
            cart.renderContents(response);
          }
          this.flashSampleLabel(button);
        })
        .catch((error) => console.error(error)) // eslint-disable-line no-console
        .finally(() => button.classList.remove("loading"));
    }

    flashSampleLabel(button) {
      const label = button.querySelector("[data-sample-label]");
      if (!label || !button.dataset.addedLabel) return;
      const idleLabel = label.textContent;
      label.textContent = button.dataset.addedLabel;
      window.setTimeout(() => (label.textContent = idleLabel), 2000);
    }

    /* ---------- gallery: mobile carousel (arrows, dots, thumbnails) ---------- */

    initCarousel() {
      const track = document.querySelector("[data-bed-hero-track]");
      const gallery = track?.closest("[data-bed-gallery]");
      if (!gallery) return;
      const prev = gallery.querySelector("[data-bed-track-prev]");
      const next = gallery.querySelector("[data-bed-track-next]");
      const dots = Array.from(gallery.querySelectorAll("[data-bed-track-dot]"));
      const thumbs = Array.from(gallery.querySelectorAll("[data-bed-thumb]"));
      const lastIndex = track.children.length - 1;

      const currentIndex = () => Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
      const goTo = (index) => track.scrollTo({ left: Math.min(Math.max(index, 0), lastIndex) * track.clientWidth, behavior: "smooth" });

      prev?.addEventListener("click", () => goTo(currentIndex() - 1));
      next?.addEventListener("click", () => goTo(currentIndex() + 1));
      dots.forEach((dot, index) => dot.addEventListener("click", () => goTo(index)));
      thumbs.forEach((thumb, index) => thumb.addEventListener("click", () => goTo(index)));

      // Every control ends in a scroll, so the scroll position alone drives the active indicators.
      const sync = () => {
        const index = currentIndex();
        dots.forEach((dot, i) => dot.classList.toggle("active", i === index));
        thumbs.forEach((thumb, i) => {
          thumb.classList.toggle("is-active", i === index);
          if (i === index) thumb.setAttribute("aria-current", "true");
          else thumb.removeAttribute("aria-current");
        });
        prev?.classList.toggle("is-disabled", index <= 0);
        next?.classList.toggle("is-disabled", index >= lastIndex);
      };
      let frame = null;
      track.addEventListener(
        "scroll",
        () => {
          if (!frame) frame = requestAnimationFrame(() => ((frame = null), sync()));
        },
        { passive: true }
      );
      sync();
    }

    /* ---------- gallery: pinned main image ---------- */

    initPinning() {
      this.pinMedia = document.querySelector("[data-bed-sticky-media]");
      this.pinWrapper = document.querySelector("[data-bed-pin]");
      this.pinSpacer = document.querySelector("[data-bed-pin-spacer]");
      if (!this.pinMedia || !this.pinWrapper) return;
      this.mobileQuery = window.matchMedia("(max-width: 749px)");

      this.onPinFrame = () => {
        if (this.pinFrame) return;
        this.pinFrame = requestAnimationFrame(() => {
          this.pinFrame = null;
          this.updatePinning();
        });
      };
      window.addEventListener("scroll", this.onPinFrame, { passive: true });
      window.addEventListener("resize", this.onPinFrame);
      // Add to Cart moves whenever the product column changes height (steps opening, price, fonts).
      if (window.ResizeObserver) {
        this.pinObserver = new ResizeObserver(this.onPinFrame);
        const info = document.getElementById(`ProductInfo-${this.sectionId}`);
        if (info) this.pinObserver.observe(info);
        this.pinObserver.observe(this.pinWrapper);
      }
      this.onPinFrame();
    }

    headerHeight() {
      // The header script publishes its height; fall back to measuring the sticky header.
      const published = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height"));
      if (published) return published;
      const header = document.querySelector(".section-header");
      return header && getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0;
    }

    updatePinning() {
      const atc = document.getElementById(`ProductSubmitButton-${this.sectionId}`);
      if (!atc) return;
      if (this.mobileQuery.matches) {
        this.pinMobile(atc);
      } else {
        this.unpinMobile();
        this.pinDesktop(atc);
      }
    }

    pinMobile(atc) {
      // Always fixed; its top follows the page until it reaches the header, so pinning never jumps.
      const media = this.pinMedia;
      const slot = this.pinWrapper.getBoundingClientRect();
      this.pinWrapper.style.paddingTop = `${media.getBoundingClientRect().height}px`;
      media.classList.add("is-pinned");
      media.style.top = `${Math.max(this.headerHeight(), slot.top)}px`;
      media.style.left = `${slot.left}px`;
      media.style.width = `${slot.width}px`;
      // Zoom out once Add to Cart is well into view, and back in when scrolling up.
      media.classList.toggle("is-released", atc.getBoundingClientRect().top < window.innerHeight - 300);
    }

    unpinMobile() {
      this.pinMedia.classList.remove("is-pinned", "is-released");
      this.pinMedia.removeAttribute("style");
      this.pinWrapper.style.paddingTop = "";
    }

    pinDesktop(atc) {
      // CSS sticky pins the image; the spacer below it sets how long, ending when Add to Cart is fully on screen.
      const pinTop = Math.round(this.headerHeight() + 16);
      this.pinWrapper.style.setProperty("--bed-hero-top", `${pinTop}px`);
      const pinStart = this.pinWrapper.getBoundingClientRect().top + window.scrollY - pinTop;
      const release = atc.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      const distance = Math.max(Math.round(release - pinStart), 0);
      if (this.pinSpacer && Math.abs(this.pinSpacer.offsetHeight - distance) > 1) this.pinSpacer.style.height = `${distance}px`;
    }

    /* ---------- wood step: room for the heading-level sample tile ---------- */

    initSampleClearance() {
      const steps = this.steps.filter(
        (step) => step.matches(".bed-builder__step--stay-open:not(.bed-builder__step--fabric)") && step.querySelector("[data-swatch-sample]")
      );
      if (!steps.length || !window.ResizeObserver) return;
      this.clearanceObserver = new ResizeObserver(() => steps.forEach((step) => this.updateSampleClearance(step)));
      steps.forEach((step) => {
        ["[data-swatch-sample]", ".collapsible-content__header", "fieldset"].forEach((selector) => {
          const element = step.querySelector(selector);
          if (element) this.clearanceObserver.observe(element);
        });
      });
    }

    updateSampleClearance(step) {
      const sample = step.querySelector("[data-swatch-sample]");
      const row = step.querySelector(".bed-builder__swatch-row");

      // Swatches on 2+ rows: the tile moves beside them (CSS) instead of up by the heading.
      const rowTops = new Set(Array.from(step.querySelectorAll("fieldset .bed-builder__swatch:not(.hidden)")).map((swatch) => swatch.offsetTop));
      step.classList.toggle("bed-builder__step--sample-inflow", rowTops.size > 1);

      // A heading-level tile is out of the flow, so give the row enough height to end 16px below it.
      if (sample.hidden || getComputedStyle(sample).position !== "absolute") {
        row.style.minHeight = "";
        return;
      }
      const stepTop = step.getBoundingClientRect().top;
      const needed = sample.getBoundingClientRect().bottom - stepTop + 16 - (row.getBoundingClientRect().top - stepTop);
      row.style.minHeight = `${Math.max(Math.ceil(needed), 0)}px`;
    }
  }

  customElements.define("ua-bed-builder", UaBedBuilder);
}
