import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { clearPlatformTokens } from '../../../shared/utils/platformStorage';
import { createPlatformStore } from '../services/platformStoreService';
import '../../../shared/styles/ownerPanel.css';

function slugifyPreview(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function CreateStorePage() {
  const [form, setForm] = useState({
    owner_email: '',
    owner_password: '',
    owner_phone: '',
    name: '',
    slug: '',
    description: '',
    contact_email: '',
    phone: '',
    address: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const previewSlug = useMemo(() => form.slug.trim() || slugifyPreview(form.name) || 'mi-tienda', [form.slug, form.name]);

  const publicUrl = useMemo(() => {
    if (!result?.public_path) return '';
    return `${window.location.origin}${result.public_path}`;
  }, [result]);

  function updateField(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const slugRaw = form.slug.trim();
      const payload = {
        owner_email: form.owner_email.trim(),
        owner_password: form.owner_password,
        name: form.name.trim(),
        description: form.description.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      };
      if (form.owner_phone.trim()) payload.owner_phone = form.owner_phone.trim();
      if (slugRaw) payload.slug = slugifyPreview(slugRaw);
      const contact = form.contact_email.trim();
      if (contact) payload.contact_email = contact;

      const data = await createPlatformStore(payload);
      setResult(data);
    } catch (err) {
      setError(err?.message || 'No se pudo crear la tienda.');
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="owner-main" style={{ maxWidth: 640, margin: '0 auto' }}>
        <div className="owner-card">
          <h2 style={{ marginTop: 0 }}>¡Tienda creada!</h2>
          <p>
            <strong>{result.name}</strong> ya está disponible en:
          </p>
          <p style={{ wordBreak: 'break-all' }}>
            <a href={publicUrl} target="_blank" rel="noreferrer">
              {publicUrl}
            </a>
          </p>
          <p style={{ color: '#64748b' }}>
            Dueño: <strong>{result.owner_email}</strong> (contraseña la que definiste al crear)
          </p>
          <div className="owner-actions" style={{ marginTop: 20 }}>
            <a href={publicUrl} target="_blank" rel="noreferrer" className="owner-btn owner-btn--primary">
              Abrir tienda
            </a>
            <button type="button" className="owner-btn owner-btn--secondary" onClick={() => setResult(null)}>
              Crear otra tienda
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="owner-main" style={{ maxWidth: 720, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Crear tienda</h1>
        <button type="button" className="owner-btn owner-btn--secondary" onClick={() => clearPlatformTokens()}>
          Cerrar sesión admin
        </button>
      </div>

      {error ? (
        <div className="owner-alert owner-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      <form className="owner-form owner-card" onSubmit={handleSubmit}>
        <h3 style={{ margin: 0 }}>Dueño de la tienda</h3>
        <label>
          Email del dueño
          <input name="owner_email" type="email" value={form.owner_email} onChange={updateField} required />
        </label>
        <label>
          Contraseña del dueño
          <input name="owner_password" type="password" minLength={8} value={form.owner_password} onChange={updateField} required />
        </label>
        <label>
          Teléfono del dueño (opcional)
          <input name="owner_phone" value={form.owner_phone} onChange={updateField} />
        </label>

        <h3 style={{ margin: '8px 0 0' }}>Datos de la tienda</h3>
        <label>
          Nombre
          <input name="name" value={form.name} onChange={updateField} required />
        </label>
        <label>
          URL (slug)
          <input name="slug" placeholder={previewSlug} value={form.slug} onChange={updateField} />
        </label>
        <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
          Vista previa: <code>/tienda/{previewSlug}</code>
        </p>
        <label>
          Descripción
          <textarea name="description" rows={4} value={form.description} onChange={updateField} />
        </label>
        <label>
          Email de contacto (opcional)
          <input name="contact_email" type="email" value={form.contact_email} onChange={updateField} />
        </label>
        <label>
          Teléfono tienda (opcional)
          <input name="phone" value={form.phone} onChange={updateField} />
        </label>
        <label>
          Dirección (opcional)
          <textarea name="address" rows={2} value={form.address} onChange={updateField} />
        </label>

        <button type="submit" className="owner-btn owner-btn--primary" disabled={loading}>
          {loading ? 'Creando…' : 'Crear tienda'}
        </button>
      </form>

      <p style={{ marginTop: 16 }}>
        <Link to="/owner/login">Ir al login de dueños</Link>
      </p>
    </div>
  );
}
