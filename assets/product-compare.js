class ProductCompare extends HTMLElement {
  constructor() {
    super();
    this.productCardContainers = this.querySelectorAll(".js-compare-product-card");
    this.productDetailsContainers = [...this.querySelectorAll(".js-compare-product-details")];

    this.compareSelects = this.querySelectorAll(".js-product-compare-select");
    this.compareSelects.forEach((select) => {
      select.addEventListener("change", this.handleSelectChange.bind(this));
    });

    if (this.dataset.initalProduct) {
      this.fetchProductData(this.dataset.initalProduct, 0);
    }
  }

  handleSelectChange(event) {
    const compareIndex = event.target.dataset.compareIndex;
    this.fetchProductData(event.target.value, compareIndex);
  }

  fetchProductData(productHandle, compareIndex) {
    const fetchUrl = `${Shopify.routes.root}products/${productHandle}?view=card-compare`;
    fetch(fetchUrl)
      .then((response) => response.text())
      .then((text) => {
        const newHtml = new DOMParser().parseFromString(text, "text/html").querySelector(".js-compare-content");

        if (newHtml !== null) {
          this.loadCompareProduct(newHtml, compareIndex);
        }
      })
      .catch((e) => {
        console.error(e);
      });
  }

  loadCompareProduct(newHtml, compareIndex) {
    const customSelect = this.compareSelects[compareIndex].closest("custom-select");
    const productCardContainer = this.productCardContainers[compareIndex];
    const productDetailsContainers = this.productDetailsContainers.filter((container) => container.dataset.compareIndex == compareIndex);

    if (productCardContainer) {
      productCardContainer.innerHTML = newHtml.querySelector(".js-compare-card").innerHTML;
    }

    productDetailsContainers.forEach((container) => {
      container.innerHTML = newHtml.querySelector(".js-compare-info").innerHTML;

      const TpWidget = container.querySelector(".trustpilot-widget");
      if (TpWidget) {
        Trustpilot.loadFromElement(TpWidget);
      }
    });

    customSelect.classList.add("option-selected");
    customSelect.close();
  }
}

customElements.define("product-compare", ProductCompare);

class CustomSelect extends HTMLElement {
  constructor() {
    super();
    this.select = this.querySelector("select");
    this.selectTrigger = this.querySelector(".js-select-trigger");
    this.selectOptionsContainer = this.querySelector(".js-select-options-container");
    this.selectOptions = this.querySelectorAll(".js-select-option");
    this.selectedOptionName = this.querySelector(".js-selected-name");

    this.selectTrigger.addEventListener("click", this.toggleSelect.bind(this));
    this.selectOptions.forEach((option) => {
      option.addEventListener("click", this.handleOptionClick.bind(this));
    });
  }

  toggleSelect() {
    this.hasAttribute("open") ? this.removeAttribute("open") : this.setAttribute("open", "");
  }

  close() {
    this.removeAttribute("open");
  }

  handleOptionClick(event) {
    const option = event.currentTarget;
    const value = option.dataset.value;
    this.select.value = value;
    this.selectedOptionName.textContent = option.dataset.name;
    const changeEvent = new Event("change", { bubbles: true });
    this.select.dispatchEvent(changeEvent);
  }
}

customElements.define("custom-select", CustomSelect);
