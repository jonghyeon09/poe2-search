import '@testing-library/jest-dom/vitest';

// jsdom은 배치를 계산하지 않아서, 보이는 줄만 그리는 목록에 크기를 알려 준다.
Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, value: 600 });
Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 400 });
Element.prototype.scrollTo ??= () => {};
Element.prototype.scrollIntoView ??= () => {};
