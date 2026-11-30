// src/components/CATEGORIES/camposComun/TelephoneField.js
import React from 'react';

const TelephoneField = ({
  mainCategory,
  subCategory,
  fieldName,
  postData,
  handleChangeInput,
  isRTL,
  ...props
}) => {
  
  // ✅ Filtro: solo dígitos, +, espacios y guiones
  const handleChange = (e) => {
    const value = e.target.value;
    if (/^[0-9+\s\-]*$/.test(value)) {
      handleChangeInput(e);
    }
  };

  return (
    <div className="form-field">
      <label htmlFor="telephone" className="form-label fw-bold">
        Téléphone
        <span className="text-danger">*</span>
      </label>
      <input
        type="tel"
        id="telephone"
        name="telephone"
        value={postData?.telephone || ''}
        onChange={handleChange}
        required
        placeholder="Entrez votre numéro de téléphone"
        className="form-control form-control-lg"
        autoComplete="tel"
        inputMode="tel"
        maxLength={20}
        dir={isRTL ? 'rtl' : 'ltr'}
      />
      <small className="text-muted">
        Format: 0X XX XX XX XX ou +213 XXX XX XX XX
      </small>
    </div>
  );
};

export default TelephoneField;