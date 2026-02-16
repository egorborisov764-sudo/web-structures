import os
from django import forms
from django.core.exceptions import ValidationError
from .models import Asset

class AssetForm(forms.ModelForm):
    class Meta:
        model = Asset
        fields = ['title', 'file']
        widgets = {
            'title': forms.TextInput(attrs={'placeholder': 'Название модели'}),
        }

    def clean_file(self):
        file = self.cleaned_data.get('file')
        if file:
            # Получаем расширение файла в нижнем регистре
            ext = os.path.splitext(file.name)[1].lower()
            # Список разрешенных форматов
            valid_extensions = ['.glb', '.gltf']
            
            if ext not in valid_extensions:
                raise ValidationError('Неподдерживаемый формат. Пожалуйста, загрузите .glb или .gltf')
        
        return file
