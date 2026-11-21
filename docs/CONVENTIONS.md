# Conventions

- Use camelCase for values and functions and PascalCase for TypeScript types and components. Use Expo Router's file naming in `app/`.
- Keep routes thin. Put screen implementation in `src/features/`, reusable UI in `src/design/`, pure rules in `src/domain/`, and data loading in `src/data/`.
- Keep translated copy in `src/i18n/locales/`. Put fictional fixtures in `src/data/__fixtures__/`.
- Test business rules with focused Jest tests. Use React Native Testing Library to exercise navigation and user-visible behavior. Run `npm run check` before pushing.
- Start commit subjects with `[P#] ` and say why the change exists. Stage explicit paths and keep each commit focused.
- Check that a dependency is free and Expo Go compatible before adding it. Install native dependencies only with `npx expo install <package>`. Commit the lockfile and give the reason for each dependency in the PR.
