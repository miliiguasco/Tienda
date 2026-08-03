import React from 'react';

export default function StorePreview({ data }) {
  return (
    <section className="store-preview">
      <div className="store-preview__banner">
        {data.banner_url ? (
          <img src={data.banner_url} alt="Banner de la tienda" />
        ) : (
          <div className="store-preview__banner-fallback">Banner de la tienda</div>
        )}
      </div>

      <div className="store-preview__body">
        <div className="store-preview__logo">
          {data.logo_url ? (
            <img src={data.logo_url} alt="Logo de la tienda" />
          ) : (
            <div className="store-preview__logo-fallback">Logo</div>
          )}
        </div>

        <div className="store-preview__content">
          <h3>{data.name || 'Nombre de la tienda'}</h3>
          <p>{data.description || 'Descripción breve de tu tienda aparecerá aquí.'}</p>

          <div className="store-preview__meta">
            {data.contact_email ? <div>Email: {data.contact_email}</div> : null}
            {data.phone ? <div>Teléfono: {data.phone}</div> : null}
            {data.address ? <div>Dirección: {data.address}</div> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
