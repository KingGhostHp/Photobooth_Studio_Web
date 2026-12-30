// One observer for the storefront. React 19 runs the ref cleanup on unmount.
let observer;

function enter(entries) {
  let previous;
  let delay = 0;
  for (const entry of entries) {
    const { target, isIntersecting, boundingClientRect } = entry;
    if (!isIntersecting || target.dataset.reveal !== "pending") continue;
    observer.unobserve(target);
    delete target.dataset.reveal;
    if (target.matches(":focus-within") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) continue;

    // Stagger only siblings arriving on the same row, never a whole mobile list.
    const sameRow = previous && previous.target.parentElement === target.parentElement &&
      Math.abs(previous.boundingClientRect.top - boundingClientRect.top) < 2;
    delay = sameRow ? Math.min(delay + 65, 195) : 0;
    previous = entry;
    const animation = target.animate(
      [{ opacity: 0, translate: "0 18px" }, { opacity: 1, translate: "0 0" }],
      { duration: 520, easing: "cubic-bezier(.22, 1, .36, 1)", delay, fill: "backwards" },
    );
    const show = () => animation.finish();
    target.addEventListener("focusin", show, { once: true });
    animation.onfinish = animation.oncancel = () => target.removeEventListener("focusin", show);
  }
}

export function revealOnScroll(element) {
  if (!element || !window.IntersectionObserver || !element.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  observer ??= new IntersectionObserver(enter, { rootMargin: "0px 0px -24px 0px" });
  element.dataset.reveal = "pending";
  observer.observe(element);
  return () => {
    observer.unobserve(element);
    delete element.dataset.reveal;
  };
}
