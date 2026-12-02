// apps/Portfolio.jsx
import React, { useState, useMemo } from 'react'
import { useOs } from '../../controllers/OsContext'
import PixelIcon from '../components/PixelIcon'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function sanitizeHref(raw, { email = false } = {}) {
  if (!raw || typeof raw !== 'string') return ''
  const val = raw.trim()
  if (!val) return ''
  if (email) {
    return val.startsWith('mailto:') ? val : `mailto:${val}`
  }
  if (/^https?:\/\//i.test(val)) return val
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(val)) return `https://${val}`
  return ''
}

function getSkillCategoryIcon(category = '') {
  const key = category.toLowerCase()
  if (key.includes('front') || key.includes('ui')) return 'paint'
  if (key.includes('back') || key.includes('api') || key.includes('server')) return 'terminal'
  if (key.includes('data') || key.includes('db')) return 'drive'
  if (key.includes('tool') || key.includes('devops')) return 'settings'
  return 'check'
}

function getStatusBadgeStyle(status = '') {
  const s = status.toLowerCase()
  if (s === 'live') return { background: '#008000', color: '#ffffff' }
  if (s.includes('progress')) return { background: '#808000', color: '#ffffff' }
  return { background: 'var(--os-selection-bg)', color: 'var(--os-selection-text)' }
}

