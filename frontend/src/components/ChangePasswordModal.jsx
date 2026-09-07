import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import axios from 'axios'
import { API_BASE } from '../utils/deployment'
import { useFocusTrap } from '../utils/a11y'

function ChangePasswordModal({ onClose, onSuccess }) {
  const modalTrapRef = useFocusTrap(true)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const hasUpper = /[A-Z]/.test(newPassword)
  const hasDigit = /\d/.test(newPassword)
  const hasLength = newPassword.length >= 8

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All fields are required')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (!hasLength || !hasUpper || !hasDigit) {
      setError('Password must be at least 8 characters and include one uppercase letter and one digit')
      return
    }

    if (newPassword === currentPassword) {
      setError('New password must be different from current password')
      return
    }

    setLoading(true)

    try {
      const response = await axios.post(`${API_BASE}/auth/change-password`, {
        current_password: currentPassword,
        new_password: newPassword,
      })

      if (response.data.success) {
        setSuccess('Password changed successfully! Please log in again.')
        setTimeout(() => {
          onSuccess()
        }, 1500)
      } else {
        setError(response.data.detail || 'Failed to change password')
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  return createPortal(
    <div className="modal-overlay">
      <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="change-password-title" ref={modalTrapRef}>
        <div className="modal-header">
          <h3 id="change-password-title">Change Password</h3>
          <button className="close-btn" onClick={onClose} aria-label="Close">&times;</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="current-password">Current Password</label>
            <input
              id="current-password"
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              disabled={loading}
              autoComplete="current-password"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="new-password">New Password</label>
            <input
              id="new-password"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              disabled={loading}
              autoComplete="new-password"
            />
            {newPassword && (
              <p className="field-note">
                {hasLength ? '✓' : '✗'} 8+ characters &nbsp;
                {hasUpper ? '✓' : '✗'} uppercase &nbsp;
                {hasDigit ? '✓' : '✗'} digit
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password">Confirm Password</label>
            <input
              id="confirm-password"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              disabled={loading}
              autoComplete="new-password"
            />
          </div>

          <label className="inline-checkbox-group" style={{ marginTop: '0.25rem' }}>
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
            />
            Show passwords
          </label>

          {error && (
            <div role="alert" className="px-4 py-3 rounded-lg mb-3 text-sm bg-red-50 text-red-700 border border-red-200">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="px-4 py-3 rounded-lg mb-3 text-sm bg-green-50 text-green-700 border border-green-200">
              {success}
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}

export default ChangePasswordModal