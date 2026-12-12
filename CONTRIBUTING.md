# Contributing to Preptrix

First off, thanks for taking the time to contribute! 🎉

## How to Contribute

1. **Fork the repo** and create your branch from `main`.
2. If you've added code that should be tested, add tests.
3. Ensure the build passes locally (`npm run build`).
4. Issue that Pull Request!

## Local Development

To set up the project locally, run the following commands:

    # Clone your fork
    git clone https://github.com/YOUR_USERNAME/preptrix.git
    cd preptrix

    # Install dependencies
    npm install

    # Start the dev server
    npm run dev

## Code Style
- We use Tailwind CSS for styling. Avoid writing custom CSS unless absolutely necessary.
- Ensure all TypeScript types are strictly defined. No `any` types in new code.
- Run `npm run build` before pushing to ensure there are no compilation errors.
- Keep components small and focused. Extract complex logic into the `src/lib/` directory.