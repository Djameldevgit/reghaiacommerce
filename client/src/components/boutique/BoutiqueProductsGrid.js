import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Card,
  Row,
  Col,
  Form,
  Button,
  Spinner,
  Offcanvas,
  Badge,
  InputGroup,
} from 'react-bootstrap';
import {
  FaFilter,
  FaThLarge,
  FaList,
  FaTimes,
  FaSearch,
  FaBoxOpen,
  FaStore,
  FaBuilding,
  FaCar,
  FaTshirt,
  FaTv,
  FaMobile,
  FaCouch,
  FaUtensils,
  FaTools,
} from 'react-icons/fa';
import BoutiqueProductCard from './BoutiqueProductCard';
import {
  getBoutiqueProducts,
  resetBoutiqueProducts,
} from '../../redux/actions/boutiqueProductAction';

const getCategoryIcon = (categorySlug) => {
  const icons = {
    'agences-immobilieres': FaBuilding,
    'promotions-immobilieres': FaBuilding,
    'showroom-automobiles': FaCar,
    'showroom-moto': FaCar,
    'vetements-accessoires-mode': FaTshirt,
    'magasin-electromenager': FaTv,
    'telephones-accessoires': FaMobile,
    'maison-meubles': FaCouch,
    'restaurants-salles-fetes': FaUtensils,
    'outillages-quincaillerie': FaTools,
  };
  return icons[categorySlug] || FaStore;
};

const ETAT_OPTIONS = [
  { value: 'neuf', label: 'Neuf' },
  { value: 'comme-neuf', label: 'Comme neuf' },
  { value: 'bon-etat', label: 'Bon état' },
  { value: 'correct', label: 'Correct' },
];

const WILAYAS = [
  'Adrar', 'Chlef', 'Laghouat', 'Oum El Bouaghi', 'Batna', 'Béjaïa', 'Biskra', 'Béchar',
  'Blida', 'Bouira', 'Tamanrasset', 'Tébessa', 'Tlemcen', 'Tiaret', 'Tizi Ouzou', 'Alger',
  'Djelfa', 'Jijel', 'Sétif', 'Saïda', 'Skikda', 'Sidi Bel Abbès', 'Annaba', 'Guelma',
  'Constantine', 'Médéa', 'Mostaganem', "M'Sila", 'Mascara', 'Ouargla', 'Oran', 'El Bayadh',
  'Illizi', 'Bordj Bou Arréridj', 'Boumerdès', 'El Tarf', 'Tindouf', 'Tissemsilt', 'El Oued',
  'Khenchela', 'Souk Ahras', 'Tipaza', 'Mila', 'Aïn Defla', 'Naâma', 'Aïn Témouchent',
  'Ghardaïa', 'Relizane',
];

