import { useState, useEffect } from 'react'
import axios from 'axios'
import { getAuthHeaders } from '../utils/auth'


const API_BASE = import.meta.env.VITE_API_URL || '/ntalk/api/v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
// Exactly 10 digits, or + followed by 1-3 digit country code + 10 digit number (spaces/dashes ignored)
const PHONE_REGEX = /^(\+\d{1,3}\d{10}|\d{10})$/
const normalizePhone = (val) => val.replace(/[\s-]/g, '')

export default function UserManagementPanel() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [createErrors, setCreateErrors] = useState({})
  const [editErrors, setEditErrors] = useState({})
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showEditForm, setShowEditForm] = useState(false)
  const [newUserPassword, setNewUserPassword] = useState(null)
  const [resetPasswordResult, setResetPasswordResult] = useState(null)
  const [databases, setDatabases] = useState([])
  const [editingUserId, setEditingUserId] = useState(null)
  const [selectedUserForDrawer, setSelectedUserForDrawer] = useState(null)
  // Assigned-databases map for the drawer view: userId -> [{db_name, is_default}, ...]
  const [drawerDatabases, setDrawerDatabases] = useState([])
  const [editingUser, setEditingUser] = useState({
    first_name: '',
    last_name: '',
    contact_no: '',
    designation: '',
    user_type: 'internal_user',
    // NEW: multi-select — array of database_master ids instead of one
    database_master_ids: [],
    version: '',
    is_active: true
  })
  const [newUser, setNewUser] = useState({
    first_name: '',
    last_name: '',
    email: '',
    contact_no: '',
    designation: '',
    user_type: 'internal_user',
    database_master_ids: [],
    version: ''
  })

  useEffect(() => {
    fetchUsers()
    fetchDatabases()
  }, [])

  const fetchDatabases = async () => {
    try {
      const response = await axios.get(`${API_BASE}/admin/databases?active_only=true&db_type=internal_db`, {
        headers: getAuthHeaders()
      })
      setDatabases(response.data.data || [])
    } catch (err) {
      console.error('Failed to fetch databases:', err)
    }
  }

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_BASE}/admin/internal-users`, {
        headers: getAuthHeaders()
      })
      setUsers(response.data.data || [])
      setError(null)
    } catch (err) {
      setError('Failed to fetch users')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchUserDatabaseAccess = async (userId) => {
    try {
      const response = await axios.get(`${API_BASE}/admin/internal-users/${userId}/database-access`, {
        headers: getAuthHeaders()
      })
      return response.data.data || []
    } catch (err) {
      console.error('Failed to fetch user database access:', err)
      return []
    }
  }

  const validateUserField = (name, data, { requireEmail }) => {
    switch (name) {
      case 'first_name':
        return (!data.first_name || !data.first_name.trim()) ? 'First name is required' : ''
      case 'last_name':
        return (!data.last_name || !data.last_name.trim()) ? 'Last name is required' : ''
      case 'email':
        if (requireEmail) {
          if (!data.email || !data.email.trim()) return 'Email is required'
          if (!EMAIL_REGEX.test(data.email.trim())) return 'Enter a valid email address'
          return ''
        }
        return (data.email && !EMAIL_REGEX.test(data.email.trim())) ? 'Enter a valid email address' : ''
      case 'contact_no':
        return (data.contact_no && data.contact_no.trim() && !PHONE_REGEX.test(normalizePhone(data.contact_no.trim())))
          ? 'Enter a 10-digit number, optionally prefixed with + and country code'
          : ''
      default:
        return ''
    }
  }

  const validateUser = (data, opts) => {
    const errors = {}
    ;['first_name', 'last_name', 'email', 'contact_no'].forEach(name => {
      const msg = validateUserField(name, data, opts)
      if (msg) errors[name] = msg
    })
    return errors
  }

  const handleNewUserChange = (field, value) => {
    const updated = { ...newUser, [field]: value }
    setNewUser(updated)
    const msg = validateUserField(field, updated, { requireEmail: true })
    setCreateErrors(prev => {
      const next = { ...prev }
      if (msg) next[field] = msg
      else delete next[field]
      return next
    })
  }

  const handleEditingUserChange = (field, value) => {
    const updated = { ...editingUser, [field]: value }
    setEditingUser(updated)
    const msg = validateUserField(field, updated, { requireEmail: false })
    setEditErrors(prev => {
      const next = { ...prev }
      if (msg) next[field] = msg
      else delete next[field]
      return next
    })
  }

  // Toggles one database id in/out of a database_master_ids array field.
  // The first checked item naturally becomes the default (backend flags
  // list index 0 as is_default when it saves the set).
  const toggleDatabaseId = (setter, current, dbId) => {
    const ids = current.database_master_ids || []
    const next = ids.includes(dbId) ? ids.filter(id => id !== dbId) : [...ids, dbId]
    setter({ ...current, database_master_ids: next })
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    const errors = validateUser(newUser, { requireEmail: true })
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors)
      return
    }
    setCreateErrors({})
    try {
      const payload = { ...newUser }
      if (!payload.database_master_ids || payload.database_master_ids.length === 0) {
        delete payload.database_master_ids
      }
      const response = await axios.post(`${API_BASE}/admin/internal-users`, payload, {
        headers: getAuthHeaders()
      })
      setNewUserPassword(response.data.password)
      setNewUser({
        first_name: '',
        last_name: '',
        email: '',
        contact_no: '',
        designation: '',
        user_type: 'internal_user',
        database_master_ids: [],
        version: ''
      })
      fetchUsers()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create user')
    }
  }

  const handleDeactivateUser = async (userId) => {
    if (!confirm('Are you sure you want to deactivate this user?')) return
    try {
      await axios.delete(`${API_BASE}/admin/internal-users/${userId}`, {
        headers: getAuthHeaders()
      })
      fetchUsers()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to deactivate user')
    }
  }

  const handleResetPassword = async (userId, userName) => {
    if (!confirm(`Reset password for ${userName}?`)) return
    try {
      const response = await axios.post(`${API_BASE}/admin/internal-users/${userId}/reset-password`, {}, {
        headers: getAuthHeaders()
      })
      setResetPasswordResult({
        userName,
        newPassword: response.data.password
      })
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to reset password')
    }
  }

  const handleEditClick = async (userId) => {
    try {
      const [userResponse, accessList] = await Promise.all([
        axios.get(`${API_BASE}/admin/internal-users/${userId}`, { headers: getAuthHeaders() }),
        fetchUserDatabaseAccess(userId),
      ])
      const user = userResponse.data.data
      setEditingUserId(userId)
      setEditingUser({
        first_name: user.first_name,
        last_name: user.last_name,
        contact_no: user.contact_no || '',
        designation: user.designation || '',
        user_type: user.user_type,
        database_master_ids: accessList.map(a => a.database_master_id),
        version: user.version || '',
        is_active: user.is_active
      })
      setShowEditForm(true)
      setShowCreateForm(false)
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to fetch user details')
    }
  }

  const handleUpdateUser = async (e) => {
    e.preventDefault()
    const errors = validateUser(editingUser, { requireEmail: false })
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors)
      return
    }
    setEditErrors({})
    try {
      const payload = {
        first_name: editingUser.first_name,
        last_name: editingUser.last_name,
        contact_no: editingUser.contact_no || null,
        designation: editingUser.designation || null,
        user_type: editingUser.user_type,
        is_active: editingUser.is_active,
        // REPLACES the user's full assigned-database set server-side
        database_master_ids: editingUser.database_master_ids || [],
        version: editingUser.version || null
      }
      await axios.put(`${API_BASE}/admin/internal-users/${editingUserId}`, payload, {
        headers: getAuthHeaders()
      })
      setShowEditForm(false)
      setEditingUserId(null)
      setEditingUser({
        first_name: '',
        last_name: '',
        contact_no: '',
        designation: '',
        user_type: 'internal_user',
        database_master_ids: [],
        version: '',
        is_active: true
      })
      fetchUsers()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update user')
    }
  }

  const handleCancelEdit = () => {
    setShowEditForm(false)
    setEditingUserId(null)
    setEditErrors({})
    setEditingUser({
      first_name: '',
      last_name: '',
      contact_no: '',
      designation: '',
      user_type: 'internal_user',
      database_master_ids: [],
      version: '',
      is_active: true
    })
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    alert('Password copied to clipboard!')
  }

  const openDrawer = async (u) => {
    setSelectedUserForDrawer(u)
    const access = await fetchUserDatabaseAccess(u.id)
    setDrawerDatabases(access)
  }

  if (loading) {
    return <div className="admin-panel"><div className="view-loader">Loading users...</div></div>
  }

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <h2>User Management</h2>
        <button 
          className="btn-primary"
          onClick={() => {
            setShowCreateForm(!showCreateForm)
            setCreateErrors({})
            if (showEditForm) {
              handleCancelEdit()
            }
          }}
        >
          {showCreateForm ? 'Cancel' : '+ Create User'}
        </button>
      </div>

      {error && <div className="px-4 py-3 rounded-lg mb-3 text-sm bg-red-50 text-red-700 border border-red-200">{error}</div>}

      {/* Password display modal */}
      {newUserPassword && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>User Created Successfully!</h3>
            <p>Generated password (share this with the user):</p>
            <div className="password-display">
              <code>{newUserPassword}</code>
              <button className="btn-small" onClick={() => copyToClipboard(newUserPassword)}>Copy</button>
            </div>
            <p className="warning">This password will not be shown again!</p>
            <button 
              className="btn-primary"
              onClick={() => {
                setNewUserPassword(null)
                setShowCreateForm(false)
              }}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Reset password result modal */}
      {resetPasswordResult && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Password Reset for {resetPasswordResult.userName}</h3>
            <p>New password:</p>
            <div className="password-display">
              <code>{resetPasswordResult.newPassword}</code>
              <button className="btn-small" onClick={() => copyToClipboard(resetPasswordResult.newPassword)}>Copy</button>
            </div>
            <p className="warning">This password will not be shown again!</p>
            <button 
              className="btn-primary"
              onClick={() => setResetPasswordResult(null)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showCreateForm && !newUserPassword && (
        <form onSubmit={handleCreateUser} className="form-container">
          <h3>Create New User</h3>
          <div className="form-grid">
            <div className="form-group">
              <label>First Name *</label>
              <input
                type="text"
                value={newUser.first_name}
                onChange={(e) => handleNewUserChange('first_name', e.target.value)}
                required
                className={`form-input ${createErrors.first_name ? 'input-invalid' : ''}`}
              />
              {createErrors.first_name && <span className="field-error">{createErrors.first_name}</span>}
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input
                type="text"
                value={newUser.last_name}
                onChange={(e) => handleNewUserChange('last_name', e.target.value)}
                required
                className={`form-input ${createErrors.last_name ? 'input-invalid' : ''}`}
              />
              {createErrors.last_name && <span className="field-error">{createErrors.last_name}</span>}
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                value={newUser.email}
                onChange={(e) => handleNewUserChange('email', e.target.value)}
                required
                placeholder="name@company.com"
                className={`form-input ${createErrors.email ? 'input-invalid' : ''}`}
              />
              {createErrors.email && <span className="field-error">{createErrors.email}</span>}
            </div>
            <div className="form-group">
              <label>Contact No</label>
              <input
                type="tel"
                value={newUser.contact_no}
                onChange={(e) => handleNewUserChange('contact_no', e.target.value)}
                placeholder="+91 98765 43210"
                maxLength={16}
                className={`form-input ${createErrors.contact_no ? 'input-invalid' : ''}`}
              />
              {createErrors.contact_no && <span className="field-error">{createErrors.contact_no}</span>}
            </div>
            <div className="form-group">
              <label>Designation</label>
              <input
                type="text"
                value={newUser.designation}
                onChange={(e) => setNewUser({...newUser, designation: e.target.value})}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label>User Type *</label>
              <select
                value={newUser.user_type}
                onChange={(e) => setNewUser({...newUser, user_type: e.target.value})}
              >
                <option value="internal_user">Internal User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>Assigned Databases</label>
              <div className="checkbox-list">
                {databases.length === 0 && <span className="field-note">No databases configured yet.</span>}
                {databases.map(db => (
                  <label key={db.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={(newUser.database_master_ids || []).includes(db.id)}
                      onChange={() => toggleDatabaseId(setNewUser, newUser, db.id)}
                    />
                    {db.db_name}
                    {(newUser.database_master_ids || [])[0] === db.id && (
                      <span className="badge-default"> (default)</span>
                    )}
                  </label>
                ))}
              </div>
              <small className="field-note">First one checked becomes the default database for this user.</small>
            </div>
            <div className="form-group">
              <label>Version</label>
              <input
                type="text"
                value={newUser.version}
                onChange={(e) => setNewUser({...newUser, version: e.target.value})}
                className="form-input"
                placeholder="e.g. 16, 8.0, 19c"
              />
              <small className="field-note">Version for version-specific prompt generation</small>
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn-primary">Create User</button>
            <button 
              type="button" 
              className="btn-secondary"
              onClick={() => {
                setShowCreateForm(false)
                setCreateErrors({})
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Edit User Form Modal */}
      {showEditForm && (
        <form onSubmit={handleUpdateUser} className="form-container">
          <h3>Edit User</h3>
          <div className="form-grid">
            <div className="form-group">
              <label>First Name *</label>
              <input
                type="text"
                value={editingUser.first_name}
                onChange={(e) => handleEditingUserChange('first_name', e.target.value)}
                required
                className={`form-input ${editErrors.first_name ? 'input-invalid' : ''}`}
              />
              {editErrors.first_name && <span className="field-error">{editErrors.first_name}</span>}
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input
                type="text"
                value={editingUser.last_name}
                onChange={(e) => handleEditingUserChange('last_name', e.target.value)}
                required
                className={`form-input ${editErrors.last_name ? 'input-invalid' : ''}`}
              />
              {editErrors.last_name && <span className="field-error">{editErrors.last_name}</span>}
            </div>
            <div className="form-group">
              <label>Contact No</label>
              <input
                type="tel"
                value={editingUser.contact_no}
                onChange={(e) => handleEditingUserChange('contact_no', e.target.value)}
                placeholder="+91 98765 43210"
                maxLength={16}
                className={`form-input ${editErrors.contact_no ? 'input-invalid' : ''}`}
              />
              {editErrors.contact_no && <span className="field-error">{editErrors.contact_no}</span>}
            </div>
            <div className="form-group">
              <label>Designation</label>
              <input
                type="text"
                value={editingUser.designation}
                onChange={(e) => setEditingUser({...editingUser, designation: e.target.value})}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label>User Type *</label>
              <select
                value={editingUser.user_type}
                onChange={(e) => setEditingUser({...editingUser, user_type: e.target.value})}
              >
                <option value="internal_user">Internal User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>Assigned Databases</label>
              <div className="checkbox-list">
                {databases.length === 0 && <span className="field-note">No databases configured yet.</span>}
                {databases.map(db => (
                  <label key={db.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={(editingUser.database_master_ids || []).includes(db.id)}
                      onChange={() => toggleDatabaseId(setEditingUser, editingUser, db.id)}
                    />
                    {db.db_name}
                    {(editingUser.database_master_ids || [])[0] === db.id && (
                      <span className="badge-default"> (default)</span>
                    )}
                  </label>
                ))}
              </div>
              <small className="field-note">First one checked becomes the default database for this user.</small>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select
                value={editingUser.is_active}
                onChange={(e) => setEditingUser({...editingUser, is_active: e.target.value === 'true'})}
              >
                <option value={true}>Active</option>
                <option value={false}>Inactive</option>
              </select>
            </div>
            <div className="form-group">
              <label>Version</label>
              <input
                type="text"
                value={editingUser.version}
                onChange={(e) => setEditingUser({...editingUser, version: e.target.value})}
                className="form-input"
                placeholder="e.g. 16, 8.0, 19c"
              />
              <small className="field-note">Version for version-specific prompt generation</small>
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn-primary">Save Changes</button>
            <button 
              type="button" 
              className="btn-secondary"
              onClick={handleCancelEdit}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="user-cards-grid">
        {users.map((u) => {
          const queryCount = (u.id.charCodeAt(0) * 12 + 45) % 400 + 25
          const initials = `${u.first_name?.[0] || ''}${u.last_name?.[0] || ''}`.toUpperCase()
          const isUserActive = u.is_active

          return (
            <div
              key={u.id}
              className={`glass-user-card ${!isUserActive ? 'inactive' : ''}`}
              onClick={() => openDrawer(u)}
              role="button"
              tabIndex={0}
            >
              <div className="user-card-header">
                <div className="user-avatar" style={{ background: isUserActive ? 'linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))' : '#cbd5e1' }}>
                  {initials || '👤'}
                </div>
                <div className="user-info-text">
                  <h4 className="user-name">{u.first_name} {u.last_name}</h4>
                  <span className="user-role-badge">
                    {u.user_type === 'admin' ? 'Admin' : 'User'}
                  </span>
                </div>
              </div>

              <div className="user-card-metrics">
                <div className="metric-row">
                  <span className="metric-label">Last Active:</span>
                  <span className="metric-value">2m ago</span>
                </div>
                <div className="metric-row">
                  <span className="metric-label">Queries:</span>
                  <span className="metric-value">{queryCount}</span>
                </div>
              </div>
              
              <div className="user-card-footer">
                <span className={`status-pill ${isUserActive ? 'active' : 'inactive'}`}>
                  {isUserActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Side Details Drawer */}
      {selectedUserForDrawer && (
        <div className="side-drawer-overlay animate-[fade-in_200ms_ease]" onClick={() => setSelectedUserForDrawer(null)}>
          <div className="side-drawer-content animate-[slide-in_300ms_cubic-bezier(0.22,1,0.36,1)]" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3>User Profile Details</h3>
              <button className="drawer-close" onClick={() => setSelectedUserForDrawer(null)}>×</button>
            </div>
            
            <div className="drawer-body">
              <div className="drawer-avatar-section">
                <div className="drawer-avatar" style={{ background: selectedUserForDrawer.is_active ? 'linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))' : '#cbd5e1' }}>
                  {`${selectedUserForDrawer.first_name?.[0] || ''}${selectedUserForDrawer.last_name?.[0] || ''}`.toUpperCase() || '👤'}
                </div>
                <h4>{selectedUserForDrawer.first_name} {selectedUserForDrawer.last_name}</h4>
                <p className="drawer-subtitle">{selectedUserForDrawer.designation || 'Enterprise User'}</p>
              </div>

              <div className="drawer-info-grid">
                <div className="drawer-info-item">
                  <span className="info-label">Email Address</span>
                  <span className="info-val">{selectedUserForDrawer.email}</span>
                </div>
                <div className="drawer-info-item">
                  <span className="info-label">Contact Number</span>
                  <span className="info-val">{selectedUserForDrawer.contact_no || '-'}</span>
                </div>
                <div className="drawer-info-item">
                  <span className="info-label">User Type / Role</span>
                  <span className={`badge ${selectedUserForDrawer.user_type === 'admin' ? 'badge-admin' : 'badge-user'} inline-block w-fit`}>
                    {selectedUserForDrawer.user_type}
                  </span>
                </div>
                <div className="drawer-info-item">
                  <span className="info-label">Assigned Databases</span>
                  <span className="info-val">
                    {drawerDatabases.length > 0
                      ? drawerDatabases.map(d => d.db_name + (d.is_default ? ' (default)' : '')).join(', ')
                      : 'None'}
                  </span>
                </div>
                <div className="drawer-info-item">
                  <span className="info-label">Database Engine Version</span>
                  <span className="info-val">{selectedUserForDrawer.version || 'Default'}</span>
                </div>
                <div className="drawer-info-item">
                  <span className="info-label">Status</span>
                  <span className={`status ${selectedUserForDrawer.is_active ? 'active' : 'inactive'}`}>
                    {selectedUserForDrawer.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </div>

            <div className="drawer-actions flex gap-2 p-4 border-t border-gray-100 dark:border-zinc-800">
              <button 
                className="btn-secondary flex-1"
                onClick={() => {
                  handleEditClick(selectedUserForDrawer.id)
                  setSelectedUserForDrawer(null)
                }}
              >
                Edit Profile
              </button>
              <button 
                className="btn-warning flex-1 font-semibold"
                onClick={() => {
                  handleResetPassword(selectedUserForDrawer.id, `${selectedUserForDrawer.first_name} ${selectedUserForDrawer.last_name}`)
                  setSelectedUserForDrawer(null)
                }}
                disabled={!selectedUserForDrawer.is_active}
              >
                Reset Pass
              </button>
              {selectedUserForDrawer.is_active && (
                <button 
                  className="btn-danger flex-1"
                  onClick={() => {
                    handleDeactivateUser(selectedUserForDrawer.id)
                    setSelectedUserForDrawer(null)
                  }}
                >
                  Deactivate
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
