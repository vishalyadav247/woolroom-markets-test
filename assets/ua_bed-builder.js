if (!customElements.get("ua-bed-builder")) {
  class UaBedBuilder extends HTMLElement {
    connectedCallback() {
      this.sectionId = this.dataset.section;
      this.url = this.dataset.url;
      this.optionsSize = parseInt(this.dataset.optionsSize, 10) || 0;
      this.selectOptionsLabel = this.dataset.selectOptionsLabel || "";

      this.steps = Array.from(this.querySelectorAll("collapsible-content"));
      this.fabricStep = this.querySelector(".bed-builder__step--fabric");
      this.typeButtons = Array.from(this.querySelectorAll("[data-fabric-type]"));
      this.summaryBox = this.querySelector("[data-bed-summary]");
      this.propertyInput = this.querySelector("[data-fabric-type-property]");
      this.currentVariant = null;

      this.addEventListener("change", this.onOptionChange.bind(this));
      this.typeButtons.forEach((button) => {
        button.addEventListener("click", this.onTypeClick.bind(this));
      });

      this.initFabricFilter();

      if (this.isComplete()) {
        this.currentVariant = this.readVariantJson(this);
        this.applyCompleteState(document);
      } else {
        this.toggleAtc(true, this.selectOptionsLabel);
      }
      this.updateFabricTypeMeta();

      this.initStickyMedia();
    }

    disconnectedCallback() {
      this.teardownStickyMedia();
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

    activeTypeLabel() {
      const active = this.typeButtons.find((button) => button.classList.contains("active"));
      return active ? active.textContent.trim() : "";
    }

    /* ---------- fabric type filter ---------- */

    initFabricFilter() {
      if (!this.fabricStep || this.typeButtons.length === 0) return;

      // No type pre-selected: colours stay hidden until the customer picks a
      // fabric type. A ?variant= deep link activates the checked colour's type.
      let initialType = null;
      const checkedColour = this.fabricStep.querySelector("fieldset input:checked");
      if (checkedColour) {
        const wrapper = checkedColour.closest("[data-fabric-types]");
        const types = wrapper && wrapper.dataset.fabricTypes ? wrapper.dataset.fabricTypes.split(/\s+/) : [];
        if (types.length) initialType = types[0];
      }

      this.applyFabricFilter(initialType, false);
    }

    onTypeClick(event) {
      const handle = event.currentTarget.dataset.fabricType;
      this.applyFabricFilter(handle, true);
    }

    applyFabricFilter(typeHandle, fromUser) {
      this.typeButtons.forEach((button) => {
        button.classList.toggle("active", button.dataset.fabricType === typeHandle);
      });

      const wrappers = this.fabricStep ? this.fabricStep.querySelectorAll("[data-fabric-types]") : [];
      wrappers.forEach((wrapper) => {
        const types = (wrapper.dataset.fabricTypes || "").split(/\s+/).filter(Boolean);
        // No type selected -> no colours at all. With a type selected, show its
        // colours (unmapped colours show under every type so they never become
        // unreachable).
        const hidden = !typeHandle || (types.length > 0 && !types.includes(typeHandle));
        wrapper.classList.toggle("hidden", hidden);
      });

      // A colour picked under the previous type may now be invalid: clear it,
      // keep the fabric step open (per scope), and gate Add to Cart again.
      const checkedColour = this.fabricStep ? this.fabricStep.querySelector("fieldset input:checked") : null;
      if (checkedColour && checkedColour.closest("[data-fabric-types]")?.classList.contains("hidden")) {
        this.clearColourSelection(checkedColour);
      }

      if (fromUser) this.updateFabricTypeMeta();
    }

    clearColourSelection(input) {
      input.checked = false;
      input.classList.remove("input-checked");

      const step = input.closest("collapsible-content");
      if (step) {
        const summary = step.querySelector("[data-step-summary]");
        if (summary) summary.textContent = "";
        if (typeof step.open === "function") step.open();
      }
      this.updateSummaryRow(step ? step.dataset.optionName : null, "");

      this.currentVariant = null;
      this.toggleAtc(true, this.selectOptionsLabel);
    }

    updateFabricTypeMeta() {
      const label = this.activeTypeLabel();
      const summaryValue = this.querySelector("[data-summary-fabric-type]");
      const summaryRow = this.querySelector("[data-summary-fabric-type-row]");
      if (summaryValue) summaryValue.textContent = label;
      if (summaryRow) summaryRow.classList.toggle("hidden", !this.isComplete() || !label);
      if (this.propertyInput) {
        this.propertyInput.value = label;
        this.propertyInput.disabled = !this.isComplete() || !label;
      }
    }

    /* ---------- option changes ---------- */

    onOptionChange(event) {
      const input = event.target;
      if (!input.matches('fieldset input[type="radio"]')) return;

      const fieldset = input.closest("fieldset");
      if (fieldset) {
        fieldset.querySelectorAll("input").forEach((sibling) => sibling.classList.remove("input-checked"));
        input.classList.add("input-checked");
      }

      const step = input.closest("collapsible-content");
      if (step) {
        const summary = step.querySelector("[data-step-summary]");
        if (summary) summary.textContent = input.value;
        this.updateSummaryRow(step.dataset.optionName, input.value);
        this.advanceFromStep(step);
      }

      if (!this.isComplete()) {
        this.toggleAtc(true, this.selectOptionsLabel);
      }
      this.updateFabricTypeMeta();
      this.refresh(input.id);
    }

    advanceFromStep(step) {
      // Per the design: only pill steps (Bed Size) collapse once completed;
      // swatch steps (Fabric, Wood Finish) stay open, and every remaining
      // incomplete step opens so the customer can keep customising.
      const stayOpen = step.classList.contains("bed-builder__step--stay-open");
      if (!stayOpen && typeof step.close === "function") step.close();
      this.steps.forEach((candidate) => {
        if (candidate === step) return;
        if (candidate.querySelector("fieldset input:checked")) return;
        if (typeof candidate.open === "function") candidate.open();
      });
    }

    updateSummaryRow(optionName, value) {
      if (!this.summaryBox || !optionName) return;
      const nameEl = this.summaryBox.querySelector(`[data-summary-option-name="${CSS.escape(optionName)}"]`);
      if (!nameEl) return;
      const row = nameEl.closest(".variant-selects__summary--option");
      const valueEl = row ? row.querySelector("[data-selected-value]") : null;
      if (valueEl) valueEl.textContent = value;
      if (row) row.classList.toggle("hidden", !value);
    }

    /* ---------- section re-render ---------- */

    refresh(focusTargetId) {
      const ids = this.checkedInputs()
        .map((input) => input.dataset.optionValueId)
        .filter(Boolean);
      if (ids.length === 0) return;

      this.abortController?.abort();
      this.abortController = new AbortController();

      fetch(`${this.url}?section_id=${this.sectionId}&option_values=${ids.join(",")}`, {
        signal: this.abortController.signal,
      })
        .then((response) => response.text())
        .then((responseText) => {
          const html = new DOMParser().parseFromString(responseText, "text/html");
          this.handleSectionRefresh(html);
          if (focusTargetId) document.getElementById(focusTargetId)?.focus();
        })
        .catch((error) => {
          if (error.name !== "AbortError") console.error(error); // eslint-disable-line no-console
        });
    }

    handleSectionRefresh(html) {
      const newBuilder = html.querySelector("ua-bed-builder");

      // Hero image: server truth for the resolved variant.
      const heroDestination = document.getElementById(`BedHero-${this.sectionId}`);
      const heroSource = html.getElementById(`BedHero-${this.sectionId}`);
      if (heroDestination && heroSource) heroDestination.innerHTML = heroSource.innerHTML;

      // Price (main + sticky ATC), mirroring VariantSelects.handleUpdateProductInfo.
      const priceDestination = document.getElementById(`price-${this.sectionId}`);
      const priceSource = html.getElementById(`price-${this.sectionId}`);
      if (priceDestination && priceSource) priceDestination.innerHTML = priceSource.innerHTML;
      const priceStickyAtcDestination = document.querySelector("sticky-atc .sticky-atc-price");
      if (priceStickyAtcDestination && priceSource) priceStickyAtcDestination.innerHTML = priceSource.innerHTML;

      // Option fieldsets: swap for fresh availability states, then restore the
      // client-side checked state (the fetched HTML renders unchecked inputs).
      if (newBuilder) {
        const checkedIds = this.checkedInputs().map((input) => input.dataset.optionValueId);
        this.querySelectorAll("fieldset[data-fieldset-id]").forEach((fieldset) => {
          const source = newBuilder.querySelector(`fieldset[data-fieldset-id="${fieldset.dataset.fieldsetId}"]`);
          if (source) fieldset.innerHTML = source.innerHTML;
        });
        checkedIds.forEach((valueId) => {
          const input = this.querySelector(`fieldset input[data-option-value-id="${valueId}"]`);
          if (input) {
            input.checked = true;
            input.classList.add("input-checked");
          }
        });
        this.applyFabricFilter(this.activeTypeHandle(), false);
      }

      if (this.isComplete()) {
        const variant = newBuilder ? this.readVariantJson(newBuilder) : null;
        if (variant && this.variantMatchesSelection(variant)) {
          this.currentVariant = variant;
          this.applyCompleteState(html);
          this.publishVariantChange(html);
        } else {
          this.currentVariant = null;
          this.toggleAtc(true, window.variantStrings?.unavailable);
        }
      } else {
        this.toggleAtc(true, this.selectOptionsLabel);
      }
      this.updateFabricTypeMeta();
    }

    readVariantJson(root) {
      const element = root.querySelector("[data-bed-builder-variant]");
      if (!element) return null;
      try {
        return JSON.parse(element.textContent);
      } catch (error) {
        return null;
      }
    }

    variantMatchesSelection(variant) {
      return this.steps.every((step) => {
        const checked = step.querySelector("fieldset input:checked");
        if (!checked) return false;
        const position = parseInt(step.dataset.optionPosition, 10);
        return variant[`option${position}`] === checked.value;
      });
    }

    applyCompleteState(html) {
      const variant = this.currentVariant;
      if (!variant) return;

      // Hidden variant id input(s) on the product form(s).
      const productForms = document.querySelectorAll(
        `#product-form-${this.sectionId}, #product-form-installment-${this.sectionId}`
      );
      productForms.forEach((productForm) => {
        const input = productForm.querySelector('input[name="id"]');
        if (!input) return;
        input.value = variant.id;
        input.removeAttribute("disabled");
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });

      // ATC state comes from the server-rendered submit button when available.
      const fetchedButton = html ? html.getElementById(`ProductSubmitButton-${this.sectionId}`) : null;
      const disabled = fetchedButton ? fetchedButton.hasAttribute("disabled") : !variant.available;
      const preorder = fetchedButton ? fetchedButton.hasAttribute("data-is-preorder") : false;
      if (disabled) {
        this.toggleAtc(true, window.variantStrings?.soldOut);
      } else if (preorder) {
        this.toggleAtc(false, window.variantStrings?.addToCartPreorder, true);
      } else {
        this.toggleAtc(false, window.variantStrings?.addToCart);
      }

      window.history.replaceState({}, "", `${this.url}?variant=${variant.id}`);
    }

    publishVariantChange(html) {
      if (typeof publish === "undefined" || typeof PUB_SUB_EVENTS === "undefined") return;
      publish(PUB_SUB_EVENTS.variantChange, {
        data: {
          sectionId: this.sectionId,
          html,
          variant: this.currentVariant,
        },
      });
    }

    toggleAtc(disable, label, preorder = false) {
      const productForm = document.getElementById(`product-form-${this.sectionId}`);
      const buttons = [];
      if (productForm) buttons.push(productForm.querySelector('[name="add"]'));
      buttons.push(document.querySelector("[data-sticky-atc-btn]"));

      buttons.filter(Boolean).forEach((button) => {
        const textEl = button.querySelector(":scope > span");
        if (disable) {
          button.setAttribute("disabled", "disabled");
          button.removeAttribute("data-is-preorder");
        } else {
          button.removeAttribute("disabled");
          if (preorder) {
            button.setAttribute("data-is-preorder", "true");
          } else {
            button.removeAttribute("data-is-preorder");
          }
        }
        if (label && textEl) textEl.textContent = label;
      });
    }

    /* ---------- sticky mobile hero (Thuma pattern) ---------- */

    initStickyMedia() {
      this.stickyMedia = document.querySelector("[data-bed-sticky-media]");
      if (!this.stickyMedia) return;
      this.stickyContainer = this.stickyMedia.closest(".product__media-wrapper");
      this.stickyMql = window.matchMedia("(max-width: 989px)");
      if (!this.stickyContainer) return;

      this.onStickyScroll = this.updateStickyMedia.bind(this);
      window.addEventListener("scroll", this.onStickyScroll, { passive: true });
      window.addEventListener("resize", this.onStickyScroll);
      this.updateStickyMedia();
    }

    teardownStickyMedia() {
      if (!this.onStickyScroll) return;
      window.removeEventListener("scroll", this.onStickyScroll);
      window.removeEventListener("resize", this.onStickyScroll);
    }

    updateStickyMedia() {
      if (this.stickyRaf) return;
      this.stickyRaf = window.requestAnimationFrame(() => {
        this.stickyRaf = null;
        this.computeStickyMedia();
      });
    }

    computeStickyMedia() {
      const media = this.stickyMedia;
      const container = this.stickyContainer;
      // The placeholder keeps the hero's space in the flow while it is fixed or
      // absolute, so the thumbnail strip below it never jumps.
      const placeholder = media.parentElement;
      const atc = document.getElementById(`ProductSubmitButton-${this.sectionId}`);

      const clear = () => {
        media.classList.remove("is-pinned", "is-released");
        media.style.top = "";
        media.style.left = "";
        media.style.width = "";
        if (placeholder) placeholder.style.paddingTop = "";
      };

      if (!this.stickyMql.matches || !atc) {
        clear();
        return;
      }

      const scrollY = window.scrollY;
      const headerOffset =
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;
      const containerRect = container.getBoundingClientRect();
      const containerTop = containerRect.top + scrollY;
      const mediaHeight = media.getBoundingClientRect().height;
      const releaseBottom = atc.getBoundingClientRect().bottom + scrollY;

      if (scrollY + headerOffset <= containerTop) {
        clear();
      } else if (scrollY + headerOffset + mediaHeight < releaseBottom) {
        if (placeholder) placeholder.style.paddingTop = `${mediaHeight}px`;
        media.classList.add("is-pinned");
        media.classList.remove("is-released");
        media.style.top = `${headerOffset}px`;
        media.style.left = `${containerRect.left}px`;
        media.style.width = `${containerRect.width}px`;
      } else {
        if (placeholder) placeholder.style.paddingTop = `${mediaHeight}px`;
        media.classList.add("is-released");
        media.classList.remove("is-pinned");
        media.style.top = `${releaseBottom - mediaHeight - containerTop}px`;
        media.style.left = "";
        media.style.width = "";
      }
    }
  }

  customElements.define("ua-bed-builder", UaBedBuilder);
}