function formatTimestamp(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export default function Portfolio() {
  const {
    portfolio,
    portfolioLoading,
    refreshPortfolio,
    messages,
    unreadCount,
    refreshMessages,
    sendMessage,
    markMessageRead,
    deleteMessage,
    pushToast,
    playSfx,
    socketStatus,
  } = useOs()

  const [tab, setTab] = useState('home')

  // Contact form state
  const [contactForm, setContactForm] = useState({
    senderName: '',
    senderEmail: '',
    subject: '',
    visitorTag: 'Recruiter',
    body: '',
  })
  const [contactError, setContactError] = useState('')
  const [contactSuccess, setContactSuccess] = useState('')
  const [sendingContact, setSendingContact] = useState(false)

  // Guestbook form state
  const [guestForm, setGuestForm] = useState({
    senderName: '',
    visitorTag: 'Visitor',
    body: '',
  })
  const [guestError, setGuestError] = useState('')
  const [sendingGuest, setSendingGuest] = useState(false)

  // Inbox filter & busy message state
  const [inboxFilter, setInboxFilter] = useState('all')
  const [busyMessageId, setBusyMessageId] = useState('')
  const [refreshingMsgs, setRefreshingMsgs] = useState(false)

  const owner = portfolio?.owner || {}
  const links = owner.links || {}
  const stats = Array.isArray(owner.stats) ? owner.stats : []
  const projects = Array.isArray(portfolio?.projects) ? portfolio.projects : []
  const skills = Array.isArray(portfolio?.skills) ? portfolio.skills : []

  const contactMessages = useMemo(
    () => messages.filter((m) => m.channel === 'contact'),
    [messages]
  )
  const guestbookMessages = useMemo(
    () => messages.filter((m) => m.channel === 'guestbook'),
    [messages]
  )
  const filteredInbox = useMemo(() => {
    if (inboxFilter === 'unread') return contactMessages.filter((m) => !m.isRead)
    return contactMessages
  }, [contactMessages, inboxFilter])

  const contactUnreadCount = useMemo(
    () => contactMessages.filter((m) => !m.isRead).length,
    [contactMessages]
  )
  const effectiveUnread = Math.max(unreadCount, contactUnreadCount)

  const TABS = [
    { id: 'home', label: 'Home', icon: 'portfolio' },
    { id: 'projects', label: 'Projects', icon: 'folder' },
    { id: 'skills', label: 'Skills', icon: 'check' },
    { id: 'contact', label: 'Contact', icon: 'mail' },
    { id: 'guestbook', label: `Guestbook (${guestbookMessages.length})`, icon: 'visitors' },
    {
      id: 'inbox',
      label: effectiveUnread > 0 ? `Inbox (${effectiveUnread})` : 'Inbox',
      icon: effectiveUnread > 0 ? 'mail_unread' : 'mail',
    },
  ]

  const socialItems = [
    { key: 'email', label: 'Email', icon: 'mail', raw: links.email, email: true },
    { key: 'github', label: 'GitHub', icon: 'file_code', raw: links.github },
    { key: 'linkedin', label: 'LinkedIn', icon: 'portfolio', raw: links.linkedin },
    { key: 'website', label: 'Website', icon: 'network', raw: links.website },
    { key: 'twitter', label: 'Twitter', icon: 'info', raw: links.twitter },
  ]
    .map((item) => ({ ...item, href: sanitizeHref(item.raw, { email: item.email }) }))
    .filter((item) => Boolean(item.href))

  const handleContactSubmit = async (e) => {
    e.preventDefault()
    setContactError('')
    setContactSuccess('')

    const senderName = contactForm.senderName.trim()
    const senderEmail = contactForm.senderEmail.trim()
    const subject = contactForm.subject.trim()
    const body = contactForm.body.trim()

    if (senderName.length < 2) {
      playSfx('error')
      setContactError('Please enter your name (at least 2 characters).')
      return
    }
    if (senderEmail && !EMAIL_RE.test(senderEmail)) {
      playSfx('error')
      setContactError('Please enter a valid email address or leave it blank.')
      return
    }
    if (body.length < 3) {
      playSfx('error')
      setContactError('Please write a short message (at least 3 characters).')
      return
    }

    setSendingContact(true)
    try {
      await sendMessage({
        senderName,
        senderEmail,
        subject: subject || 'Portfolio Inquiry',
        body,
        channel: 'contact',
        visitorTag: contactForm.visitorTag || 'Visitor',
      })
      playSfx('notify')
      setContactForm((prev) => ({
        ...prev,
        senderName: '',
        senderEmail: '',
        subject: '',
        body: '',
      }))
      setContactSuccess('Message saved to MongoDB and delivered to Inbox!')
      pushToast({
        title: 'Contact Message Sent',
        message: `Thanks ${senderName}! Your message is now in the live Inbox.`,
        iconName: 'mail',
      })
    } catch (err) {
      playSfx('error')
      const msg = err?.message || 'Unable to send message right now.'
      setContactError(msg)
      pushToast({
        title: 'Send Failed',
        message: msg,
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setSendingContact(false)
    }
  }

  const handleGuestbookSubmit = async (e) => {
    e.preventDefault()
    setGuestError('')

    const senderName = guestForm.senderName.trim()
    const body = guestForm.body.trim()

    if (senderName.length < 2) {
      playSfx('error')
      setGuestError('Name must be at least 2 characters.')
      return
    }
    if (body.length < 2) {
      playSfx('error')
      setGuestError('Please write a note for the guestbook.')
      return
    }

    setSendingGuest(true)
    try {
      await sendMessage({
        senderName,
        subject: 'Guestbook Entry',
        body,
        channel: 'guestbook',
        visitorTag: guestForm.visitorTag || 'Visitor',
      })
      playSfx('notify')
      setGuestForm((prev) => ({ ...prev, senderName: '', body: '' }))
      pushToast({
        title: 'Guestbook Signed',
        message: `${senderName} signed the live PixelOS 98 guestbook!`,
        iconName: 'visitors',
      })
    } catch (err) {
      playSfx('error')
      const msg = err?.message || 'Could not post guestbook entry.'
      setGuestError(msg)
      pushToast({
        title: 'Guestbook Error',
        message: msg,
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setSendingGuest(false)
    }
  }

  const handleToggleRead = async (msg) => {
    if (!msg?.id || busyMessageId) return
    setBusyMessageId(msg.id)
    try {
      await markMessageRead(msg.id, !msg.isRead)
      playSfx('click')
    } catch (err) {
      playSfx('error')
      pushToast({
        title: 'Update Failed',
        message: err?.message || 'Could not update message status.',
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setBusyMessageId('')
    }
  }

  const handleDeleteMsg = async (msg) => {
    if (!msg?.id || busyMessageId) return
    setBusyMessageId(msg.id)
    try {
      await deleteMessage(msg.id)
      playSfx('click')
      pushToast({
        title: 'Message Deleted',
        message: `Removed entry from ${msg.senderName}.`,
        iconName: 'delete',
      })
    } catch (err) {
      playSfx('error')
      pushToast({
        title: 'Delete Failed',
        message: err?.message || 'Could not delete message.',
        type: 'error',
        iconName: 'error',
      })
    } finally {
      setBusyMessageId('')
    }
  }

  const handleRefreshMessages = async () => {
    setRefreshingMsgs(true)
    playSfx('click')
    try {
      await refreshMessages({ limit: 50 })
    } finally {
      setRefreshingMsgs(false)
    }
  }

  return (
    <div
      className="h-full flex flex-col"
      style={{ background: 'var(--os-surface)', color: 'var(--os-text)' }}
    >
      {/* Win98 Tab Bar */}
      <div
        className="flex flex-wrap items-end gap-1 px-2 pt-2"
        style={{ borderBottom: '2px solid var(--os-border-dark)' }}
      >
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                playSfx('click')
                setTab(t.id)
              }}
              className="inline-flex items-center gap-1.5"
              style={{
                fontFamily: "'Press Start 2P', monospace",
                fontSize: 7,
                padding: '5px 8px',
                background: active ? 'var(--os-surface)' : 'var(--os-surface-active)',
                color: 'var(--os-text)',
                borderTop: `2px solid ${active ? 'var(--os-border-light)' : 'var(--os-border-dark)'}`,
                borderLeft: `2px solid ${active ? 'var(--os-border-light)' : 'var(--os-border-dark)'}`,
                borderRight: `2px solid ${active ? 'var(--os-border-black)' : 'var(--os-border-dark)'}`,
                borderBottom: 'none',
                position: 'relative',
                bottom: active ? -2 : 0,
                cursor: 'pointer',
              }}
            >
              <PixelIcon name={t.icon} size={12} />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {/* Main Scroll Area */}
      <div className="flex-1 overflow-auto p-4">
        {/* HOME */}
        {tab === 'home' && (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex items-center justify-between w-full">
              <span
                className="inline-flex items-center gap-1.5"
                style={{ fontFamily: "'VT323', monospace", fontSize: 15, color: 'var(--os-text-muted)' }}
              >
                <PixelIcon name="network" size={14} />
                Live Profile ({socketStatus === 'connected' ? 'Synced' : 'Cached'})
              </span>
              <button
                type="button"
                className="pixel-btn"
                onClick={() => {
                  playSfx('click')
                  refreshPortfolio()
                }}
                disabled={portfolioLoading}
              >
                <PixelIcon name="refresh" size={12} />
                {portfolioLoading ? 'Syncing...' : 'Refresh'}
              </button>
            </div>

            <div className="pixel-border-out p-3" style={{ background: 'var(--os-surface-alt)' }}>
              <PixelIcon name={owner.avatarIcon || 'portfolio'} size={48} />
            </div>

            <div>
              <div
                style={{
                  fontFamily: "'Press Start 2P', monospace",
                  fontSize: 14,
                  color: 'var(--os-accent)',
                }}
              >
                {owner.name || 'PixelOS Developer'}
              </div>
              <div
                style={{
                  fontFamily: "'VT323', monospace",
                  fontSize: 20,
                  color: 'var(--os-text)',
                  marginTop: 4,
                }}
              >
                {owner.title}
              </div>
              {owner.semester && (
                <div
                  style={{
                    fontFamily: "'Press Start 2P', monospace",
                    fontSize: 7,
                    color: 'var(--os-text-muted)',
                    marginTop: 4,
                  }}
                >
                  {owner.semester}
                </div>
              )}
            </div>

            <div
              className="pixel-border-in p-3 w-full text-left"
              style={{
                background: 'var(--os-input-bg)',
                color: 'var(--os-text)',
                fontFamily: "'VT323', monospace",
                fontSize: 18,
                lineHeight: 1.5,
              }}
            >
              {owner.bio}
            </div>

            {/* Social & Contact Action Links */}
            <div className="flex gap-2 flex-wrap justify-center">
              {socialItems.map((item) => (
                <a
                  key={item.key}
                  href={item.href}
                  target={item.email ? undefined : '_blank'}
                  rel={item.email ? undefined : 'noopener noreferrer'}
                  className="pixel-btn"
                  style={{ textDecoration: 'none' }}
                  onClick={() => playSfx('click')}
                >
                  <PixelIcon name={item.icon} size={12} />
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                className="pixel-btn"
                onClick={() => {
                  playSfx('click')
                  setTab('contact')
                }}
              >
                <PixelIcon name="mail_unread" size={12} />
                Send Message
              </button>
              <button
                type="button"
                className="pixel-btn"
                onClick={() => {
                  playSfx('click')
                  setTab('guestbook')
                }}
              >
                <PixelIcon name="visitors" size={12} />
                Sign Guestbook
              </button>
            </div>

            {/* Stats */}
            {stats.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full">
                {stats.map((st, idx) => (
                  <div
                    key={`${st.label}-${idx}`}
                    className="pixel-border-out p-2 text-center"
                    style={{ background: 'var(--os-surface-alt)' }}
                  >
                    <div
                      style={{
                        fontFamily: "'VT323', monospace",
                        fontSize: 22,
                        color: 'var(--os-accent)',
                      }}
                    >
                      {st.value}
                    </div>
                    <div
                      style={{
                        fontFamily: "'Press Start 2P', monospace",
                        fontSize: 7,
                        color: 'var(--os-text-muted)',
                      }}
                    >
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PROJECTS */}
        {tab === 'projects' && (
          <div className="flex flex-col gap-3">
            {projects.length === 0 ? (
              <div
                className="pixel-border-in p-4 text-center"
                style={{ background: 'var(--os-input-bg)', fontFamily: "'VT323', monospace", fontSize: 18 }}
              >
                No projects seeded yet. Run <code>npm run seed</code> to populate MongoDB.
              </div>
            ) : (
              projects.map((p, idx) => {
                const title = p.title || p.name || `Project ${idx + 1}`
                const repoHref = sanitizeHref(p.repoUrl)
                const liveHref = sanitizeHref(p.liveUrl)
                const techList = Array.isArray(p.tech) ? p.tech : []
                return (
                  <div
                    key={`${title}-${idx}`}
                    className="pixel-border-out p-3 flex gap-3 items-start"
                    style={{ background: 'var(--os-surface-alt)' }}
                  >
                    <div
                      className="flex-shrink-0 flex items-center justify-center pixel-border-in"
                      style={{
                        width: 48,
                        height: 48,
                        background: p.color || '#000080',
                      }}
                    >
                      <PixelIcon name={p.icon || 'computer'} size={32} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 9 }}>
                          {title}
                        </span>
                        {p.status && (
                          <span
                            style={{
                              fontFamily: "'Press Start 2P', monospace",
                              fontSize: 6,
                              padding: '2px 5px',
                              ...getStatusBadgeStyle(p.status),
                            }}
                          >
                            {p.status}
                          </span>
                        )}
                        {p.year && (
                          <span
                            style={{
                              fontFamily: "'Press Start 2P', monospace",
                              fontSize: 6,
                              color: 'var(--os-text-muted)',
                            }}
                          >
                            {p.year}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          fontFamily: "'VT323', monospace",
                          fontSize: 16,
                          color: 'var(--os-text)',
                          margin: '6px 0',
                          lineHeight: 1.35,
                        }}
                      >
                        {p.desc}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                        <div className="flex flex-wrap gap-1">
                          {techList.map((t) => (
                            <span
                              key={t}
                              style={{
                                fontFamily: "'Press Start 2P', monospace",
                                fontSize: 6,
                                background: 'var(--os-surface)',
                                color: 'var(--os-text)',
                                border: '1px solid var(--os-border-dark)',
                                padding: '2px 5px',
                              }}
                            >
                              {t}
                            </span>
                          ))}
                        </div>

                        {(repoHref || liveHref) && (
                          <div className="flex gap-1.5 flex-wrap">
                            {repoHref && (
                              <a
                                href={repoHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="pixel-btn"
                                style={{ textDecoration: 'none', fontSize: 7 }}
                                onClick={() => playSfx('click')}
                              >
                                <PixelIcon name="file_code" size={12} />
                                Repo
                              </a>
                            )}
                            {liveHref && (
                              <a
                                href={liveHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="pixel-btn"
                                style={{ textDecoration: 'none', fontSize: 7 }}
                                onClick={() => playSfx('click')}
                              >
                                <PixelIcon name="network" size={12} />
                                Live
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* SKILLS */}
        {tab === 'skills' && (
          <div className="flex flex-col gap-4">
            {skills.length === 0 ? (
              <div
                className="pixel-border-in p-4 text-center"
                style={{ background: 'var(--os-input-bg)', fontFamily: "'VT323', monospace", fontSize: 18 }}
              >
                No skills seeded yet.
              </div>
            ) : (
              skills.map((cat) => {
                const categoryName = cat.category || cat.cat || 'Skills'
                const items = Array.isArray(cat.items) ? cat.items : []
                return (
                  <div
                    key={categoryName}
                    className="pixel-border-out p-3"
                    style={{ background: 'var(--os-surface-alt)' }}
                  >
                    <div
                      className="flex items-center gap-2 mb-3"
                      style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}
                    >
                      <PixelIcon name={getSkillCategoryIcon(categoryName)} size={14} />
                      <span>{categoryName}</span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {items.map((item) => {
                        const skillName = Array.isArray(item) ? item[0] : item.name
                        const pct = Math.max(0, Math.min(100, Number(Array.isArray(item) ? item[1] : item.level) || 0))
                        return (
                          <div key={skillName} className="flex items-center gap-3">
                            <span
                              style={{
                                fontFamily: "'Press Start 2P', monospace",
                                fontSize: 7,
                                width: 110,
                                flexShrink: 0,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={skillName}
                            >
                              {skillName}
                            </span>
                            <div className="flex-1 pixel-progress" style={{ height: 16 }}>
                              <div
                                className="pixel-progress-bar"
                                style={{ width: `${pct}%`, transition: 'width 0.6s ease' }}
                              />
                            </div>
                            <span
                              style={{
                                fontFamily: "'VT323', monospace",
                                fontSize: 17,
                                minWidth: 38,
                                textAlign: 'right',
                              }}
                            >
                              {pct}%
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* CONTACT */}
        {tab === 'contact' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2" style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}>
              <PixelIcon name="mail" size={16} />
              <span>Direct Links</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {socialItems.map((c) => (
                <a
                  key={c.key}
                  href={c.href}
                  target={c.email ? undefined : '_blank'}
                  rel={c.email ? undefined : 'noopener noreferrer'}
                  className="flex items-center gap-3 pixel-border-out p-2"
                  style={{
                    background: 'var(--os-input-bg)',
                    color: 'var(--os-text)',
                    textDecoration: 'none',
                  }}
                  onClick={() => playSfx('click')}
                >
                  <PixelIcon name={c.icon} size={20} />
                  <div className="min-w-0 flex-1">
                    <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>{c.label}</div>
                    <div
                      style={{
                        fontFamily: "'VT323', monospace",
                        fontSize: 16,
                        color: 'var(--os-accent)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c.raw}
                    </div>
                  </div>
                </a>
              ))}
            </div>

            <div className="dropdown-divider" />

            <form onSubmit={handleContactSubmit} className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2" style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}>
                <PixelIcon name="mail_unread" size={16} />
                <span>Send Message (Persists to MongoDB)</span>
              </div>

              {contactError && (
                <div
                  className="pixel-border-in p-2 flex items-center gap-2"
                  style={{ background: '#ffe5e5', color: '#800000', fontFamily: "'VT323', monospace", fontSize: 16 }}
                >
                  <PixelIcon name="error" size={16} />
                  <span>{contactError}</span>
                </div>
              )}

              {contactSuccess && (
                <div
                  className="pixel-border-in p-2 flex items-center justify-between gap-2 flex-wrap"
                  style={{ background: '#e6ffe6', color: '#005500', fontFamily: "'VT323', monospace", fontSize: 16 }}
                >
                  <span className="inline-flex items-center gap-2">
                    <PixelIcon name="check" size={16} />
                    {contactSuccess}
                  </span>
                  <button
                    type="button"
                    className="pixel-btn"
                    onClick={() => {
                      playSfx('click')
                      setTab('inbox')
                    }}
                  >
                    View Inbox
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  className="pixel-input"
                  placeholder="Your name *"
                  maxLength={80}
                  disabled={sendingContact}
                  value={contactForm.senderName}
                  onChange={(e) => setContactForm((p) => ({ ...p, senderName: e.target.value }))}
                />
                <input
                  className="pixel-input"
                  type="email"
                  placeholder="Your email (optional)"
                  maxLength={120}
                  disabled={sendingContact}
                  value={contactForm.senderEmail}
                  onChange={(e) => setContactForm((p) => ({ ...p, senderEmail: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  className="pixel-input sm:col-span-2"
                  placeholder="Subject (e.g. Internship / Collaboration)"
                  maxLength={140}
                  disabled={sendingContact}
                  value={contactForm.subject}
                  onChange={(e) => setContactForm((p) => ({ ...p, subject: e.target.value }))}
                />
                <select
                  className="pixel-select"
                  disabled={sendingContact}
                  value={contactForm.visitorTag}
                  onChange={(e) => setContactForm((p) => ({ ...p, visitorTag: e.target.value }))}
                >
                  <option value="Recruiter">Recruiter</option>
                  <option value="Visitor">Visitor</option>
                  <option value="Peer">Peer</option>
                  <option value="Faculty">Faculty</option>
                </select>
              </div>

              <textarea
                className="pixel-textarea"
                rows={4}
                placeholder="Write your message *"
                maxLength={2000}
                disabled={sendingContact}
                value={contactForm.body}
                onChange={(e) => setContactForm((p) => ({ ...p, body: e.target.value }))}
                style={{ resize: 'vertical' }}
              />

              <div className="flex justify-end">
                <button type="submit" className="pixel-btn" disabled={sendingContact}>
                  <PixelIcon name="save" size={12} />
                  {sendingContact ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* GUESTBOOK */}
        {tab === 'guestbook' && (
          <div className="flex flex-col gap-4">
            <form
              onSubmit={handleGuestbookSubmit}
              className="pixel-border-out p-3 flex flex-col gap-2"
              style={{ background: 'var(--os-surface-alt)' }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className="inline-flex items-center gap-2"
                  style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}
                >
                  <PixelIcon name="visitors" size={16} />
                  Sign Public Guestbook
                </span>
                <span style={{ fontFamily: "'VT323', monospace", fontSize: 15, color: 'var(--os-text-muted)' }}>
                  Broadcasts live via Socket.IO
                </span>
              </div>

              {guestError && (
                <div
                  className="pixel-border-in p-2 flex items-center gap-2"
                  style={{ background: '#ffe5e5', color: '#800000', fontFamily: "'VT323', monospace", fontSize: 16 }}
                >
                  <PixelIcon name="error" size={16} />
                  <span>{guestError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  className="pixel-input sm:col-span-2"
                  placeholder="Your handle / name *"
                  maxLength={80}
                  disabled={sendingGuest}
                  value={guestForm.senderName}
                  onChange={(e) => setGuestForm((p) => ({ ...p, senderName: e.target.value }))}
                />
                <select
                  className="pixel-select"
                  disabled={sendingGuest}
                  value={guestForm.visitorTag}
                  onChange={(e) => setGuestForm((p) => ({ ...p, visitorTag: e.target.value }))}
                >
                  <option value="Visitor">Visitor</option>
                  <option value="Guest">Guest</option>
                  <option value="Developer">Developer</option>
                  <option value="Recruiter">Recruiter</option>
                </select>
              </div>

              <textarea
                className="pixel-textarea"
                rows={2}
                placeholder="Leave a retro note in the guestbook *"
                maxLength={500}
                disabled={sendingGuest}
                value={guestForm.body}
                onChange={(e) => setGuestForm((p) => ({ ...p, body: e.target.value }))}
              />

              <div className="flex justify-end">
                <button type="submit" className="pixel-btn" disabled={sendingGuest}>
                  <PixelIcon name="check" size={12} />
                  {sendingGuest ? 'Posting...' : 'Post Guestbook Entry'}
                </button>
              </div>
            </form>

            <div className="flex items-center justify-between">
              <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}>
                Entries ({guestbookMessages.length})
              </span>
              <button
                type="button"
                className="pixel-btn"
                onClick={handleRefreshMessages}
                disabled={refreshingMsgs}
              >
                <PixelIcon name="refresh" size={12} />
                {refreshingMsgs ? 'Syncing...' : 'Refresh'}
              </button>
            </div>

            {guestbookMessages.length === 0 ? (
              <div
                className="pixel-border-in p-4 text-center"
                style={{ background: 'var(--os-input-bg)', fontFamily: "'VT323', monospace", fontSize: 17 }}
              >
                No guestbook entries yet. Be the first to sign!
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {guestbookMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="pixel-border-in p-2.5 flex flex-col gap-1"
                    style={{ background: 'var(--os-input-bg)', color: 'var(--os-text)' }}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <PixelIcon name="visitors" size={14} />
                        <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>
                          {msg.senderName}
                        </span>
                        {msg.visitorTag && (
                          <span className="pixel-badge">{msg.visitorTag}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          style={{
                            fontFamily: "'VT323', monospace",
                            fontSize: 14,
                            color: 'var(--os-text-muted)',
                          }}
                        >
                          {formatTimestamp(msg.createdAt)}
                        </span>
                        <button
                          type="button"
                          className="pixel-btn"
                          style={{ padding: '2px 5px', fontSize: 6 }}
                          disabled={busyMessageId === msg.id}
                          onClick={() => handleDeleteMsg(msg)}
                          title="Delete entry"
                        >
                          <PixelIcon name="delete" size={10} />
                          Del
                        </button>
                      </div>
                    </div>
                    <div style={{ fontFamily: "'VT323', monospace", fontSize: 17, lineHeight: 1.35 }}>
                      {msg.body}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* INBOX */}
        {tab === 'inbox' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <PixelIcon name={effectiveUnread > 0 ? 'mail_unread' : 'mail'} size={16} />
                <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 8 }}>
                  Contact Inbox ({contactMessages.length})
                </span>
                {effectiveUnread > 0 && (
                  <span className="pixel-badge">{effectiveUnread} unread</span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  className={`pixel-btn ${inboxFilter === 'all' ? 'pressed' : ''}`}
                  onClick={() => {
                    playSfx('click')
                    setInboxFilter('all')
                  }}
                >
                  All
                </button>
                <button
                  type="button"
                  className={`pixel-btn ${inboxFilter === 'unread' ? 'pressed' : ''}`}
                  onClick={() => {
                    playSfx('click')
                    setInboxFilter('unread')
                  }}
                >
                  Unread
                </button>
                <button
                  type="button"
                  className="pixel-btn"
                  onClick={handleRefreshMessages}
                  disabled={refreshingMsgs}
                >
                  <PixelIcon name="refresh" size={12} />
                  {refreshingMsgs ? '...' : 'Sync'}
                </button>
              </div>
            </div>

            {filteredInbox.length === 0 ? (
              <div
                className="pixel-border-in p-4 text-center"
                style={{ background: 'var(--os-input-bg)', fontFamily: "'VT323', monospace", fontSize: 17 }}
              >
                {inboxFilter === 'unread'
                  ? 'All caught up — no unread contact messages.'
                  : 'No contact messages yet. Submit one from the Contact tab!'}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredInbox.map((msg) => {
                  const isBusy = busyMessageId === msg.id
                  return (
                    <div
                      key={msg.id}
                      className="pixel-border-out p-2.5 flex flex-col gap-1.5"
                      style={{
                        background: msg.isRead ? 'var(--os-surface-alt)' : 'var(--os-input-bg)',
                        color: 'var(--os-text)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <PixelIcon name={msg.isRead ? 'mail' : 'mail_unread'} size={16} />
                          <span style={{ fontFamily: "'Press Start 2P', monospace", fontSize: 7 }}>
                            {msg.subject || 'Portfolio Inquiry'}
                          </span>
                          {!msg.isRead && <span className="pixel-badge">NEW</span>}
                          {msg.visitorTag && (
                            <span
                              style={{
                                fontFamily: "'Press Start 2P', monospace",
                                fontSize: 6,
                                padding: '1px 4px',
                                border: '1px solid var(--os-border-dark)',
                              }}
                            >
                              {msg.visitorTag}
                            </span>
                          )}
                        </div>

                        <span
                          style={{
                            fontFamily: "'VT323', monospace",
                            fontSize: 14,
                            color: 'var(--os-text-muted)',
                          }}
                        >
                          {formatTimestamp(msg.createdAt)}
                        </span>
                      </div>

                      <div
                        style={{
                          fontFamily: "'VT323', monospace",
                          fontSize: 15,
                          color: 'var(--os-text-muted)',
                        }}
                      >
                        From: <strong>{msg.senderName}</strong>
                        {msg.senderEmail ? ` <${msg.senderEmail}>` : ''}
                      </div>

                      <div
                        className="pixel-border-in p-2"
                        style={{
                          background: 'var(--os-input-bg)',
                          fontFamily: "'VT323', monospace",
                          fontSize: 17,
                          lineHeight: 1.35,
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {msg.body}
                      </div>

                      <div className="flex justify-end gap-2 mt-1">
                        <button
                          type="button"
                          className="pixel-btn"
                          style={{ fontSize: 7 }}
                          disabled={isBusy}
                          onClick={() => handleToggleRead(msg)}
                        >
                          <PixelIcon name="check" size={11} />
                          {msg.isRead ? 'Mark Unread' : 'Mark Read'}
                        </button>
                        <button
                          type="button"
                          className="pixel-btn"
                          style={{ fontSize: 7 }}
                          disabled={isBusy}
                          onClick={() => handleDeleteMsg(msg)}
                        >
                          <PixelIcon name="delete" size={11} />
                          Delete
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
