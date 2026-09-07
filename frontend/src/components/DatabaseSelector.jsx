import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { Database, ChevronDown, Check } from 'lucide-react'
import { API_BASE } from '../utils/deployment'

// SQL-mode database picker, styled and behaving like a model-selector
// pill: click to open a small popup list, pick one, it closes. Sits right
// next to the SQL mode badge above the message input. Only rendered when
// the current user has 2+ assigned databases — one database means
// there's nothing to pick, so MessageInputBar doesn't even mount this.
export default function DatabaseSelector({ activeDatabaseId, onChange }) {
  const [databases, setDatabases] = useState([])
  const [loading, setLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const response = await axios.get(`${API_BASE}/sql/my-databases`)
        if (cancelled) return
        const list = response.data.data || []
        setDatabases(list)
        if (!activeDatabaseId && list.length > 0) {
          const defaultDb = list.find(d => d.is_default) || list[0]
          onChange(defaultDb.id)
        }
      } catch (err) {
        console.error('Failed to fetch assigned databases:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Close on outside click / Escape, same UX as a typical model picker.
  useEffect(() => {
    if (!isOpen) return
    const handleClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [isOpen])

  if (loading || databases.length === 0) return null
  // Only one database assigned — nothing to pick, don't clutter the UI.
  if (databases.length === 1) return null

  const activeDb = databases.find(d => d.id === activeDatabaseId) || databases[0]

  return (
    <div className="database-selector" ref={containerRef}>
      <button
        type="button"
        className="database-selector-trigger"
        onClick={() => setIsOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        title="Database this SQL conversation queries"
      >
        <Database size={13} className="database-selector-icon" />
        <span className="database-selector-label">{activeDb.db_name}</span>
        <ChevronDown size={13} className={`database-selector-chevron${isOpen ? ' open' : ''}`} />
      </button>

      {isOpen && (
        <div className="database-selector-menu" role="listbox">
          {databases.map(db => (
            <button
              key={db.id}
              type="button"
              role="option"
              aria-selected={db.id === activeDatabaseId}
              className={`database-selector-option${db.id === activeDatabaseId ? ' selected' : ''}`}
              onClick={() => {
                onChange(db.id)
                setIsOpen(false)
              }}
            >
              <span className="database-selector-option-name">
                {db.db_name}
                {db.is_default && <span className="database-selector-option-default"> (default)</span>}
              </span>
              {db.id === activeDatabaseId && <Check size={13} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
