class TrustpilotHandler {
  constructor() {
    this.init(".slider .trustpilot-widget");
    this.init(".slideshow .trustpilot-widget");
  }

  init(selector) {
    const widgets = document.querySelectorAll(selector);

    widgets.forEach((widget) => {
      let fixedWrapper;

      const openIframe = () => {
        const iframes = widget.querySelectorAll("iframe");
        if (iframes.length < 2 || widget._movedIframe) return;

        const target = iframes[1];
        widget._movedIframe = target;

        target._originalParent = target.parentNode;
        target._nextSibling = target.nextSibling;

        const widgetRect = widget.getBoundingClientRect();

        fixedWrapper = document.createElement("div");
        fixedWrapper.className = "fixed-iframe-wrapper";
        fixedWrapper.style.position = "fixed";
        fixedWrapper.style.left = widgetRect.left + "px";
        fixedWrapper.style.top = widgetRect.bottom + "px";
        fixedWrapper.style.zIndex = "9999";

        target.style.display = "block";
        fixedWrapper.appendChild(target);
        document.body.appendChild(fixedWrapper);

        const updatePosition = () => {
          const newWidgetRect = widget.getBoundingClientRect();
          fixedWrapper.style.left = newWidgetRect.left + "px";
          fixedWrapper.style.top = newWidgetRect.bottom + "px";
        };

        target._updatePosition = updatePosition;

        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition);
      };

      const closeIframe = () => {
        const target = widget._movedIframe;
        if (!target) return;

        if (fixedWrapper) {
          if (target._nextSibling) {
            target._originalParent.insertBefore(target, target._nextSibling);
          } else {
            target._originalParent.appendChild(target);
          }

          fixedWrapper.remove();
          fixedWrapper = null;

          window.removeEventListener("resize", target._updatePosition);
          window.removeEventListener("scroll", target._updatePosition);

          widget._movedIframe = null;
        }
      };

      widget.addEventListener("mouseenter", openIframe);
      widget.addEventListener("mouseleave", (event) => {
        if (
          event.relatedTarget &&
          event.relatedTarget.closest(".fixed-iframe-wrapper")
        ) {
          return;
        }
        closeIframe();
      });

      widget.addEventListener("click", (e) => {
        e.stopPropagation();
        if (widget._movedIframe) {
          closeIframe();
        } else {
          openIframe();
        }
      });

      document.addEventListener("click", (e) => {
        if (
          widget._movedIframe &&
          !e.target.closest(".trustpilot-widget") &&
          !e.target.closest(".fixed-iframe-wrapper")
        ) {
          closeIframe();
        }
      });
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  window.trustpilotHandler = new TrustpilotHandler();
});