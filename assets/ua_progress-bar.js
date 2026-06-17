class ProgressBar extends HTMLElement {
    constructor() {
      super();
  
      this.progress = parseInt(this.dataset.value);
    }
  }
  
  customElements.define('progress-bar', ProgressBar);