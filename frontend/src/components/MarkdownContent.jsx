import { useEffect, useState, useRef, Component } from 'react'
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react'
import './MarkdownContent.css'

const COLLAPSE_LINE_THRESHOLD = 20

// Short codes -> proper display names, same as GPT/Claude code headers.
const LANGUAGE_LABELS = {
  js: 'JavaScript', jsx: 'JSX', ts: 'TypeScript', tsx: 'TSX',
  py: 'Python', python: 'Python', rb: 'Ruby', go: 'Go', rs: 'Rust',
  java: 'Java', kt: 'Kotlin', c: 'C', cpp: 'C++', cs: 'C#',
  php: 'PHP', swift: 'Swift', sh: 'Shell', bash: 'Bash', zsh: 'Zsh',
  sql: 'SQL', html: 'HTML', css: 'CSS', scss: 'SCSS', json: 'JSON',
  yaml: 'YAML', yml: 'YAML', md: 'Markdown', xml: 'XML',
  dockerfile: 'Dockerfile', diff: 'Diff', text: 'Plain Text', txt: 'Plain Text',
}

function langLabel(lang) {
  if (!lang) return 'Text'
  return LANGUAGE_LABELS[lang.toLowerCase()] || lang
}

// LLM output sometimes glues a fence marker directly onto adjacent text —
// most commonly the CLOSING ``` landing mid-line right before the next
// sentence/heading, e.g. "root.mainloop()\n```**How it works**...".
// CommonMark requires a closing fence to sit alone on its line; if it
// doesn't, the parser never treats the block as closed and keeps consuming
// everything after it as literal code — which is why unrelated prose can
// end up trapped inside the code box. Fix it by walking the raw text and
// forcing every fence delimiter onto its own line before anything else
// (including the placeholder-extraction below) touches it.
function fixGluedFences(raw) {
  const parts = raw.split('```')
  if (parts.length < 3) return raw // no fence pair present, nothing to fix

  let result = parts[0]
  let inFence = false
  for (let i = 1; i < parts.length; i++) {
    inFence = !inFence
    let part = parts[i]

    if (inFence) {
      // Entering a fence — "```python\nimport ..." is the normal shape
      // (info string, then a real newline before code starts). Leave as-is;
      // the glued-closing-fence case below is the one actually seen in the
      // wild and worth guarding against.
      result += '```' + part
    } else {
      // Leaving a fence: nothing but the fence marker should be on this
      // line. If real content follows immediately, push it to the next line.
      if (part.length > 0 && !/^\r?\n/.test(part)) {
        result += '```\n' + part
      } else {
        result += '```' + part
      }
    }
  }
  return result
}

