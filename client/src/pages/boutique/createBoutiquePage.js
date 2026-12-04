// 📂 src/pages/boutique/CreateBoutiquePage.js
import React, { useEffect, useState } from 'react';
import { useParams, useHistory, useLocation, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import CreateBoutiqueWizard from './CreateBoutiqueWizard';
import { BASE_URL } from '../../utils/config';

const CreateBoutiquePage = () => {
  const { id } = useParams();
  const location = useLocation();
  const history = useHistory();
  const { auth } = useSelector((state) => state);

  const [boutiqueData, setBoutiqueData] = useState(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState(null);

  const isEdit = !!id;

  useEffect(() => {
    if (!auth?.token) history.push('/login');
  }, [auth?.token, history]);

  useEffect(() => {
    const loadBoutiqueData = async () => {
      if (!id || !auth?.token) return;
      setLoading(true);
      setError(null);
      try {
        if (location.state?.boutiqueData) {
          setBoutiqueData(location.state.boutiqueData);
        } else {
          const res = await axios.get(`${BASE_URL}/api/boutique/${id}`, {
            headers: { Authorization: auth.token },
          });
          setBoutiqueData(res.data.boutique || res.data);
        }
      } catch (err) {
        console.error('Error cargando boutique:', err);
        setError('Impossible de charger les données de la boutique');
      } finally {
        setLoading(false);
      }
    };
    loadBoutiqueData();
  }, [id, location.state, auth?.token]);

  const handleSuccess = (boutique) => {
    history.push('/mes-boutiques', {
      justCreated: !isEdit,
      justUpdated: isEdit,
      boutiqueId: boutique?._id,
      isPending: boutique?.pendiente === true,
      plan: boutique?.plan || 'gratuit',
    });
  };

  if (!auth?.token) return null;

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <span className="spinner-border text-primary" role="status" />
        <p className="mt-3 text-muted">Chargement des données...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger" role="alert">
          <i className="fas fa-exclamation-circle me-2" />
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 py-md-5">
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb mb-0">
          <li className="breadcrumb-item">
            <Link to="/" className="text-decoration-none">Accueil</Link>
          </li>
          <li className="breadcrumb-item">
            <Link to="/profile" className="text-decoration-none">Profil</Link>
          </li>
          <li className="breadcrumb-item">
            <Link to="/mes-boutiques" className="text-decoration-none">Mes boutiques</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {isEdit ? 'Modifier boutique' : 'Créer boutique'}
          </li>
        </ol>
      </nav>

      {isEdit && !boutiqueData ? (
        <div className="text-center py-5">
          <span className="spinner-border text-primary" role="status" />
          <p className="mt-3 text-muted">Chargement des données de la boutique...</p>
        </div>
      ) : (
        <CreateBoutiqueWizard
          isEdit={isEdit}
          boutiqueData={boutiqueData}
          onSuccess={handleSuccess}
        />
      )}
    </div>
  );
};

export default CreateBoutiquePage;