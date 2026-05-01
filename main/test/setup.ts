import '@testing-library/jest-dom'

// jsdom does not implement requestAnimationFrame — stub synchronously so
// ErrorRefLink tests don't need waitFor after each click.
globalThis.requestAnimationFrame = (cb) => { cb(0); return 0 }
globalThis.cancelAnimationFrame = () => {}
