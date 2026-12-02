// src/pages/Administracion/AdminDashboard.jsx
import React, { useState, useEffect, Suspense, lazy, useRef } from 'react';
import { useSelector } from 'react-redux';
import {
  FilterLeft,
  ArrowRepeat,
  People,
  BarChart,
  FileText,
  Shop,
  Flag,
  Lock,
  Shield,
} from 'react-bootstrap-icons';

import FilterDrawer from '../../components/adminitration/common/FilterDrawer';

// Lazy load de sub-componentes
const UsersTab = lazy(() => import('../../components/adminitration/users/UsersTab'));
const UsersActionTab = lazy(() => import('../../components/adminitration/usersaction/UsersActionTab'));
const PostsTab = lazy(() => import('../../components/adminitration/posts/PostsTab'));
const BoutiquesTab = lazy(() => import('../../components/adminitration/boutiques/BoutiquesTab'));
const ReportsTab = lazy(() => import('../../components/adminitration/reports/ReportsTab'));
const BlocksTab = lazy(() => import('../../components/adminitration/blocks/BlocksTab'));
const RolesTab = lazy(() => import('../../components/adminitration/roles/RolesTab'));

// Loader
const TabLoader = () => (
  <div className="text-center py-5">
    <span className="spinner-border text-primary" role="status" aria-hidden="true" />
    <p className="mt-3 text-muted">Chargement...</p>
  </div>
);

const AdminDashboard = () => {
  const { auth } = useSelector((state) => state);
  const [activeTab, setActiveTab] = useState('users');
  const [showDrawer, setShowDrawer] = useState(false);
  const [filters, setFilters] = useState({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [stats, setStats] = useState({
    users: 0,
    usersAction: 0,
    posts: 0,
    boutiques: 0,
    reports: 0,
    blocked: 0,
  });

  const isInitialMount = useRef(true);

  // Detectar móvil
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const tabsConfig = [
    { key: 'users', label: 'Usuarios', icon: <People size={18} />, count: stats.users },
    { key: 'usersAction', label: 'Estadísticas', icon: <BarChart size={18} />, count: stats.usersAction },
    { key: 'posts', label: 'Publicaciones', icon: <FileText size={18} />, count: stats.posts },
    { key: 'boutiques', label: 'Tiendas', icon: <Shop size={18} />, count: stats.boutiques },
    { key: 'reports', label: 'Reportes', icon: <Flag size={18} />, count: stats.reports },
    { key: 'blocks', label: 'Bloqueos', icon: <Lock size={18} />, count: stats.blocked },
    { key: 'roles', label: 'Roles', icon: <Shield size={18} />, count: null },
  ];

  // Stats iniciales
  useEffect(() => {
    if (auth?.token && isInitialMount.current) {
      isInitialMount.current = false;
      // fetchStats(); — cuando lo tengas listo
    }
  }, [auth?.token]);

  const handleTabChange = (key) => {
    setActiveTab(key);
    setFilters({});
  };

  const handleApplyFilters = (newFilters) => {
    setFilters(newFilters);
    setShowDrawer(false);
    setRefreshKey((prev) => prev + 1);
  };

  const handleResetFilters = () => {
    setFilters({});
    setRefreshKey((prev) => prev + 1);
  };

  const renderActiveComponent = () => {
    const props = {
      key: `${activeTab}-${refreshKey}`,
      filters: filters,
      token: auth?.token,
    };

    switch (activeTab) {
      case 'users':
        return <UsersTab {...props} />;
      case 'usersAction':
        return <UsersActionTab {...props} />;
      case 'posts':
        return <PostsTab {...props} />;
      case 'boutiques':
        return <BoutiquesTab {...props} />;
      case 'reports':
        return <ReportsTab {...props} />;
      case 'blocks':
        return <BlocksTab {...props} />;
      case 'roles':
        return <RolesTab {...props} />;
      default:
        return <UsersTab {...props} />;
    }
  };

  // ============================================================
  // TABS MÓVIL (nav-pills horizontal scrollable)
  // ============================================================
  const renderMobileTabs = () => (
    <div className="mb-3 d-md-none">
      <ul
        className="nav nav-pills flex-nowrap overflow-auto pb-2"
        style={{ scrollbarWidth: 'thin', gap: '0.5rem' }}
      >
        {tabsConfig.map((tab) => (
          <li key={tab.key} className="nav-item flex-shrink-0">
            <button
              type="button"
              className={`nav-link d-flex align-items-center gap-2 px-3 py-2 ${
                activeTab === tab.key ? 'active' : 'text-dark bg-light'
              }`}
              onClick={() => handleTabChange(tab.key)}
            >
              {tab.icon}
              <span className="small fw-semibold">{tab.label}</span>
              {tab.count !== null && tab.count > 0 && (
                <span className="badge bg-secondary rounded-pill">{tab.count}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  // ============================================================
  // TABS DESKTOP (nav-tabs)
  // ============================================================
  const renderDesktopTabs = () => (
    <ul className="nav nav-tabs mb-4 d-none d-md-flex">
      {tabsConfig.map((tab) => (
        <li key={tab.key} className="nav-item flex-fill">
          <button
            type="button"
            className={`nav-link w-100 text-center ${
              activeTab === tab.key ? 'active fw-semibold' : 'text-dark'
            }`}
            onClick={() => handleTabChange(tab.key)}
          >
            <span className="me-2">{tab.icon}</span>
            {tab.label}
            {tab.count !== null && tab.count > 0 && (
              <span className="badge bg-secondary ms-2">{tab.count}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="container-fluid py-4">
      {/* HEADER */}
      <div className="mb-4">
        <div className="row align-items-center g-3">
          <div className="col-12 col-md">
            <h1 className="h3 fw-bold mb-1">
              Panel de Administración
              <span className="badge bg-info text-dark ms-3 align-middle">Admin</span>
            </h1>
            <p className="text-muted mb-0 small">
              Gestiona usuarios, publicaciones, tiendas y más
            </p>
          </div>
          <div className="col-12 col-md-auto d-flex gap-2 justify-content-md-end">
            <button
              type="button"
              className={`btn ${
                showDrawer ? 'btn-primary' : 'btn-outline-primary'
              } ${isMobile ? 'btn-sm' : ''}`}
              onClick={() => setShowDrawer(true)}
            >
              <FilterLeft className="me-2" />
              {!isMobile && 'Filtros'}
              {Object.keys(filters).length > 0 && (
                <span className="badge bg-danger ms-2">
                  {Object.keys(filters).length}
                </span>
              )}
            </button>
            <button
              type="button"
              className={`btn btn-outline-secondary ${isMobile ? 'btn-sm' : ''}`}
              onClick={handleResetFilters}
              title="Resetear filtros"
            >
              <ArrowRepeat />
            </button>
          </div>
        </div>
      </div>

      {/* TABS */}
      {isMobile ? renderMobileTabs() : renderDesktopTabs()}

      {/* CONTENIDO DEL TAB */}
      <Suspense fallback={<TabLoader />}>
        {renderActiveComponent()}
      </Suspense>

      {/* DRAWER DE FILTROS */}
      <FilterDrawer
        show={showDrawer}
        onHide={() => setShowDrawer(false)}
        onApply={handleApplyFilters}
        currentFilters={filters}
        entityType={activeTab}
      />
    </div>
  );
};

export default AdminDashboard;