export function safeHtmlPreview(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc
    .querySelectorAll(
      "script,iframe,frame,frameset,object,embed,base,meta,link,form,input,button,textarea,select,svg,math",
    )
    .forEach((el) => el.remove());
  for (const element of doc.querySelectorAll("*"))
    for (const attr of [...element.attributes])
      if (
        /^on/i.test(attr.name) ||
        [
          "src",
          "srcset",
          "href",
          "action",
          "formaction",
          "srcdoc",
          "xlink:href",
          "ping",
          "poster",
          "background",
        ].includes(attr.name.toLowerCase())
      )
        element.removeAttribute(attr.name);
  return (
    '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;; form-action &apos;none&apos;; base-uri &apos;none&apos;">' +
    doc.documentElement.outerHTML
  );
}
