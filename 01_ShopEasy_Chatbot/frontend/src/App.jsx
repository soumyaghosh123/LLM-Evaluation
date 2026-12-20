import { useCallback, useEffect, useRef, useState } from 'react'
import { CATEGORIES, PRODUCTS } from './data.js'

const GREETING = "Hi! I'm ShopBot, your ShopSphere virtual assistant. How can I help you today?"
const HEALTH_CHECK_MS = 30000

const categoryById = (id) => CATEGORIES.find((c) => c.id === id)

function Icon({ path }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
  )
}

function errorText(res, data) {
  const detail = data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg
  return `Request failed (HTTP ${res.status}).`
}

function Catalogue({ disabled, onDetails }) {
  return (
    <div className="catalogue" aria-label="Product catalogue">
      {PRODUCTS.map((p) => (
        <article key={p.sku}>
          <h3>{p.name}</h3>
          <p className="sku">{p.sku}</p>
          <p>{p.about}</p>
          <div>
            <strong>{p.price}</strong>
            <button type="button" disabled={disabled} aria-label={`View details of ${p.name}`}
              onClick={() => onDetails(`Tell me about ${p.sku}.`)}>View Details</button>
          </div>
        </article>
      ))}
    </div>
  )
}

export default function App() {
  // The conversation. Only 'message' items go to the backend; 'category' and
  // 'catalogue' items are navigation shown on screen, not customer questions.
  const [items, setItems] = useState([{ kind: 'message', role: 'assistant', content: GREETING }])
  const [selected, setSelected] = useState(null)
  const [input, setInput] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')
  const [health, setHealth] = useState({ online: null, model: '', mode: '' })
  const bottom = useRef(null)

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch('/health')
      if (!res.ok) throw new Error()
      const h = await res.json()
      setHealth({ online: true, model: h.model, mode: h.groq_configured ? 'live' : 'mock' })
    } catch {
      setHealth((h) => ({ ...h, online: false }))
    }
  }, [])

  useEffect(() => {
    checkHealth()
    const timer = setInterval(checkHealth, HEALTH_CHECK_MS)
    return () => clearInterval(timer)
  }, [checkHealth])

  useEffect(() => {
    // Leave the welcome screen at the top until the customer does something.
    if (items.length > 1 || waiting || error) bottom.current?.scrollIntoView({ block: 'end' })
  }, [items, waiting, error])

  function addNavigation(item) {
    setItems((all) => {
      const last = all[all.length - 1]
      return last.kind === item.kind && last.id === item.id ? all : [...all, item]
    })
  }

  function selectCategory(id) {
    setSelected(id)
    addNavigation({ kind: 'category', id })
  }

  async function send(text) {
    const message = text.trim()
    if (!message || waiting) return
    const history = items
      .filter((i) => i.kind === 'message')
      .map(({ role, content }) => ({ role, content }))
    const question = { kind: 'message', role: 'user', content: message }
    setItems((all) => [...all, question])
    setInput('')
    setError('')
    setWaiting(true)
    try {
      let res
      try {
        res = await fetch('/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, history }),
        })
      } catch {
        throw new Error("Can't reach ShopBot. Check your connection and try again.")
      }
      const data = await res.json().catch(() => null)
      if (!res.ok || !data) throw new Error(errorText(res, data))
      setItems((all) => [...all, { kind: 'message', role: 'assistant', content: data.reply, mode: data.mode }])
      setHealth({ online: true, model: data.model, mode: data.mode })
    } catch (e) {
      // Take the unanswered question back out of the history so it can be resent.
      setItems((all) => all.filter((i) => i !== question))
      setInput((current) => current || message)
      setError(e.message)
      checkHealth()
    } finally {
      setWaiting(false)
    }
  }

  const category = selected && categoryById(selected)

  return (
    <main>
      <header>
        <img src="/favicon.svg" alt="" />
        <div className="brand">
          <h1>ShopBot</h1>
          <p>ShopSphere customer support</p>
        </div>
        <div className="status">
          <span className={health.online ? 'dot on' : 'dot'}>
            {health.online === null ? 'Connecting' : health.online ? 'Online' : 'Offline'}
          </span>
          {health.mode && <strong className={health.mode}>{health.mode === 'live' ? 'Live' : 'Mock'}</strong>}
          {health.model && <span className="model">{health.model}</span>}
        </div>
      </header>

      {health.mode === 'mock' && (
        <p className="notice">Mock mode: replies are canned text, not real AI answers.</p>
      )}

      <section className="conversation" aria-live="polite" aria-label="Conversation">
        {items.map((item, i) => {
          if (item.kind === 'category') {
            return <p key={i} className="picked">Topic: <b>{categoryById(item.id).title}</b></p>
          }
          if (item.kind === 'catalogue') {
            return <Catalogue key={i} disabled={waiting} onDetails={send} />
          }
          return (
            <div key={i} className={`bubble ${item.role}`}>
              <span className="who">{item.role === 'user' ? 'You' : 'ShopBot'}{item.mode === 'mock' && ' (mock)'}</span>
              {item.content}
            </div>
          )
        }).toSpliced(1, 0, (
          <div key="welcome" className="welcome">
            <p>I can help you with the following topics. Select a category or type your question.</p>
            <div className="cards">
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" onClick={() => selectCategory(c.id)}>
                  <Icon path={c.icon} />
                  <b>{c.title}</b>
                  <span>{c.about}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
        {waiting && (
          <div className="bubble assistant typing" role="status" aria-label="ShopBot is typing"><i /><i /><i /></div>
        )}
        {error && <div className="error" role="alert">{error}</div>}
        <div ref={bottom} />
      </section>

      <footer>
        {category && (
          <>
            <nav className="row" aria-label="Support categories">
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" aria-pressed={c.id === selected} onClick={() => selectCategory(c.id)}>
                  {c.title}
                </button>
              ))}
            </nav>
            <div className="row questions" aria-label={`Suggested questions: ${category.title}`}>
              {category.id === 'products' && (
                <button type="button" className="browse" onClick={() => addNavigation({ kind: 'catalogue' })}>
                  Browse catalogue
                </button>
              )}
              {category.questions.map((q) => (
                <button key={q} type="button" disabled={waiting} onClick={() => send(q)}>{q}</button>
              ))}
            </div>
          </>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input) }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question"
            aria-label="Your question"
          />
          <button type="submit" disabled={waiting || !input.trim()}>{waiting ? 'Sending…' : 'Send'}</button>
        </form>
      </footer>
    </main>
  )
}
