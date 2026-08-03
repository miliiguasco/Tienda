# Tienda

Plataforma de ecommerce **multi-tenant**: varias tiendas en una sola instalación, cada una con catálogo público, panel del dueño y pagos por WhatsApp o Mercado Pago.

## Stack

- **Backend:** Django 6 + Django REST Framework + JWT + MySQL
- **Frontend:** React 19 + React Router
- **Pagos:** Mercado Pago Checkout Pro (opcional por tienda)

## Funcionalidades

- **Super admin:** login en `/platform/login`, alta de tiendas y dueños
- **Dueño:** panel en `/owner` — productos, categorías, pedidos, configuración de tienda y Mercado Pago
- **Comprador:** registro/login por tienda, carrito, checkout WhatsApp o tarjeta
- **Tienda pública:** catálogo en `/tienda/{slug}` con filtros, paginación y detalle de producto

## Estructura del proyecto

```
Tienda/
├── tienda/          # Backend Django (manage.py, app shop)
├── frontend/        # Frontend React
├── requirements.txt
├── .env.example     # Variables de entorno (copiar a .env)
└── README.md
```

## Requisitos

- Python 3.11+
- Node.js 18+
- MySQL 8+
- Cuenta en [Mercado Pago Developers](https://www.mercadopago.com.ar/developers) (solo si usás pagos con tarjeta)

## Instalación

### 1. Clonar e instalar dependencias

```powershell
git clone https://github.com/miliiguasco/Tienda.git
cd Tienda

python -m venv venv
venv\Scripts\pip install -r requirements.txt

cd frontend
npm install
cd ..
```

### 2. Base de datos MySQL

Creá una base llamada `tienda` (o el nombre que uses en `.env`).

### 3. Variables de entorno

```powershell
copy .env.example .env
```

Editá `.env` y completá al menos:

| Variable | Descripción |
|---|---|
| `DJANGO_SECRET_KEY` | Clave secreta de Django (generá una nueva, ver abajo) |
| `DB_PASSWORD` | Contraseña de MySQL |
| `FRONTEND_URL` | URL del frontend (`http://localhost:3000` en desarrollo) |
| `BACKEND_URL` | URL del backend (`http://localhost:8000` en desarrollo) |

Generar una clave segura:

```powershell
venv\Scripts\python.exe -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

### 4. Migraciones y superusuario

```powershell
cd tienda
..\venv\Scripts\python.exe manage.py migrate
..\venv\Scripts\python.exe manage.py createsuperuser
```

El superusuario accede al panel de plataforma en `/platform/login`.

## Desarrollo

Terminal 1 — backend:

```powershell
cd tienda
..\venv\Scripts\python.exe manage.py runserver
```

Terminal 2 — frontend:

```powershell
cd frontend
npm start
```

- Frontend: http://localhost:3000  
- API: http://localhost:8000  

En desarrollo, el frontend usa el proxy de React hacia el backend (ver `frontend/package.json`).

## Rutas principales

| Ruta | Uso |
|---|---|
| `/platform/login` | Super admin |
| `/owner/login` | Dueño de tienda |
| `/tienda/{slug}` | Catálogo público |
| `/tienda/{slug}/carrito` | Carrito y checkout |

## Mercado Pago

1. Panel dueño → **Mi tienda** → pegar Access Token (`TEST-` o `APP_USR-`).
2. En desarrollo, Mercado Pago no acepta `localhost` para redirección automática; el pago funciona igual, el comprador vuelve con el botón de Mercado Pago.
3. Para **probar** sin cobrar: usá cuentas de prueba de Mercado Pago e iniciá sesión en incógnito con el comprador de prueba.
4. Para **producción**: configurá `FRONTEND_URL` y `BACKEND_URL` con HTTPS público.

## Seguridad

- **Nunca** subas el archivo `.env` a GitHub.
- En producción: `DJANGO_DEBUG=false`, `CORS_ALLOW_ALL_ORIGINS=false` y credenciales propias de MySQL.
- Los tokens de Mercado Pago se guardan por tienda en la base de datos; no los commitees.

## Licencia

Proyecto privado — uso personal / educativo.
