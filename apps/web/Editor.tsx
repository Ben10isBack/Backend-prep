import { indentationOptions, indentationRules } from './indentation'
import { useEffect, useRef } from 'react'
import * as monaco from 'monaco-editor/editor/editor.api'
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching'
import 'monaco-editor/editor/contrib/comment/browser/comment'
import Worker from 'monaco-editor/editor/editor.worker.js?worker'
// @ts-expect-error Bundled Monarch definitions are JS.
import { language, conf } from 'monaco-editor/languages/definitions/javascript/javascript'
import 'monaco-editor/editor/contrib/suggest/browser/suggestController'
// @ts-expect-error Bundled SQL language definition.
import { language as sql, conf as config } from 'monaco-editor/languages/definitions/sql/sql'
monaco.languages.register({ id: 'sql' })
monaco.languages.setLanguageConfiguration('sql', config)
monaco.languages.setMonarchTokensProvider('sql', sql)
self.MonacoEnvironment = { getWorker: () => new Worker() }
monaco.languages.register({ id: 'javascript' })
monaco.languages.setLanguageConfiguration('javascript', { ...conf, indentationRules })
monaco.languages.setMonarchTokensProvider('javascript', language)
monaco.editor.defineTheme('trail', {
  base: 'vs-dark',
  inherit: true,
  colors: {
    'editor.background': '#111416',
    'editor.lineHighlightBackground': '#191e21',
    'editorLineNumber.foreground': '#89949b',
    'editorLineNumber.activeForeground': '#d5dedb',
    'editorCursor.foreground': '#ffb443',
    'editor.selectionBackground': '#344857',
  },
  rules: [
    { token: 'keyword', foreground: 'c49afa' },
    { token: 'number', foreground: 'ffa868' },
    { token: 'string', foreground: '9dde97' },
    { token: 'delimiter', foreground: 'c1cbd5' },
    { token: 'identifier', foreground: '9cd3fa' },
    { token: 'comment', foreground: '899a91' },
  ],
})
export default function Editor({
  value,
  onChange,
  onRun,
  onExit,
  words,
  size,
}: {
  value: string
  onChange: (s: string) => void
  onRun: () => void
  onExit: () => void
  words?: string[]
  size: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const current = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  const callbacks = useRef({ onChange, onRun, onExit })
  callbacks.current = { onChange, onRun, onExit }
  useEffect(() => {
    const ed = monaco.editor.create(ref.current!, {
      value,
      language: words ? 'sql' : 'javascript',
      theme: 'trail',
      ariaLabel: words
        ? 'SQL editor. Control Enter runs the query.'
        : 'JavaScript editor. Press Escape to move to the sample selector.',
      automaticLayout: true,
      ...indentationOptions,
      minimap: { enabled: false },
      fontFamily: '"JetBrains Mono", Consolas, monospace',
      fontSize: size,
      lineHeight: 24,
      wordWrap: 'on',
      lineNumbersMinChars: 3,
      scrollBeyondLastLine: false,
      padding: { top: 16 },
      folding: false,
      renderLineHighlight: 'line',
      contextmenu: false,
      overviewRulerLanes: 0,
      stickyScroll: { enabled: false },
    })
    const provider =
      words &&
      monaco.languages.registerCompletionItemProvider('sql', {
        provideCompletionItems(model, pos) {
          const w = model.getWordUntilPosition(pos)
          return {
            suggestions: words.map((label) => ({
              label,
              insertText: label,
              kind: monaco.languages.CompletionItemKind.Field,
              range: new monaco.Range(pos.lineNumber, w.startColumn, pos.lineNumber, w.endColumn),
            })),
          }
        },
      })
    current.current = ed
    ed.onDidChangeModelContent(() => callbacks.current.onChange(ed.getValue()))
    ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => callbacks.current.onRun())
    ed.addCommand(monaco.KeyCode.Escape, () => callbacks.current.onExit())
    return () => {
      provider?.dispose()
      ed.dispose()
      current.current = null
    }
  }, [])
  useEffect(() => {
    current.current?.updateOptions({ fontSize: size })
  }, [size])
  useEffect(() => {
    const ed = current.current
    if (ed && ed.getValue() !== value) {
      ed.pushUndoStop()
      ed.executeEdits('change', [{ range: ed.getModel()!.getFullModelRange(), text: value }])
      ed.pushUndoStop()
    }
  }, [value])
  return <div ref={ref} className="editor" />
}
