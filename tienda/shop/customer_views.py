from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .permissions import IsCustomer
from .password_reset import (
    decode_uid,
    get_customer_user_by_email,
    send_customer_password_reset_email,
    validate_reset_token,
)
from .serializers import (
    CustomerPasswordResetRequestSerializer,
    CustomerProfileSerializer,
    CustomerRegisterSerializer,
    CustomerTokenObtainPairSerializer,
    PasswordResetConfirmSerializer,
)
from django.contrib.auth import get_user_model

User = get_user_model()


class CustomerRegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = CustomerRegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        customer = serializer.save()
        refresh = RefreshToken.for_user(customer.user)
        profile = CustomerProfileSerializer(customer, context={'request': request}).data
        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'customer': profile,
            },
            status=status.HTTP_201_CREATED,
        )


class CustomerLoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = CustomerTokenObtainPairSerializer


class CustomerMeView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def get(self, request):
        customer = request.user.customer_profile
        return Response(CustomerProfileSerializer(customer, context={'request': request}).data)

    def patch(self, request):
        customer = request.user.customer_profile
        serializer = CustomerProfileSerializer(customer, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CustomerPasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = CustomerPasswordResetRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        email = serializer.validated_data['email']
        store_base_path = serializer.validated_data['store_base_path']
        user = get_customer_user_by_email(email)

        if user:
            try:
                send_customer_password_reset_email(user, store_base_path)
            except Exception:
                return Response(
                    {'detail': 'No se pudo enviar el email. Intentá más tarde.'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                )

        return Response(
            {
                'detail': (
                    'Si existe una cuenta de comprador con ese email, '
                    'te enviamos un enlace para restablecer la contraseña.'
                ),
            }
        )


class CustomerPasswordResetConfirmView(APIView):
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

        if not hasattr(user, 'customer_profile'):
            return Response({'detail': 'Esta cuenta no es de comprador.'}, status=status.HTTP_400_BAD_REQUEST)

        if not validate_reset_token(user, data['token']):
            return Response({'detail': 'Enlace inválido o expirado.'}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(data['password'])
        user.save(update_fields=['password'])
        return Response({'detail': 'Contraseña actualizada. Ya podés ingresar.'})
