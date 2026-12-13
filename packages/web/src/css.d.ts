// CSS side-effect imports (`import './button.css'`): the bundler handles them. Referenced from system.ts, which every
// component imports, so a TypeScript program that compiles these sources knows the module shape.
declare module '*.css'
