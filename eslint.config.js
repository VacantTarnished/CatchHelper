import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: [".output", ".wxt", ".claude", "playwright-report", "src/game/generated", "test-results"] },
  {
    files: ["**/*.ts"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      curly: "error",
      eqeqeq: "error",
      "no-nested-ternary": "error",
      "@typescript-eslint/explicit-function-return-type": "error",
      // Every variable, constant, field and parameter names its type. The rule is marked as old, but nothing replaces it.
      "@typescript-eslint/typedef": [
        "error",
        {
          arrayDestructuring: true,
          arrowParameter: true,
          memberVariableDeclaration: true,
          objectDestructuring: true,
          parameter: true,
          propertyDeclaration: true,
          variableDeclaration: true,
        },
      ],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },
);
