import js from "@eslint/js";
export default [
  {
    ...js.configs.recommended,
    languageOptions: {
      globals: Object.fromEntries(
        [
          "window",
          "document",
          "navigator",
          "process",
          "console",
          "fetch",
          "Buffer",
          "AbortSignal",
          "URL",
          "setTimeout",
          "setInterval",
        ].map((k) => [k, "readonly"]),
      ),
    },
  },
];
