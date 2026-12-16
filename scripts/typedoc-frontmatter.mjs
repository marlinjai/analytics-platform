// @ts-check
/**
 * Gives every generated SDK reference page the front matter the hand-written
 * docs pages carry, so the docs site titles, orders and tags them alike.
 */
import { posix } from "node:path";
import { MarkdownPageEvent } from "typedoc-plugin-markdown";

const BASE = "/analytics/sdk/reference";

/**
 * TypeDoc links pages relatively (`analytics-core.md#assign`); the docs site
 * serves them under BASE without the .md suffix, so make every link absolute.
 * @param {string} body
 * @param {string} pageUrl
 */
function absoluteLinks(body, pageUrl) {
  return body.replace(
    /\]\((?!https?:|\/|#)([^)\s]+?)\.md(#[^)\s]*)?\)/g,
    (_, target, hash = "") => {
      const resolved = posix.normalize(
        posix.join(posix.dirname(pageUrl), target),
      );
      const path =
        resolved === "index"
          ? BASE
          : `${BASE}/${resolved.replace(/\/index$/, "")}`;
      return `](${path}${hash})`;
    },
  );
}

/** @param {import('typedoc-plugin-markdown').MarkdownApplication} app */
export function load(app) {
  app.renderer.on(MarkdownPageEvent.END, (page) => {
    const body = page.contents ?? "";
    const isIndex = page.url === "index.md";
    // Module names are unscoped (analytics-node) so page addresses carry no "@";
    // titles and headings show the npm name readers install.
    const moduleName = (body.match(/^# (.*)$/m)?.[1] ?? page.model.name).trim();
    const title = isIndex ? "SDK reference" : `@marlinjai/${moduleName}`;
    const description = isIndex
      ? "Every export of the Lumitra Analytics npm packages, generated from their source with TypeDoc"
      : `Every export of ${title}, generated from its source with TypeDoc`;
    const frontMatter = [
      "---",
      `title: ${JSON.stringify(title)}`,
      `description: ${JSON.stringify(description)}`,
      `order: ${isIndex ? 1 : 2}`,
      "type: documentation",
      "tags: [analytics, sdk, reference, generated]",
      "projects: [analytics-platform]",
      "---",
      "",
      "",
    ].join("\n");
    page.contents =
      frontMatter +
      absoluteLinks(
        isIndex
          ? body
              .replace(/^# .*\n/, "# SDK reference\n")
              .replace(/^- \[(analytics-[^\]]+)\]/gm, "- [@marlinjai/$1]")
          : body.replace(/^# .*\n/, `# ${title}\n`),
        page.url,
      );
  });
}
