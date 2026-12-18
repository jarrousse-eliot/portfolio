# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Editing the site content from the browser

Open `/portfolio/admin` (or Account button → "Edit site content") to edit the portfolio data without touching code.

1. Create a **fine-grained personal access token**: https://github.com/settings/personal-access-tokens/new
   - Repository access: only `jarrousse-eliot/portfolio`
   - Permissions: **Contents → Read and write**
   - Set an expiry date, generate it and paste it into the admin page.
2. The token is kept in the browser tab (session only) unless "Keep me connected on this device" is ticked. It is only sent to
   `api.github.com` — the site has no backend.
3. Editing writes nothing until you press **Save**, which commits the changed files to `main`:
   `src/data/formations.json`, `src/data/degrees.json`, `src/data/projects.json`, `src/data/tags.json`,
   `src/data/profile.json` and `src/locales/{en,fr,de}/projects.json`.

`.github/workflows/deploy.yml` builds and pushes `dist` to the `gh-pages` branch on every push to `main`, so a commit from the
editor reaches the live site in about a minute (keep GitHub Pages serving the `gh-pages` branch). Page copy — headings, intro,
role — stays in `src/locales/*/common.json`.

Optional repository overrides can be set in `.env` (see `.env.example`).
