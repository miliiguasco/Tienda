import logging

from django.db import transaction

from .mercadopago import fetch_payment
from .models import Order
from .checkout_service import restore_order_stock

logger = logging.getLogger(__name__)


def find_order_for_payment(order_id):
    if not order_id:
        return None
    try:
        pk = int(str(order_id).strip())
    except (TypeError, ValueError):
        return None
    return Order.objects.filter(pk=pk).first()


@transaction.atomic
def apply_mercadopago_payment_update(order, payment_data):
    payment_id = str(payment_data.get('id') or '')
    payment_status = payment_data.get('status') or ''

    if payment_id:
        order.mercado_pago_payment_id = payment_id

    if payment_status == 'approved':
        order.status = 'paid'
        order.save(update_fields=['status', 'mercado_pago_payment_id'])
        return order

    if payment_status in ('rejected', 'cancelled', 'refunded'):
        if order.status == 'awaiting_payment':
            restore_order_stock(order)
            order.status = 'cancelled'
        order.save(update_fields=['status', 'mercado_pago_payment_id'])
        return order

    if payment_status == 'pending':
        order.status = 'awaiting_payment'
        order.save(update_fields=['status', 'mercado_pago_payment_id'])
        return order

    order.save(update_fields=['mercado_pago_payment_id'])
    return order


def process_mercadopago_notification(access_token, payment_id):
    payment_data = fetch_payment(access_token, payment_id)
    order = find_order_for_payment(payment_data.get('external_reference'))
    if not order:
        logger.warning('MP webhook: pedido no encontrado para pago %s', payment_id)
        return None
    return apply_mercadopago_payment_update(order, payment_data)
