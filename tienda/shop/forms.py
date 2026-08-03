from django import forms
from django.contrib.auth import get_user_model

from .models import Owner

User = get_user_model()


class OwnerAdminForm(forms.ModelForm):
    """
    Formulario del admin: creás el dueño con email y contraseña.
    Django guarda las credenciales en User (tabla interna de auth).
    """

    email = forms.EmailField(
        label='Email (para iniciar sesión)',
        help_text='El dueño usará este email en el panel /owner/login',
    )
    password = forms.CharField(
        label='Contraseña',
        widget=forms.PasswordInput,
        required=False,
        help_text='Obligatoria al crear. Al editar, dejá vacío para no cambiarla.',
    )

    class Meta:
        model = Owner
        fields = ['phone']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.pk:
            self.fields['email'].initial = self.instance.user.email
            self.fields['password'].required = False
        else:
            self.fields['password'].required = True

    def clean_email(self):
        email = self.cleaned_data['email'].strip().lower()
        qs = User.objects.filter(email__iexact=email)
        if self.instance and self.instance.pk:
            qs = qs.exclude(pk=self.instance.user_id)
        if qs.exists():
            raise forms.ValidationError('Ya existe un usuario con ese email.')
        return email

    def clean(self):
        cleaned = super().clean()
        if not self.instance.pk and not cleaned.get('password'):
            raise forms.ValidationError({'password': 'La contraseña es obligatoria al crear un dueño.'})
        return cleaned

    def save(self, commit=True):
        email = self.cleaned_data['email']
        password = self.cleaned_data.get('password')

        if self.instance.pk:
            user = self.instance.user
            user.email = email
            user.username = email
            if password:
                user.set_password(password)
            user.save()
            owner = super().save(commit=commit)
        else:
            user = User.objects.create_user(
                username=email,
                email=email,
                password=password,
            )
            owner = super().save(commit=False)
            owner.user = user
            if commit:
                owner.save()

        return owner
