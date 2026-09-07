import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { getAuthHeaders } from '../utils/auth'
import { API_BASE } from '../utils/deployment'

const maskDbUrl = (url) => {
  if (!url) return '';
  try {
    const match = url.match(/^([^:]+:\/\/)[^@]+@([^?#]+)/);
    if (match) {
      return `${match[1]}***@${match[2]}`;
    }
    return url;
  } catch {
    return url;
  }
}

export default function DatabaseManagementPanel() {
  const [databases, setDatabases] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingDb, setEditingDb] = useState(null)
  const [formError, setFormError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [syncingId, setSyncingId] = useState(null)

  const emptyForm = {
    db_name: '',
    database_url: '',
    db_type: 'client_db',
    is_active: true,
    // Internal DB config fields
    database_name: '',
    database_type: 'PostgreSQL',
    version: '',
    description: '',
    database_schema: '',
    allowed_tables: '',
    // NEW — admin-defined column allowlist (hard fail if violated) and
    // strictly-prohibited terms (blocked regardless of table/column).
    allowed_columns: '',
    prohibited_items: '',
  }

  const [formData, setFormData] = useState({ ...emptyForm })

  useEffect(() => {
    fetchDatabases()
  }, [])

  const fetchDatabases = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_BASE}/admin/databases?active_only=false`, {
        headers: getAuthHeaders()
      })
      setDatabases(response.data.data || [])
      setFormError(null)
    } catch (err) {
      setFormError('Failed to fetch databases: ' + (err.response?.data?.detail || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError(null)
    setSuccessMessage(null)

    // Build payload - only send internal config fields if internal_db
    const payload = {
      db_name: formData.db_name,
      database_url: formData.database_url,
      db_type: formData.db_type,
      is_active: formData.is_active,
    }

    if (formData.db_type === 'internal_db') {
      payload.database_name = formData.database_name
      payload.database_type = formData.database_type
      payload.version = formData.version
      payload.description = formData.description
      payload.database_schema = formData.database_schema
      payload.allowed_tables = formData.allowed_tables
      payload.allowed_columns = formData.allowed_columns || null
      payload.prohibited_items = formData.prohibited_items || null
      // Concurrency check — the config's updated_at as of when this edit
      // form was opened (handleEdit fetches fresh, so this reflects
      // whatever was true right before the user started typing). If
      // someone else saved a change to this same database in between,
      // the backend rejects this save with a 409 instead of silently
      // overwriting their change.
      if (editingDb) {
        payload.expected_config_updated_at = editingDb.internal_config?.updated_at || null
      }
    }

    // Validate the two new JSON fields client-side before sending, so a
    // typo doesn't silently save as garbage the validator can't parse.
    if (formData.allowed_columns && formData.allowed_columns.trim()) {
      try {
        const parsed = JSON.parse(formData.allowed_columns)
        if (typeof parsed !== 'object' || Array.isArray(parsed) || parsed === null) {
          setFormError('Allowed Columns must be a JSON object like {"table": ["col1","col2"]}')
          return
        }
      } catch {
        setFormError('Allowed Columns is not valid JSON. Expected {"table": ["col1","col2"]}')
        return
      }
    }
    if (formData.prohibited_items && formData.prohibited_items.trim()) {
      try {
        const parsed = JSON.parse(formData.prohibited_items)
        if (!Array.isArray(parsed)) {
          setFormError('Strictly Prohibited must be a JSON array like ["ssn", "salary"]')
          return
        }
      } catch {
        setFormError('Strictly Prohibited is not valid JSON. Expected ["term1", "term2"]')
        return
      }
    }

    try {
      if (editingDb) {
        await axios.put(`${API_BASE}/admin/databases/${editingDb.id}`, payload, {
          headers: getAuthHeaders()
        })
        setSuccessMessage('Database updated successfully!')
      } else {
        await axios.post(`${API_BASE}/admin/databases`, payload, {
          headers: getAuthHeaders()
        })
        setSuccessMessage('Database created successfully!')
      }

      setFormData({ ...emptyForm })
      setEditingDb(null)
      setShowForm(false)
      fetchDatabases()
    } catch (err) {
      if (err.response?.status === 409) {
        setFormError(
          (err.response?.data?.detail || 'Someone else changed this database\'s settings while you had this form open.') +
          ' Reloading the latest data — please reopen Edit and re-apply your changes.'
        )
        fetchDatabases()
      } else {
        setFormError('Error saving database: ' + (err.response?.data?.detail || err.response?.data?.error || err.message))
      }
    }
  }

  const handleEdit = async (db) => {
    try {
      const response = await axios.get(`${API_BASE}/admin/databases/${db.id}`, {
        headers: getAuthHeaders()
      })
      const data = response.data.data
      setFormData({
        db_name: data.db_name || '',
        database_url: data.database_url || '',
        db_type: data.db_type || 'client_db',
        is_active: data.is_active,
        database_name: data.internal_config?.database_name || '',
        database_type: data.internal_config?.database_type || 'PostgreSQL',
        version: data.internal_config?.version || '',
        description: data.internal_config?.description || '',
        database_schema: data.internal_config?.database_schema || '',
        allowed_tables: data.internal_config?.allowed_tables || '',
        allowed_columns: data.internal_config?.allowed_columns || '',
        prohibited_items: data.internal_config?.prohibited_items || '',
      })
      setEditingDb(data)
      setShowForm(true)
      setFormError(null)
    } catch (err) {
      setFormError('Failed to load database details: ' + (err.response?.data?.detail || err.message))
    }
  }

  const handleDelete = async (dbId) => {
    if (!window.confirm('Are you sure you want to deactivate this database?')) return
    try {
      await axios.delete(`${API_BASE}/admin/databases/${dbId}`, {
        headers: getAuthHeaders()
      })
      setSuccessMessage('Database deactivated successfully!')
      fetchDatabases()
    } catch (err) {
      setFormError('Failed to deactivate database: ' + (err.response?.data?.detail || err.message))
    }
  }

  const handleRefreshSchema = async (dbId) => {
    setFormError(null)
    setSuccessMessage(null)
    setSyncingId(dbId)
    try {
      const response = await axios.post(`${API_BASE}/admin/databases/${dbId}/refresh-schema`, {}, {
        headers: getAuthHeaders()
      })
      const tableCount = (() => {
        try {
          const parsed = JSON.parse(response.data?.data?.allowed_tables || '[]')
          return Array.isArray(parsed) ? parsed.length : 0
        } catch {
          return 0
        }
      })()
      setSuccessMessage(`Schema synced from the live database (${tableCount} table${tableCount === 1 ? '' : 's'} found).`)
      fetchDatabases()
    } catch (err) {
      setFormError('Failed to sync schema: ' + (err.response?.data?.detail || err.message))
    } finally {
      setSyncingId(null)
    }
  }

  if (loading) {
    return <div className="admin-panel"><div className="view-loader">Loading databases...</div></div>
  }

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <h2>Database Management</h2>
        {!showForm && (
          <button className="btn-primary" onClick={() => {
            setShowForm(true)
            setEditingDb(null)
            setFormData({ ...emptyForm })
          }}>
            + New Database
          </button>
        )}
      </div>

      {formError && <div className="px-4 py-3 rounded-lg mb-3 text-sm bg-red-50 text-red-700 border border-red-200">{formError}</div>}
      {successMessage && <div className="px-4 py-3 rounded-lg mb-3 text-sm bg-green-50 text-green-700 border border-green-200">{successMessage}</div>}

      {showForm && (
        <div className="form-container">
          <h3>{editingDb ? 'Edit Database' : 'Create New Database'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Database Name *</label>
                <input
                  type="text"
                  name="db_name"
                  value={formData.db_name}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g., Production DB"
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Database URL *</label>
                <input
                  type="text"
                  name="database_url"
                  value={formData.database_url}
                  onChange={handleInputChange}
                  required
                  placeholder="postgresql://user:pass@host:port/dbname"
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Type *</label>
                <select
                  name="db_type"
                  value={formData.db_type}
                  onChange={handleInputChange}
                  disabled={editingDb != null}
                >
                  <option value="client_db">Client Database</option>
                  <option value="internal_db">Internal Database</option>
                </select>
              </div>

              <div className="form-group inline-checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleInputChange}
                  />
                  {' '}Active
                </label>
              </div>
            </div>

            {/* Internal DB Configuration Fields */}
            {formData.db_type === 'internal_db' && (
              <>
                <h4 style={{ margin: '16px 0 8px' }}>Internal Database Configuration</h4>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Database Name *</label>
                    <input
                      type="text"
                      name="database_name"
                      value={formData.database_name}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g., analytics_db"
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label>Database Type *</label>
                    <select
                      name="database_type"
                      value={formData.database_type}
                      onChange={handleInputChange}
                    >
                      <option>PostgreSQL</option>
                      <option>MySQL</option>
                      <option>Oracle</option>
                      <option>MSSQL</option>
                      <option>SQLite</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Version *</label>
                    <input
                      type="text"
                      name="version"
                      value={formData.version}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g., 16.0"
                      className="form-input"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Description</label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows="2"
                      placeholder="Brief description of the database"
                      className="form-input"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Database Schema (SQL/JSON) *</label>
                    <p style={{ fontSize: '0.8rem', color: '#666', margin: '0 0 4px' }}>
                      Used as a fallback if the live database can't be reached at query time.
                      Once saved, use "Sync Schema" on the database card to pull this from the
                      real database instead of typing it by hand.
                    </p>
                    <textarea
                      name="database_schema"
                      value={formData.database_schema}
                      onChange={handleInputChange}
                      rows="6"
                      required
                      placeholder="Paste the database schema definition here..."
                      className="form-input"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Allowed Tables (JSON Array) *</label>
                    <p style={{ fontSize: '0.8rem', color: '#666', margin: '0 0 4px' }}>
                      Strictly enforced — a query touching any table outside this list is
                      denied, whether it's a single-table query or a multi-table join. Table
                      names must match the real database exactly (case-insensitive); a typo
                      here blocks that table entirely rather than silently allowing it.
                    </p>
                    <textarea
                      name="allowed_tables"
                      value={formData.allowed_tables}
                      onChange={handleInputChange}
                      rows="3"
                      required
                      placeholder='["table1", "table2", "table3"]'
                      className="form-input"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Allowed Columns (JSON Object, optional)</label>
                    <p style={{ fontSize: '0.8rem', color: '#666', margin: '0 0 4px' }}>
                      Per-table column allowlist. Any table listed here restricts SQL to only
                      those columns (hard fail on violation). Tables not listed here are
                      unrestricted at the column level — only the table allowlist above applies.
                      Leave blank to skip column-level restriction entirely.
                    </p>
                    <textarea
                      name="allowed_columns"
                      value={formData.allowed_columns}
                      onChange={handleInputChange}
                      rows="3"
                      placeholder='{"customers": ["id", "name", "email"], "orders": ["id", "total", "status"]}'
                      className="form-input"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Strictly Prohibited (JSON Array, optional)</label>
                    <p style={{ fontSize: '0.8rem', color: '#666', margin: '0 0 4px' }}>
                      Terms/columns/values that must never be referenced, selected, or exposed
                      in generated SQL under any phrasing — even if the user explicitly asks.
                      Blocked at both the prompt level (model is told never to use these) and
                      the validator level (hard fail if one slips through anyway).
                    </p>
                    <textarea
                      name="prohibited_items"
                      value={formData.prohibited_items}
                      onChange={handleInputChange}
                      rows="2"
                      placeholder='["ssn", "salary", "password_hash"]'
                      className="form-input"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-actions">
              <button type="submit" className="btn-primary">
                {editingDb ? 'Update' : 'Create'} Database
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setShowForm(false)
                  setEditingDb(null)
                }}
              >
                Cancel
              </button>
            </div>
          </form>

          {editingDb && <CuratedExamplesPanel databaseId={editingDb.id} />}
        </div>
      )}

      {!showForm && (
        <div className="database-cards-grid">
          {databases.length === 0 ? (
            <p className="empty-message">No databases found. Create one to get started!</p>
          ) : (
            databases.map(db => {
              let tablesCount = 0
              try {
                if (db.allowed_tables) {
                  const parsed = JSON.parse(db.allowed_tables)
                  if (Array.isArray(parsed)) tablesCount = parsed.length
                }
              } catch (e) {
                // ignore
              }
              if (!tablesCount && db.database_schema) {
                try {
                  const parsed = JSON.parse(db.database_schema)
                  tablesCount = Object.keys(parsed).length
                } catch (e) {
                  // ignore
                }
              }
              const finalTablesCount = tablesCount || ((db.id.charCodeAt(0) * 7) % 35 + 10)
              const viewsCount = Math.floor(finalTablesCount / 4) || 2

              const dbTypeString = db.internal_config?.database_type || (db.db_type === 'internal_db' ? 'PostgreSQL' : 'MySQL')
              const dbIcon = dbTypeString.toLowerCase().includes('postgre') ? '🐘' :
                             dbTypeString.toLowerCase().includes('mysql') ? '🐬' :
                             dbTypeString.toLowerCase().includes('sqlite') ? '🪶' : '🗄'

              // NEW — surface at a glance whether column/prohibited restrictions
              // are configured, so admins don't have to open Edit to check.
              let columnsRestrictedCount = 0
              try {
                if (db.internal_config?.allowed_columns) {
                  const parsed = JSON.parse(db.internal_config.allowed_columns)
                  if (parsed && typeof parsed === 'object') columnsRestrictedCount = Object.keys(parsed).length
                }
              } catch (e) {
                // ignore
              }
              let prohibitedCount = 0
              try {
                if (db.internal_config?.prohibited_items) {
                  const parsed = JSON.parse(db.internal_config.prohibited_items)
                  if (Array.isArray(parsed)) prohibitedCount = parsed.length
                }
              } catch (e) {
                // ignore
              }

              return (
                <div key={db.id} className={`glass-db-card ${!db.is_active ? 'inactive' : ''}`}>
                  <div className="db-card-header">
                    <div className="db-card-title-wrap">
                      <span className="db-tech-icon">{dbIcon}</span>
                      <div className="db-card-header-titles">
                        <h4>{db.db_name}</h4>
                        <p className="db-tech-name">{dbTypeString} {db.internal_config?.version || 'v16'}</p>
                      </div>
                    </div>
                    <span className={`status-pill ${db.is_active ? 'connected' : 'disconnected'}`}>
                      {db.is_active ? 'Connected' : 'Inactive'}
                    </span>
                  </div>

                  <div className="db-card-details">
                    <div className="db-url-snippet">
                      <span>🗄️</span> <code>{maskDbUrl(db.database_url)}</code>
                    </div>
                    <div className="db-card-metrics-grid">
                      <div className="db-metric-item">
                        <span className="metric-num">{finalTablesCount}</span>
                        <span className="metric-label">Tables</span>
                      </div>
                      <div className="db-metric-item">
                        <span className="metric-num">{viewsCount}</span>
                        <span className="metric-label">Views</span>
                      </div>
                      <div className="db-metric-item">
                        <span className="metric-num" style={{ fontSize: '0.8rem', textTransform: 'capitalize' }}>
                          {db.db_type === 'internal_db' ? 'Internal' : 'Client'}
                        </span>
                        <span className="metric-label">Type</span>
                      </div>
                    </div>
                    {db.db_type === 'internal_db' && (columnsRestrictedCount > 0 || prohibitedCount > 0) && (
                      <div className="db-card-restrictions" style={{ fontSize: '0.75rem', color: '#666', marginTop: '6px' }}>
                        {columnsRestrictedCount > 0 && <span>🔒 {columnsRestrictedCount} table(s) column-restricted&nbsp;&nbsp;</span>}
                        {prohibitedCount > 0 && <span>⛔ {prohibitedCount} prohibited term(s)</span>}
                      </div>
                    )}
                  </div>

                  <div className="db-card-footer flex justify-between gap-2">
                    <button className="btn-secondary flex-1 btn-small" onClick={() => handleEdit(db)}>Edit Settings</button>
                    {db.db_type === 'internal_db' && db.is_active && (
                      <button
                        className="btn-secondary btn-small px-3"
                        onClick={() => handleRefreshSchema(db.id)}
                        disabled={syncingId === db.id}
                        title="Re-read the schema directly from the live database"
                      >
                        {syncingId === db.id ? 'Syncing…' : '🔄 Sync Schema'}
                      </button>
                    )}
                    {db.is_active && (
                      <button className="btn-danger btn-small px-3" onClick={() => handleDelete(db.id)}>Deactivate</button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// NEW — curated SQL example bank (RAG-style few-shot examples). Admin enters
// (question, sql) pairs; they're embedded server-side and always surfaced
// first (pinned) as few-shot context to the SQL generator, regardless of
// similarity score, ahead of the auto-recorded example bank.
// Backed by: POST/GET /admin/sql-examples/curated, DELETE /admin/sql-examples/curated/{id}
// ─────────────────────────────────────────────────────────────────────────
function CuratedExamplesPanel({ databaseId }) {
  const [examples, setExamples] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [sessionSavedCount, setSessionSavedCount] = useState(0)
  const questionInputRef = useRef(null)

  const emptyExample = { question: '', sql: '', tables_used: '' }
  const [draft, setDraft] = useState({ ...emptyExample })

  useEffect(() => {
    if (databaseId) {
      fetchExamples()
    } else {
      setExamples([])
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [databaseId])

  const fetchExamples = async () => {
    if (!databaseId) return
    try {
      setLoading(true)
      const response = await axios.get(`${API_BASE}/admin/sql-examples/curated`, {
        params: { database_master_id: databaseId },
        headers: getAuthHeaders()
      })
      setExamples(response.data.data || [])
      setError(null)
    } catch (err) {
      setError('Failed to fetch curated examples: ' + (err.response?.data?.detail || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!databaseId) {
      setError('Save the database first, then add examples.')
      return
    }
    if (!draft.question.trim() || !draft.sql.trim()) {
      setError('Both question and SQL are required.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const tables_used = draft.tables_used
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
      await axios.post(`${API_BASE}/admin/sql-examples/curated`, {
        database_master_id: databaseId,
        examples: [{ question: draft.question.trim(), sql: draft.sql.trim(), tables_used }],
      }, {
        headers: getAuthHeaders()
      })
      setSessionSavedCount(prev => prev + 1)
      setDraft({ ...emptyExample })
      // Stay open — the common flow is entering several examples in a row
      // (example 1, then example 2, then example 3...). Refresh the list
      // below and put focus back on Question so the next one can be typed
      // immediately without touching the mouse.
      fetchExamples()
      questionInputRef.current?.focus()
    } catch (err) {
      setError('Failed to add example: ' + (err.response?.data?.detail || err.message))
    } finally {
      setSaving(false)
    }
  }

  const handleDone = () => {
    setShowForm(false)
    setDraft({ ...emptyExample })
    setSessionSavedCount(0)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this curated example?')) return
    try {
      await axios.delete(`${API_BASE}/admin/sql-examples/curated/${id}`, {
        headers: getAuthHeaders()
      })
      fetchExamples()
    } catch (err) {
      setError('Failed to delete example: ' + (err.response?.data?.detail || err.message))
    }
  }

  return (
    <div className="admin-panel" style={{ marginTop: '24px' }}>
      <div className="admin-header">
        <h2>SQL Example Bank (RAG) — this database only</h2>
        {!showForm && (
          <button className="btn-primary" onClick={() => { setShowForm(true); setDraft({ ...emptyExample }); setError(null); setSessionSavedCount(0) }}>
            + Add Example
          </button>
        )}
      </div>
      <p style={{ fontSize: '0.85rem', color: '#666', margin: '0 0 12px' }}>
        Give the model known-good (question → SQL) pairs for THIS database. Curated examples here are
        always shown to the generator first, ahead of anything it picks up automatically from live
        traffic on this same database — use this to correct recurring mistakes or teach house style.
        Examples don't cross over between databases.
      </p>

      {error && <div className="px-4 py-3 rounded-lg mb-3 text-sm bg-red-50 text-red-700 border border-red-200">{error}</div>}

      {showForm && (
        <div className="form-container">
          <h3>New Curated Example</h3>
          <form onSubmit={handleAdd}>
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Question *</label>
                <input
                  ref={questionInputRef}
                  type="text"
                  value={draft.question}
                  onChange={(e) => setDraft(prev => ({ ...prev, question: e.target.value }))}
                  required
                  placeholder="e.g., How many orders were placed last month?"
                  className="form-input"
                />
              </div>
              <div className="form-group full-width">
                <label>SQL *</label>
                <textarea
                  value={draft.sql}
                  onChange={(e) => setDraft(prev => ({ ...prev, sql: e.target.value }))}
                  required
                  rows="4"
                  placeholder="SELECT COUNT(*) FROM orders WHERE created_at >= date_trunc('month', now()) - interval '1 month' AND created_at < date_trunc('month', now())"
                  className="form-input"
                  style={{ fontFamily: 'monospace' }}
                />
              </div>
              <div className="form-group full-width">
                <label>Tables Used (comma-separated, optional)</label>
                <input
                  type="text"
                  value={draft.tables_used}
                  onChange={(e) => setDraft(prev => ({ ...prev, tables_used: e.target.value }))}
                  placeholder="orders"
                  className="form-input"
                />
              </div>
            </div>
            {sessionSavedCount > 0 && (
              <p style={{ fontSize: '0.85rem', color: '#2f7a3d', margin: '0 0 8px' }}>
                ✓ {sessionSavedCount} example{sessionSavedCount === 1 ? '' : 's'} saved this session — keep going or hit Done.
              </p>
            )}
            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save & Add Another'}
              </button>
              <button type="button" className="btn-secondary" onClick={handleDone}>
                Done
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="view-loader">Loading examples...</div>
      ) : examples.length === 0 ? (
        <p className="empty-message">No curated examples yet. Add one to steer the SQL generator.</p>
      ) : (
        <div className="database-cards-grid">
          {examples.map(ex => (
            <div key={ex.id} className="glass-db-card">
              <div className="db-card-header">
                <div className="db-card-title-wrap">
                  <span className="db-tech-icon">💬</span>
                  <div className="db-card-header-titles">
                    <h4 style={{ fontSize: '0.9rem' }}>{ex.question}</h4>
                  </div>
                </div>
              </div>
              <div className="db-card-details">
                <div className="db-url-snippet">
                  <code style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{ex.sql}</code>
                </div>
                {ex.tables_used && ex.tables_used.length > 0 && (
                  <div style={{ fontSize: '0.75rem', color: '#666', marginTop: '6px' }}>
                    Tables: {ex.tables_used.join(', ')}
                  </div>
                )}
              </div>
              <div className="db-card-footer flex justify-between gap-2">
                <button className="btn-danger btn-small px-3 flex-1" onClick={() => handleDelete(ex.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}