import javascript from "@eslint/js";
import { defineConfig } from "eslint/config";
import globals from "globals";

export default defineConfig([
    {
        files: ["assets/js/**/*.js"],
        extends: [javascript.configs.recommended],
        languageOptions: {
            globals: globals.browser,
        },
    },
]);
