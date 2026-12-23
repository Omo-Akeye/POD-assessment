export default {
  '*.{ts,tsx,js,mjs}': ['oxlint --fix --max-warnings=0', 'prettier --write'],
  '*.{json,css,md,html,yml}': 'prettier --write',
};
