// jsdom has no matchMedia, canvas, ResizeObserver or scrollIntoView
window.matchMedia ??= q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
globalThis.matchMedia ??= window.matchMedia;
HTMLCanvasElement.prototype.getContext = () => ({ setTransform() {}, clearRect() {}, beginPath() {}, roundRect() {}, rect() {}, fill() {} });
window.ResizeObserver ??= class { observe() {} disconnect() {} };
Element.prototype.scrollIntoView ??= function () {};
