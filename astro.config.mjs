import mdx from "@astrojs/mdx";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import rehypeMermaid from "rehype-mermaid";

function rehypeFocusableOverflow() {
  return (tree) => {
    const visit = (node) => {
      if (
        node?.type === "element" &&
        (node.tagName === "table" || node.tagName === "picture")
      ) {
        node.properties ??= {};
        node.properties.tabIndex = 0;
        const mermaidImage =
          node.tagName === "picture" &&
          node.children?.find(
            (child) =>
              child?.type === "element" &&
              child.tagName === "img" &&
              String(child.properties?.id ?? "").startsWith("mermaid-"),
          );
        if (mermaidImage) {
          mermaidImage.properties ??= {};
          mermaidImage.properties.alt =
            "Схема. Текстовое описание приведено после ответа.";
        }
      }
      for (const child of node?.children ?? []) visit(child);
    };
    visit(tree);
  };
}

const contentPlugins = [
  [rehypeMermaid, { strategy: "img-svg", dark: true }],
  rehypeFocusableOverflow,
];

export default defineConfig({
  output: "static",
  site: "https://bsafronov.github.io",
  base: "/prosto-answers",
  trailingSlash: "always",
  integrations: [
    mdx({
      syntaxHighlight: false,
      processor: unified({
        rehypePlugins: contentPlugins,
      }),
    }),
    sitemap(),
  ],
  markdown: {
    processor: unified({
      rehypePlugins: contentPlugins,
    }),
  },
});
