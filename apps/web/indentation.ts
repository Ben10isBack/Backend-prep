// Keep bracket indentation consistent across the exercise and scratchpad models.
export const indentationRules = {
  increaseIndentPattern: /^(?!\s*\/\/).*[{[(]\s*(?:\/\/.*)?$/,
  decreaseIndentPattern: /^\s*[}\])]/,
}
export const indentationOptions = {
  autoIndent: 'full',
  tabSize: 2,
  insertSpaces: true,
  detectIndentation: false,
  formatOnPaste: false,
} as const
