import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Link } from 'react-router-dom'
import { Container, Row, Col, Card, Dropdown, Badge, Button, Image, Collapse } from 'react-bootstrap'
 import Avatar from '../../components/Avatar'

 
import moment from 'moment'
import NoNotice from '../../images/notice.png'
import { isReadNotify, NOTIFY_TYPES, deleteAllNotifies, getNotifies } from '../../redux/actions/notifyAction'
import { useTranslation } from 'react-i18next'

const NotifyPage = () => {
  const { auth, notify, languageReducer } = useSelector(state => state)
  const dispatch = useDispatch()
  const { t, i18n } = useTranslation('notify')
  const lang = languageReducer?.language || 'es'
  const [filter, setFilter] = useState('all') // all, unread, read
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  const [showControls, setShowControls] = useState(false)

  const isRTL = lang === 'ar'
  const notifyList = Array.isArray(notify?.data) ? notify.data : []

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    if (auth.token) {
      dispatch(getNotifies(auth.token))
    }
  }, [dispatch, auth.token])

  useEffect(() => {
    if (lang && lang !== i18n.language) {
      i18n.changeLanguage(lang)
    }
  }, [lang, i18n])

  const handleIsRead = (msg) => {
    dispatch(isReadNotify({ msg, auth }))
  }

  const handleMarkAsRead = (msg) => {
    if (!msg.isRead) {
      dispatch(isReadNotify({ msg, auth }))
    }
  }

  const handleMarkAsUnread = (msg) => {
    if (msg.isRead) {
      dispatch(isReadNotify({ msg, auth }))
    }
  }

  const handleSound = () => {
    dispatch({ type: NOTIFY_TYPES.UPDATE_SOUND, payload: !notify.sound })
  }

  const handleDeleteAll = () => {
    const newArr = notifyList.filter(item => item.isRead === false)
    if (newArr.length === 0) return dispatch(deleteAllNotifies(auth.token))

    if (window.confirm(t('confirmDelete', { count: newArr.length }))) {
      return dispatch(deleteAllNotifies(auth.token))
    }
  }

  const handleMarkAllAsRead = () => {
    const unreadNotifications = notifyList.filter(msg => !msg.isRead)
    unreadNotifications.forEach(msg => {
      dispatch(isReadNotify({ msg, auth }))
    })
  }

  const filteredNotifications = notifyList.filter(msg => {
    if (filter === 'unread') return !msg.isRead
    if (filter === 'read') return msg.isRead
    return true
  })

  const unreadCount = notifyList.filter(msg => !msg.isRead).length
  const readCount = notifyList.length - unreadCount

  return (
    <Container className="py-3 py-md-4" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header Mobile/Desktop */}
      <Row className="mb-3">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h2 className={`mb-1 ${isMobile ? 'h4' : ''}`}>
                {t('title')}
                {unreadCount > 0 && (
                  <Badge bg="danger" className={isRTL ? 'me-2' : 'ms-2'}>{unreadCount}</Badge>
                )}
              </h2>
              <p className={`text-muted mb-0 ${isMobile ? 'small' : ''}`}>
                {notifyList.length} {notifyList.length === 1 ? t('notification') : t('notifications')}
              </p>
            </div>

            {isMobile && notifyList.length > 0 && (
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() => setShowControls(!showControls)}
                style={{
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <i className="fas fa-sliders-h" />
                {showControls ? t('hide') : t('options')}
              </Button>
            )}
          </div>
        </Col>
      </Row>

      {/* Controles */}
      {notifyList.length > 0 && (
        <>
          {isMobile ? (
            <Collapse in={showControls}>
              <div className="mb-3">
                <Card className="border-0 shadow-sm">
                  <Card.Body className="p-3">
                    <div className="d-flex flex-wrap gap-2 mb-3">
                      <Button
                        variant={notify.sound ? 'danger' : 'outline-danger'}
                        size="sm"
                        onClick={handleSound}
                        style={{ flex: '1 1 auto', minWidth: '80px' }}
                      >
                        <i className={`fas fa-bell${notify.sound ? '' : '-slash'} me-1`} />
                        {notify.sound ? t('sound') : t('muted')}
                      </Button>

                      {unreadCount > 0 && (
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={handleMarkAllAsRead}
                          style={{ flex: '1 1 auto', minWidth: '80px' }}
                        >
                          <i className="fas fa-check-double me-1" />
                          {t('readAll')}
                        </Button>
                      )}

                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={handleDeleteAll}
                        style={{ flex: '1 1 auto', minWidth: '80px' }}
                      >
                        <i className="fas fa-trash me-1" />
                        {t('deleteAll')}
                      </Button>
                    </div>

                    <div className="btn-group w-100" role="group">
                      <button
                        type="button"
                        className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setFilter('all')}
                        style={{ fontSize: '0.85rem' }}
                      >
                        {t('all')} ({notifyList.length})
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${filter === 'unread' ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setFilter('unread')}
                        style={{ fontSize: '0.85rem' }}
                      >
                        {t('unread')} ({unreadCount})
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${filter === 'read' ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setFilter('read')}
                        style={{ fontSize: '0.85rem' }}
                      >
                        {t('read')} ({readCount})
                      </button>
                    </div>
                  </Card.Body>
                </Card>
              </div>
            </Collapse>
          ) : (
            <>
              <Row className="mb-3">
                <Col>
                  <div className="d-flex gap-2">
                    <Button
                      variant={notify.sound ? 'danger' : 'outline-danger'}
                      onClick={handleSound}
                      title={notify.sound ? t('disableSound') : t('enableSound')}
                    >
                      <i className={`fas fa-bell${notify.sound ? '' : '-slash'}`} />
                    </Button>

                    {unreadCount > 0 && (
                      <Button
                        variant="outline-primary"
                        onClick={handleMarkAllAsRead}
                      >
                        {t('markAllAsRead')}
                      </Button>
                    )}

                    <Button
                      variant="outline-danger"
                      onClick={handleDeleteAll}
                    >
                      {t('deleteAll')}
                    </Button>
                  </div>
                </Col>
              </Row>

              <Row className="mb-3">
                <Col>
                  <div className="btn-group" role="group">
                    <button
                      type="button"
                      className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => setFilter('all')}
                    >
                      {t('all')} ({notifyList.length})
                    </button>
                    <button
                      type="button"
                      className={`btn ${filter === 'unread' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => setFilter('unread')}
                    >
                      {t('unread')} ({unreadCount})
                    </button>
                    <button
                      type="button"
                      className={`btn ${filter === 'read' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => setFilter('read')}
                    >
                      {t('read')} ({readCount})
                    </button>
                  </div>
                </Col>
              </Row>
            </>
          )}
        </>
      )}

      {/* Lista de notificaciones */}
      <Row>
        <Col>
          {notifyList.length === 0 ? (
            <Card className="text-center py-5 border-0 shadow-sm">
              <Card.Body>
                <Image src={NoNotice} alt="NoNotice" style={{ maxWidth: isMobile ? '150px' : '200px' }} />
                <p className="text-muted mt-3">{t('noNotifications')}</p>
              </Card.Body>
            </Card>
          ) : filteredNotifications.length === 0 ? (
            <Card className="text-center py-5 border-0 shadow-sm">
              <Card.Body>
                <p className="text-muted">{t('noNotificationsInCategory')}</p>
              </Card.Body>
            </Card>
          ) : (
            <div className="d-flex flex-column gap-2">
              {filteredNotifications.map((msg, index) => {
                const actionText = msg?.text
                  ? t(msg.text, { ns: msg.textNs || 'notify' })
                  : ''
                const snippetText = msg?.content ? ` — ${msg.content}` : ''

                return (
                  <Card
                    key={msg?._id || index}
                    className={`${!msg.isRead ? 'border-primary' : 'border-0'} shadow-sm rounded-3`}
                    style={{
                      backgroundColor: !msg.isRead ? '#f8f9ff' : '#ffffff',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <Card.Body className="py-2 px-2 px-sm-3">
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        {/* Enlace principal con avatar, 2 líneas de texto y miniatura del post */}
                        <Link
                          to={msg.url}
                          onClick={() => handleIsRead(msg)}
                          className="d-flex align-items-center text-decoration-none text-dark flex-grow-1"
                          style={{ minWidth: 0, gap: '10px' }}
                        >
                          {/* 1. Imagen del usuario */}
                          <div className="flex-shrink-0">
                            <Avatar
                              src={msg?.user?.avatar}
                              size={isMobile ? 'medium-avatar' : 'big-avatar'}
                            />
                          </div>

                          {/* 2. Bloque central de exactamente 2 líneas organizadas */}
                          <div
                            className="d-flex flex-column justify-content-center flex-grow-1"
                            style={{
                              minWidth: 0,
                              gap: '3px',
                              textAlign: isRTL ? 'right' : 'left'
                            }}
                          >
                            {/* Línea 1: Usuario + acción / contenido */}
                            <div
                              className="text-truncate"
                              style={{
                                fontSize: isMobile ? '0.84rem' : '0.94rem',
                                lineHeight: 1.3
                              }}
                            >
                              <strong className={isRTL ? 'ms-1' : 'me-1'}>
                                {msg?.user?.username || ''}
                              </strong>
                              <span>{actionText}</span>
                              {snippetText && (
                                <span className="text-muted">{snippetText}</span>
                              )}
                            </div>

                            {/* Línea 2: Fecha relativa + badge de nuevo */}
                            <div className="d-flex align-items-center gap-2" style={{ lineHeight: 1.25 }}>
                              <small
                                className="text-muted text-truncate"
                                style={{ fontSize: isMobile ? '0.73rem' : '0.8rem' }}
                              >
                                {msg?.createdAt ? moment(msg.createdAt).fromNow() : ''}
                              </small>
                              {!msg.isRead && (
                                <Badge
                                  bg="primary"
                                  pill
                                  style={{ fontSize: isMobile ? '0.62rem' : '0.7rem' }}
                                >
                                  {t('new')}
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* 3. Imagen / video del post */}
                          {msg?.image && (
                            <div
                              className="flex-shrink-0"
                              style={{
                                width: isMobile ? '44px' : '52px',
                                height: isMobile ? '44px' : '52px'
                              }}
                            >
                              {msg.image.match(/video/i) ? (
                                <video
                                  src={msg.image}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    borderRadius: '6px'
                                  }}
                                />
                              ) : (
                                <Image
                                  src={msg.image}
                                  alt="Post"
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    borderRadius: '6px'
                                  }}
                                />
                              )}
                            </div>
                          )}
                        </Link>

                        {/* Menú de tres puntos */}
                        <Dropdown align={isRTL ? 'start' : 'end'} className="flex-shrink-0">
                          <Dropdown.Toggle
                            variant="link"
                            bsPrefix="p-0"
                            className="text-muted px-1"
                            style={{
                              border: 'none',
                              boxShadow: 'none',
                              textDecoration: 'none',
                              fontSize: isMobile ? '0.9rem' : '1rem'
                            }}
                          >
                            <i className="fas fa-ellipsis-v" />
                          </Dropdown.Toggle>

                          <Dropdown.Menu style={{ fontSize: isMobile ? '0.85rem' : '1rem' }}>
                            {!msg.isRead ? (
                              <Dropdown.Item onClick={() => handleMarkAsRead(msg)}>
                                <i className={`fas fa-check ${isRTL ? 'ms-2' : 'me-2'}`} />
                                {t('markAsRead')}
                              </Dropdown.Item>
                            ) : (
                              <Dropdown.Item onClick={() => handleMarkAsUnread(msg)}>
                                <i className={`fas fa-envelope ${isRTL ? 'ms-2' : 'me-2'}`} />
                                {t('markAsUnread')}
                              </Dropdown.Item>
                            )}

                            <Dropdown.Item as={Link} to={msg.url}>
                              <i className={`fas fa-external-link-alt ${isRTL ? 'ms-2' : 'me-2'}`} />
                              {t('viewDetails')}
                            </Dropdown.Item>

                            <Dropdown.Divider />

                            <Dropdown.Item className="text-danger">
                              <i className={`fas fa-trash ${isRTL ? 'ms-2' : 'me-2'}`} />
                              {t('delete')}
                            </Dropdown.Item>
                          </Dropdown.Menu>
                        </Dropdown>
                      </div>
                    </Card.Body>
                  </Card>
                )
              })}
            </div>
          )}
        </Col>
      </Row>
    </Container>
  )
}

export default NotifyPage