const BoutiqueProductsGrid = ({ boutique }) => {
  const dispatch = useDispatch();
  const observerRef = useRef(null);

  const boutiqueProductState = useSelector((state) => state.boutiqueProduct);
  const { categories: allCategories = [] } = useSelector((state) => state.categories || {});

  const boutiqueEntry = boutiqueProductState?.products?.[boutique?._id] || {
    products: [],
    total: 0,
    page: 1,
    hasMore: true,
    loading: false,
  };

  const products = boutiqueEntry.products || [];
  const total = boutiqueEntry.total || 0;
  const hasMore = Boolean(boutiqueEntry.hasMore);
  const currentPage = boutiqueEntry.page || 1;
  const loading = Boolean(boutiqueEntry.loading);

  const [viewMode, setViewMode] = useState('grid');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedEtat, setSelectedEtat] = useState('');
  const [selectedWilaya, setSelectedWilaya] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('-createdAt');

  const themeColor = boutique?.couleur_theme || '#2563eb';
  const CategoryIcon = useMemo(
    () => getCategoryIcon(boutique?.subCategory || boutique?.categorie),
    [boutique?.subCategory, boutique?.categorie]
  );

  const fetchProducts = useCallback(
    (pageToLoad = 1, shouldReset = false) => {
      if (!boutique?._id) return;
      if (shouldReset) {
        dispatch(resetBoutiqueProducts(boutique._id));
      }
      dispatch(
        getBoutiqueProducts(boutique._id, {
          page: pageToLoad,
          limit: 12,
          search: searchTerm.trim() || undefined,
          category: selectedCategory || undefined,
          etat: selectedEtat || undefined,
          wilaya: selectedWilaya || undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          sort: sortBy,
        })
      );
    },
    [
      boutique?._id,
      dispatch,
      searchTerm,
      selectedCategory,
      selectedEtat,
      selectedWilaya,
      minPrice,
      maxPrice,
      sortBy,
    ]
  );

  useEffect(() => {
    fetchProducts(1, true);
  }, [fetchProducts]);

  const lastProductRef = useCallback(
    (node) => {
      if (loading) return;
      if (observerRef.current) observerRef.current.disconnect();
      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          fetchProducts(currentPage + 1, false);
        }
      });
      if (node) observerRef.current.observe(node);
    },
    [loading, hasMore, currentPage, fetchProducts]
  );

  const activeFiltersCount = useMemo(
    () =>
      [selectedCategory, selectedEtat, selectedWilaya, minPrice, maxPrice, searchTerm.trim()].filter(
        Boolean
      ).length,
    [selectedCategory, selectedEtat, selectedWilaya, minPrice, maxPrice, searchTerm]
  );

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setSelectedEtat('');
    setSelectedWilaya('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('-createdAt');
  };

  const renderFilterControls = () => (
    <Row className="g-2 align-items-end">
      <Col xs={12} md={4}>
        <Form.Label className="small fw-semibold text-muted mb-1">Recherche</Form.Label>
        <InputGroup size="sm">
          <InputGroup.Text className="bg-white">
            <FaSearch className="text-muted" />
          </InputGroup.Text>
          <Form.Control
            type="text"
            placeholder="Nom du produit, modèle..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </InputGroup>
      </Col>

      <Col xs={6} md={2}>
        <Form.Label className="small fw-semibold text-muted mb-1">Catégorie</Form.Label>
        <Form.Select
          size="sm"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          <option value="">Toutes</option>
          {allCategories.map((cat) => (
            <option key={cat._id || cat.slug} value={cat.slug || cat._id}>
              {cat.name}
            </option>
          ))}
        </Form.Select>
      </Col>

      <Col xs={6} md={2}>
        <Form.Label className="small fw-semibold text-muted mb-1">État</Form.Label>
        <Form.Select
          size="sm"
          value={selectedEtat}
          onChange={(e) => setSelectedEtat(e.target.value)}
        >
          <option value="">Tous</option>
          {ETAT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Form.Select>
      </Col>

      <Col xs={6} md={2}>
        <Form.Label className="small fw-semibold text-muted mb-1">Wilaya</Form.Label>
        <Form.Select
          size="sm"
          value={selectedWilaya}
          onChange={(e) => setSelectedWilaya(e.target.value)}
        >
          <option value="">Toutes</option>
          {WILAYAS.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </Form.Select>
      </Col>

      <Col xs={6} md={2}>
        <Form.Label className="small fw-semibold text-muted mb-1">Tri</Form.Label>
        <Form.Select size="sm" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="-createdAt">Plus récents</option>
          <option value="price">Prix croissant</option>
          <option value="-price">Prix décroissant</option>
        </Form.Select>
      </Col>

      <Col xs={6} sm={3}>
        <Form.Control
          type="number"
          size="sm"
          placeholder="Prix min (DZD)"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
        />
      </Col>
      <Col xs={6} sm={3}>
        <Form.Control
          type="number"
          size="sm"
          placeholder="Prix max (DZD)"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
        />
      </Col>
      {activeFiltersCount > 0 && (
        <Col xs={12} sm="auto">
          <Button
            variant="outline-secondary"
            size="sm"
            className="rounded-pill px-3"
            onClick={clearFilters}
          >
            <FaTimes className="me-1" /> Réinitialiser ({activeFiltersCount})
          </Button>
        </Col>
      )}
    </Row>
  );

  return (
    <Card className="border-0 shadow-sm rounded-4">
      <Card.Body className="p-3 p-md-4">
        {/* Cabecera del catálogo */}
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom">
          <div className="d-flex align-items-center gap-2">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
              style={{ width: 36, height: 36, backgroundColor: themeColor }}
            >
              <CategoryIcon size={16} />
            </span>
            <div>
              <h5 className="fw-bold mb-0">Catalogue produits</h5>
              <span className="small text-muted">
                {total} article{total > 1 ? 's' : ''} disponible{total > 1 ? 's' : ''}
              </span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <Button
              variant="outline-secondary"
              size="sm"
              className="d-md-none rounded-pill"
              onClick={() => setShowMobileFilters(true)}
            >
              <FaFilter className="me-1" />
              Filtres
              {activeFiltersCount > 0 && (
                <Badge bg="primary" className="ms-1 rounded-pill">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>

            <div className="btn-group btn-group-sm" role="group">
              <Button
                variant={viewMode === 'grid' ? 'dark' : 'outline-secondary'}
                onClick={() => setViewMode('grid')}
                title="Grille"
              >
                <FaThLarge />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'dark' : 'outline-secondary'}
                onClick={() => setViewMode('list')}
                title="Liste"
              >
                <FaList />
              </Button>
            </div>
          </div>
        </div>

        {/* Filtros escritorio */}
        <div className="d-none d-md-block bg-light p-3 rounded-3 mb-4">
          {renderFilterControls()}
        </div>

        {/* Offcanvas filtros móvil */}
        <Offcanvas
          show={showMobileFilters}
          onHide={() => setShowMobileFilters(false)}
          placement="end"
        >
          <Offcanvas.Header closeButton>
            <Offcanvas.Title className="fs-6 fw-bold">Filtrer les produits</Offcanvas.Title>
          </Offcanvas.Header>
          <Offcanvas.Body>
            {renderFilterControls()}
            <Button
              variant="primary"
              className="w-100 mt-4 rounded-pill"
              onClick={() => setShowMobileFilters(false)}
            >
              Appliquer les filtres
            </Button>
          </Offcanvas.Body>
        </Offcanvas>

        {/* Listado de productos */}
        {products.length === 0 && !loading ? (
          <div className="text-center py-5">
            <FaBoxOpen size={40} className="text-muted mb-3 opacity-50" />
            <h6 className="fw-semibold text-dark">Aucun produit trouvé</h6>
            <p className="text-muted small mb-3">
              Essayez d&apos;ajuster vos filtres ou revenez plus tard.
            </p>
            {activeFiltersCount > 0 && (
              <Button variant="outline-primary" size="sm" className="rounded-pill" onClick={clearFilters}>
                Effacer les filtres
              </Button>
            )}
          </div>
        ) : (
          <Row className={viewMode === 'grid' ? 'g-3 g-md-4' : 'g-3'}>
            {products.map((product, index) => {
              const isLast = index === products.length - 1;
              return (
                <Col
                  key={product._id || index}
                  ref={isLast ? lastProductRef : null}
                  xs={12}
                  sm={viewMode === 'grid' ? 6 : 12}
                  lg={viewMode === 'grid' ? 4 : 12}
                >
                  <BoutiqueProductCard
                    product={product}
                    boutique={boutique}
                    viewMode={viewMode}
                  />
                </Col>
              );
            })}
          </Row>
        )}

        {loading && (
          <div className="text-center py-4">
            <Spinner animation="border" size="sm" style={{ color: themeColor }} />
            <span className="ms-2 small text-muted">Chargement des produits...</span>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default React.memo(BoutiqueProductsGrid);