// Decide whether a single line, taken from INSIDE a fenced code block, is
// actually leftover explanation text the model failed to move outside the
// fence (rather than real code). Kept deliberately conservative — anything
// indented, a comment, or containing code punctuation is always treated as
// code, even if it reads like a sentence.
function isProseLine(line) {
  const trimmed = line.trim()
  if (!trimmed) return false
  // Indentation almost always means "still inside a code structure" (a
  // function body, a dict literal, etc.) — never reclassify as prose.
  if (/^[ \t]/.test(line)) return false
  // Comments belong to the code, whatever they say.
  if (/^#/.test(trimmed)) return false
  // "1. **Thing**" / "1.**Thing**" — a numbered, bolded explanation item.
  if (/^\d+\.\s*\*\*/.test(trimmed)) return true
  // "**Heading text**" starting a line.
  if (/^\*\*[A-Za-z][A-Za-z0-9 ,'-]{2,60}\*\*/.test(trimmed)) return true
  // A plain English sentence: ends in punctuation, several words, and has
  // none of the punctuation that shows up in real code lines.
  const hasCodeSyntax = /[{}();=<>]|^\s*(def|class|import|from|const|let|var|function|return|if|elif|else|for|while|try|except|#!)\b/.test(trimmed)
  const words = trimmed.replace(/[`*]/g, '').split(/\s+/).filter(Boolean)
  if (!hasCodeSyntax && /[.!?]$/.test(trimmed) && words.length >= 4) return true
  return false
}

// Scans a fence's body from the bottom up. As long as trailing lines look
// like prose (or are blank), keep peeling them off; stop at the first line
// that looks like real code. Returns the code kept inside the block and any
// prose that should move outside it.
function splitCodeAndProse(body) {
  const lines = body.split('\n')
  let boundary = lines.length
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i]
    if (line.trim() === '') { boundary = i; continue }
    if (isProseLine(line)) { boundary = i; continue }
    break // hit a real code line — everything above this stays in the block
  }
  const code = lines.slice(0, boundary).join('\n').replace(/\s+$/, '')
  const prose = lines.slice(boundary).join('\n').replace(/^\s+/, '')
  return { code, prose }
}

// The model sometimes keeps writing after the code is finished without
// ever leaving the fence — explanation text ends up trapped inside the
// code box instead of rendering as normal markdown beneath it. This walks
// every fenced block (closed or not — an entirely missing closing fence is
// handled too) and moves any trailing prose it finds back outside, so the
// box holds only code and the write-up appears above/below it as normal
// text.
function extractTrailingProseFromFences(raw) {
  const parts = raw.split('```')
  if (parts.length < 2) return raw // no fence marker at all, nothing to do

  let result = parts[0]
  let inFence = false
  for (let i = 1; i < parts.length; i++) {
    inFence = !inFence
    const part = parts[i]
    if (inFence) {
      const firstNewline = part.indexOf('\n')
      if (firstNewline === -1) { result += '```' + part; continue }
      const infoLine = part.slice(0, firstNewline)
      const body = part.slice(firstNewline + 1)
      const { code, prose } = splitCodeAndProse(body)
      // Always emit our own closing fence here — this both fixes the
      // "glued closing" case and, if the model never closed the fence at
      // all (odd number of ``` in the whole message), supplies the
      // missing closing marker so the block doesn't swallow the rest of
      // the message.
      result += '```' + infoLine + '\n' + code + '\n```'
      if (prose) result += '\n\n' + prose
    } else {
      result += part
    }
  }
  return result
}

// LLM output sometimes drops the space around a bold marker entirely on
// either side — "top of**Starlette**(for the web" — which is syntactically
// still valid CommonMark (the emphasis still parses), so normalizeMarkdown's
// other rules don't catch it. Once rendered, the stripped ** markers leave
// the surrounding words fused together: "ofStarlette", "frameworkfor",
// "docsare". Walk the string alternating in/out of bold spans (same
// approach as fixGluedFences above) and insert a real space wherever a
// marker has no whitespace, opening punctuation, or start/end-of-string on
// that side.
function fixGluedBold(text) {
  const parts = text.split('**')
  if (parts.length < 3) return text // no bold pair present, nothing to fix

  let result = parts[0]
  let inBold = false
  for (let i = 1; i < parts.length; i++) {
    inBold = !inBold
    const part = parts[i]
    if (inBold) {
      // Entering bold — insert a space before ** unless one (or an opening
      // bracket/quote/dash, or start of string) is already there.
      if (result.length > 0 && !/[\s([{"'-]$/.test(result)) {
        result += ' '
      }
      result += '**' + part
    } else {
      // Leaving bold — insert a space after ** unless the next character
      // is whitespace, closing punctuation, or the string just ends.
      result += '**'
      if (part.length > 0 && !/^[\s.,!?;:)\]}'"-]/.test(part)) {
        result += ' '
      }
      result += part
    }
  }
  return result
}

// LLM output is frequently "almost markdown" — missing a space after a list
// marker, a heading hash, or a blockquote arrow. CommonMark treats those as
// plain text rather than structure, so the intended list/heading/quote never
// forms and single newlines between the lines collapse into spaces (soft
// breaks), producing one run-on paragraph. We patch the common cases here.
//
// Everything runs on text OUTSIDE fenced code blocks only — a `-flag` in a
// shell example or a `#comment` in Python must not be touched.
function normalizeMarkdown(raw) {
  if (typeof raw !== 'string') return ''

  const glueFixed = fixGluedFences(raw)
  const proseExtracted = extractTrailingProseFromFences(glueFixed)

  const fences = []
  const withPlaceholders = proseExtracted.replace(/```[\s\S]*?```/g, (match) => {
    fences.push(match)
    return `\u0000FENCE${fences.length - 1}\u0000`
  })

  const boldFixed = fixGluedBold(withPlaceholders)

  const normalized = boldFixed
    // "** word **" / "**word **" — a space touching the ** marker breaks
    // CommonMark's emphasis rule, so it prints literal asterisks.
    .replace(/\*\*\s+([^*]*?)\s*\*\*/g, '**$1**')
    .replace(/\*\*([^*]*?)\s+\*\*/g, '**$1**')
    // "---Heading text" isn't a real markdown rule (a thematic break needs
    // the WHOLE line to be dashes) — it's just dashes used as a divider.
    .replace(/^-{2,}(?=[^\s-])/gm, '')
    // "-Label" (dash glued to the word) isn't valid bullet syntax.
    .replace(/^-(?=[^\s-])/gm, '- ')
    // "1.Label" — ordered list marker needs a space too.
    .replace(/^(\d+)\.(?=[^\s.])/gm, '$1. ')
    // "##Heading" — needs a space after the hashes.
    .replace(/^(#{1,6})(?=[^\s#])/gm, '$1 ')
    // ">Quote" — blockquote marker needs a space.
    .replace(/^>(?=[^\s>])/gm, '> ')
    // "Label:-First item" — the first bullet in a list sometimes gets
    // glued straight onto the intro line's colon with no line break at
    // all (later items in the same list are usually fine). Split it onto
    // its own line so it becomes a real list item too.
    .replace(/:[ \t]*-(?=[^\s-])/g, ':\n- ')
    // "**Heading**1. First item" glued straight onto a numbered list, no
    // break at all. Runs LAST — the "** word **" trim above would
    // otherwise treat this closing ** and the next item's opening ** as
    // one span and re-merge the break we're about to insert.
    .replace(/\*\*(\d+)\.(?=\S)/g, '**\n\n$1. ')

  return normalized.replace(/\u0000FENCE(\d+)\u0000/g, (_, i) => fences[Number(i)])
}

function CodeBlock({ language, value }) {
  const [copied, setCopied] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const lineCount = value.split('\n').length
  const isLong = lineCount > COLLAPSE_LINE_THRESHOLD

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard API can fail (no permission, insecure context) — fail quiet.
    }
  }

  return (
    <div className="md-code-block">
      <div className="md-code-header">
        <span className="md-code-lang">{langLabel(language)}</span>
        <button className={`md-code-copy ${copied ? 'md-code-copied' : ''}`} onClick={copy}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className={`md-code-pre ${isLong && !expanded ? 'md-code-collapsed' : ''}`}>
        <code>{value}</code>
      </pre>
      {isLong && (
        <button className="md-code-expand" onClick={() => setExpanded(e => !e)}>
          {expanded ? <><ChevronUp size={13} /> Collapse</> : <><ChevronDown size={13} /> Show {lineCount - COLLAPSE_LINE_THRESHOLD} more lines</>}
        </button>
      )}
    </div>
  )
}

function MermaidBlock({ code }) {
  const ref = useRef(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let mounted = true
    const render = async () => {
      try {
        let mermaid
        try {
          const mod = await import('mermaid')
          mermaid = mod.default
        } catch (importErr) {
          // Mermaid not available, show code instead
          if (mounted) setError('Diagram renderer unavailable')
          return
        }

        // securityLevel explicit, not left to mermaid's default: 'loose'
        // permits click-handler directives in diagram source that execute
        // arbitrary JS, and diagram source here isn't hand-authored — it
        // comes from LLM output, which can itself be steered by RAG
        // document content or SQL results echoed back into the prompt.
        // 'strict' sanitizes tags/attrs and disables that.
        mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict' })
        const id = `mermaid-${Math.random().toString(36).slice(2)}`
        const { svg } = await mermaid.render(id, code)
        if (mounted && ref.current) ref.current.innerHTML = svg
      } catch (e) {
        if (mounted) setError('Diagram could not be rendered')
      }
    }
    render()
    return () => { mounted = false }
  }, [code])

  if (error) return <pre className="md-code-pre">{code}</pre>
  return <div className="md-mermaid" ref={ref} />
}

// A single malformed message (unbalanced fence, plugin edge case, etc.)
// should never take down the whole chat. Catch it and fall back to plain
// text instead of a blank/crashed message bubble.
class MarkdownErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('MarkdownContent failed to render, showing plain text instead:', error)
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.fallbackText !== this.props.fallbackText) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (this.state.hasError) {
      return <p className="md-fallback">{this.props.fallbackText}</p>
    }
    return this.props.children
  }
}

// IMPORTANT: this object is defined once, at module scope — NOT inside
// MarkdownContent. react-markdown treats each key as a component TYPE.
// If this object (and the functions inside it, e.g. `code`) were
// recreated on every render of MarkdownContent, React would see a new
// component identity for every code block on every re-render and would
// unmount + remount the whole subtree — wiping CodeBlock's local
// `expanded` / `copied` state right after the user clicked "Show more
// lines", making the button look broken. Keeping this reference stable
// fixes that.
const markdownComponents = {
  code({ inline, className, children, ...props }) {
    const match = /language-(\w+)/.exec(className || '')
    const value = String(children).replace(/\n$/, '')

    // A fenced block with no language tag and no line break is
    // almost always the model wrapping one short term (e.g.
    // ```print```) in triple backticks instead of a single
    // inline backtick (`print`). Rendering that as a full block
    // — header bar, language badge, copy button — for a 5-char
    // word shreds the sentence it belongs to into fragments.
    // Treat it as inline code instead.
    const isTinyFakeBlock = !inline && !match && !value.includes('\n') && value.length <= 60

    if (inline || isTinyFakeBlock) {
      return <code className="md-inline-code" {...props}>{children}</code>
    }
    if (match?.[1] === 'mermaid') {
      return <MermaidBlock code={value} />
    }
    return <CodeBlock language={match?.[1]} value={value} />
  },
  table({ children }) {
    return <div className="md-table-wrap"><table className="md-table">{children}</table></div>
  },
  a({ href, children, ...props }) {
    // React does not sanitize href schemes — a javascript: URI
    // here would execute on click. href comes from LLM output,
    // not a trusted author, so block script-executing schemes
    // explicitly instead of relying on the browser.
    const isSafeScheme = !href || /^(https?:|mailto:|tel:|#|\/)/i.test(href.trim())
    const isExternal = /^https?:\/\//i.test(href || '')
    return (
      <a
        href={isSafeScheme ? href : undefined}
        className="md-link"
        {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...props}
      >
        {children}
      </a>
    )
  },
  img({ src, alt, ...props }) {
    // Same class of issue as the link handler above — only allow
    // schemes that can't execute script.
    const isSafeSrc = !src || /^(https?:|data:image\/)/i.test(src.trim())
    return (
      <img
        src={isSafeSrc ? src : undefined}
        alt={alt || ''}
        loading="lazy"
        className="md-img"
        onError={(e) => { e.currentTarget.style.display = 'none' }}
        {...props}
      />
    )
  },
}

export default function MarkdownContent({ text }) {
  const [Markdown, setMarkdown] = useState(null)
  const [remarkGfm, setRemarkGfm] = useState(null)

  const safeText = typeof text === 'string' ? text : ''
  const cleanedText = normalizeMarkdown(safeText)

  useEffect(() => {
    let mounted = true
    Promise.all([import('react-markdown'), import('remark-gfm')]).then(
      ([{ default: ReactMarkdown }, { default: plugin }]) => {
        if (!mounted) return
        setMarkdown(() => ReactMarkdown)
        setRemarkGfm(() => plugin)
      }
    )
    return () => { mounted = false }
  }, [])

  if (!safeText) return null

  if (!Markdown || !remarkGfm) {
    return <p className="md-fallback">{cleanedText}</p>
  }

  return (
    <div className="md-content">
      <MarkdownErrorBoundary fallbackText={cleanedText}>
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={markdownComponents}
        >
          {cleanedText}
        </Markdown>
      </MarkdownErrorBoundary>
    </div>
  )
}