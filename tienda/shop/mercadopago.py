import json
import logging
import os
from urllib.parse import urlparse

import pip_system_certs.wrapt_requests  # noqa: F401 - certificados SSL del sistema (Windows)
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

MP_API_BASE = 'https://api.mercadopago.com'
REQUEST_TIMEOUT = 30


class MercadoPagoError(Exception):
    def __init__(self, message, status_code=None, payload=None):
        super().__init__(message)
        self.status_code = status_code
        self.payload = payload


def _connection_error_message(exc):
    if isinstance(exc, requests.exceptions.SSLError):
        return (
            'No se pudo conectar con Mercado Pago por un error de certificado SSL. '
            'En el entorno del servidor ejecutá: pip install pip-system-certs requests'
        )
    detail = str(exc).strip() or exc.__class__.__name__
    return f'No se pudo conectar con Mercado Pago: {detail}'


def _mp_request(method, path, access_token, payload=None):
    url = f'{MP_API_BASE}{path}'
    headers = {
        'Authorization': f'Bearer {access_token}',
        'Content-Type': 'application/json',
    }
    try:
        response = requests.request(
            method,
            url,
            json=payload,
            headers=headers,
            timeout=REQUEST_TIMEOUT,
        )
    except requests.RequestException as exc:
        logger.exception('Mercado Pago connection error')
        raise MercadoPagoError(_connection_error_message(exc)) from exc

    if not response.ok:
        try:
            payload_data = response.json()
            message = payload_data.get('message') or payload_data.get('error') or response.text
        except ValueError:
            message = response.text or response.reason
        raise MercadoPagoError(message, status_code=response.status_code, payload=response.text)

    if not response.content:
        return {}
    return response.json()


def _supports_auto_return(success_url):
    """Mercado Pago solo acepta auto_return con back_urls.success públicas en HTTPS."""
    url = (success_url or '').strip()
    if not url:
        return False
    parsed = urlparse(url)
    if parsed.scheme != 'https':
        return False
    host = (parsed.hostname or '').lower()
    if not host or host in ('localhost', '127.0.0.1', '0.0.0.0') or host.endswith('.local'):
        return False
    return True


def is_legacy_test_access_token(access_token):
    return (access_token or '').strip().startswith('TEST-')


def resolve_checkout_init_point(preference, access_token):
    """Elige la URL de pago según el tipo de credencial."""
    if is_legacy_test_access_token(access_token):
        return preference.get('sandbox_init_point') or preference.get('init_point')
    return preference.get('init_point') or preference.get('sandbox_init_point')


def store_uses_legacy_test_credentials(store):
    return is_legacy_test_access_token(get_store_mercado_pago_token(store))


def create_checkout_preference(access_token, *, order, store, line_items, payer, back_urls, notification_url):
    mp_items = []
    for product, size_label, quantity in line_items:
        title = product.name
        if size_label:
            title = f'{title} (talle {size_label})'
        mp_items.append(
            {
                'title': title[:256],
                'quantity': quantity,
                'unit_price': float(product.price),
                'currency_id': 'ARS',
            }
        )

    payload = {
        'items': mp_items,
        'payer': {
            'name': payer.get('name') or '',
            'email': payer.get('email') or '',
        },
        'back_urls': back_urls,
        'external_reference': str(order.id),
        'notification_url': notification_url,
        'statement_descriptor': (store.name or 'Tienda')[:22],
    }
    if _supports_auto_return(back_urls.get('success')):
        payload['auto_return'] = 'approved'
    else:
        logger.info(
            'Mercado Pago: auto_return omitido (FRONTEND_URL debe ser HTTPS público, no localhost).'
        )

    preference = _mp_request('POST', '/checkout/preferences', access_token, payload)
    init_point = resolve_checkout_init_point(preference, access_token)
    if not init_point:
        raise MercadoPagoError('Mercado Pago no devolvió URL de pago.')
    return preference, init_point


def fetch_payment(access_token, payment_id):
    return _mp_request('GET', f'/v1/payments/{payment_id}', access_token)


def store_has_mercado_pago(store):
    return bool(get_store_mercado_pago_token(store))


def get_store_mercado_pago_token(store):
    token = (store.mercado_pago_access_token or '').strip()
    if token:
        return token
    return os.environ.get('MERCADO_PAGO_ACCESS_TOKEN', '').strip()


def build_checkout_urls(store_slug, order_id):
    frontend = settings.FRONTEND_URL.rstrip('/')
    base = f'{frontend}/tienda/{store_slug}/pago'
    return {
        'success': f'{base}/exito?order_id={order_id}',
        'failure': f'{base}/error?order_id={order_id}',
        'pending': f'{base}/pendiente?order_id={order_id}',
    }


def build_notification_url(store_id):
    backend = getattr(settings, 'BACKEND_URL', 'http://localhost:8000').rstrip('/')
    return f'{backend}/api/webhooks/mercadopago/?store_id={store_id}'
