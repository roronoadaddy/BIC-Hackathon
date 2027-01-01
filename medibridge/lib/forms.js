export function formSubmit(handler) {
  return (event) => {
    event.preventDefault();
    handler(new FormData(event.currentTarget));
  };
}

export function fieldValue(formData, key) {
  return String(formData.get(key) ?? "").trim();
}
