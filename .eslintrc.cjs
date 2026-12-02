/**
 * Lint focuses on real bugs (undefined identifiers, broken hook usage).
 * Style findings stay warnings so they never block CI.
 */
module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  parserOptions: { ecmaVersion: 2022, sourceType: 'module', ecmaFeatures: { jsx: true } },
  plugins: ['react', 'react-hooks'],
  settings: { react: { version: '18.2' } },
  ignorePatterns: ['dist/', 'public/sw.js'],
  rules: {
    'no-undef': 'error',
    'react/jsx-no-undef': 'error',
    'react/jsx-uses-vars': 'error',
    'react/jsx-uses-react': 'error',
    'react-hooks/rules-of-hooks': 'error',
    'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true }],
  },
};
