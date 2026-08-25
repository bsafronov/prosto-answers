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
