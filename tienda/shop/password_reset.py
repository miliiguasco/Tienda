from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

from .models import Customer, Owner

User = get_user_model()


def _user_by_email(email):
    text = email.strip().lower()
    user = User.objects.filter(email__iexact=text).first()
    if not user:
        user = User.objects.filter(username__iexact=text).first()
    return user


def get_customer_user_by_email(email):
    user = _user_by_email(email)
    if not user or not Customer.objects.filter(user=user).exists():
        return None
    return user


def get_owner_user_by_email(email):
    user = _user_by_email(email)
    if not user or not Owner.objects.filter(user=user).exists():
        return None
    return user


def _build_reset_url(user, path_prefix):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    base = settings.FRONTEND_URL.rstrip('/')
    path = path_prefix.rstrip('/')
    return f'{base}{path}/{uid}/{token}'


def build_customer_reset_url(user, store_base_path):
    return _build_reset_url(user, f'{store_base_path.rstrip("/")}/restablecer-clave')


def build_owner_reset_url(user):
    return _build_reset_url(user, '/owner/restablecer-clave')


def send_customer_password_reset_email(user, store_base_path):
    reset_url = build_customer_reset_url(user, store_base_path)
    subject = 'Restablecer contraseña — Tienda online'
    message = (
        f'Hola{f" {user.first_name}" if user.first_name else ""},\n\n'
        f'Recibimos un pedido para restablecer tu contraseña de comprador.\n\n'
        f'Abrí este enlace (válido por tiempo limitado):\n{reset_url}\n\n'
        f'Si no pediste este cambio, ignorá este mensaje.\n'
    )
    send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [user.email or user.username],
        fail_silently=False,
    )


def send_owner_password_reset_email(user):
    reset_url = build_owner_reset_url(user)
    subject = 'Restablecer contraseña — Panel de dueño'
    message = (
        f'Hola{f" {user.first_name}" if user.first_name else ""},\n\n'
        f'Recibimos un pedido para restablecer tu contraseña de dueño de tienda.\n\n'
        f'Abrí este enlace (válido por tiempo limitado):\n{reset_url}\n\n'
        f'Si no pediste este cambio, ignorá este mensaje.\n'
    )
    send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [user.email or user.username],
        fail_silently=False,
    )


def decode_uid(uid):
    return force_str(urlsafe_base64_decode(uid))


def validate_customer_reset_token(user, token):
    return default_token_generator.check_token(user, token)


validate_reset_token = validate_customer_reset_token
