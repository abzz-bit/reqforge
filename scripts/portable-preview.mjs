import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const html = readFileSync("dist/index.html", "utf8");
const js = html.match(/src="(.+?\.js)"/)[1];
const css = html.match(/href="(.+?\.css)"/)[1];
writeFileSync(
  "reqforge-preview.html",
  html
    .replace(
      /<script[^>]+src="[^"]+"[^>]*><\/script>/,
      () =>
        '<script type="module">' +
        readFileSync(join("dist", js), "utf8").replace(
          /<\/script/gi,
          "<\\/script",
        ) +
        "</script>",
    )
    .replace(
      /<link[^>]+href="[^"]+\.css"[^>]*>/,
      () => "<style>" + readFileSync(join("dist", css), "utf8") + "</style>",
    ),
);
console.log(
  "Created reqforge-preview.html (file preview only; not a deployment)",
);
