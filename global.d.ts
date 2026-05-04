// Allow CSS imports from JavaScript/TypeScript modules
declare module '*.css' {
  const content: Record<string, string>
  export default content
}
