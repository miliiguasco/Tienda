from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .password_reset import (
    decode_uid,
    get_owner_user_by_email,
    send_owner_password_reset_email,
    validate_reset_token,
)
from .serializers import OwnerPasswordResetRequestSerializer, PasswordResetConfirmSerializer

User = get_user_model()


class OwnerPasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = OwnerPasswordResetRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user = get_owner_user_by_email(serializer.validated_data['email'])
        if user:
            try:
                send_owner_password_reset_email(user)
            except Exception:
                return Response(
                    {'detail': 'No se pudo enviar el email. Intentá más tarde.'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

        return Response(
            {
                'detail': (
                    'Si existe una cuenta de dueño con ese email, '
                    'te enviamos un enlace para restablecer la contraseña.'
                ),
            }
        )


class OwnerPasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        try:
            uid = decode_uid(data['uid'])
            user = User.objects.get(pk=uid)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            return Response({'detail': 'Enlace inválido o expirado.'}, status=status.HTTP_400_BAD_REQUEST)

        from .models import Owner

        if not Owner.objects.filter(user=user).exists():
            return Response({'detail': 'Esta cuenta no es de dueño de tienda.'}, status=status.HTTP_400_BAD_REQUEST)

        if not validate_reset_token(user, data['token']):
            return Response({'detail': 'Enlace inválido o expirado.'}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(data['password'])
        user.save(update_fields=['password'])
        return Response({'detail': 'Contraseña actualizada. Ya podés ingresar al panel.'})
