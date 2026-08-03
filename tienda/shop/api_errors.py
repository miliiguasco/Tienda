"""Mensajes de error legibles para respuestas JSON de la API."""

PLATFORM_FIELD_LABELS = {
    'owner_email': 'Email del dueño',
    'owner_password': 'Contraseña del dueño',
    'name': 'Nombre de la tienda',
    'slug': 'URL (slug)',
    'contact_email': 'Email de contacto',
    'non_field_errors': '',
}


def platform_validation_response(errors):
    """Convierte serializer.errors en { detail, errors } para el frontend."""
    parts = []
    flat = {}
    for field, msgs in errors.items():
        if isinstance(msgs, dict):
            for sub, submsgs in msgs.items():
                key = f'{field}.{sub}'
                flat[key] = submsgs
                label = PLATFORM_FIELD_LABELS.get(field, field)
                for m in submsgs if isinstance(submsgs, list) else [submsgs]:
                    parts.append(f'{label}: {m}' if label else str(m))
            continue
        msg_list = list(msgs) if isinstance(msgs, (list, tuple)) else [msgs]
        flat[field] = [str(m) for m in msg_list]
        label = PLATFORM_FIELD_LABELS.get(field, field)
        for m in msg_list:
            text = str(m)
            if field == 'non_field_errors' or not label:
                parts.append(text)
            else:
                parts.append(f'{label}: {text}')

    detail = parts[0] if len(parts) == 1 else ' · '.join(parts) if parts else 'Datos inválidos.'
    return {'detail': detail, 'errors': flat}
