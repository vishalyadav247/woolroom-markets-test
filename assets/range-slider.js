class RangeSlider extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.minInputEl = document.getElementById(this.dataset.minElementId);
    this.maxInputEl = document.getElementById(this.dataset.maxElementId);
    this.rangeMinEl = this.querySelector('#price-range-min');
    this.rangeMaxEl = this.querySelector('#price-range-max');
    this.rangeHighlight = this.querySelector('.range-slider__range');

    this.maxLimit = parseInt(this.dataset.max);
    this.step = parseInt(this.dataset.step) || 1;

    // Set attributes dynamically from dataset
    this.rangeMinEl.min = this.dataset.min;
    this.rangeMinEl.max = this.dataset.max;
    this.rangeMinEl.step = this.step;

    this.rangeMaxEl.min = this.dataset.min;
    this.rangeMaxEl.max = this.dataset.max;
    this.rangeMaxEl.step = this.step;

    this.syncInputsToSliders(); // Initial sync

    // Bind events
    this.minInputEl?.addEventListener('input', this.syncInputsToSliders.bind(this));
    this.maxInputEl?.addEventListener('input', this.syncInputsToSliders.bind(this));
    this.rangeMinEl?.addEventListener('input', this.syncSlidersToInputs.bind(this));
    this.rangeMaxEl?.addEventListener('input', this.syncSlidersToInputs.bind(this));
  }

  syncInputsToSliders() {
    const min = parseInt(this.minInputEl?.value || this.dataset.min);
    const max = parseInt(this.maxInputEl?.value || this.dataset.max);

    this.rangeMinEl.value = Math.min(min, max);
    this.rangeMaxEl.value = Math.max(min, max);
    this.updateRangeHighlight();
  }

  syncSlidersToInputs(event) {
    let min = parseInt(this.rangeMinEl.value);
    let max = parseInt(this.rangeMaxEl.value);

    if (min > max) {
      if (event.target === this.rangeMinEl) this.rangeMinEl.value = max;
      else this.rangeMaxEl.value = min;
      min = Math.min(this.rangeMinEl.value, this.rangeMaxEl.value);
      max = Math.max(this.rangeMinEl.value, this.rangeMaxEl.value);
    }

    if (this.minInputEl) this.minInputEl.value = min;
    if (this.maxInputEl) this.maxInputEl.value = max;

    this.updateRangeHighlight();
  }

  updateRangeHighlight() {
    const min = parseInt(this.rangeMinEl.value);
    const max = parseInt(this.rangeMaxEl.value);

    const percentMin = (min / this.maxLimit) * 100;
    const percentMax = (max / this.maxLimit) * 100;

    this.rangeHighlight.style.left = percentMin + '%';
    this.rangeHighlight.style.width = (percentMax - percentMin) + '%';
  }
}

customElements.define('range-slider', RangeSlider);
