export const $ = (selector) => document.querySelector(selector);

export function status(element, message = '', error = false) {
  element.textContent = message;
  element.dataset.error = String(error);
}

export function node(tag, message, className) {
  const element = document.createElement(tag);
  element.textContent = message;
  if (className) element.className = className;
  return element;
}
