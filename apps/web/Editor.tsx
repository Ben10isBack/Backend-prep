import { palettes } from './themes'
import { useEditorPet } from './Grass'
import { EditorCompanion } from './Grass'
import type { ComponentProps } from 'react'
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
for (const [id, colors] of Object.entries(palettes))
  monaco.editor.defineTheme('trail-' + id, {
    base: 'vs-dark',
    inherit: true,
    colors: {
      'editor.background': colors.editor,
      'editor.lineHighlightBackground': colors.panel,
      'editorLineNumber.foreground': '#89949b',
      'editorLineNumber.activeForeground': '#d5dedb',
      'editorCursor.foreground': colors.accent,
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
// Fit the companion in unused editor space, including on wrapped lines.
function fitCompanion(
  ed: monaco.editor.IStandaloneCodeEditor,
  host: HTMLDivElement,
  scale: number,
) {
  const panel = host.parentElement!
  const range = document.createRange()
  let scheduled = 0
  function fit() {
    scheduled = 0
    const box = host.getBoundingClientRect()
    if (!box.width || !box.height) return
    const right = box.right - 16,
      bottom = box.bottom - 6
    const ideal = Math.floor(
      Math.min(270 * scale, box.width * 0.43 * scale, box.height * 1.04 * scale, box.height * 1.29),
    )
    let width = ideal
    const avoid = (rect: DOMRect) => {
      if (rect.bottom < bottom - width / 1.35 || rect.right < right - width || rect.top >= bottom)
        return
      width = Math.min(width, Math.max(right - rect.right - 5, (bottom - rect.bottom - 4) * 1.35))
    }
    // Read text rectangles, since Monaco's line containers span the viewport.
    for (const line of host.querySelectorAll('.view-lines .view-line')) {
      if (line.getBoundingClientRect().bottom < bottom - width / 1.35) continue
      range.selectNodeContents(line)
      avoid(range.getBoundingClientRect())
    }
    for (const el of host.querySelectorAll(
      '.cursors-layer .cursor, .suggest-widget.visible, .monaco-hover',
    )) {
      avoid(el.getBoundingClientRect())
    }
    const crowded = width < 78
    panel.classList.toggle('petCrowded', crowded)
    panel.style.setProperty('--pet-width', Math.floor(crowded ? Math.min(92, ideal) : width) + 'px')
  }
  function update() {
    if (!scheduled) scheduled = requestAnimationFrame(fit)
  }
  const observers = [
    ed.onDidScrollChange(update),
    ed.onDidLayoutChange(update),
    ed.onDidChangeModelContent(update),
    ed.onDidChangeCursorPosition(update),
    ed.onDidContentSizeChange(update),
  ]
  const resize = new ResizeObserver(update)
  resize.observe(host)
  update()
  return () => {
    resize.disconnect()
    observers.forEach((o) => o.dispose())
    cancelAnimationFrame(scheduled)
  }
}
export default function Editor({
  companion,
  value,
  onChange,
  onRun,
  onExit,
  words,
  size,
}: {
  companion: ComponentProps<typeof EditorCompanion>
  value: string
  onChange: (s: string) => void
  onRun: () => void
  onExit: () => void
  words?: string[]
  size: number
}) {
  const { enabled, size: petSize, palette } = useEditorPet()
  useEffect(() => {
    monaco.editor.setTheme('trail-' + palette)
  }, [palette])
  const ref = useRef<HTMLDivElement>(null)
  const current = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  const callbacks = useRef({ onChange, onRun, onExit })
  callbacks.current = { onChange, onRun, onExit }
  useEffect(() => {
    const ed = monaco.editor.create(ref.current!, {
      value,
      language: words ? 'sql' : 'javascript',
      theme: 'trail-' + palette,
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
    if (enabled && current.current && ref.current)
      return fitCompanion(current.current, ref.current, [0.68, 1, 1.22][petSize])
  }, [enabled, petSize])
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
  return (
    <div className="editor petEditor">
      <div className="editorMount" ref={ref} />
      {enabled && <EditorCompanion {...companion} />}
    </div>
  )
}
